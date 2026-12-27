const dns = require('dns').promises;
const net = require('net');
const http = require('http');
const https = require('https');
const { URL } = require('url');

// IP Ranges that must be blocked for SSRF protection
const isPrivateOrLoopbackIP = (rawIp) => {
  if (!rawIp || typeof rawIp !== 'string') return true;
  let ip = rawIp.trim().toLowerCase();

  // Normalize IPv6-mapped IPv4 e.g. ::ffff:127.0.0.1
  if (ip.startsWith('::ffff:') && ip.includes('.')) {
    ip = ip.substring(7);
  }

  const version = net.isIP(ip);
  if (version === 0) return true; // Malformed IP treated as unsafe

  if (version === 6) {
    // Expand first hextet safely
    const normalized = ip.replace(/^\[|\]$/g, '');
    if (
      normalized === '::' ||
      normalized === '::1' ||
      normalized === '0:0:0:0:0:0:0:0' ||
      normalized === '0:0:0:0:0:0:0:1'
    ) {
      return true;
    }

    // Parse leading 16-bit hextet
    const firstPart = normalized.split(':')[0];
    const firstHextet = firstPart ? parseInt(firstPart, 16) : 0;

    // Block Unique Local fc00::/7 (fc00..fdff), Link-Local fe80::/10 (fe80..febf), Multicast ff00::/8
    if (firstHextet >= 0xfc00 && firstHextet <= 0xfdff) return true;
    if (firstHextet >= 0xfe80 && firstHextet <= 0xfebf) return true;
    if (firstHextet >= 0xff00 && firstHextet <= 0xffff) return true;

    // Allow Global Unicast IPv6 (2000::/3 -> 0x2000..0x3fff, includes 2600:...)
    if (firstHextet >= 0x2000 && firstHextet <= 0x3fff) {
      return false;
    }

    // Block all other reserved/special-purpose IPv6 ranges (including ::ffff:hex)
    return true;
  }

  // IPv4 checks
  const parts = ip.split('.').map((p) => parseInt(p, 10));
  if (parts.length !== 4 || parts.some((p) => isNaN(p) || p < 0 || p > 255)) {
    return true; // Malformed IP treated as unsafe
  }

  const [a, b, c, d] = parts;

  // 127.0.0.0/8 (Loopback)
  if (a === 127) return true;

  // 0.0.0.0/8 (Broadcast/Current network)
  if (a === 0) return true;

  // 10.0.0.0/8 (Private Class A)
  if (a === 10) return true;

  // 172.16.0.0/12 (Private Class B: 172.16.0.0 – 172.31.255.255)
  if (a === 172 && b >= 16 && b <= 31) return true;

  // 192.168.0.0/16 (Private Class C)
  if (a === 192 && b === 168) return true;

  // 169.254.0.0/16 (Link-local / Cloud metadata service e.g. AWS 169.254.169.254)
  if (a === 169 && b === 254) return true;

  // 224.0.0.0/4 (Multicast)
  if (a >= 224 && a <= 239) return true;

  // 240.0.0.0/4 (Reserved)
  if (a >= 240) return true;

  // 255.255.255.255 (Broadcast)
  if (a === 255 && b === 255 && c === 255 && d === 255) return true;

  return false;
};

// Check if hostname looks internal or local
const isDisallowedHostname = (hostname) => {
  const h = hostname.toLowerCase();
  if (
    h === 'localhost' ||
    h.endsWith('.localhost') ||
    h.endsWith('.local') ||
    h.endsWith('.internal') ||
    h === 'metadata.google.internal' ||
    h === 'instance-data'
  ) {
    return true;
  }
  return false;
};

/**
 * Validate URL syntax, scheme, and credentials
 */
const validateUrlFormat = (urlString) => {
  if (!urlString || typeof urlString !== 'string') {
    return { valid: false, error: 'URL must be a non-empty string.' };
  }

  const trimmed = urlString.trim();
  if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) {
    return {
      valid: false,
      error: 'Invalid URL format. URL must begin with http:// or https://.'
    };
  }

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch (e) {
    return { valid: false, error: 'Invalid URL format. Unable to parse address.' };
  }

  // Strict protocol check
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { valid: false, error: 'Only HTTP and HTTPS protocols are permitted.' };
  }

  // Reject embedded credentials (e.g. http://user:pass@example.com)
  if (parsed.username || parsed.password) {
    return { valid: false, error: 'URLs with embedded username or password credentials are rejected.' };
  }

  // Ensure valid hostname
  if (!parsed.hostname || parsed.hostname.includes(' ')) {
    return { valid: false, error: 'URL contains an invalid hostname.' };
  }

  return { valid: true, parsedUrl: parsed, normalizedUrl: parsed.toString() };
};

/**
 * Verify hostname resolution does not target private network (SSRF protection)
 */
const checkSSRF = async (parsedUrl) => {
  const hostname = parsedUrl.hostname;

  if (isDisallowedHostname(hostname)) {
    return {
      safe: false,
      error: 'Access to local, internal, or loopback hostnames is prohibited.'
    };
  }

  try {
    const addresses = await dns.lookup(hostname, { all: true });
    if (!addresses || addresses.length === 0) {
      return { safe: false, error: 'Unable to resolve domain name (DNS lookup failed).' };
    }

    for (const addr of addresses) {
      if (isPrivateOrLoopbackIP(addr.address)) {
        return {
          safe: false,
          error: `Access to private or local network IP (${addr.address}) is forbidden for security.`
        };
      }
    }

    return { safe: true, addresses };
  } catch (err) {
    return { safe: false, error: `DNS lookup failed for hostname '${hostname}': ${err.message}` };
  }
};

/**
 * Perform safe HTTP GET request with timeout, max redirects, and max payload size
 */
const fetchUrlSafely = (targetUrl, maxRedirects = 4, timeoutMs = 7000, maxSizeBytes = 1.5 * 1024 * 1024) => {
  return new Promise(async (resolve) => {
    let currentUrl = targetUrl;
    let redirectsCount = 0;

    const executeRequest = async (urlStr) => {
      let parsed;
      try {
        parsed = new URL(urlStr);
      } catch (err) {
        return resolve({ reachable: false, error: 'Invalid redirect URL received from server.' });
      }

      // Re-validate SSRF on redirect destination
      const ssrfCheck = await checkSSRF(parsed);
      if (!ssrfCheck.safe) {
        return resolve({ reachable: false, error: `Redirect destination blocked: ${ssrfCheck.error}` });
      }

      const client = parsed.protocol === 'https:' ? https : http;
      const options = {
        hostname: parsed.hostname,
        port: parsed.port || (parsed.protocol === 'https:' ? 443 : 80),
        path: parsed.pathname + (parsed.search || ''),
        method: 'GET',
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36 ApplyIQ-JobVerifier/1.0',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.5',
          'Connection': 'close'
        },
        timeout: timeoutMs
      };

      const req = client.request(options, (res) => {
        const statusCode = res.statusCode;

        // Handle redirects
        if ([301, 302, 303, 307, 308].includes(statusCode) && res.headers.location) {
          redirectsCount++;
          if (redirectsCount > maxRedirects) {
            req.destroy();
            return resolve({ reachable: false, error: 'Too many redirects encountered.' });
          }

          let nextUrl;
          try {
            nextUrl = new URL(res.headers.location, urlStr).toString();
          } catch (e) {
            req.destroy();
            return resolve({ reachable: false, error: 'Malformed redirect Location header.' });
          }

          res.resume(); // Discard redirect body
          return executeRequest(nextUrl);
        }

        // Read up to maxSizeBytes
        let data = '';
        let totalBytes = 0;

        res.setEncoding('utf8');
        res.on('data', (chunk) => {
          totalBytes += Buffer.byteLength(chunk, 'utf8');
          if (totalBytes > maxSizeBytes) {
            req.destroy(); // Abort reading excessively large response
          } else {
            data += chunk;
          }
        });

        res.on('end', () => {
          resolve({
            reachable: true,
            statusCode,
            headers: res.headers,
            body: data
          });
        });
      });

      req.on('timeout', () => {
        req.destroy();
        resolve({ reachable: false, error: `Connection timed out after ${timeoutMs / 1000} seconds.` });
      });

      req.on('error', (err) => {
        resolve({ reachable: false, error: `Connection error: ${err.message}` });
      });

      req.end();
    };

    executeRequest(currentUrl);
  });
};

/**
 * Analyze page content to detect if it's an active job posting, expired, or unrelated
 */
const analyzeJobContent = (body = '', statusCode = 200) => {
  // Check HTTP 403 bot/WAF blocks — treat as soft informational status, NOT a hard error
  if (statusCode === 403) {
    return {
      status: 'bot_blocked',
      message: 'Valid URL format (site blocks automated bots with HTTP 403, link saved).',
      confidence: 'medium'
    };
  }

  // Check HTTP statuses indicative of removed/expired pages
  if (statusCode === 404 || statusCode === 410) {
    return {
      status: 'expired_or_removed',
      message: `The job posting page was not found or has been permanently removed (HTTP ${statusCode}).`,
      confidence: 'high'
    };
  }

  if (statusCode >= 400) {
    return {
      status: 'unreachable',
      message: `Target server returned an error response (HTTP ${statusCode}).`,
      confidence: 'high'
    };
  }

  const textLower = body.toLowerCase();

  // 1. Detect explicit job expired or closed messages
  const expiredPhrases = [
    'job is no longer available',
    'this job is no longer available',
    'job posting has expired',
    'this job has expired',
    'posting has been removed',
    'position has been filled',
    'no longer accepting applications',
    'this job is closed',
    'job has been closed',
    'this posting has been closed',
    'the page you are looking for has been removed',
    'position is closed'
  ];

  for (const phrase of expiredPhrases) {
    if (textLower.includes(phrase)) {
      return {
        status: 'expired_or_removed',
        message: 'This job posting appears to be closed, expired, or no longer accepting applications.',
        confidence: 'high'
      };
    }
  }

  // 2. Check for Schema.org JobPosting structured data
  const hasJobPostingSchema =
    textLower.includes('"@type":"jobposting"') ||
    textLower.includes('"@type": "jobposting"') ||
    textLower.includes('itemtype="http://schema.org/jobposting"') ||
    textLower.includes('itemtype="https://schema.org/jobposting"');

  // 3. Keyword frequency detection
  const jobIndicators = [
    'responsibilities',
    'qualifications',
    'requirements',
    'apply now',
    'apply for this job',
    'submit application',
    'about the role',
    'what you will do',
    'what you\'ll do',
    'who you are',
    'employment type',
    'salary',
    'compensation',
    'benefits',
    'job description',
    'full-time',
    'part-time',
    'experience required',
    'skills required'
  ];

  const matchedKeywords = jobIndicators.filter((kw) => textLower.includes(kw));

  if (hasJobPostingSchema || matchedKeywords.length >= 3) {
    return {
      status: 'verified_job',
      message: 'Verified active job posting page.',
      confidence: 'high',
      matchedIndicators: matchedKeywords.slice(0, 5)
    };
  }

  if (matchedKeywords.length >= 1) {
    return {
      status: 'verified_job',
      message: 'Active page with job-related keywords detected.',
      confidence: 'medium',
      matchedIndicators: matchedKeywords
    };
  }

  // Page reachable, but not a job description (e.g. company homepage or random blog)
  return {
    status: 'unrelated_page',
    message: 'Website is reachable, but does not appear to be an active job posting page (missing job description or application criteria).',
    confidence: 'medium'
  };
};

/**
 * Master Verification Pipeline:
 * 1. Format validation
 * 2. SSRF check
 * 3. HTTP reachability
 * 4. Content analysis
 */
const verifyJobUrl = async (urlString) => {
  if (!urlString || typeof urlString !== 'string' || !urlString.trim()) {
    return {
      valid: false,
      status: 'invalid_format',
      message: 'Job posting URL cannot be empty.'
    };
  }

  // 1. Format & Protocol
  const formatResult = validateUrlFormat(urlString);
  if (!formatResult.valid) {
    return {
      valid: false,
      status: 'invalid_format',
      message: formatResult.error
    };
  }

  const normalizedUrl = formatResult.normalizedUrl;

  // 2. SSRF & DNS Check
  const ssrfResult = await checkSSRF(formatResult.parsedUrl);
  if (!ssrfResult.safe) {
    return {
      valid: false,
      status: 'blocked_ssrf',
      message: ssrfResult.error,
      normalizedUrl
    };
  }

  // 3. Reachability Check
  const fetchResult = await fetchUrlSafely(normalizedUrl);
  if (!fetchResult.reachable) {
    return {
      valid: true,
      status: 'unreachable',
      message: `Website is unreachable: ${fetchResult.error}`,
      normalizedUrl
    };
  }

  // 4. Content Analysis
  const analysis = analyzeJobContent(fetchResult.body, fetchResult.statusCode);

  return {
    valid: true,
    status: analysis.status,
    message: analysis.message,
    httpStatus: fetchResult.statusCode,
    confidence: analysis.confidence,
    matchedIndicators: analysis.matchedIndicators || [],
    normalizedUrl
  };
};

module.exports = {
  isPrivateOrLoopbackIP,
  validateUrlFormat,
  checkSSRF,
  fetchUrlSafely,
  analyzeJobContent,
  verifyJobUrl
};

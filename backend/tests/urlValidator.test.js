const { isPrivateOrLoopbackIP, validateUrlFormat, checkSSRF, analyzeJobContent, verifyJobUrl } = require('../src/utils/urlValidator');

describe('Job Posting URL Validator & SSRF Protection', () => {
  describe('validateUrlFormat', () => {
    it('should reject random text and non-URL strings', () => {
      expect(validateUrlFormat('hello123').valid).toBe(false);
      expect(validateUrlFormat('random text').valid).toBe(false);
      expect(validateUrlFormat('www.google.com').valid).toBe(false); // Missing protocol
      expect(validateUrlFormat('').valid).toBe(false);
      expect(validateUrlFormat(null).valid).toBe(false);
    });

    it('should reject non-HTTP/HTTPS protocols', () => {
      expect(validateUrlFormat('ftp://example.com/job').valid).toBe(false);
      expect(validateUrlFormat('file:///C:/passwords.txt').valid).toBe(false);
      expect(validateUrlFormat('javascript:alert(1)').valid).toBe(false);
    });

    it('should reject URLs containing embedded credentials', () => {
      const res = validateUrlFormat('https://admin:secret123@example.com/careers');
      expect(res.valid).toBe(false);
      expect(res.error).toContain('embedded username or password');
    });

    it('should accept properly formatted HTTP and HTTPS URLs', () => {
      const res1 = validateUrlFormat('https://careers.google.com/jobs/results/12345');
      expect(res1.valid).toBe(true);
      expect(res1.parsedUrl.hostname).toBe('careers.google.com');

      const res2 = validateUrlFormat('http://jobs.example.com/apply?id=99');
      expect(res2.valid).toBe(true);
    });
  });

  describe('SSRF Protection (checkSSRF)', () => {
    it('should block localhost and internal domains', async () => {
      const parsed1 = new URL('http://localhost:5000/api/users');
      const res1 = await checkSSRF(parsed1);
      expect(res1.safe).toBe(false);

      const parsed2 = new URL('http://metadata.google.internal/computeMetadata/v1');
      const res2 = await checkSSRF(parsed2);
      expect(res2.safe).toBe(false);
    });

    it('should block private/loopback IP resolutions', async () => {
      const parsedLoopback = new URL('http://127.0.0.1:8080');
      const res1 = await checkSSRF(parsedLoopback);
      expect(res1.safe).toBe(false);

      const parsedLinkLocal = new URL('http://169.254.169.254/latest/meta-data');
      const res2 = await checkSSRF(parsedLinkLocal);
      expect(res2.safe).toBe(false);
    });

    it('should allow global unicast IPv6 addresses while blocking private/reserved IPv6', () => {
      // Public AWS CloudFront IPv6 (accenture.com) and other global unicast 2000::/3 addresses
      expect(isPrivateOrLoopbackIP('2600:9000:20db:1400:d:5159:5a00:93a1')).toBe(false);
      expect(isPrivateOrLoopbackIP('2001:4860:4860::8888')).toBe(false);
      expect(isPrivateOrLoopbackIP('2a00:1450:4001:80e::200e')).toBe(false);

      // Private / loopback / reserved IPv6
      expect(isPrivateOrLoopbackIP('::1')).toBe(true);
      expect(isPrivateOrLoopbackIP('0:0:0:0:0:0:0:1')).toBe(true);
      expect(isPrivateOrLoopbackIP('fc00::1')).toBe(true);
      expect(isPrivateOrLoopbackIP('fd12:3456:789a::1')).toBe(true);
      expect(isPrivateOrLoopbackIP('fe80::1')).toBe(true);
      expect(isPrivateOrLoopbackIP('ff02::1')).toBe(true);

      // IPv4-mapped private IPv6 vs public IPv4-mapped IPv6
      expect(isPrivateOrLoopbackIP('::ffff:127.0.0.1')).toBe(true);
      expect(isPrivateOrLoopbackIP('::ffff:10.0.0.1')).toBe(true);
      expect(isPrivateOrLoopbackIP('::ffff:172.16.0.1')).toBe(true);
      expect(isPrivateOrLoopbackIP('::ffff:192.168.1.1')).toBe(true);
      expect(isPrivateOrLoopbackIP('::ffff:8.8.8.8')).toBe(false);
    });
  });

  describe('Job Content Analysis (analyzeJobContent)', () => {
    it('should detect expired or removed job postings on 404/410 status', () => {
      const res404 = analyzeJobContent('', 404);
      expect(res404.status).toBe('expired_or_removed');

      const res410 = analyzeJobContent('', 410);
      expect(res410.status).toBe('expired_or_removed');
    });

    it('should detect explicit expiration phrases in page body', () => {
      const body = '<html><body><h1>This job posting has expired</h1><p>We are no longer accepting applications.</p></body></html>';
      const res = analyzeJobContent(body, 200);
      expect(res.status).toBe('expired_or_removed');
      expect(res.message).toContain('closed, expired');
    });

    it('should recognize active job posting pages with standard keywords or Schema.org', () => {
      const body = `
        <html>
          <head><title>Senior Engineer Careers</title></head>
          <body>
            <h1>Senior Full Stack Engineer</h1>
            <p>Responsibilities: Design, develop and deploy microservices.</p>
            <p>Qualifications: 5+ years of experience in JavaScript and Node.js.</p>
            <p>Salary: $150,000 - $180,000. Full-time employment type.</p>
            <button>Apply Now</button>
          </body>
        </html>
      `;
      const res = analyzeJobContent(body, 200);
      expect(res.status).toBe('verified_job');
      expect(res.matchedIndicators.length).toBeGreaterThanOrEqual(3);
    });

    it('should flag unrelated websites that lack job criteria', () => {
      const body = '<html><body><h1>Welcome to My Gardening Blog</h1><p>Here are pictures of tomatoes.</p></body></html>';
      const res = analyzeJobContent(body, 200);
      expect(res.status).toBe('unrelated_page');
    });
  });
});

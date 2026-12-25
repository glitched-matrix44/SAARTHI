const fs = require('fs');
const path = require('path');
const pdfParse = require('pdf-parse');
const mammoth = require('mammoth');
const logger = require('../utils/logger');

const TECH_SKILLS_TAXONOMY = [
  // Languages
  'JavaScript', 'TypeScript', 'Python', 'Java', 'C++', 'C#', 'Go', 'Golang', 'Rust', 'Ruby',
  'PHP', 'Swift', 'Kotlin', 'Scala', 'R', 'MATLAB', 'Perl', 'Shell', 'Bash', 'PowerShell',
  'SQL', 'PL/SQL', 'Dart', 'Elixir', 'Clojure', 'Haskell', 'HTML', 'HTML5', 'CSS', 'CSS3',
  // Frontend
  'React', 'React.js', 'Redux', 'Next.js', 'Vue', 'Vue.js', 'Nuxt.js', 'Angular', 'Svelte',
  'Tailwind CSS', 'Bootstrap', 'Sass', 'SCSS', 'Material UI', 'Chakra UI', 'jQuery',
  'Webpack', 'Vite', 'Storybook', 'D3.js', 'Recharts', 'Three.js', 'React Native', 'Flutter',
  // Backend & APIs
  'Node.js', 'Express', 'Express.js', 'NestJS', 'Fastify', 'Django', 'Flask', 'FastAPI',
  'Spring Boot', 'Spring', 'Hibernate', 'ASP.NET', '.NET', 'Laravel', 'Ruby on Rails',
  'REST API', 'REST APIs', 'RESTful APIs', 'GraphQL', 'gRPC', 'WebSockets', 'Microservices',
  'Serverless', 'Socket.io', 'OAuth', 'JWT',
  // Databases & Caching
  'MongoDB', 'Mongoose', 'PostgreSQL', 'Postgres', 'MySQL', 'MariaDB', 'SQLite', 'Oracle',
  'SQL Server', 'Redis', 'Elasticsearch', 'Cassandra', 'DynamoDB', 'Firebase', 'Firestore',
  'Supabase', 'Neo4j', 'Prisma', 'Sequelize', 'TypeORM', 'SQLAlchemy',
  // Cloud & DevOps
  'AWS', 'Amazon Web Services', 'EC2', 'S3', 'Lambda', 'RDS', 'CloudFront', 'IAM',
  'Azure', 'GCP', 'Google Cloud', 'Docker', 'Kubernetes', 'K8s', 'Helm', 'Terraform',
  'Ansible', 'Jenkins', 'GitHub Actions', 'GitLab CI', 'CircleCI', 'CI/CD', 'Nginx',
  'Apache', 'Linux', 'Unix', 'Prometheus', 'Grafana', 'Datadog', 'Sentry', 'ELK Stack',
  'Vercel', 'Netlify', 'Render', 'Heroku', 'Railway', 'Cloudflare',
  // Data Science, AI & ML
  'Machine Learning', 'Deep Learning', 'NLP', 'Natural Language Processing', 'Computer Vision',
  'TensorFlow', 'PyTorch', 'Keras', 'Scikit-learn', 'Pandas', 'NumPy', 'SciPy', 'Matplotlib',
  'Seaborn', 'OpenCV', 'Hugging Face', 'Transformers', 'LangChain', 'OpenAI', 'LLM', 'LLMs',
  'RAG', 'XGBoost', 'LightGBM', 'Spark', 'PySpark', 'Hadoop', 'Airflow', 'Kafka', 'RabbitMQ',
  'dbt', 'Snowflake', 'BigQuery', 'Databricks', 'Tableau', 'Power BI', 'Looker', 'Excel',
  'ETL', 'Data Analysis', 'Data Visualization', 'Statistics', 'A/B Testing',
  // Testing & Tools
  'Git', 'GitHub', 'GitLab', 'Bitbucket', 'Jira', 'Confluence', 'Figma', 'Adobe XD',
  'Postman', 'Swagger', 'Jest', 'Mocha', 'Chai', 'Pytest', 'JUnit', 'Selenium', 'Cypress',
  'Playwright', 'Testing Library', 'TDD', 'BDD', 'SonarQube',
  // Mobile / Other / Business
  'Android', 'iOS', 'Xcode', 'Salesforce', 'SAP', 'ServiceNow', 'Shopify', 'WordPress',
  'Stripe', 'Cloudinary', 'Blockchain', 'Solidity', 'Web3', 'Cybersecurity', 'SIEM',
  'Penetration Testing', 'SEO', 'Google Analytics', 'CRM', 'ERP', 'AutoCAD', 'SolidWorks',
  'MATLAB', 'System Design', 'DSA', 'Data Structures', 'Algorithms', 'OOP', 'MVC'
];

const SOFT_SKILLS_TAXONOMY = [
  'Communication', 'Leadership', 'Problem Solving', 'Problem-Solving', 'Teamwork',
  'Collaboration', 'Critical Thinking', 'Time Management', 'Adaptability', 'Creativity',
  'Analytical Thinking', 'Decision Making', 'Conflict Resolution', 'Mentoring', 'Coaching',
  'Negotiation', 'Presentation', 'Public Speaking', 'Stakeholder Management',
  'Project Management', 'Product Management', 'Agile', 'Scrum', 'Kanban',
  'Cross-functional', 'Attention to Detail', 'Self-motivated', 'Ownership', 'Empathy'
];

const SECTION_PATTERNS = {
  summary: /^(professional\s+)?(summary|profile|objective|about(\s+me)?|career\s+objective)\b/i,
  experience: /^(work\s+|professional\s+|relevant\s+)?(experience|employment(\s+history)?|work\s+history|internships?)\b/i,
  education: /^(education|academic(\s+background|\s+qualifications)?|qualifications)\b/i,
  skills: /^(technical\s+|core\s+|key\s+)?(skills|competencies|technologies|tech\s+stack|tools(\s*&\s*technologies)?)\b/i,
  projects: /^(academic\s+|personal\s+|key\s+|selected\s+|technical\s+)?projects\b/i,
  certifications: /^(certifications?|certificates?|courses?|online\s+courses?|licenses?(\s*&\s*certifications?)?|training(\s*&\s*certifications?)?|professional\s+development)\b/i,
  // Explicit stop headings so Certifications never bleeds into subsequent sections
  other: /^(awards?|honors?|achievements?|accomplishments?|scholarships?|recognition|honors?\s*&\s*awards?|extra[\s-]?curricular(\s+activities)?|co[\s-]?curricular(\s+activities)?|activities|positions?\s+of\s+responsibility|leadership(\s+roles?)?|volunteer(ing|\s+experience)?|community(\s+involvement)?|clubs?(\s*&\s*societies)?|hackathons?|competitions?|publications?|research(\s+papers?|\s+work)?|patents?|conferences?|talks?|languages?(\s+known)?|spoken\s+languages?|interests?|hobbies|hobbies\s*&\s*interests?|personal\s+(details?|information|profile)|declaration|references?|additional\s+information|strengths?|misc(ellaneous)?)\b/i
};

const KNOWN_ISSUERS = [
  'Coursera', 'NPTEL', 'SWAYAM', 'AWS', 'Amazon', 'Microsoft', 'Azure', 'Google',
  'Udemy', 'edX', 'LinkedIn Learning', 'IBM', 'Meta', 'Oracle', 'Cisco', 'Red Hat',
  'HackerRank', 'LeetCode', 'freeCodeCamp', 'Udacity', 'Pluralsight', 'DataCamp',
  'Kaggle', 'Stanford', 'MIT', 'Harvard', 'IIT', 'IIIT', 'NIT', 'Infosys', 'TCS',
  'Salesforce', 'CompTIA', 'Linux Foundation', 'DeepLearning.AI', 'NVIDIA', 'Databricks',
  'Snowflake', 'MongoDB University', 'Postman', 'Forage', 'Simplilearn', 'Great Learning'
];

const SKILL_CATEGORIES = {
  languages: ['javascript', 'typescript', 'python', 'java', 'c++', 'c#', 'go', 'golang', 'rust', 'ruby', 'php', 'swift', 'kotlin', 'scala', 'r', 'sql', 'bash', 'shell', 'html', 'html5', 'css', 'css3', 'dart'],
  frameworks: ['react', 'react.js', 'next.js', 'vue', 'vue.js', 'angular', 'svelte', 'redux', 'tailwind css', 'bootstrap', 'node.js', 'express', 'express.js', 'nestjs', 'django', 'flask', 'fastapi', 'spring boot', 'spring', '.net', 'react native', 'flutter', 'pytorch', 'tensorflow', 'scikit-learn', 'langchain'],
  databases: ['mongodb', 'mongoose', 'postgresql', 'postgres', 'mysql', 'mariadb', 'sqlite', 'oracle', 'sql server', 'redis', 'elasticsearch', 'dynamodb', 'firebase', 'supabase', 'cassandra', 'neo4j', 'snowflake', 'bigquery'],
  cloudTools: ['aws', 'azure', 'gcp', 'google cloud', 'docker', 'kubernetes', 'k8s', 'terraform', 'ansible', 'jenkins', 'github actions', 'ci/cd', 'git', 'github', 'gitlab', 'linux', 'nginx', 'grafana', 'prometheus', 'jira', 'postman', 'figma', 'airflow', 'kafka', 'spark']
};

const WEAK_VERBS = [
  'helped', 'assisted', 'worked on', 'handled', 'responsible for',
  'participated in', 'tasked with', 'involved in', 'was responsible',
  'did', 'dealt with', 'tried to', 'supported'
];

const STRONG_VERBS = [
  'architected', 'built', 'created', 'delivered', 'designed', 'developed',
  'drove', 'engineered', 'established', 'executed', 'implemented', 'improved',
  'increased', 'launched', 'led', 'migrated', 'optimized', 'orchestrated',
  'reduced', 'refactored', 'resolved', 'scaled', 'shipped', 'spearheaded',
  'streamlined', 'automated', 'analyzed', 'deployed', 'integrated', 'accelerated',
  'achieved', 'authored', 'configured', 'coordinated', 'cut', 'decreased',
  'enhanced', 'generated', 'introduced', 'managed', 'mentored', 'published',
  'saved', 'simplified', 'tested', 'transformed', 'upgraded', 'validated'
];

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const matchTerm = (text, term) => {
  const escaped = escapeRegex(term);
  // Use custom boundary so terms ending/starting with +, #, . (C++, C#, .NET) still match accurately
  const prefix = /^[a-zA-Z0-9]/.test(term) ? '(?<![a-zA-Z0-9])' : '';
  const suffix = /[a-zA-Z0-9]$/.test(term) ? '(?![a-zA-Z0-9])' : '(?![a-zA-Z0-9+#])';
  const regex = new RegExp(`${prefix}${escaped}${suffix}`, 'i');
  return regex.test(text);
};

/**
 * Extract raw plain text from an uploaded PDF, DOCX, TXT, or legacy DOC file.
 */
async function extractTextFromFile(filePath, mimeType = '', originalName = '') {
  if (!filePath || !fs.existsSync(filePath)) {
    throw new Error('Uploaded file could not be found on the server.');
  }

  const ext = path.extname(originalName || filePath).toLowerCase();
  const buffer = fs.readFileSync(filePath);

  if (!buffer || buffer.length === 0) {
    throw new Error('Uploaded file is empty.');
  }

  let extractedText = '';

  if (ext === '.pdf' || mimeType === 'application/pdf') {
    const result = await pdfParse(buffer);
    extractedText = (result && result.text) ? result.text : '';
  } else if (
    ext === '.docx' ||
    mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ) {
    const result = await mammoth.extractRawText({ buffer });
    extractedText = (result && result.value) ? result.value : '';
  } else if (ext === '.txt' || mimeType === 'text/plain') {
    extractedText = buffer.toString('utf8');
  } else if (ext === '.doc' || mimeType === 'application/msword') {
    // Best-effort text extraction for legacy .doc files
    const raw = buffer.toString('latin1');
    const chunks = raw.match(/[\x20-\x7E\r\n\t]{5,}/g) || [];
    extractedText = chunks.join(' ');
  } else {
    throw new Error(`Unsupported resume file type "${ext || mimeType}". Please upload a PDF, DOCX, or TXT file.`);
  }

  const cleaned = extractedText
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/\u0000/g, '')
    .trim();

  if (cleaned.length < 20) {
    throw new Error(
      'Could not extract readable text from this file. If it is a scanned image-only PDF, please upload a text-based PDF, DOCX, or TXT resume.'
    );
  }

  return cleaned;
}

/**
 * Split raw resume text into labeled sections using common heading patterns.
 */
function splitIntoSections(lines) {
  const sections = {
    header: [],
    summary: [],
    experience: [],
    education: [],
    skills: [],
    projects: [],
    certifications: [],
    other: []
  };

  let current = 'header';

  for (const line of lines) {
    const trimmed = line.replace(/[:\-–—_]+$/, '').trim();
    const isShortHeading = trimmed.length > 0 && trimmed.length <= 50;

    if (isShortHeading) {
      let matchedSection = null;
      for (const [sectionName, pattern] of Object.entries(SECTION_PATTERNS)) {
        if (pattern.test(trimmed)) {
          matchedSection = sectionName;
          break;
        }
      }
      if (matchedSection) {
        current = matchedSection;
        continue;
      }

      // Guard: inside Certifications, any standalone ALL-CAPS heading (no issuer/date/URL)
      // terminates the Certifications section immediately to prevent bleed-over.
      if (
        current === 'certifications' &&
        trimmed.split(/\s+/).length <= 5 &&
        trimmed === trimmed.toUpperCase() &&
        /[A-Z]{3,}/.test(trimmed) &&
        !KNOWN_ISSUERS.some((iss) => matchTerm(trimmed, iss)) &&
        !/\d{4}/.test(trimmed)
      ) {
        current = 'other';
        continue;
      }
    }

    sections[current].push(line);
  }

  return sections;
}

const BULLET_MARKER_RE = /^(?:[\u2022\u2023\u25E6\u2043\u2219\u25AA\u25AB\u25CF\u25CB•●◦▪▫▸►‣⁃\-*+]|\d{1,2}[.)])\s+/;
const DATE_RANGE_RE = /\b((?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s*\d{4}|(?:0?[1-9]|1[0-2])\/\d{4}|(?:19|20)\d{2})\s*[-–—to]+\s*(present|current|expected|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s*\d{4}|(?:0?[1-9]|1[0-2])\/\d{4}|(?:19|20)\d{2})\b/i;
const CONTACT_LINE_RE = /(@[\w.-]+\.\w+|linkedin\.com|github\.com|https?:\/\/|www\.|\+?\d{1,3}[-.\s]?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4})/i;
const DEGREE_LINE_RE = /\b(bachelor|master|b\.?tech|m\.?tech|b\.?s\.?|m\.?s\.?|b\.?e\.?|m\.?e\.?|b\.?sc|m\.?sc|bca|mca|mba|ph\.?d|diploma|cgpa|gpa|university|college|institute)\b/i;
const JOB_TITLE_ONLY_RE = /^(senior|junior|lead|staff|principal|associate|intern|software|backend|frontend|full[\s-]?stack|data|ml|ai|devops|cloud|product|project|systems?|web|mobile|qa|test|research|engineering)\b/i;

/**
 * Determine whether a raw line is metadata (company, title, date, location, contact, degree, heading)
 * rather than part of an accomplishment bullet.
 */
function isMetadataLine(line) {
  const trimmed = line.trim();
  if (!trimmed) return true;
  if (CONTACT_LINE_RE.test(trimmed)) return true;
  if (DATE_RANGE_RE.test(trimmed)) return true;
  // Pipe-separated header like "Software Engineer | Google | Remote"
  if (trimmed.includes('|') && trimmed.split(/\s+/).length <= 16) return true;
  // Short all-caps section header
  if (trimmed.length <= 40 && trimmed === trimmed.toUpperCase() && /[A-Z]/.test(trimmed)) return true;
  // Degree / school line without bullet marker
  if (DEGREE_LINE_RE.test(trimmed) && !BULLET_MARKER_RE.test(trimmed) && trimmed.split(/\s+/).length <= 16) return true;
  // Company/location pattern like "Acme Corp — Bengaluru, India" or "Infosys, Hyderabad"
  if (/^[A-Z][A-Za-z0-9&.,'() ]{1,45}\s*[–—\-|,]\s*[A-Z][A-Za-z\s,]{1,35}$/.test(trimmed)) return true;
  // Short job title line without bullet marker or sentence-ending punctuation
  if (
    !BULLET_MARKER_RE.test(trimmed) &&
    !/[.!?]$/.test(trimmed) &&
    trimmed.split(/\s+/).length <= 6 &&
    JOB_TITLE_ONLY_RE.test(trimmed)
  ) {
    return true;
  }
  return false;
}

/**
 * Reconstruct wrapped PDF lines and extract ONLY genuine bullet points from section lines.
 * Explicitly filters out company names, job titles, dates, locations, degree lines, contact info,
 * section headers, and fragments shorter than 4 words without a bullet symbol.
 */
function extractBullets(lines) {
  const reconstructed = [];
  let current = null;
  let currentHasMarker = false;

  const flush = () => {
    if (!current) return;
    const cleaned = current.replace(/\s+/g, ' ').trim();
    const wordCount = cleaned.split(/\s+/).filter(Boolean).length;
    // Filter out short non-bullet fragments and metadata lines
    if (cleaned.length >= 12 && (currentHasMarker ? wordCount >= 3 : wordCount >= 4)) {
      if (!CONTACT_LINE_RE.test(cleaned) && !DATE_RANGE_RE.test(cleaned) && !(wordCount <= 8 && DEGREE_LINE_RE.test(cleaned))) {
        reconstructed.push({ text: cleaned, hasMarker: currentHasMarker });
      }
    }
    current = null;
    currentHasMarker = false;
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      flush();
      continue;
    }

    if (BULLET_MARKER_RE.test(line)) {
      flush();
      current = line.replace(BULLET_MARKER_RE, '').trim();
      currentHasMarker = true;
      continue;
    }

    // Check if this line is a header / company / title / date / location / degree line
    if (isMetadataLine(line)) {
      flush();
      continue;
    }

    // Check if this line is a soft-wrapped continuation of the open bullet
    const endsSentence = /[.!?]$/.test(current || '');
    const startsLower = /^[a-z(,;:]/.test(line);
    const prevEndsConnector = /\b(and|or|to|of|in|for|with|using|via|by|the|a|an|on|at|into|from|across|through|that|which|as|,|-)$/i.test(current || '');

    if (current && currentHasMarker && !endsSentence && (startsLower || prevEndsConnector || current.length < 180)) {
      current = `${current} ${line}`;
      continue;
    }

    flush();
  }

  flush();

  // Prefer strictly marker-prefixed bullets; deduplicate case-insensitively
  const seen = new Set();
  const results = [];
  for (const item of reconstructed) {
    const key = item.text.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    results.push(item.text);
  }
  return results;
}

/**
 * Generate a concise, bullet-specific rewrite for a weak Experience/Project bullet.
 * No boilerplate suffixes, no placeholder templates, and no invented numbers.
 */
function rewriteBulletContextually(bullet, weakPhrase, techSkills = []) {
  const cleaned = bullet
    .replace(BULLET_MARKER_RE, '')
    .replace(/\s+/g, ' ')
    .replace(/\.+$/, '')
    .trim();
  const lower = cleaned.toLowerCase();

  let body = cleaned;
  if (weakPhrase) {
    const leadingRe = new RegExp(`^${escapeRegex(weakPhrase)}\\s+(?:in|with|on|for|to)?\\s*`, 'i');
    if (leadingRe.test(body)) {
      body = body.replace(leadingRe, '').trim();
    } else {
      body = body.replace(new RegExp(`\\b${escapeRegex(weakPhrase)}\\b\\s*`, 'i'), '').trim();
    }
  }
  body = body.replace(/^(the|a|an)\s+/i, '').trim();

  // Context-specific strong opening verb tailored to the actual work described
  let verb = 'Delivered';
  if (/\b(test|qa|debug|bug|issue|defect|regression|error)\b/i.test(lower)) {
    verb = weakPhrase === 'helped' || weakPhrase === 'assisted'
      ? 'Executed testing and resolved defects in'
      : 'Resolved defects and verified stability across';
  } else if (/\b(api|endpoint|backend|server|service|microservice|database|sql|schema|query)\b/i.test(lower)) {
    verb = weakPhrase === 'helped' || weakPhrase === 'assisted'
      ? 'Co-engineered'
      : 'Architected and implemented';
  } else if (/\b(ui|ux|frontend|page|component|interface|css|layout|dashboard|responsive|web)\b/i.test(lower)) {
    verb = weakPhrase === 'helped' || weakPhrase === 'assisted'
      ? 'Contributed to developing'
      : 'Designed and implemented';
  } else if (/\b(ml|model|train|predict|nlp|llm|rag|embedding|neural|dataset|pipeline|etl|analytics|tableau|power bi)\b/i.test(lower)) {
    verb = weakPhrase === 'helped' || weakPhrase === 'assisted'
      ? 'Collaborated on training and evaluating'
      : 'Developed and evaluated';
  } else if (/\b(deploy|docker|kubernetes|ci\/cd|cloud|aws|azure|gcp|infra|monitor|automate)\b/i.test(lower)) {
    verb = 'Automated and deployed';
  } else if (/\b(manage|lead|coordinate|organize|schedule|mentor|train|onboard|review|document)\b/i.test(lower)) {
    verb = 'Coordinated and executed';
  } else if (weakPhrase === 'responsible for') {
    verb = 'Owned';
  } else if (weakPhrase === 'handled') {
    verb = 'Managed';
  } else if (weakPhrase === 'participated in' || weakPhrase === 'involved in') {
    verb = 'Contributed to';
  }

  if (body && /^[A-Z][a-z]/.test(body) && !techSkills.some((s) => body.startsWith(s))) {
    body = body.charAt(0).toLowerCase() + body.slice(1);
  }

  // Only surface tools explicitly named in this bullet or strongly matching its domain
  const matchedTools = techSkills.filter((s) => matchTerm(cleaned, s));
  let suffix = '';
  if (matchedTools.length === 0) {
    if (/\b(ui|frontend|page|component|css)\b/i.test(lower)) {
      const feTool = techSkills.find((s) => /^(react|vue|angular|next\.js|typescript|javascript|tailwind css|css|html)$/i.test(s));
      if (feTool) suffix = ` using ${feTool}`;
    } else if (/\b(ml|model|train|nlp|llm|neural)\b/i.test(lower)) {
      const mlTool = techSkills.find((s) => /^(pytorch|tensorflow|scikit-learn|python|pandas|numpy)$/i.test(s));
      if (mlTool) suffix = ` with ${mlTool}`;
    } else if (/\b(api|backend|server|database|query)\b/i.test(lower)) {
      const beTool = techSkills.find((s) => /^(node\.js|express|fastapi|django|flask|spring boot|sql|postgresql|mongodb|python|java)$/i.test(s));
      if (beTool) suffix = ` using ${beTool}`;
    }
  }

  return `${verb} ${body}${suffix}.`.replace(/\s+\./g, '.').trim();
}

/**
 * Audit entries in the Certifications / Courses section for recruiter-verifiable metadata.
 * Never treats certificates as work-experience bullets.
 */
function auditCertifications(certLines = []) {
  const results = [];
  const seen = new Set();
  const certDateRe = /\b((?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s*\d{4}|(?:0?[1-9]|1[0-2])\/\d{4}|(?:19|20)\d{2})\b/i;
  const certScoreRe = /\b(\d{1,3}(?:\.\d+)?%\s*(?:score|marks|percentile)?|score\s*[:\-]?\s*\d{1,3}(?:\.\d+)?(?:\s*\/\s*\d{2,3})?|grade\s*[:\-]?\s*[A-F][+-]?|cgpa\s*[:\-]?\s*\d(?:\.\d+)?|top\s+\d+%|elite(?:\s*\+\s*(?:gold|silver))?|distinction|honors?|merit|gold\s+medal|silver\s+medal)\b/i;
  const certLinkRe = /(https?:\/\/\S+|www\.\S+|credential\s*(?:id|#|no\.?)[:\s]*[\w\-]+|cert(?:ificate)?\s*(?:id|#|no\.?)[:\s]*[\w\-]+|verify[\w./\-]*)/i;

  for (const rawLine of certLines) {
    const cleaned = rawLine.replace(BULLET_MARKER_RE, '').replace(/\s+/g, ' ').trim();
    if (cleaned.length < 4 || cleaned.split(/\s+/).length > 28) continue;
    const norm = cleaned.toLowerCase();
    if (seen.has(norm)) continue;
    seen.add(norm);

    const foundIssuer = KNOWN_ISSUERS.find((iss) => matchTerm(cleaned, iss)) || '';
    const dateMatch = cleaned.match(certDateRe);
    const scoreMatch = cleaned.match(certScoreRe);
    const linkMatch = cleaned.match(certLinkRe);

    // Strip metadata tokens to get a clean display title
    const title = cleaned
      .replace(certLinkRe, '')
      .replace(/\s*[|–—\-]\s*$/, '')
      .trim()
      .slice(0, 100);

    const missing = [];
    if (!foundIssuer) missing.push('Issuing Organization / Platform');
    if (!dateMatch) missing.push('Completion Date');
    if (!scoreMatch) missing.push('Score / Grade');
    if (!linkMatch) missing.push('Verification Link / Credential ID');

    const suggestionParts = [];
    if (!foundIssuer) suggestionParts.push('issuing organization (e.g., Coursera, NPTEL, AWS, Microsoft)');
    if (!dateMatch) suggestionParts.push('completion date (Month & Year)');
    if (!scoreMatch) suggestionParts.push('score/grade or percentile');
    if (!linkMatch) suggestionParts.push('credential verification link or ID');

    const suggestion = suggestionParts.length > 0
      ? `Add ${suggestionParts.join(', ')} for "${title}".`
      : `"${title}" includes complete, verifiable credential details.`;

    results.push({
      title,
      hasIssuer: Boolean(foundIssuer),
      issuer: foundIssuer,
      hasDate: Boolean(dateMatch),
      date: dateMatch ? dateMatch[0] : '',
      hasScore: Boolean(scoreMatch),
      score: scoreMatch ? scoreMatch[0] : '',
      hasLink: Boolean(linkMatch),
      link: linkMatch ? linkMatch[0] : '',
      missing,
      suggestion
    });

    if (results.length >= 12) break;
  }

  return results;
}

/**
 * Parse extracted resume text into structured sections with ZERO fake defaults.
 */
function parseResumeText(rawText) {
  const text = (rawText || '').trim();
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  const sections = splitIntoSections(lines);

  // 1. Contact Info
  const emailMatch = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const phoneMatch = text.match(/(\+?\d{1,3}[-.\s]?)?(\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}|\d{5}[-.\s]?\d{5})/);
  const linkedinMatch = text.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[\w-]+/i);
  const githubMatch = text.match(/(?:https?:\/\/)?(?:www\.)?github\.com\/[\w-]+/i);

  const nameCandidate = lines.slice(0, 5).find((line) => {
    if (line.length < 2 || line.length > 50) return false;
    if (/@|http|linkedin|github|\d{4}/i.test(line)) return false;
    if (/^(resume|curriculum vitae|cv)$/i.test(line)) return false;
    return true;
  }) || '';

  const contact = {
    name: nameCandidate,
    email: emailMatch ? emailMatch[0] : '',
    phone: phoneMatch ? phoneMatch[0].trim() : '',
    location: (() => {
      const headerText = sections.header.join(' ');
      const locMatch = headerText.match(/\b([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?),\s*([A-Z]{2}|[A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)\b/);
      return locMatch ? locMatch[0] : '';
    })(),
    linkedin: linkedinMatch ? linkedinMatch[0] : '',
    github: githubMatch ? githubMatch[0] : ''
  };

  // 2. Skills (taxonomy scan across full text + canonical deduplication)
  const techSeen = new Set();
  const technicalSkills = [];
  for (const skill of TECH_SKILLS_TAXONOMY) {
    const key = skill.toLowerCase();
    // Normalize aliases
    const canonicalKey =
      key === 'react.js' ? 'react' :
      key === 'vue.js' ? 'vue' :
      key === 'express.js' ? 'express' :
      key === 'postgres' ? 'postgresql' :
      key === 'golang' ? 'go' :
      key === 'k8s' ? 'kubernetes' :
      key === 'rest api' || key === 'restful apis' ? 'rest apis' :
      key === 'html5' ? 'html' :
      key === 'css3' ? 'css' :
      key === 'llms' ? 'llm' :
      key;

    if (techSeen.has(canonicalKey)) continue;
    if (matchTerm(text, skill)) {
      techSeen.add(canonicalKey);
      technicalSkills.push(skill);
    }
  }

  // Also capture explicit comma/pipe-delimited items from a dedicated Skills section
  if (sections.skills.length > 0) {
    for (const line of sections.skills) {
      // Strip category prefixes like "Languages:" or "Tools -"
      const afterColon = line.includes(':') ? line.split(':').slice(1).join(':') : line;
      const items = afterColon.split(/[,|•·;\/]+/).map((s) => s.trim());
      for (const item of items) {
        if (
          item.length >= 2 &&
          item.length <= 28 &&
          !/\b(and|with|years?|experience|proficient|familiar|skills|intermediate|advanced|beginner)\b/i.test(item) &&
          !techSeen.has(item.toLowerCase()) &&
          !SOFT_SKILLS_TAXONOMY.some((s) => s.toLowerCase() === item.toLowerCase()) &&
          technicalSkills.length < 40
        ) {
          // Only include reasonably clean token names (avoid full sentences)
          if (item.split(/\s+/).length <= 3) {
            techSeen.add(item.toLowerCase());
            technicalSkills.push(item);
          }
        }
      }
    }
  }

  const softSeen = new Set();
  const softSkills = [];
  for (const skill of SOFT_SKILLS_TAXONOMY) {
    const key = skill.toLowerCase().replace('-', ' ');
    if (softSeen.has(key)) continue;
    if (matchTerm(text, skill)) {
      softSeen.add(key);
      softSkills.push(skill);
    }
  }

  // 3. Education (only from real content)
  const education = [];
  const eduSource = sections.education.length > 0 ? sections.education : [];
  const eduKeywordRegex = /\b(university|college|institute|school|bachelor|master|b\.?tech|m\.?tech|b\.?s\.?|m\.?s\.?|b\.?e\.?|m\.?e\.?|b\.?sc|m\.?sc|bca|mca|mba|ph\.?d|diploma|degree)\b/i;
  const candidateEduLines = eduSource.length > 0
    ? eduSource
    : lines.filter((l) => eduKeywordRegex.test(l));

  for (const line of candidateEduLines) {
    if (education.length >= 4) break;
    if (eduKeywordRegex.test(line)) {
      const yearMatch = line.match(/\b(19|20)\d{2}\b/);
      const gpaMatch = line.match(/(?:gpa|cgpa)[:\s]*([0-9]\.[0-9]+(?:\s*\/\s*(?:4|10)(?:\.0)?)?)/i);
      education.push({
        institution: line.slice(0, 100),
        degree: /(bachelor|master|b\.?tech|m\.?tech|b\.?s\.?|m\.?s\.?|b\.?e\.?|b\.?sc|m\.?sc|bca|mca|mba|ph\.?d|diploma)/i.test(line)
          ? line.slice(0, 80)
          : '',
        year: yearMatch ? yearMatch[0] : '',
        gpa: gpaMatch ? gpaMatch[1] : ''
      });
    }
  }

  // 4. Experience (STRICTLY from sections.experience — never pull certs/courses/education bullets)
  const experience = [];
  if (sections.experience.length > 0) {
    const bullets = extractBullets(sections.experience);
    const expText = sections.experience.join(' ');
    const durationMatch = expText.match(DATE_RANGE_RE);
    const firstHeader = sections.experience.find((l) => !BULLET_MARKER_RE.test(l) && l.length <= 80) || '';

    experience.push({
      company: firstHeader.slice(0, 80),
      role: '',
      duration: durationMatch ? durationMatch[0] : '',
      description: bullets.slice(0, 25)
    });
  }

  // 5. Projects (STRICTLY from sections.projects — keep project bullets separate from certifications)
  const projects = [];
  if (sections.projects.length > 0) {
    const projBullets = extractBullets(sections.projects);
    const projText = sections.projects.join(' ');
    const projLinkMatch = projText.match(/(?:https?:\/\/)?(?:www\.)?github\.com\/[\w.\-/]+|https?:\/\/\S+/i);
    projects.push({
      name: sections.projects.find((l) => !BULLET_MARKER_RE.test(l) && l.length <= 80) || '',
      description: projBullets.join('\n'),
      bullets: projBullets.slice(0, 20),
      technologies: technicalSkills.filter((s) => matchTerm(projText, s)),
      link: projLinkMatch ? projLinkMatch[0] : ''
    });
  }

  // 6. Certifications & Courses (kept strictly separate from Experience/Projects)
  const certifications = sections.certifications || [];
  const skillsCategorized = sections.skills.some((l) => /^[A-Za-z &/]{3,28}:\s+\S/.test(l));

  const detectedSections = Object.entries(sections)
    .filter(([k, vals]) => k !== 'header' && vals.length > 0)
    .map(([k]) => k);

  return {
    contact,
    education,
    skills: {
      technical: technicalSkills,
      soft: softSkills
    },
    skillsCategorized,
    experience,
    projects,
    certifications,
    detectedSections,
    wordCount: text.split(/\s+/).filter(Boolean).length,
    rawText: text
  };
}

/**
 * Strictly score and audit a resume on a true 0–100 rubric.
 * - Weak Bullet Point Detection runs STRICTLY on Experience and Projects bullets.
 * - Certifications & Courses are audited separately for issuer, date, score/grade, and verification link.
 * - Zero inflated base floors, zero boilerplate rewrites, zero fake metrics.
 */
function analyzeResumeContent(parsedData = {}, rawText = '') {
  const text = (rawText || parsedData.rawText || '').trim();
  const words = text ? text.split(/\s+/).filter(Boolean) : [];
  const wordCount = words.length;

  const contact = parsedData.contact || {};
  const education = Array.isArray(parsedData.education) ? parsedData.education : [];
  const techSkills = Array.isArray(parsedData.skills?.technical) ? parsedData.skills.technical : [];
  const softSkills = Array.isArray(parsedData.skills?.soft) ? parsedData.skills.soft : [];
  const experience = Array.isArray(parsedData.experience) ? parsedData.experience : [];
  const projects = Array.isArray(parsedData.projects) ? parsedData.projects : [];
  const certifications = Array.isArray(parsedData.certifications) ? parsedData.certifications : [];
  const detectedSections = Array.isArray(parsedData.detectedSections) ? parsedData.detectedSections : [];
  const skillsCategorized = Boolean(parsedData.skillsCategorized);

  // 1. Missing sections report
  const missingSections = [];
  if (!contact.email) missingSections.push('Contact Email');
  if (!contact.phone) missingSections.push('Phone Number');
  if (!contact.linkedin) missingSections.push('LinkedIn Profile');
  if (!contact.github) missingSections.push('GitHub / Portfolio URL');
  if (education.length === 0) missingSections.push('Education');
  if (techSkills.length === 0 && softSkills.length === 0) missingSections.push('Skills');
  if (experience.length === 0 && projects.length === 0) missingSections.push('Experience / Projects');

  // 2. Contact Info Score (0 - 100%)
  // Full Name + Email (+20), Phone (+15), Location (+10), LinkedIn (+25), GitHub/Portfolio (+30)
  let contactScore = 0;
  if (contact.name && contact.email) contactScore += 20;
  else if (contact.email) contactScore += 12;
  if (contact.phone) contactScore += 15;
  if (contact.location) contactScore += 10;
  if (contact.linkedin) contactScore += 25;
  if (contact.github) contactScore += 30;
  contactScore = Math.min(100, contactScore);

  // 3. Education Score (0 - 100%)
  // Degree & Major (+25), Institution (+25), Graduation Year/Dates (+25), GPA/Percentage/Honors (+25)
  let educationScore = 0;
  if (education.length > 0) {
    if (education.some((e) => e.degree && e.degree.length > 3)) educationScore += 25;
    if (education.some((e) => e.institution && e.institution.length > 3)) educationScore += 25;
    if (education.some((e) => e.year)) educationScore += 25;
    if (education.some((e) => e.gpa)) educationScore += 25;
  }

  // 4. Skills Score (0 - 100%)
  // < 8 distinct technical skills caps strictly below 35%; uncategorized flat lists receive a penalty.
  const techCount = techSkills.length;
  const softCount = softSkills.length;
  const techLower = techSkills.map((s) => s.toLowerCase());
  const coveredCategories = Object.values(SKILL_CATEGORIES).filter((catList) =>
    catList.some((item) => techLower.includes(item))
  ).length;

  let skillsScore = 0;
  if (techCount === 0) {
    skillsScore = 0;
  } else if (techCount < 8) {
    skillsScore = Math.min(34, techCount * 4);
  } else {
    const depthScore = Math.min(50, Math.round((techCount / 18) * 50));
    const categoryDiversity = Math.min(25, coveredCategories * 6 + (coveredCategories === 4 ? 1 : 0));
    const categorizationBonus = skillsCategorized ? 18 : 0;
    const softBonus = Math.min(7, softCount * 2);
    skillsScore = depthScore + categoryDiversity + categorizationBonus + softBonus;
    if (!skillsCategorized) {
      skillsScore = Math.max(0, skillsScore - 10);
    }
    skillsScore = Math.min(100, skillsScore);
  }

  // 5. Experience & Projects Bullets ONLY (never certifications, courses, education, or headers)
  const expBullets = experience.flatMap((exp) => (Array.isArray(exp.description) ? exp.description : []));
  const projBullets = projects.flatMap((proj) =>
    Array.isArray(proj.bullets) && proj.bullets.length > 0
      ? proj.bullets
      : proj.description
        ? proj.description.split('\n').map((s) => s.trim()).filter(Boolean)
        : []
  );
  const allWorkBullets = [...expBullets, ...projBullets].filter(
    (b) => b && b.split(/\s+/).filter(Boolean).length >= 4 && !isMetadataLine(b)
  );

  const quantifiedBullets = allWorkBullets.filter((b) =>
    /\b\d+(?:\.\d+)?%|\$\d+|\b\d+\s*(?:x|\+|users|clients|requests|req\/s|rps|ms|sec|seconds|minutes|hours|days|weeks|months|team|engineers|projects|features|customers|million|gb|tb|mb|k\b|records|rows|endpoints|models|tests|downloads)/i.test(b)
  );
  const strongVerbBullets = allWorkBullets.filter((b) => {
    const firstWord = (b.split(/\s+/)[0] || '').toLowerCase().replace(/[^a-z]/g, '');
    return STRONG_VERBS.includes(firstWord);
  });

  const weakBulletPoints = [];
  const seenWeak = new Set();
  for (const bullet of allWorkBullets) {
    if (weakBulletPoints.length >= 6) break;
    const norm = bullet.toLowerCase().trim();
    if (seenWeak.has(norm)) continue;

    const lower = bullet.toLowerCase();
    const foundWeak = WEAK_VERBS.find(
      (wv) => lower.startsWith(`${wv} `) || lower.includes(` ${wv} `)
    );
    const hasMetric = /\d/.test(bullet);
    const firstWord = (bullet.split(/\s+/)[0] || '').toLowerCase().replace(/[^a-z]/g, '');
    const startsStrong = STRONG_VERBS.includes(firstWord);

    if (foundWeak) {
      seenWeak.add(norm);
      weakBulletPoints.push({
        original: bullet,
        critique: `Uses passive phrasing "${foundWeak}". Lead with clear ownership and a specific action verb.`,
        suggestion: rewriteBulletContextually(bullet, foundWeak, techSkills)
      });
    } else if (!startsStrong && !hasMetric && bullet.split(/\s+/).filter(Boolean).length <= 8) {
      seenWeak.add(norm);
      weakBulletPoints.push({
        original: bullet,
        critique: 'Bullet lacks a strong action verb and measurable outcome.',
        suggestion: rewriteBulletContextually(bullet, null, techSkills)
      });
    }
  }

  // 6. Experience & Projects Score (0 - 100%)
  let experienceScore = 0;
  const hasAnyWork = allWorkBullets.length > 0;
  const hasDates = experience.some((e) => e.duration);
  const hasProjectLink = projects.some((p) => p.link);
  const hasRoleOrProjectHeader = experience.length > 0 || projects.length > 0;

  if (hasAnyWork) {
    const volumePoints = Math.min(25, allWorkBullets.length * 4);
    const strongPoints = Math.round((strongVerbBullets.length / allWorkBullets.length) * 25);
    const metricPoints = Math.round((quantifiedBullets.length / allWorkBullets.length) * 30);
    const datePoints = hasDates ? 10 : 0;
    const linkPoints = hasProjectLink ? 10 : 0;
    const passivePenalty = Math.min(25, weakBulletPoints.length * 6);
    experienceScore = Math.max(
      0,
      Math.min(100, volumePoints + strongPoints + metricPoints + datePoints + linkPoints - passivePenalty)
    );
  } else if (hasRoleOrProjectHeader) {
    // Entry header exists without any substantive bullets
    experienceScore = 10;
  }

  // 7. Formatting & ATS Structure Score (0 - 100%)
  let formattingScore = 0;
  if (wordCount > 0) {
    const stdHeaders = ['experience', 'projects', 'education', 'skills'].filter((s) =>
      detectedSections.includes(s)
    ).length;
    formattingScore += stdHeaders * 10; // max 40

    if (wordCount >= 250 && wordCount <= 1100) formattingScore += 30;
    else if (wordCount >= 150 && wordCount < 250) formattingScore += 15;
    else if (wordCount > 1100 && wordCount <= 1400) formattingScore += 15;
    else formattingScore += 5;

    const wallOfTextBullets = allWorkBullets.filter((b) => b.length > 280).length;
    formattingScore += Math.max(0, 20 - wallOfTextBullets * 6);

    const hasDateSignal = DATE_RANGE_RE.test(text);
    const hasTableArtifact = /\|\s*\|\s*\|/.test(text);
    if (hasDateSignal && !hasTableArtifact) formattingScore += 10;
    else if (hasTableArtifact) formattingScore = Math.max(0, formattingScore - 10);

    formattingScore = Math.max(0, Math.min(100, formattingScore));
  }

  // 8. Overall Resume Quality Score (weighted composite + hard cap when Experience < 25%)
  let overallScore = wordCount === 0
    ? 0
    : Math.round(
        experienceScore * 0.35 +
        skillsScore * 0.25 +
        formattingScore * 0.15 +
        educationScore * 0.15 +
        contactScore * 0.10
      );

  if (experienceScore < 25) {
    overallScore = Math.min(overallScore, 40);
  }

  // 9. Strict ATS Readiness Score (0 - 100%)
  const sectionCovRatio = Math.min(
    1,
    ['experience', 'projects', 'education', 'skills'].filter((s) =>
      detectedSections.includes(s)
    ).length / 4
  );
  const linkAndDateParsability =
    (contact.email ? 0.25 : 0) +
    (contact.phone ? 0.2 : 0) +
    (contact.linkedin ? 0.2 : 0) +
    (contact.github ? 0.15 : 0) +
    (DATE_RANGE_RE.test(text) ? 0.2 : 0);

  const atsScore = wordCount === 0
    ? 0
    : Math.round(
        sectionCovRatio * 30 +
        (skillsScore / 100) * 25 +
        linkAndDateParsability * 25 +
        (formattingScore / 100) * 20
      );

  // 10. Dedicated Certifications & Courses Audit
  const certificationsAudit = auditCertifications(certifications);

  // 11. Tailored Recommendations
  const recommendations = [];
  if (!contact.linkedin) {
    recommendations.push('Add a clickable LinkedIn profile URL to your contact header (+25% Contact Info weight).');
  }
  if (!contact.github) {
    recommendations.push('Add a clickable GitHub or portfolio URL so technical recruiters can verify your work (+30% Contact Info weight).');
  }
  if (!contact.email || !contact.phone) {
    recommendations.push('Include both a professional email address and phone number in your header.');
  }
  if (techCount < 8) {
    recommendations.push(`Only ${techCount} technical skill(s) detected (scored below 35%). Expand your categorized Skills section with Languages, Frameworks, Databases, and Cloud/Tools.`);
  } else if (!skillsCategorized) {
    recommendations.push('Group your skills into labeled categories (e.g., Languages:, Frameworks:, Databases:, Tools:) to improve ATS readability and score.');
  }
  if (allWorkBullets.length === 0) {
    recommendations.push('Add concrete internships, work experience, or technical projects with action-driven, quantified bullet points.');
  } else if (quantifiedBullets.length === 0) {
    recommendations.push('None of your Experience/Project bullets contain measurable metrics. Quantify outcomes with numbers, percentages, latency, or user scale.');
  } else if (quantifiedBullets.length < Math.ceil(allWorkBullets.length / 2)) {
    recommendations.push(`Only ${quantifiedBullets.length} of ${allWorkBullets.length} Experience/Project bullets include metrics. Quantify more achievements.`);
  }
  if (weakBulletPoints.length > 0) {
    recommendations.push(`Strengthen ${weakBulletPoints.length} flagged Experience/Project bullet(s) using the concrete rewrites above.`);
  }
  if (certificationsAudit.some((c) => c.missing.length > 0)) {
    const incompleteCount = certificationsAudit.filter((c) => c.missing.length > 0).length;
    recommendations.push(`${incompleteCount} certification/course entry(ies) are missing issuer, date, score, or verification link. Review the Certifications Audit card.`);
  }
  if (education.length === 0) {
    recommendations.push('Add an Education section with your degree, institution, graduation year, and GPA/percentage.');
  } else {
    if (!education.some((e) => e.year)) recommendations.push('Add graduation year / date range to your Education section.');
    if (!education.some((e) => e.gpa)) recommendations.push('Consider including your GPA, percentage, or academic honors in Education.');
  }
  if (wordCount < 250) {
    recommendations.push(`Your resume is brief (${wordCount} words). Aim for 300–750 words for early-career technical roles.`);
  } else if (wordCount > 1100) {
    recommendations.push(`Your resume is lengthy (${wordCount} words). Trim redundant details to stay concise for ATS scanning.`);
  }

  return {
    overallScore,
    atsScore,
    sectionScores: {
      contact: contactScore,
      education: educationScore,
      skills: skillsScore,
      experience: experienceScore,
      formatting: formattingScore
    },
    missingSections,
    weakBulletPoints,
    certificationsAudit,
    detectedSkills: techSkills,
    detectedSoftSkills: softSkills,
    recommendations
  };
}

module.exports = {
  extractTextFromFile,
  parseResumeText,
  analyzeResumeContent
};

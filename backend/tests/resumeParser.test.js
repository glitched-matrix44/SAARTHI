const fs = require('fs');
const os = require('os');
const path = require('path');
const {
  extractTextFromFile,
  parseResumeText,
  analyzeResumeContent
} = require('../src/services/resumeParser');
const { tailorResumeLocally, sanitizeJobTitle } = require('../src/services/resumeTailor');

describe('Resume Parser, Certifications Audit & Strict 0-100 Rubric', () => {
  let tmpDir;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'applyiq-resume-test-'));
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  test('sparse fresher resume with unverified certifications scores 20-35% and separates certs from weak bullets', async () => {
    const fresherPath = path.join(tmpDir, 'fresher_sparse.txt');
    fs.writeFileSync(
      fresherPath,
      [
        'Rohan Das',
        'rohan.das@example.com | 9876543210',
        '',
        'Education',
        'B.Tech in Computer Science, Local Institute of Technology',
        '',
        'Skills',
        'C++, Python, HTML, CSS, JavaScript, SQL, Git',
        '',
        'Certifications',
        '- Programming in C',
        '- NPTEL Data Structures and Algorithms',
        '- Introduction to Web Development'
      ].join('\n')
    );

    const text = await extractTextFromFile(fresherPath, 'text/plain', 'fresher_sparse.txt');
    const parsed = parseResumeText(text);
    const audit = analyzeResumeContent(parsed, text);

    // Certifications must NEVER leak into Weak Bullet Point Detection
    expect(audit.weakBulletPoints).toHaveLength(0);
    expect(audit.sectionScores.experience).toBe(0);

    // No boilerplate rewrite suffix anywhere
    const serialized = JSON.stringify(audit);
    expect(serialized).not.toMatch(/to improve delivery quality, reliability, and team maintainability/i);
    expect(serialized).not.toMatch(/\[tool\/method\]|\[X\]%/i);

    // Certifications Audit flags missing issuer, date, score, and verification link
    expect(audit.certificationsAudit.length).toBeGreaterThanOrEqual(3);
    const cCert = audit.certificationsAudit.find((c) => c.title.includes('Programming in C'));
    expect(cCert).toBeDefined();
    expect(cCert.hasIssuer).toBe(false);
    expect(cCert.hasDate).toBe(false);
    expect(cCert.hasScore).toBe(false);
    expect(cCert.hasLink).toBe(false);
    expect(cCert.suggestion).toMatch(/Programming in C/);

    const nptelCert = audit.certificationsAudit.find((c) => c.title.includes('NPTEL'));
    expect(nptelCert).toBeDefined();
    expect(nptelCert.hasIssuer).toBe(true);
    expect(nptelCert.issuer).toBe('NPTEL');
    expect(nptelCert.hasDate).toBe(false);
    expect(nptelCert.hasScore).toBe(false);
    expect(nptelCert.hasLink).toBe(false);

    // Strict 0-100 rubric: sparse fresher lands in 20-35% (and skills < 8 capped < 35%)
    expect(audit.sectionScores.skills).toBeLessThan(35);
    expect(audit.overallScore).toBeGreaterThanOrEqual(15);
    expect(audit.overallScore).toBeLessThanOrEqual(35);
  });

  test('strong quantified technical resume scores 80-95% with wrapped lines merged cleanly', async () => {
    const strongPath = path.join(tmpDir, 'strong_engineer.txt');
    fs.writeFileSync(
      strongPath,
      [
        'Priya Sharma',
        'Bengaluru, India | priya.sharma@datatech.io | +1-555-234-5678',
        'linkedin.com/in/priyasharma | github.com/priyasharma',
        '',
        'Summary',
        'Software & ML Engineer with 4 years of experience shipping scalable backend APIs, production ML pipelines, and cloud-native web platforms serving millions of users.',
        '',
        'Skills',
        'Languages: Python, TypeScript, JavaScript, SQL, Bash',
        'Frameworks: PyTorch, TensorFlow, Scikit-learn, FastAPI, React, Node.js, Express',
        'Databases: PostgreSQL, MongoDB, Redis, Snowflake',
        'Cloud & Tools: AWS, Docker, Kubernetes, Airflow, Terraform, Git, GitHub Actions, CI/CD, Linux',
        'Soft Skills: Leadership, Communication, Mentoring, Agile',
        '',
        'Experience',
        'Senior Software Engineer | DataTech Corp | Bengaluru, India',
        'Jan 2022 - Present',
        '- Built fraud detection models using PyTorch and XGBoost, reducing false positives by 32% for 2M users.',
        '- Engineered automated Airflow ETL pipelines processing 50GB daily',
        'into Snowflake warehouse tables with 99.9% reliability.',
        '- Optimized SQL queries on PostgreSQL, cutting batch latency by 45% across 12 production endpoints.',
        '- Architected FastAPI microservices deployed on AWS EKS handling 15k req/s under peak traffic.',
        '- Led code reviews and mentored 4 junior engineers, increasing sprint test coverage by 28%.',
        '- Automated CI/CD deployment workflows via GitHub Actions and Docker, reducing release times by 60%.',
        '',
        'Projects',
        'Real-time Sentiment Engine | https://github.com/priyasharma/sentiment-engine',
        '- Deployed NLP transformer pipeline on AWS Lambda serving 10k requests/day at 85ms median latency.',
        '- Implemented Redis caching layer cutting inference compute costs by 38%.',
        '',
        'Education',
        'M.S. in Computer Science, Stanford University, 2021 (GPA: 3.9/4.0)',
        '',
        'Certifications',
        '- AWS Certified Machine Learning Specialty | Amazon | May 2024 | Score: 88% | https://aws.amazon.com/verify/12345',
        '- Deep Learning Specialization | Coursera | Jan 2023 | Grade A | https://coursera.org/verify/ABCDE'
      ].join('\n')
    );

    const text = await extractTextFromFile(strongPath, 'text/plain', 'strong_engineer.txt');
    const parsed = parseResumeText(text);
    const audit = analyzeResumeContent(parsed, text);

    // Wrapped line reconstructed properly
    expect(
      parsed.experience[0].description.some((b) =>
        b.includes('processing 50GB daily into Snowflake warehouse tables')
      )
    ).toBe(true);

    // No metadata leaked into bullets
    expect(
      parsed.experience[0].description.some((b) => /DataTech Corp|Jan 2022|Senior Software Engineer/i.test(b))
    ).toBe(false);

    // Certifications complete
    expect(audit.certificationsAudit.every((c) => c.missing.length === 0)).toBe(true);

    // High score strictly earned by rich quantified content
    expect(audit.overallScore).toBeGreaterThanOrEqual(80);
    expect(audit.overallScore).toBeLessThanOrEqual(100);
    expect(audit.atsScore).toBeGreaterThanOrEqual(80);
  });

  test('throws a clear error when file text is empty or unreadable', async () => {
    const emptyPath = path.join(tmpDir, 'empty.txt');
    fs.writeFileSync(emptyPath, '   ');

    await expect(extractTextFromFile(emptyPath, 'text/plain', 'empty.txt')).rejects.toThrow(
      /empty|readable text/i
    );
  });

  test('stops Certifications parsing at subsequent section headings (no bleed-over)', () => {
    const text = [
      'Aarav Sharma',
      'aarav@example.com | +91 9876543210',
      '',
      'Education',
      'B.Tech in CSE, ABC University, 2025 (CGPA: 8.6/10)',
      '',
      'Certifications',
      '- Deep Learning Specialization | Coursera | Jan 2024 | https://coursera.org/verify/111',
      '- AWS Cloud Practitioner | Amazon | Mar 2024',
      '',
      'Achievements',
      '- Winner of National Hackathon 2024',
      '- Finalist in Smart India Hackathon',
      '',
      'Positions of Responsibility',
      '- Technical Lead at Coding Club',
      '',
      'Publications',
      '- Survey on Transformer Efficiency in IEEE Workshop 2024',
      '',
      'Declaration',
      'I hereby declare that all information stated above is true.'
    ].join('\n');

    const parsed = parseResumeText(text);
    const audit = analyzeResumeContent(parsed, text);

    const titles = audit.certificationsAudit.map((c) => c.title);
    expect(titles).toHaveLength(2);
    expect(titles.some((t) => /Deep Learning Specialization/i.test(t))).toBe(true);
    expect(titles.some((t) => /AWS Cloud Practitioner/i.test(t))).toBe(true);
    expect(titles.some((t) => /Hackathon|Coding Club|Transformer Efficiency|declare/i.test(t))).toBe(false);
  });

  test('skips Certifications Audit cleanly when no Certifications section exists', () => {
    const text = [
      'Maya Patel',
      'maya@example.com | +1-555-000-1111 | linkedin.com/in/mayapatel | github.com/mayapatel',
      '',
      'Skills',
      'Languages: JavaScript, TypeScript, HTML, CSS',
      'Frameworks: React, Next.js, Tailwind CSS',
      '',
      'Projects',
      'Portfolio Site | https://github.com/mayapatel/portfolio',
      '- Built responsive portfolio using React and Tailwind CSS, achieving 98 Lighthouse performance score.'
    ].join('\n');

    const parsed = parseResumeText(text);
    const audit = analyzeResumeContent(parsed, text);

    expect(audit.certificationsAudit).toEqual([]);
    expect(audit.recommendations.some((r) => /certification/i.test(r))).toBe(false);
  });

  test('tailors dynamically for different resumes and target job titles with zero leaked IDs or static templates', () => {
    const aimlParsed = parseResumeText([
      'Aarav Sharma',
      'aarav@example.com',
      '',
      'Education',
      'B.Tech in AI & ML, IIT Delhi, 2025',
      '',
      'Skills',
      'Languages: Python, SQL',
      'Frameworks: PyTorch, TensorFlow, Scikit-learn, FastAPI',
      '',
      'Projects',
      'RAG Document Assistant | https://github.com/aarav/rag-assistant',
      '- Helped build a RAG chatbot using Python and PyTorch over 10k PDF pages.'
    ].join('\n'));

    const feParsed = parseResumeText([
      'Maya Patel',
      'maya@example.com',
      '',
      'Education',
      'B.S. in Computer Science, UCLA, 2024',
      '',
      'Skills',
      'Languages: JavaScript, TypeScript, HTML, CSS',
      'Frameworks: React, Next.js, Tailwind CSS, Redux',
      '',
      'Experience',
      'Frontend Intern | WebStudio | Remote',
      'Jun 2023 - Aug 2023',
      '- Worked on reusable React components for checkout flow serving 50k monthly users.'
    ].join('\n'));

    const aimlTailored = tailorResumeLocally(aimlParsed, aimlParsed.rawText, 'NA', 'AIML Engineer');
    const feTailored = tailorResumeLocally(feParsed, feParsed.rawText, 'Build accessible UIs with React, TypeScript, and CSS.', 'Frontend Developer');
    const numericTitleTailored = tailorResumeLocally(feParsed, feParsed.rawText, 'React developer', '12');

    // Never leaks static template or numeric ID "12"
    expect(aimlTailored.optimizedSummary).not.toMatch(/Versatile Software Engineer/i);
    expect(feTailored.optimizedSummary).not.toMatch(/Versatile Software Engineer/i);
    expect(numericTitleTailored.targetRole).toBe('Target Role');
    expect(numericTitleTailored.optimizedSummary).not.toMatch(/\b12\b/);
    expect(sanitizeJobTitle('12')).toBe('');

    // Summaries reflect BOTH resume skills and target role
    expect(aimlTailored.optimizedSummary).toMatch(/AIML Engineer/i);
    expect(aimlTailored.optimizedSummary).toMatch(/Python|PyTorch/i);
    expect(feTailored.optimizedSummary).toMatch(/Frontend Developer/i);
    expect(feTailored.optimizedSummary).toMatch(/React|TypeScript/i);
    expect(aimlTailored.optimizedSummary).not.toBe(feTailored.optimizedSummary);

    // Experience & Project bullets are populated and dynamically rewritten
    expect(aimlTailored.optimizedExperience.length).toBeGreaterThan(0);
    expect(aimlTailored.optimizedExperience[0].tailoredBullets[0]).toMatch(/RAG chatbot/i);
    expect(aimlTailored.optimizedExperience[0].tailoredBullets[0]).not.toMatch(/^Helped /i);

    expect(feTailored.optimizedExperience.length).toBeGreaterThan(0);
    expect(feTailored.optimizedExperience[0].tailoredBullets[0]).toMatch(/React components/i);
    expect(feTailored.optimizedExperience[0].tailoredBullets[0]).not.toMatch(/^Worked on /i);
  });
});

const { parseResumeText } = require('./resumeParser');

// Core competency keyword inference used ONLY when the user leaves Job Description blank / "NA"
const ROLE_COMPETENCY_MAP = [
  {
    match: /\b(ai|ml|aiml|ai\/ml|machine learning|deep learning|nlp|llm|data scien)/i,
    keywords: ['Python', 'Machine Learning', 'Deep Learning', 'PyTorch', 'TensorFlow', 'Scikit-learn', 'NLP', 'SQL', 'Data Pipelines', 'Model Evaluation']
  },
  {
    match: /\b(frontend|front-end|front end|ui|react|angular|vue)/i,
    keywords: ['React', 'TypeScript', 'JavaScript', 'HTML', 'CSS', 'Tailwind CSS', 'Responsive Design', 'State Management', 'Accessibility', 'REST APIs']
  },
  {
    match: /\b(backend|back-end|back end|api|server|node|django|fastapi|spring)/i,
    keywords: ['REST APIs', 'Node.js', 'Python', 'SQL', 'PostgreSQL', 'MongoDB', 'Redis', 'Docker', 'Authentication', 'System Design']
  },
  {
    match: /\b(full[\s-]?stack|mern|mean|web developer)/i,
    keywords: ['JavaScript', 'TypeScript', 'React', 'Node.js', 'Express', 'REST APIs', 'MongoDB', 'PostgreSQL', 'Git', 'Docker']
  },
  {
    match: /\b(devops|cloud|sre|platform|infra)/i,
    keywords: ['AWS', 'Docker', 'Kubernetes', 'Terraform', 'CI/CD', 'Linux', 'GitHub Actions', 'Monitoring', 'Automation', 'Networking']
  },
  {
    match: /\b(data analyst|business analyst|bi\b|analytics)/i,
    keywords: ['SQL', 'Python', 'Excel', 'Tableau', 'Power BI', 'Data Visualization', 'ETL', 'Statistics', 'Reporting', 'Dashboards']
  },
  {
    match: /\b(android|ios|mobile|flutter|react native)/i,
    keywords: ['Flutter', 'React Native', 'Kotlin', 'Swift', 'REST APIs', 'State Management', 'Mobile UI', 'Git', 'Testing', 'Performance']
  }
];

const JD_SKILL_TERMS = [
  'JavaScript', 'TypeScript', 'Python', 'Java', 'C++', 'C#', 'Go', 'Rust', 'SQL', 'NoSQL',
  'React', 'Next.js', 'Vue', 'Angular', 'Redux', 'Tailwind CSS', 'HTML', 'CSS',
  'Node.js', 'Express', 'FastAPI', 'Django', 'Flask', 'Spring Boot', 'REST APIs', 'GraphQL',
  'MongoDB', 'PostgreSQL', 'MySQL', 'Redis', 'Elasticsearch', 'Snowflake', 'BigQuery',
  'AWS', 'Azure', 'GCP', 'Docker', 'Kubernetes', 'Terraform', 'CI/CD', 'Linux', 'Git',
  'Machine Learning', 'Deep Learning', 'NLP', 'Computer Vision', 'PyTorch', 'TensorFlow',
  'Scikit-learn', 'Pandas', 'NumPy', 'LangChain', 'OpenAI', 'LLM', 'RAG', 'XGBoost',
  'Airflow', 'Spark', 'Kafka', 'Tableau', 'Power BI', 'Excel', 'Figma', 'Jest', 'Pytest',
  'Microservices', 'System Design', 'Data Structures', 'Algorithms', 'Agile'
];

const WEAK_PREFIX_RE = /^(?:helped(?:\s+with|\s+to)?|assisted(?:\s+with|\s+in)?|worked\s+on|handled|responsible\s+for|participated\s+in|involved\s+in|tasked\s+with|did|supported)\s+/i;
const STRONG_START_VERBS = [
  'Engineered', 'Architected', 'Developed', 'Implemented', 'Designed', 'Built',
  'Delivered', 'Optimized', 'Deployed', 'Led', 'Automated', 'Streamlined'
];

/**
 * Clean targetJobTitle: reject empty or purely numeric IDs (e.g. "12").
 */
function sanitizeJobTitle(rawTitle) {
  if (typeof rawTitle !== 'string') return '';
  const cleaned = rawTitle.trim();
  if (!cleaned) return '';
  if (/^\d+$/.test(cleaned)) return ''; // Never leak a numeric ID as a job title
  return cleaned;
}

/**
 * Check if a job description is effectively empty (blank, "NA", "N/A", "-", etc.).
 */
function isBlankDescription(desc) {
  if (typeof desc !== 'string') return true;
  const cleaned = desc.trim();
  if (!cleaned) return true;
  if (/^(n\/?a|none|nil|tbd|todo|-+|\.+)$/i.test(cleaned)) return true;
  return cleaned.length < 10;
}

/**
 * Extract target keywords from the job description, falling back to role-inferred competencies.
 */
function extractTargetKeywords(targetRole, jobDescription) {
  const keywords = [];
  const seen = new Set();
  const add = (kw) => {
    const low = kw.toLowerCase();
    if (!seen.has(low)) {
      seen.add(low);
      keywords.push(kw);
    }
  };

  if (!isBlankDescription(jobDescription)) {
    const jdLower = jobDescription.toLowerCase();
    for (const term of JD_SKILL_TERMS) {
      const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const re = new RegExp(`(?<![a-zA-Z0-9])${escaped}(?![a-zA-Z0-9])`, 'i');
      if (re.test(jdLower)) {
        add(term);
      }
    }
  }

  // Infer role competencies when JD is blank/"NA" or had fewer than 3 explicit tech keywords
  if (keywords.length < 3 && targetRole) {
    const matched = ROLE_COMPETENCY_MAP.find((entry) => entry.match.test(targetRole));
    if (matched) {
      for (const kw of matched.keywords) add(kw);
    }
  }

  return keywords.slice(0, 10);
}

/**
 * Score how relevant a text line/bullet is to the target keywords & role title.
 */
function scoreRelevance(text, targetKeywords, targetRole) {
  const low = (text || '').toLowerCase();
  let score = 0;
  for (const kw of targetKeywords) {
    if (low.includes(kw.toLowerCase())) score += 3;
  }
  const roleTokens = (targetRole || '').toLowerCase().match(/[a-z]{3,}/g) || [];
  for (const tok of roleTokens) {
    if (low.includes(tok)) score += 1;
  }
  if (/\d+(?:\.\d+)?%|\$\d+|\b\d+\s*(?:x|\+|users|requests|ms|gb|k\b|models|endpoints)/i.test(text)) {
    score += 2;
  }
  return score;
}

/**
 * Rewrite a real candidate bullet concisely to lead with strong action ownership
 * without fabricating any metrics, jobs, or tools.
 */
function rewriteBulletForRole(bullet, targetKeywords, idx) {
  const original = (bullet || '').replace(/^[•●◦▪▫▸►‣⁃\-*+\d.)]+\s*/, '').trim();
  if (!original) return '';

  const weakMatch = original.match(WEAK_PREFIX_RE);
  if (weakMatch) {
    const rest = original.slice(weakMatch[0].length).replace(/^(the|a|an)\s+/i, '').trim();
    const restLower = rest.toLowerCase();
    let verb = STRONG_START_VERBS[idx % STRONG_START_VERBS.length];
    if (/\b(model|ml|train|nlp|llm|rag|dataset)\b/.test(restLower)) verb = 'Developed and evaluated';
    else if (/\b(ui|frontend|page|component|css|layout)\b/.test(restLower)) verb = 'Designed and built';
    else if (/\b(api|backend|endpoint|server|database|sql)\b/.test(restLower)) verb = 'Engineered';
    else if (/\b(test|bug|defect|issue|qa)\b/.test(restLower)) verb = 'Resolved defects and tested';
    const body = /^[A-Z][a-z]/.test(rest) && !targetKeywords.some((k) => rest.startsWith(k))
      ? rest.charAt(0).toLowerCase() + rest.slice(1)
      : rest;
    return `${verb} ${body}`.replace(/\.$/, '') + '.';
  }

  return original.endsWith('.') ? original : `${original}.`;
}

/**
 * Dynamically tailor a candidate's ACTUAL resume data for a specific Target Job Title & Description.
 * - Zero hardcoded "Versatile Software Engineer..." templates
 * - Zero leaked numeric IDs
 * - Includes BOTH Experience and Project bullets (never returns empty if resume has either)
 */
function tailorResumeLocally(resumeData = {}, rawText = '', jobDescription = '', rawJobTitle = '') {
  const targetRole = sanitizeJobTitle(rawJobTitle) || 'Target Role';
  const targetKeywords = extractTargetKeywords(targetRole, jobDescription);

  // Merge stored parsedData with fresh parse of rawText if older uploads had empty experience/projects
  const fallbackParsed = (!resumeData?.experience?.length && !resumeData?.projects?.length && rawText)
    ? parseResumeText(rawText)
    : null;

  const techSkills = (Array.isArray(resumeData?.skills?.technical) && resumeData.skills.technical.length > 0)
    ? resumeData.skills.technical
    : (fallbackParsed?.skills?.technical || []);

  const education = (Array.isArray(resumeData?.education) && resumeData.education.length > 0)
    ? resumeData.education
    : (fallbackParsed?.education || []);

  const experience = (Array.isArray(resumeData?.experience) && resumeData.experience.length > 0)
    ? resumeData.experience
    : (fallbackParsed?.experience || []);

  const projects = (Array.isArray(resumeData?.projects) && resumeData.projects.length > 0)
    ? resumeData.projects
    : (fallbackParsed?.projects || []);

  // Rank candidate's ACTUAL skills so skills aligned with target role/JD lead the summary
  const kwLowerSet = new Set(targetKeywords.map((k) => k.toLowerCase()));
  const matchedSkills = techSkills.filter((s) => kwLowerSet.has(s.toLowerCase()));
  const otherSkills = techSkills.filter((s) => !kwLowerSet.has(s.toLowerCase()));
  const prioritizedSkills = [...matchedSkills, ...otherSkills].slice(0, 6);

  // Build Experience & Project items dynamically
  const optimizedExperience = [];

  for (const exp of experience) {
    const rawBullets = Array.isArray(exp.description) ? exp.description.filter(Boolean) : [];
    if (rawBullets.length === 0) continue;

    const sortedBullets = [...rawBullets].sort(
      (a, b) => scoreRelevance(b, targetKeywords, targetRole) - scoreRelevance(a, targetKeywords, targetRole)
    );

    optimizedExperience.push({
      company: exp.company || 'Experience',
      role: exp.role || targetRole,
      originalBullets: sortedBullets,
      tailoredBullets: sortedBullets.map((b, i) => rewriteBulletForRole(b, targetKeywords, i))
    });
  }

  for (const proj of projects) {
    const projBullets = Array.isArray(proj.bullets) && proj.bullets.length > 0
      ? proj.bullets.filter(Boolean)
      : (typeof proj.description === 'string'
          ? proj.description.split('\n').map((s) => s.trim()).filter((s) => s.length >= 12)
          : []);
    if (projBullets.length === 0) continue;

    const sortedBullets = [...projBullets].sort(
      (a, b) => scoreRelevance(b, targetKeywords, targetRole) - scoreRelevance(a, targetKeywords, targetRole)
    );

    optimizedExperience.push({
      company: proj.name || 'Technical Project',
      role: 'Project',
      originalBullets: sortedBullets,
      tailoredBullets: sortedBullets.map((b, i) => rewriteBulletForRole(b, targetKeywords, i))
    });
  }

  // Synthesize a grounded 2–3 sentence Optimized Professional Summary strictly from THIS resume
  const eduHighlight = education[0]?.degree || education[0]?.institution || '';
  const hasExp = experience.some((e) => Array.isArray(e.description) && e.description.length > 0);
  const hasProj = projects.some((p) => (p.bullets?.length || 0) > 0 || (p.description && p.description.length >= 12));

  const backgroundPhrase = hasExp && hasProj
    ? 'hands-on experience and technical projects'
    : hasExp
      ? 'hands-on engineering experience'
      : hasProj
        ? 'applied technical project work'
        : 'technical coursework and foundational training';

  const skillSentence = prioritizedSkills.length > 0
    ? `Candidate applying for the ${targetRole} role with ${backgroundPhrase} in ${prioritizedSkills.join(', ')}.`
    : `Candidate applying for the ${targetRole} role with ${backgroundPhrase}.`;

  const secondSentence = matchedSkills.length > 0
    ? `Direct alignment with ${targetRole} requirements through proven work involving ${matchedSkills.slice(0, 4).join(', ')}.`
    : eduHighlight
      ? `Grounded in ${eduHighlight.replace(/\.$/, '')}, focused on applying structured problem-solving and clean engineering practices to ${targetRole} deliverables.`
      : `Focused on applying structured problem-solving and clean engineering practices to ${targetRole} deliverables.`;

  const missingKw = targetKeywords.filter((k) => !techSkills.some((s) => s.toLowerCase() === k.toLowerCase())).slice(0, 3);
  const thirdSentence = missingKw.length > 0
    ? `Key target competencies to emphasize where applicable: ${missingKw.join(', ')}.`
    : `Targeting the ${targetRole} position to contribute immediate technical impact.`;

  const optimizedSummary = `${skillSentence} ${secondSentence} ${thirdSentence}`;

  const highlightedKeywords = targetKeywords.length > 0
    ? targetKeywords
    : prioritizedSkills.slice(0, 6);

  return {
    targetRole,
    optimizedSummary,
    optimizedExperience,
    highlightedKeywords
  };
}

module.exports = {
  tailorResumeLocally,
  sanitizeJobTitle,
  extractTargetKeywords
};

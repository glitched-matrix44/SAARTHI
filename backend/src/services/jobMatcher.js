// Exhaustive canonical skill & domain taxonomy with aliases for strict JD-to-resume matching.
// Each entry has a display label and regex patterns matching variations/abbreviations.
const SKILL_CATALOG = [
  // Languages
  { label: 'Python', patterns: ['python'] },
  { label: 'JavaScript', patterns: ['javascript', 'js', 'es6'] },
  { label: 'TypeScript', patterns: ['typescript', 'ts'] },
  { label: 'Java', patterns: ['java'] },
  { label: 'C++', patterns: ['c\\+\\+'] },
  { label: 'C#', patterns: ['c#', 'csharp'] },
  { label: 'Go', patterns: ['golang', 'go language'] },
  { label: 'Rust', patterns: ['rust'] },
  { label: 'Ruby', patterns: ['ruby'] },
  { label: 'PHP', patterns: ['php'] },
  { label: 'SQL', patterns: ['sql', 'structured query language'] },
  { label: 'R', patterns: ['r programming', 'r language'] },
  { label: 'Scala', patterns: ['scala'] },
  { label: 'Kotlin', patterns: ['kotlin'] },
  { label: 'Swift', patterns: ['swift'] },
  { label: 'Dart', patterns: ['dart'] },
  { label: 'Bash / Shell', patterns: ['bash', 'shell scripting', 'powershell'] },
  { label: 'HTML', patterns: ['html', 'html5'] },
  { label: 'CSS', patterns: ['css', 'css3'] },

  // AI / ML / Data Science (core for AI/ML roles)
  { label: 'Machine Learning', patterns: ['machine learning', 'ml algorithms', 'supervised learning', 'unsupervised learning'], coreFor: ['aiml'] },
  { label: 'Deep Learning', patterns: ['deep learning', 'neural networks', 'cnn', 'rnn', 'transformers'], coreFor: ['aiml'] },
  { label: 'PyTorch', patterns: ['pytorch'], coreFor: ['aiml'] },
  { label: 'TensorFlow', patterns: ['tensorflow', 'tf2'], coreFor: ['aiml'] },
  { label: 'Keras', patterns: ['keras'], coreFor: ['aiml'] },
  { label: 'Scikit-learn', patterns: ['scikit-learn', 'sklearn', 'scikit learn'], coreFor: ['aiml'] },
  { label: 'NLP', patterns: ['nlp', 'natural language processing'], coreFor: ['aiml'] },
  { label: 'Generative AI', patterns: ['generative ai', 'gen ai', 'genai'], coreFor: ['aiml'] },
  { label: 'LLMs', patterns: ['llms', 'llm', 'large language models', 'large language model'], coreFor: ['aiml'] },
  { label: 'RAG', patterns: ['rag', 'retrieval-augmented generation', 'retrieval augmented generation'], coreFor: ['aiml'] },
  { label: 'Hugging Face', patterns: ['hugging face', 'huggingface'], coreFor: ['aiml'] },
  { label: 'LangChain', patterns: ['langchain'], coreFor: ['aiml'] },
  { label: 'OpenAI API', patterns: ['openai api', 'openai', 'gpt-4', 'gpt'] },
  { label: 'Computer Vision', patterns: ['computer vision', 'opencv', 'yolo', 'image processing'], coreFor: ['aiml'] },
  { label: 'Pandas', patterns: ['pandas'], coreFor: ['aiml', 'data'] },
  { label: 'NumPy', patterns: ['numpy'], coreFor: ['aiml', 'data'] },
  { label: 'SciPy', patterns: ['scipy'] },
  { label: 'Matplotlib / Seaborn', patterns: ['matplotlib', 'seaborn'] },
  { label: 'XGBoost', patterns: ['xgboost', 'lightgbm', 'catboost'] },
  { label: 'Feature Engineering', patterns: ['feature engineering'] },
  { label: 'Model Evaluation', patterns: ['model evaluation', 'cross-validation', 'hyperparameter tuning'] },
  { label: 'Model Deployment / MLOps', patterns: ['model deployment', 'mlops', 'mlflow', 'model serving', 'sagemaker', 'kubeflow'] },
  { label: 'Vector Databases', patterns: ['vector database', 'vector db', 'pinecone', 'weaviate', 'faiss', 'chroma', 'chromadb', 'qdrant', 'milvus'] },
  { label: 'Prompt Engineering', patterns: ['prompt engineering'] },
  { label: 'Embeddings', patterns: ['embeddings', 'sentence transformers', 'semantic search'] },
  { label: 'Statistics', patterns: ['statistics', 'statistical modeling', 'probability', 'a/b testing'] },
  { label: 'Data Pipelines / ETL', patterns: ['etl', 'data pipelines', 'data pipeline', 'airflow', 'dbt'] },
  { label: 'Apache Spark', patterns: ['apache spark', 'pyspark', 'spark'] },
  { label: 'Kafka', patterns: ['kafka'] },
  { label: 'Tableau', patterns: ['tableau'] },
  { label: 'Power BI', patterns: ['power bi', 'powerbi'] },
  { label: 'Excel', patterns: ['microsoft excel', 'excel'] },
  { label: 'Snowflake', patterns: ['snowflake'] },
  { label: 'BigQuery', patterns: ['bigquery'] },
  { label: 'Databricks', patterns: ['databricks'] },

  // Frontend
  { label: 'React', patterns: ['react', 'react\\.js', 'reactjs'], coreFor: ['frontend'] },
  { label: 'Next.js', patterns: ['next\\.js', 'nextjs'], coreFor: ['frontend'] },
  { label: 'Vue', patterns: ['vue', 'vue\\.js', 'vuejs'], coreFor: ['frontend'] },
  { label: 'Angular', patterns: ['angular'], coreFor: ['frontend'] },
  { label: 'Svelte', patterns: ['svelte'] },
  { label: 'Redux', patterns: ['redux', 'redux toolkit', 'zustand'] },
  { label: 'Tailwind CSS', patterns: ['tailwind css', 'tailwind', 'tailwindcss'] },
  { label: 'Bootstrap', patterns: ['bootstrap'] },
  { label: 'Sass / SCSS', patterns: ['sass', 'scss'] },
  { label: 'Material UI', patterns: ['material ui', 'mui'] },
  { label: 'Webpack / Vite', patterns: ['webpack', 'vite'] },
  { label: 'Responsive Design', patterns: ['responsive design', 'mobile-first', 'media queries'] },
  { label: 'Accessibility', patterns: ['accessibility', 'wcag', 'a11y', 'aria'] },
  { label: 'Figma', patterns: ['figma'] },
  { label: 'React Native', patterns: ['react native'] },
  { label: 'Flutter', patterns: ['flutter'] },

  // Backend & APIs
  { label: 'Node.js', patterns: ['node\\.js', 'nodejs'], coreFor: ['backend'] },
  { label: 'Express.js', patterns: ['express\\.js', 'expressjs', 'express'] },
  { label: 'NestJS', patterns: ['nestjs'] },
  { label: 'FastAPI', patterns: ['fastapi'] },
  { label: 'Django', patterns: ['django'] },
  { label: 'Flask', patterns: ['flask'] },
  { label: 'Spring Boot', patterns: ['spring boot'] },
  { label: '.NET / ASP.NET', patterns: ['asp\\.net', '\\.net'] },
  { label: 'Ruby on Rails', patterns: ['ruby on rails', 'rails'] },
  { label: 'Laravel', patterns: ['laravel'] },
  { label: 'REST APIs', patterns: ['rest apis', 'rest api', 'restful apis', 'restful api', 'restful'] },
  { label: 'GraphQL', patterns: ['graphql'] },
  { label: 'gRPC', patterns: ['grpc'] },
  { label: 'Microservices', patterns: ['microservices', 'microservice'] },
  { label: 'WebSockets', patterns: ['websockets', 'websocket', 'socket\\.io'] },
  { label: 'System Design', patterns: ['system design', 'distributed systems'] },

  // Databases
  { label: 'PostgreSQL', patterns: ['postgresql', 'postgres'] },
  { label: 'MySQL', patterns: ['mysql'] },
  { label: 'MongoDB', patterns: ['mongodb', 'mongoose'] },
  { label: 'Redis', patterns: ['redis'] },
  { label: 'Elasticsearch', patterns: ['elasticsearch'] },
  { label: 'DynamoDB', patterns: ['dynamodb'] },
  { label: 'SQLite', patterns: ['sqlite'] },
  { label: 'Oracle', patterns: ['oracle db', 'oracle database'] },
  { label: 'Firebase', patterns: ['firebase', 'firestore'] },
  { label: 'Supabase', patterns: ['supabase'] },
  { label: 'Prisma', patterns: ['prisma'] },

  // Cloud / DevOps / Tools
  { label: 'Cloud Platforms', patterns: ['cloud platforms', 'cloud platform', 'cloud infrastructure', 'cloud services', 'aws', 'azure', 'gcp', 'google cloud'] },
  { label: 'AWS', patterns: ['aws', 'amazon web services', 'ec2', 's3', 'lambda'] },
  { label: 'Azure', patterns: ['azure', 'microsoft azure'] },
  { label: 'GCP', patterns: ['gcp', 'google cloud platform', 'google cloud'] },
  { label: 'Docker', patterns: ['docker', 'containerization'] },
  { label: 'Kubernetes', patterns: ['kubernetes', 'k8s'] },
  { label: 'Terraform', patterns: ['terraform', 'iac'] },
  { label: 'CI/CD', patterns: ['ci/cd', 'cicd', 'github actions', 'gitlab ci', 'jenkins', 'circleci'] },
  { label: 'Linux', patterns: ['linux', 'unix'] },
  { label: 'Git', patterns: ['git', 'github', 'gitlab', 'version control'] },
  { label: 'Nginx', patterns: ['nginx'] },
  { label: 'Monitoring / Observability', patterns: ['prometheus', 'grafana', 'datadog', 'sentry', 'observability'] },

  // Testing & Process
  { label: 'Jest', patterns: ['jest'] },
  { label: 'Pytest', patterns: ['pytest'] },
  { label: 'Cypress', patterns: ['cypress'] },
  { label: 'Playwright', patterns: ['playwright'] },
  { label: 'Selenium', patterns: ['selenium'] },
  { label: 'Unit Testing', patterns: ['unit testing', 'unit tests', 'tdd'] },
  { label: 'Agile / Scrum', patterns: ['agile', 'scrum', 'kanban'] }
];

const DOMAIN_SIGNALS = {
  aiml: ['machine learning', 'deep learning', 'pytorch', 'tensorflow', 'scikit-learn', 'nlp', 'llm', 'llms', 'rag', 'generative ai', 'hugging face', 'neural network', 'computer vision', 'mlops', 'ai/ml', 'aiml', 'ai engineer', 'ml engineer', 'data scientist'],
  frontend: ['frontend', 'front-end', 'front end', 'react', 'next.js', 'vue', 'angular', 'tailwind', 'css', 'html', 'ui developer', 'ui/ux', 'figma', 'responsive design', 'web interface', 'redux'],
  backend: ['backend', 'back-end', 'back end', 'node.js', 'express', 'fastapi', 'django', 'flask', 'spring boot', 'microservices', 'postgresql', 'mongodb', 'redis', 'api developer', 'server-side'],
  data: ['data analyst', 'data engineer', 'etl', 'airflow', 'snowflake', 'bigquery', 'tableau', 'power bi', 'spark', 'dbt', 'data warehouse', 'analytics'],
  devops: ['devops', 'sre', 'site reliability', 'kubernetes', 'terraform', 'jenkins', 'ansible', 'prometheus', 'grafana', 'infrastructure']
};

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'have', 'will', 'your', 'about',
  'into', 'more', 'than', 'also', 'such', 'when', 'where', 'which', 'their', 'they',
  'been', 'being', 'were', 'using', 'used', 'work', 'working', 'team', 'teams', 'role',
  'ability', 'strong', 'experience', 'years', 'year', 'required', 'preferred', 'plus',
  'must', 'should', 'would', 'could', 'good', 'great', 'skills', 'skill', 'knowledge',
  'understanding', 'familiarity', 'build', 'building', 'develop', 'developing', 'design',
  'create', 'maintain', 'support', 'collaborate', 'join', 'looking', 'seeking', 'candidate',
  'responsibilities', 'requirements', 'qualifications', 'description', 'company', 'position',
  'job', 'including', 'across', 'related', 'field', 'degree', 'bachelor', 'master', 'computer',
  'science', 'engineering', 'software', 'engineer', 'developer'
]);

function matchPattern(text, pattern) {
  const startsAlnum = /^[a-zA-Z0-9]/.test(pattern.replace(/\\/g, ''));
  const endsAlnum = /[a-zA-Z0-9]$/.test(pattern.replace(/\\/g, ''));
  const prefix = startsAlnum ? '(?<![a-zA-Z0-9])' : '';
  const suffix = endsAlnum ? '(?![a-zA-Z0-9])' : '(?![a-zA-Z0-9+#])';
  return new RegExp(`${prefix}${pattern}${suffix}`, 'i').test(text);
}

function entryMatchesText(entry, text) {
  return entry.patterns.some((p) => matchPattern(text, p));
}

function detectDomain(text) {
  const low = (text || '').toLowerCase();
  const scores = {};
  for (const [domain, terms] of Object.entries(DOMAIN_SIGNALS)) {
    let hits = 0;
    for (const t of terms) {
      const escaped = t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      if (new RegExp(`(?<![a-zA-Z0-9])${escaped}(?![a-zA-Z0-9])`, 'i').test(low)) {
        hits += 1;
      }
    }
    scores[domain] = hits;
  }
  const sorted = Object.entries(scores).sort((a, b) => b[1] - a[1]);
  return {
    primary: sorted[0] && sorted[0][1] > 0 ? sorted[0][0] : 'general',
    scores
  };
}

function domainLabel(domain) {
  return {
    aiml: 'AI / ML Engineering',
    frontend: 'Frontend Development',
    backend: 'Backend Development',
    data: 'Data Engineering / Analytics',
    devops: 'DevOps / Cloud Infrastructure',
    general: 'Software Engineering'
  }[domain] || 'Software Engineering';
}

function buildExperienceText(resumeData) {
  const chunks = [];
  for (const exp of (resumeData.experience || [])) {
    if (Array.isArray(exp.description)) chunks.push(...exp.description);
    else if (typeof exp.description === 'string') chunks.push(exp.description);
  }
  for (const proj of (resumeData.projects || [])) {
    if (Array.isArray(proj.bullets)) chunks.push(...proj.bullets);
    if (typeof proj.description === 'string') chunks.push(proj.description);
  }
  return chunks.join(' \n ');
}

function tokenize(text) {
  return (text || '')
    .toLowerCase()
    .match(/[a-z][a-z0-9+#.-]{2,}/g)
    ?.filter((tok) => !STOP_WORDS.has(tok)) || [];
}

/**
 * Brutally honest, strictly computed resume-to-JD matching engine (0–100 scale).
 * - Technical Skills Match (50% weight): matched / total JD skills (extra penalty for missing core domain skills)
 * - Semantic & Role Alignment Fit (30% weight): actual domain overlap + role keyword similarity
 * - Keyword & Experience Depth Alignment (20% weight): checks if matched skills are proven inside Experience/Project bullets
 * - Domain Mismatch Hard Cap: if < 30% of JD technical skills match, Weighted Compatibility is capped at 25% max.
 */
function calculateStrictJobMatch(resumeData = {}, jobDescription = '', jobTitle = '') {
  const jdText = `${jobTitle || ''}\n${jobDescription || ''}`.trim();
  const parsedSkillsList = [
    ...(Array.isArray(resumeData.skills?.technical) ? resumeData.skills.technical : []),
    ...(Array.isArray(resumeData.skills?.soft) ? resumeData.skills.soft : [])
  ].join(' ');
  const expAndProjText = buildExperienceText(resumeData);
  const fullResumeText = `${resumeData.rawText || ''}\n${parsedSkillsList}\n${expAndProjText}`.trim();

  // 1. Extract EVERY required skill/tool/methodology mentioned in the JD
  const jdSkills = SKILL_CATALOG.filter((entry) => entryMatchesText(entry, jdText));

  // Avoid double-counting generic "Cloud Platforms" if AWS/Azure/GCP are explicitly present in JD
  const hasSpecificCloudInJd = jdSkills.some((e) => ['AWS', 'Azure', 'GCP'].includes(e.label));
  const filteredJdSkills = jdSkills.filter((e) => {
    if (e.label === 'Cloud Platforms' && hasSpecificCloudInJd) return false;
    return true;
  });

  // 2. Compare every JD requirement against the resume text & skills
  const matchedEntries = [];
  const missingEntries = [];

  for (const entry of filteredJdSkills) {
    if (entryMatchesText(entry, fullResumeText)) {
      matchedEntries.push(entry);
    } else {
      missingEntries.push(entry);
    }
  }

  const matchedSkills = matchedEntries.map((e) => e.label);
  const missingSkills = missingEntries.map((e) => e.label);

  // Detect domains of BOTH resume and JD
  const jdDomain = detectDomain(jdText);
  const resumeDomain = detectDomain(fullResumeText);

  // 3. Technical Skills Match (0 - 100%, 50% weight)
  // Strictly (Matched Required JD Skills / Total Required JD Skills) * 100
  let technicalSkillScore = 0;
  if (filteredJdSkills.length > 0) {
    const rawRatio = (matchedEntries.length / filteredJdSkills.length) * 100;
    technicalSkillScore = Math.round(rawRatio);
  } else {
    // Fallback strictly to meaningful token overlap when JD mentions zero catalog skills
    const jdToks = new Set(tokenize(jdText));
    const resToks = new Set(tokenize(fullResumeText));
    let overlap = 0;
    jdToks.forEach((t) => { if (resToks.has(t)) overlap += 1; });
    technicalSkillScore = jdToks.size > 0 ? Math.round((overlap / jdToks.size) * 100) : 0;
  }

  // Extra check: core domain skills missing penalty
  const coreJdSkills = filteredJdSkills.filter(
    (e) => Array.isArray(e.coreFor) && e.coreFor.includes(jdDomain.primary)
  );
  const missingCoreSkills = coreJdSkills.filter(
    (e) => !matchedEntries.some((m) => m.label === e.label)
  );
  const coreCoverageRatio = coreJdSkills.length > 0
    ? (coreJdSkills.length - missingCoreSkills.length) / coreJdSkills.length
    : (filteredJdSkills.length > 0 ? matchedEntries.length / filteredJdSkills.length : 0);

  // 4. Semantic & Role Alignment Fit (0 - 100%, 30% weight)
  const jdTokSet = new Set(tokenize(jdText));
  const resTokSet = new Set(tokenize(fullResumeText));
  let tokOverlap = 0;
  jdTokSet.forEach((t) => { if (resTokSet.has(t)) tokOverlap += 1; });
  const lexicalFit = jdTokSet.size > 0 ? (tokOverlap / jdTokSet.size) * 100 : 0;

  // Domain similarity check
  const domainMismatch =
    jdDomain.primary !== 'general' &&
    resumeDomain.primary !== 'general' &&
    jdDomain.primary !== resumeDomain.primary &&
    (jdDomain.scores[resumeDomain.primary] || 0) <= 1;

  let semanticSimilarity = Math.round(lexicalFit * 0.55 + (technicalSkillScore * 0.45));
  if (domainMismatch) {
    // Frontend vs AI/ML etc. must realistically score under 15–25% on Semantic Fit
    semanticSimilarity = Math.min(22, Math.max(0, Math.round(lexicalFit * 0.5 + coreCoverageRatio * 20)));
  } else if (coreJdSkills.length > 0 && coreCoverageRatio < 0.3) {
    semanticSimilarity = Math.min(25, semanticSimilarity);
  } else {
    semanticSimilarity = Math.min(100, Math.max(0, semanticSimilarity));
  }

  // 5. Keyword & Experience Depth Alignment (0 - 100%, 20% weight)
  // Checks whether matched skills actually appear in Experience/Project bullets (proof vs skills list only)
  const skillsProvenInWork = matchedEntries.filter((e) => entryMatchesText(e, expAndProjText));
  const skillsOnlyListed = matchedEntries.filter((e) => !entryMatchesText(e, expAndProjText));

  let keywordMatchScore = 0;
  if (filteredJdSkills.length > 0) {
    // Full credit for JD skill proven in Experience/Projects; partial (0.35x) if only listed in skills
    const weightedHits = skillsProvenInWork.length * 1.0 + skillsOnlyListed.length * 0.35;
    keywordMatchScore = Math.min(100, Math.round((weightedHits / filteredJdSkills.length) * 100));
  } else {
    keywordMatchScore = Math.round(lexicalFit);
  }

  const experienceRelevanceScore = Math.min(
    100,
    Math.round(
      filteredJdSkills.length > 0
        ? (skillsProvenInWork.length / filteredJdSkills.length) * 100
        : lexicalFit
    )
  );
  const educationScore = (resumeData.education || []).length > 0 ? 75 : 0;

  // 6. Weighted Compatibility Score (0–100) + Brutal Domain Mismatch Hard Cap
  let overallMatchScore = Math.round(
    technicalSkillScore * 0.50 +
    semanticSimilarity * 0.30 +
    keywordMatchScore * 0.20
  );

  // Domain mismatch hard cap: < 30% of JD technical skills => cap at 25% max
  const techRatio = filteredJdSkills.length > 0
    ? matchedEntries.length / filteredJdSkills.length
    : (technicalSkillScore / 100);

  if (filteredJdSkills.length > 0 && techRatio < 0.30) {
    overallMatchScore = Math.min(overallMatchScore, 25);
  }
  overallMatchScore = Math.max(0, Math.min(100, overallMatchScore));

  // 7. Brutally honest, data-grounded narrative verdict
  const roleDisplay = (jobTitle || '').trim() || domainLabel(jdDomain.primary);
  const totalReq = filteredJdSkills.length;
  let explanation = '';

  if (totalReq === 0) {
    explanation = `Evaluated against ${roleDisplay}: weighted compatibility is ${overallMatchScore}% based on text alignment (no standard catalog skills were detected in the pasted job description).`;
  } else if (techRatio < 0.30) {
    const missingPreview = missingSkills.slice(0, 6).join(', ');
    const matchedPreview = matchedSkills.length > 0 ? `only ${matchedSkills.join(', ')}` : 'none';
    const domainNote = domainMismatch
      ? `Your resume reflects ${domainLabel(resumeDomain.primary)}, not ${domainLabel(jdDomain.primary)}. `
      : '';
    explanation = `Critical mismatch for ${roleDisplay}: ${domainNote}You matched ${matchedSkills.length} of ${totalReq} required JD skills (${matchedPreview}) and are missing ${missingSkills.length}, including ${missingPreview}. Score is capped due to severe core-skill gaps.`;
  } else if (techRatio < 0.65) {
    explanation = `Partial match for ${roleDisplay}: your resume covers ${matchedSkills.length} of ${totalReq} JD requirements (${technicalSkillScore}%), with ${skillsProvenInWork.length} proven in Experience/Projects. You are missing ${missingSkills.length} requirement(s), notably ${missingSkills.slice(0, 5).join(', ')}.`;
  } else {
    explanation = missingSkills.length > 0
      ? `Strong match for ${roleDisplay}: your resume covers ${matchedSkills.length} of ${totalReq} JD requirements (${technicalSkillScore}%), with ${skillsProvenInWork.length} backed by Experience/Project proof. Remaining gaps: ${missingSkills.slice(0, 5).join(', ')}.`
      : `Very strong match for ${roleDisplay}: your resume matches all ${totalReq} extracted JD requirements (${skillsProvenInWork.length} proven in Experience/Projects).`;
  }

  // 8. Specific, gap-driven improvement recommendations (zero generic filler)
  const recommendations = [];
  if (domainMismatch) {
    recommendations.push(
      `Your resume is positioned for ${domainLabel(resumeDomain.primary)}, whereas this JD targets ${domainLabel(jdDomain.primary)}. Either apply to aligned roles or rebuild your projects and summary around ${domainLabel(jdDomain.primary)}.`
    );
  }
  if (missingCoreSkills.length > 0) {
    recommendations.push(
      `Build hands-on projects demonstrating the missing core ${domainLabel(jdDomain.primary)} requirements: ${missingCoreSkills.map((e) => e.label).slice(0, 6).join(', ')}.`
    );
  } else if (missingSkills.length > 0) {
    recommendations.push(
      `Address missing JD requirements by adding verifiable project or work evidence for: ${missingSkills.slice(0, 6).join(', ')}.`
    );
  }
  if (skillsOnlyListed.length > 0) {
    recommendations.push(
      `These matched skills only appear in passing or in a Skills list without Experience/Project proof: ${skillsOnlyListed.map((e) => e.label).slice(0, 5).join(', ')}. Reference them inside quantified bullet points.`
    );
  }
  if (missingSkills.length > missingCoreSkills.length && missingCoreSkills.length > 0) {
    const secondaryMissing = missingSkills.filter((s) => !missingCoreSkills.some((c) => c.label === s));
    if (secondaryMissing.length > 0) {
      recommendations.push(
        `Secondary tools/keywords absent from your resume: ${secondaryMissing.slice(0, 6).join(', ')}.`
      );
    }
  }
  if (recommendations.length === 0) {
    recommendations.push(
      `All ${totalReq} extracted JD skills appear on your resume. Quantify outcomes around ${matchedSkills.slice(0, 3).join(', ')} to maximize recruiter callback odds.`
    );
  }

  return {
    overallMatchScore,
    breakdown: {
      technicalSkillScore,
      experienceRelevanceScore,
      educationScore,
      keywordMatchScore,
      semanticSimilarity
    },
    matchedSkills,
    missingSkills,
    keywordGaps: missingSkills.slice(0, 8),
    explanation,
    recommendations
  };
}

module.exports = {
  calculateStrictJobMatch,
  SKILL_CATALOG
};

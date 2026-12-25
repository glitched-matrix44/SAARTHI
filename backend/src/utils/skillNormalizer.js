// Canonical skill normalization, category grouping, and curated study links.

const ALIAS_MAP = {
  js: 'JavaScript',
  javascript: 'JavaScript',
  ecmascript: 'JavaScript',
  es6: 'JavaScript',
  ts: 'TypeScript',
  typescript: 'TypeScript',
  py: 'Python',
  python: 'Python',
  java: 'Java',
  'c++': 'C++',
  cpp: 'C++',
  'c#': 'C#',
  csharp: 'C#',
  go: 'Go',
  golang: 'Go',
  rust: 'Rust',
  sql: 'SQL',
  html: 'HTML',
  html5: 'HTML',
  css: 'CSS',
  css3: 'CSS',
  react: 'React',
  reactjs: 'React',
  'react.js': 'React',
  nextjs: 'Next.js',
  'next.js': 'Next.js',
  vue: 'Vue.js',
  vuejs: 'Vue.js',
  'vue.js': 'Vue.js',
  angular: 'Angular',
  node: 'Node.js',
  nodejs: 'Node.js',
  'node.js': 'Node.js',
  express: 'Express.js',
  expressjs: 'Express.js',
  'express.js': 'Express.js',
  fastapi: 'FastAPI',
  django: 'Django',
  flask: 'Flask',
  'spring boot': 'Spring Boot',
  spring: 'Spring Boot',
  tailwind: 'Tailwind CSS',
  tailwindcss: 'Tailwind CSS',
  'tailwind css': 'Tailwind CSS',
  redux: 'Redux',
  'rest api': 'REST APIs',
  'rest apis': 'REST APIs',
  'restful api': 'REST APIs',
  'restful apis': 'REST APIs',
  'restful': 'REST APIs',
  graphql: 'GraphQL',
  postgres: 'PostgreSQL',
  postgresql: 'PostgreSQL',
  mysql: 'MySQL',
  mongo: 'MongoDB',
  mongodb: 'MongoDB',
  mongoose: 'MongoDB',
  redis: 'Redis',
  sqlite: 'SQLite',
  elasticsearch: 'Elasticsearch',
  snowflake: 'Snowflake',
  bigquery: 'BigQuery',
  dynamodb: 'DynamoDB',
  firebase: 'Firebase',
  supabase: 'Supabase',
  aws: 'AWS',
  'amazon web services': 'AWS',
  azure: 'Azure',
  gcp: 'GCP',
  'google cloud': 'GCP',
  'cloud platforms': 'Cloud Platforms',
  docker: 'Docker',
  kubernetes: 'Kubernetes',
  k8s: 'Kubernetes',
  terraform: 'Terraform',
  'ci/cd': 'CI/CD',
  cicd: 'CI/CD',
  'github actions': 'CI/CD',
  jenkins: 'CI/CD',
  git: 'Git',
  github: 'Git',
  linux: 'Linux',
  pytorch: 'PyTorch',
  tensorflow: 'TensorFlow',
  keras: 'Keras',
  sklearn: 'Scikit-learn',
  'scikit learn': 'Scikit-learn',
  'scikit-learn': 'Scikit-learn',
  pandas: 'Pandas',
  numpy: 'NumPy',
  nlp: 'NLP',
  'natural language processing': 'NLP',
  llm: 'LLMs',
  llms: 'LLMs',
  'large language models': 'LLMs',
  rag: 'RAG',
  'retrieval-augmented generation': 'RAG',
  'hugging face': 'Hugging Face',
  huggingface: 'Hugging Face',
  langchain: 'LangChain',
  'deep learning': 'Deep Learning',
  'machine learning': 'Machine Learning',
  'generative ai': 'Generative AI',
  'gen ai': 'Generative AI',
  genai: 'Generative AI',
  'model deployment / mlops': 'MLOps',
  mlops: 'MLOps',
  microservices: 'Microservices',
  dsa: 'DSA',
  'data structures': 'DSA',
  algorithms: 'DSA'
};

const SKILL_CATEGORIES = {
  'Programming Languages': new Set([
    'JavaScript', 'TypeScript', 'Python', 'Java', 'C++', 'C#', 'Go', 'Rust', 'SQL', 'HTML', 'CSS', 'R', 'Scala', 'Kotlin', 'Swift', 'PHP', 'Ruby'
  ]),
  'Frameworks & Libraries': new Set([
    'React', 'Next.js', 'Vue.js', 'Angular', 'Node.js', 'Express.js', 'FastAPI', 'Django', 'Flask', 'Spring Boot',
    'Tailwind CSS', 'Redux', 'PyTorch', 'TensorFlow', 'Keras', 'Scikit-learn', 'Pandas', 'NumPy', 'Hugging Face', 'LangChain'
  ]),
  'Databases': new Set([
    'PostgreSQL', 'MySQL', 'MongoDB', 'Redis', 'SQLite', 'Elasticsearch', 'Snowflake', 'BigQuery', 'DynamoDB', 'Firebase', 'Supabase'
  ]),
  'Cloud & DevOps Tools': new Set([
    'AWS', 'Azure', 'GCP', 'Cloud Platforms', 'Docker', 'Kubernetes', 'Terraform', 'CI/CD', 'Git', 'Linux', 'MLOps'
  ])
};

const LEARNING_RESOURCES = {
  JavaScript: { title: 'MDN JavaScript Guide', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide' },
  TypeScript: { title: 'TypeScript Handbook', url: 'https://www.typescriptlang.org/docs/handbook/intro.html' },
  Python: { title: 'Official Python Tutorial', url: 'https://docs.python.org/3/tutorial/' },
  Java: { title: 'Dev.java Official Learn Portal', url: 'https://dev.java/learn/' },
  React: { title: 'React Official Docs', url: 'https://react.dev/learn' },
  'Node.js': { title: 'Node.js Learn Docs', url: 'https://nodejs.org/en/learn/getting-started/introduction-to-nodejs' },
  'REST APIs': { title: 'MDN HTTP & REST Guide', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP' },
  SQL: { title: 'SQLBolt Interactive Tutorial', url: 'https://sqlbolt.com/' },
  PostgreSQL: { title: 'PostgreSQL Tutorial', url: 'https://www.postgresql.org/docs/current/tutorial.html' },
  MongoDB: { title: 'MongoDB University Free Courses', url: 'https://learn.mongodb.com/' },
  Redis: { title: 'Redis Documentation', url: 'https://redis.io/docs/latest/' },
  Docker: { title: 'Docker Getting Started', url: 'https://docs.docker.com/get-started/' },
  Kubernetes: { title: 'Kubernetes Tutorials', url: 'https://kubernetes.io/docs/tutorials/' },
  'CI/CD': { title: 'GitHub Actions Docs', url: 'https://docs.github.com/en/actions' },
  AWS: { title: 'AWS Skill Builder', url: 'https://skillbuilder.aws/' },
  GCP: { title: 'Google Cloud Skills Boost', url: 'https://www.cloudskillsboost.google/' },
  Azure: { title: 'Microsoft Learn Azure', url: 'https://learn.microsoft.com/en-us/azure/' },
  PyTorch: { title: 'PyTorch Official Tutorials', url: 'https://pytorch.org/tutorials/' },
  TensorFlow: { title: 'TensorFlow Tutorials', url: 'https://www.tensorflow.org/tutorials' },
  'Scikit-learn': { title: 'Scikit-learn User Guide', url: 'https://scikit-learn.org/stable/user_guide.html' },
  NLP: { title: 'Hugging Face NLP Course', url: 'https://huggingface.co/learn/nlp-course' },
  LLMs: { title: 'Hugging Face LLM Course', url: 'https://huggingface.co/learn/llm-course' },
  RAG: { title: 'LangChain RAG Tutorial', url: 'https://python.langchain.com/docs/tutorials/rag/' },
  'Hugging Face': { title: 'Hugging Face Docs', url: 'https://huggingface.co/docs' },
  Pandas: { title: 'Pandas Getting Started', url: 'https://pandas.pydata.org/docs/getting_started/index.html' },
  NumPy: { title: 'NumPy Quickstart', url: 'https://numpy.org/doc/stable/user/quickstart.html' },
  MLOps: { title: 'Made With ML — MLOps', url: 'https://madewithml.com/' },
  DSA: { title: 'LeetCode Interview Crash Course', url: 'https://leetcode.com/explore/' }
};

function normalizeSkillName(raw) {
  const cleaned = String(raw || '').trim().replace(/\s+/g, ' ');
  if (!cleaned) return '';
  const key = cleaned.toLowerCase().replace(/[.,;:]+$/, '').trim();
  if (ALIAS_MAP[key]) return ALIAS_MAP[key];
  // Preserve acronyms/known mixed-case; otherwise title-case words cleanly
  if (/[A-Z]{2,}/.test(cleaned)) return cleaned;
  return cleaned
    .split(' ')
    .map((w) => (w.length > 0 ? w[0].toUpperCase() + w.slice(1).toLowerCase() : w))
    .join(' ');
}

function getSkillCategory(canonicalSkill) {
  for (const [category, set] of Object.entries(SKILL_CATEGORIES)) {
    if (set.has(canonicalSkill)) return category;
  }
  return 'Other & Domain Concepts';
}

function getLearningResource(canonicalSkill) {
  if (LEARNING_RESOURCES[canonicalSkill]) return LEARNING_RESOURCES[canonicalSkill];
  return {
    title: `Search ${canonicalSkill} Docs & Practice`,
    url: `https://www.google.com/search?q=${encodeURIComponent(`${canonicalSkill} official documentation tutorial`)}`
  };
}

module.exports = {
  normalizeSkillName,
  getSkillCategory,
  getLearningResource
};

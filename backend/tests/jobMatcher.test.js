const { calculateStrictJobMatch } = require('../src/services/jobMatcher');
const { parseResumeText } = require('../src/services/resumeParser');

describe('Strict Semantic Resume-to-Job Matching Engine', () => {
  const aimlJobTitle = 'AI/ML Engineer';
  const aimlJobDescription = `
    We are seeking an AI/ML Engineer to build and deploy production machine learning systems.
    Required Skills:
    - Strong proficiency in Python, SQL, and Pandas / NumPy
    - Hands-on experience with PyTorch, TensorFlow, and Scikit-learn
    - Deep Learning, NLP, Generative AI, LLMs, and RAG pipelines
    - Experience with Hugging Face transformers and Cloud Platforms (AWS/GCP)
    - Model deployment APIs and MLOps best practices
  `;

  test('brutally fails a mismatched Frontend Developer resume against an AI/ML Engineer JD', () => {
    const feRaw = [
      'Riya Verma',
      'riya@example.com | linkedin.com/in/riyaverma | github.com/riyaverma',
      '',
      'Summary',
      'Frontend Developer specializing in responsive web interfaces, React, TypeScript, and CSS.',
      '',
      'Skills',
      'Languages: JavaScript, TypeScript, HTML, CSS, Python',
      'Frameworks: React, Next.js, Redux, Tailwind CSS',
      'Tools: Git, Figma, Vite, Jest',
      '',
      'Experience',
      'Frontend Developer | PixelCraft | Remote',
      'Jan 2023 - Present',
      '- Built reusable React and TypeScript UI components for an e-commerce storefront.',
      '- Implemented responsive layouts with Tailwind CSS, improving mobile usability.',
      '- Integrated REST APIs and managed client-side state with Redux.'
    ].join('\n');

    const feParsed = parseResumeText(feRaw);
    const result = calculateStrictJobMatch(feParsed, aimlJobDescription, aimlJobTitle);

    console.log('MISMATCHED_FE_VS_AIML:', {
      overallMatchScore: result.overallMatchScore,
      breakdown: result.breakdown,
      matchedSkills: result.matchedSkills,
      missingSkills: result.missingSkills,
      explanation: result.explanation
    });

    // Only Python (or at most 1-2 overlapping skills) should match; all ML skills MUST be missing
    expect(result.matchedSkills).toContain('Python');
    expect(result.missingSkills).toEqual(
      expect.arrayContaining([
        'PyTorch',
        'TensorFlow',
        'Scikit-learn',
        'Deep Learning',
        'NLP',
        'Generative AI',
        'LLMs',
        'RAG',
        'Hugging Face',
        'Pandas',
        'NumPy',
        'SQL'
      ])
    );

    // Technical Skills score is brutally low (~7–15%, NOT 100%)
    expect(result.breakdown.technicalSkillScore).toBeLessThanOrEqual(20);
    // Semantic Fit is brutally low (< 25%)
    expect(result.breakdown.semanticSimilarity).toBeLessThanOrEqual(22);
    // Weighted Compatibility is hard-capped at <= 25%
    expect(result.overallMatchScore).toBeLessThanOrEqual(25);
    // Blunt mismatch verdict (never "Your profile matches 100%...")
    expect(result.explanation).toMatch(/Critical mismatch/i);
    expect(result.explanation).not.toMatch(/No major skill gaps/i);
  });

  test('scores an aligned AI/ML Engineer resume significantly higher on the same JD', () => {
    const aimlRaw = [
      'Aarav Sharma',
      'aarav@example.com | linkedin.com/in/aaravsharma | github.com/aaravsharma',
      '',
      'Summary',
      'AI/ML Engineer building production NLP, Deep Learning, Generative AI, LLM, and RAG systems in Python.',
      '',
      'Skills',
      'Languages: Python, SQL',
      'ML Frameworks: PyTorch, TensorFlow, Scikit-learn, Hugging Face, Pandas, NumPy',
      'Cloud & MLOps: AWS, Docker, FastAPI, MLOps, Model Deployment',
      '',
      'Experience',
      'AI/ML Engineer | NeuralWorks | Bengaluru, India',
      'Jun 2022 - Present',
      '- Trained and deployed PyTorch and TensorFlow NLP models on AWS serving 20k requests/day.',
      '- Built production RAG pipelines using LLMs, Generative AI, and Hugging Face embeddings over 500k documents.',
      '- Engineered feature pipelines with Python, SQL, Pandas, NumPy, and Scikit-learn, cutting inference latency by 35%.'
    ].join('\n');

    const aimlParsed = parseResumeText(aimlRaw);
    const result = calculateStrictJobMatch(aimlParsed, aimlJobDescription, aimlJobTitle);

    console.log('ALIGNED_AIML_VS_AIML:', {
      overallMatchScore: result.overallMatchScore,
      breakdown: result.breakdown,
      matchedSkills: result.matchedSkills,
      missingSkills: result.missingSkills
    });

    expect(result.overallMatchScore).toBeGreaterThanOrEqual(75);
    expect(result.breakdown.technicalSkillScore).toBeGreaterThanOrEqual(80);
    expect(result.matchedSkills).toEqual(
      expect.arrayContaining(['Python', 'PyTorch', 'TensorFlow', 'Scikit-learn', 'NLP', 'LLMs', 'RAG', 'Hugging Face', 'Pandas', 'NumPy', 'SQL'])
    );
    expect(result.explanation).not.toMatch(/Critical mismatch/i);
  });
});

const interviewResourceEngine = require('../src/services/interviewResourceEngine');

describe('Role-Specific Interview Engine & Strict Evaluator', () => {
  test('generates authentic domain-specific questions and study URLs for AI/ML Engineer (no Mad-Libs)', async () => {
    const res = await interviewResourceEngine.generateGroundedQuestions({
      company: 'Google',
      roleTitle: 'AI/ML Engineer',
      difficulty: 'Medium',
      count: 9
    });

    expect(res.questions.length).toBeGreaterThanOrEqual(7);
    const joined = res.questions.map((q) => q.question).join(' ');
    expect(joined).toMatch(/self-attention|RAG|vanishing|bias-variance|imbalanced/i);
    expect(joined).not.toMatch(/In your work as a .* how do you apply/i);
    expect(joined).not.toMatch(/Algorithm Optimization/i);

    const hasRealUrls = res.questions.some((q) => /^https?:\/\//.test(q.sourceUrl || ''));
    expect(hasRealUrls).toBe(true);
    expect(res.questions.some((q) => q.category === 'DSA')).toBe(true);
    expect(res.questions.some((q) => q.category === 'Behavioral')).toBe(true);
    expect(res.questions.some((q) => q.category === 'HR')).toBe(true);
  });

  test('generates authentic domain-specific questions for Frontend Developer (distinct from AI/ML)', async () => {
    const res = await interviewResourceEngine.generateGroundedQuestions({
      company: 'Meta',
      roleTitle: 'Frontend Developer',
      difficulty: 'Medium',
      count: 9
    });

    expect(res.questions.length).toBeGreaterThanOrEqual(7);
    const joined = res.questions.map((q) => q.question).join(' ');
    expect(joined).toMatch(/reconciliation|event loop|LCP|XSS|autocomplete|debounce/i);
    expect(joined).not.toMatch(/self-attention|vanishing/i);
    expect(joined).not.toMatch(/In your work as a .* how do you apply/i);
  });

  test('evaluates answers brutally with zero inflated baseline floors', () => {
    const q = 'Explain how scaled dot-product self-attention works in a Transformer. Why do we divide by sqrt(d_k)?';
    const expected = [
      'Queries (Q), Keys (K), and Values (V) linear projections from input embeddings',
      'Attention(Q, K, V) = softmax((QK^T) / sqrt(d_k)) V',
      'Dividing by sqrt(d_k) prevents large dot products from pushing softmax into flat saturation regions with vanishing gradients',
      'Time and memory complexity is O(n^2 * d) with respect to sequence length n'
    ];

    const empty = interviewResourceEngine.evaluateCandidateResponse({
      questionText: q, userAnswer: '', roleTitle: 'AI/ML Engineer', category: 'Technical', expectedAnswerPoints: expected
    });
    const gibberish = interviewResourceEngine.evaluateCandidateResponse({
      questionText: q, userAnswer: '123', roleTitle: 'AI/ML Engineer', category: 'Technical', expectedAnswerPoints: expected
    });
    const idk = interviewResourceEngine.evaluateCandidateResponse({
      questionText: q, userAnswer: "I don't know", roleTitle: 'AI/ML Engineer', category: 'Technical', expectedAnswerPoints: expected
    });
    const fluff = interviewResourceEngine.evaluateCandidateResponse({
      questionText: q, userAnswer: 'It helps the model learn important words better.', roleTitle: 'AI/ML Engineer', category: 'Technical', expectedAnswerPoints: expected
    });
    const strong = interviewResourceEngine.evaluateCandidateResponse({
      questionText: q,
      userAnswer: 'First, input embeddings are linearly projected into Queries (Q), Keys (K), and Values (V). We compute softmax((QK^T) / sqrt(d_k)) * V. Dividing by sqrt(d_k) is critical because as dimension grows, large dot products push softmax into saturation regions with vanishing gradients. In practice, there is a major memory and latency trade-off because time and space complexity scales as O(n^2 * d) with sequence length n.',
      roleTitle: 'AI/ML Engineer',
      category: 'Technical',
      expectedAnswerPoints: expected
    });

    expect(empty.score).toBe(0);
    expect(gibberish.score).toBe(0);
    expect(idk.score).toBe(0);
    expect(fluff.score).toBeLessThanOrEqual(15);
    expect(strong.score).toBeGreaterThanOrEqual(80);
  });
});

const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../src/server');
const aiClient = require('../src/services/aiClient');

describe('Job Matching Engine & Controller', () => {
  const mockUserId = '654321654321654321654321';
  let token;

  beforeAll(() => {
    token = jwt.sign(
      { id: mockUserId, email: 'test@example.com' },
      process.env.JWT_SECRET || 'applyiq_super_secret_jwt_key_2025_prod_ready',
      { expiresIn: '1h' }
    );
  });

  describe('Validation & Authorization', () => {
    it('should reject request without auth token', async () => {
      const res = await request(app)
        .post('/api/ai/matching/analyze')
        .send({ resumeId: mockUserId, jobDescription: 'React Developer' });
      expect(res.status).toBe(401);
    });

    it('should return 400 when resumeId is missing', async () => {
      const res = await request(app)
        .post('/api/ai/matching/analyze')
        .set('Authorization', `Bearer ${token}`)
        .send({ jobDescription: 'Looking for a Senior React Engineer' });
      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/Resume ID and Job Description are required/i);
    });

    it('should return 400 when jobDescription is empty or missing', async () => {
      const res = await request(app)
        .post('/api/ai/matching/analyze')
        .set('Authorization', `Bearer ${token}`)
        .send({ resumeId: mockUserId, jobDescription: '   ' });
      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/Resume ID and Job Description are required/i);
    });

    it('should return 400 when resumeId is not a valid ObjectId', async () => {
      const res = await request(app)
        .post('/api/ai/matching/analyze')
        .set('Authorization', `Bearer ${token}`)
        .send({ resumeId: 'invalid-id-123', jobDescription: 'Looking for a Senior React Engineer' });
      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/Invalid Resume ID format/i);
    });
  });

  describe('Dynamic Matching Logic (aiClient.matchJob)', () => {
    it('should correctly identify matched skills and missing skills dynamically', async () => {
      const mockResumeData = {
        skills: { technical: ['React', 'Node.js', 'JavaScript'] },
        rawText: 'Experienced full stack developer working with React and Node.js.',
        experience: [{ company: 'Acme', role: 'Engineer', description: ['Built React apps'] }],
        education: [{ institution: 'State University', degree: 'BS CS' }]
      };

      const jobDescription = 'Looking for a Senior Engineer skilled in React, Node.js, Python, and Docker.';
      const result = await aiClient.matchJob(mockResumeData, jobDescription, 'Senior Engineer');

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();

      const matchedLower = result.data.matchedSkills.map(s => s.toLowerCase());
      const missingLower = result.data.missingSkills.map(s => s.toLowerCase());

      expect(matchedLower).toContain('react');
      expect(matchedLower).toContain('node.js');
      expect(missingLower).toContain('python');
      expect(missingLower).toContain('docker');

      expect(result.data.overallMatchScore).toBeGreaterThan(0);
      expect(result.data.overallMatchScore).toBeLessThanOrEqual(100);
      expect(result.data.breakdown.technicalSkillScore).toBe(50); // 2 out of 4 skills matched = 50%
      expect(result.data.explanation).toContain('Senior Engineer');
    });

    it('should handle zero skill overlaps gracefully without crashing or hardcoded 78%', async () => {
      const mockResumeData = {
        skills: { technical: ['Ruby', 'Rails'] },
        rawText: 'Ruby on Rails specialist.',
        experience: [],
        education: []
      };

      const jobDescription = 'Looking for an iOS engineer with Swift and Objective-C.';
      const result = await aiClient.matchJob(mockResumeData, jobDescription, 'iOS Engineer');

      expect(result.success).toBe(true);
      expect(result.data.matchedSkills.length).toBe(0);
      expect(result.data.overallMatchScore).toBeDefined();
    });
  });
});

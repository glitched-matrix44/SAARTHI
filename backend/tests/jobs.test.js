const request = require('supertest');
const app = require('../src/server');
const { generateAccessToken } = require('../src/utils/tokenUtils');

describe('Job Endpoints Access Control & URL Validation', () => {
  const dummyUserId = '654321654321654321654321';
  const token = generateAccessToken(dummyUserId, 'user');

  it('GET /api/jobs should return 401 when no token is supplied', async () => {
    const res = await request(app).get('/api/jobs');
    expect(res.statusCode).toEqual(401);
  });

  it('POST /api/jobs should block unauthorized creation', async () => {
    const res = await request(app)
      .post('/api/jobs')
      .send({ company: 'Acme Corp', title: 'Senior Engineer' });
    expect(res.statusCode).toEqual(401);
  });

  it('POST /api/jobs/verify-url should reject unauthenticated requests with 401', async () => {
    const res = await request(app)
      .post('/api/jobs/verify-url')
      .send({ url: 'https://example.com/job' });
    expect(res.statusCode).toEqual(401);
  });

  it('POST /api/jobs/verify-url should reject invalid URL format "hello123"', async () => {
    const res = await request(app)
      .post('/api/jobs/verify-url')
      .set('Authorization', `Bearer ${token}`)
      .send({ url: 'hello123' });
    expect(res.statusCode).toEqual(400);
    expect(res.body.success).toBe(false);
  });

  it('POST /api/jobs/verify-url should reject SSRF attempt to localhost', async () => {
    const res = await request(app)
      .post('/api/jobs/verify-url')
      .set('Authorization', `Bearer ${token}`)
      .send({ url: 'http://localhost:5000/api/users' });
    expect(res.statusCode).toEqual(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/forbidden|prohibited|local/i);
  });
});

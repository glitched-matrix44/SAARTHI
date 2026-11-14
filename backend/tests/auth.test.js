const request = require('supertest');
const app = require('../src/server');

describe('Auth & System Health Endpoints', () => {
  it('GET /api/health should return 200 and healthy status', async () => {
    const res = await request(app).get('/api/health');
    expect(res.statusCode).toEqual(200);
    expect(res.body.status).toEqual('healthy');
  });

  it('POST /api/auth/register should fail with invalid payload', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'not-an-email', password: '123' });
    expect(res.statusCode).toEqual(400);
    expect(res.body.success).toBe(false);
  });

  it('GET /api/dashboard/stats should reject unauthenticated requests with 401', async () => {
    const res = await request(app).get('/api/dashboard/stats');
    expect(res.statusCode).toEqual(401);
  });
});

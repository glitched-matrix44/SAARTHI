const request = require('supertest');
const app = require('../src/server');

describe('Job Endpoints Access Control', () => {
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
});

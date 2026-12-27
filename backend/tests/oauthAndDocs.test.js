const emailService = require('../src/services/emailService');
const { getGoogleAuthUrl } = require('../src/controllers/integrationController');

function mockRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(payload) { this.body = payload; return this; }
  };
}

describe('Google OAuth URL Builder & Config Validation', () => {
  const origEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...origEnv };
  });

  test('returns 503 JSON error when Google OAuth credentials are missing', async () => {
    delete process.env.GOOGLE_CLIENT_ID;
    delete process.env.GOOGLE_CLIENT_SECRET;

    const res = mockRes();
    await getGoogleAuthUrl({ user: { id: '507f1f77bcf86cd799439011' } }, res, jest.fn());
    expect(res.statusCode).toBe(503);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/not configured/i);
  });

  test('builds a properly URL-encoded Google OAuth consent URL with signed state', () => {
    process.env.GOOGLE_CLIENT_ID = '  test-client-id.apps.googleusercontent.com  ';
    process.env.GOOGLE_CLIENT_SECRET = '  test-secret  ';
    process.env.GOOGLE_REDIRECT_URI = '  http://localhost:5000/api/integrations/google/callback  ';

    const urlStr = emailService.getAuthUrl('507f1f77bcf86cd799439011');
    const parsed = new URL(urlStr);

    expect(parsed.origin + parsed.pathname).toBe('https://accounts.google.com/o/oauth2/v2/auth');
    expect(parsed.searchParams.get('client_id')).toBe('test-client-id.apps.googleusercontent.com');
    expect(parsed.searchParams.get('redirect_uri')).toBe('http://localhost:5000/api/integrations/google/callback');
    expect(parsed.searchParams.get('response_type')).toBe('code');
    expect(parsed.searchParams.get('access_type')).toBe('offline');
    expect(parsed.searchParams.get('prompt')).toBe('consent');
    expect(parsed.searchParams.get('scope')).toContain('https://www.googleapis.com/auth/gmail.readonly');
    expect(parsed.searchParams.get('state')).toBeTruthy();
    expect(urlStr).not.toMatch(/undefined|null/);
  });

  test('dynamically derives redirect_uri from request protocol and host when GOOGLE_REDIRECT_URI is unset', () => {
    process.env.GOOGLE_CLIENT_ID = 'test-client-id.apps.googleusercontent.com';
    process.env.GOOGLE_CLIENT_SECRET = 'test-secret';
    delete process.env.GOOGLE_REDIRECT_URI;
    delete process.env.GOOGLE_CALLBACK_URL;

    const mockReq = {
      protocol: 'http',
      get: (header) => {
        if (header === 'host') return 'saarthi-api.onrender.com';
        if (header === 'x-forwarded-proto') return 'https';
        return undefined;
      }
    };

    const config = emailService.getGoogleConfig(mockReq);
    expect(config.configured).toBe(true);
    expect(config.redirectUri).toBe('https://saarthi-api.onrender.com/api/integrations/google/callback');
  });
});

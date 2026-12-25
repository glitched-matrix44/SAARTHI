const crypto = require('crypto');
const fs = require('fs');
const User = require('../src/models/User');
const Resume = require('../src/models/Resume');
const ResumeVersion = require('../src/models/ResumeVersion');
const Document = require('../src/models/Document');
const UserActivity = require('../src/models/UserActivity');
const mailer = require('../src/services/mailer');
const { generateTailoredResumePdf } = require('../src/services/resumePdfGenerator');
const { forgotPassword, resetPassword } = require('../src/controllers/authController');
const { saveTailoredVersion } = require('../src/controllers/tailoringController');

function mockRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(payload) { this.body = payload; return this; }
  };
}

describe('Password Reset (No Token Exposure) & Tailored Resume PDF Saving', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('forgotPassword stores SHA-256 hash with 15-min expiry and never returns raw token in HTTP response', async () => {
    let savedUser = null;
    const fakeUser = {
      email: 'student@example.com',
      name: 'Student',
      resetPasswordToken: undefined,
      resetPasswordExpires: undefined,
      save: jest.fn(async function () { savedUser = { ...this }; })
    };
    jest.spyOn(User, 'findOne').mockResolvedValue(fakeUser);
    let emailedToken = '';
    jest.spyOn(mailer, 'sendPasswordResetEmail').mockImplementation(async ({ rawToken }) => {
      emailedToken = rawToken;
      return { sent: true };
    });

    const res = mockRes();
    await forgotPassword({ body: { email: 'student@example.com' } }, res, jest.fn());

    expect(res.statusCode).toBe(200);
    expect(res.body.data).toBeNull();
    expect(JSON.stringify(res.body)).not.toContain(emailedToken);
    expect(emailedToken).toMatch(/^[a-f0-9]{64}$/);
    const expectedHash = crypto.createHash('sha256').update(emailedToken).digest('hex');
    expect(savedUser.resetPasswordToken).toBe(expectedHash);
    expect(savedUser.resetPasswordExpires).toBeGreaterThan(Date.now() + 14 * 60 * 1000);
  });

  test('resetPassword validates SHA-256 hash, updates password, and clears token fields', async () => {
    const rawToken = crypto.randomBytes(32).toString('hex');
    const expectedHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const fakeUser = {
      password: 'oldpassword',
      resetPasswordToken: expectedHash,
      resetPasswordExpires: Date.now() + 10 * 60 * 1000,
      save: jest.fn().mockResolvedValue(true)
    };
    jest.spyOn(User, 'findOne').mockImplementation(async (query) => {
      if (query.resetPasswordToken === expectedHash) return fakeUser;
      return null;
    });

    const res = mockRes();
    await resetPassword({ body: { token: rawToken, newPassword: 'newpassword123' } }, res, jest.fn());

    expect(res.statusCode).toBe(200);
    expect(fakeUser.password).toBe('newpassword123');
    expect(fakeUser.resetPasswordToken).toBeUndefined();
    expect(fakeUser.resetPasswordExpires).toBeUndefined();
    expect(fakeUser.save).toHaveBeenCalled();
  });

  test('generateTailoredResumePdf writes a real non-empty PDF file and saveTailoredVersion inserts a Document', async () => {
    const pdfInfo = await generateTailoredResumePdf({
      candidateName: 'Priya Sharma',
      contact: { email: 'priya@example.com', phone: '9999999999' },
      targetRole: 'AI/ML Engineer',
      optimizedSummary: 'ML Engineer focused on PyTorch and production NLP systems.',
      optimizedExperience: [
        { company: 'NeuralWorks', role: 'AI/ML Engineer', tailoredBullets: ['Trained PyTorch models reducing error by 30%.'] }
      ],
      skills: ['Python', 'PyTorch', 'SQL'],
      education: [{ degree: 'B.Tech CSE', institution: 'IIT Delhi', year: '2024' }]
    });

    expect(fs.existsSync(pdfInfo.filePath)).toBe(true);
    expect(pdfInfo.size).toBeGreaterThan(500);
    expect(pdfInfo.title).toMatch(/^Tailored_Resume_AI_ML_Engineer_\d{4}-\d{2}-\d{2}\.pdf$/);
    fs.unlinkSync(pdfInfo.filePath);

    const createdDoc = { _id: 'doc123', title: 'Tailored_Resume_AI_ML_Engineer.pdf', category: 'Resume' };
    jest.spyOn(ResumeVersion, 'create').mockResolvedValue({ _id: 'ver123', versionName: 'Test' });
    jest.spyOn(Resume, 'findOne').mockReturnValue({ lean: () => Promise.resolve(null) });
    jest.spyOn(Document, 'create').mockImplementation(async (payload) => {
      const localPath = require('path').join(__dirname, '..', payload.filePath.replace(/^\//, ''));
      if (fs.existsSync(localPath)) fs.unlinkSync(localPath);
      return { ...createdDoc, ...payload };
    });
    jest.spyOn(UserActivity, 'create').mockResolvedValue({});

    const res = mockRes();
    await saveTailoredVersion({
      user: { id: '507f1f77bcf86cd799439011', name: 'Priya' },
      body: {
        originalResumeId: '507f1f77bcf86cd799439012',
        targetRole: 'AI/ML Engineer',
        optimizedSummary: 'Summary text',
        optimizedExperience: [{ company: 'Acme', role: 'ML', tailoredBullets: ['Built ML pipeline.'] }]
      }
    }, res, jest.fn());

    expect(res.statusCode).toBe(201);
    expect(res.body.message).toBe('Tailored resume saved to Documents!');
    expect(res.body.data.document.category).toBe('Resume');
    expect(res.body.data.document.mimeType).toBe('application/pdf');
  });
});

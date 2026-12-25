const mongoose = require('mongoose');
const JobApplication = require('../src/models/JobApplication');
const JobMatch = require('../src/models/JobMatch');
const MockInterview = require('../src/models/MockInterview');
const Resume = require('../src/models/Resume');
const ResumeAnalysis = require('../src/models/ResumeAnalysis');
const AnalyticsSnapshot = require('../src/models/AnalyticsSnapshot');
const { getAnalyticsOverview } = require('../src/controllers/analyticsController');
const { normalizeSkillName } = require('../src/utils/skillNormalizer');

function mockQuery(result) {
  const q = {
    sort: () => q,
    lean: () => Promise.resolve(result)
  };
  return q;
}

function mockRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(payload) { this.body = payload; return this; }
  };
}

describe('8-Section Analytics Controller & Skill Normalization', () => {
  const userId = new mongoose.Types.ObjectId().toString();

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('normalizes mixed-case and alias skills into canonical names', () => {
    expect(normalizeSkillName('javascript')).toBe('JavaScript');
    expect(normalizeSkillName('Javascript')).toBe('JavaScript');
    expect(normalizeSkillName('JS')).toBe('JavaScript');
    expect(normalizeSkillName('rest apis')).toBe('REST APIs');
    expect(normalizeSkillName('REST API')).toBe('REST APIs');
    expect(normalizeSkillName('RESTful APIs')).toBe('REST APIs');
    expect(normalizeSkillName('nodejs')).toBe('Node.js');
    expect(normalizeSkillName('reactjs')).toBe('React');
    expect(normalizeSkillName('postgres')).toBe('PostgreSQL');
    expect(normalizeSkillName('mongo')).toBe('MongoDB');
  });

  test('returns 200 with clean empty states when user has 0 records', async () => {
    jest.spyOn(JobApplication, 'aggregate').mockResolvedValue([{ statusCounts: [], monthlySubmissions: [] }]);
    jest.spyOn(JobApplication, 'find').mockReturnValue(mockQuery([]));
    jest.spyOn(JobMatch, 'find').mockReturnValue(mockQuery([]));
    jest.spyOn(Resume, 'find').mockReturnValue(mockQuery([]));
    jest.spyOn(ResumeAnalysis, 'find').mockReturnValue(mockQuery([]));
    jest.spyOn(MockInterview, 'find').mockReturnValue(mockQuery([]));
    jest.spyOn(AnalyticsSnapshot, 'find').mockReturnValue(mockQuery([]));
    jest.spyOn(AnalyticsSnapshot, 'findOneAndUpdate').mockResolvedValue({});

    const res = mockRes();
    const next = jest.fn();
    await getAnalyticsOverview({ user: { id: userId } }, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.statusCode).toBe(200);
    const d = res.body.data;
    expect(d.kpis.totalTracked).toBe(0);
    expect(d.kpis.activeCount).toBe(0);
    expect(d.kpis.closedCount).toBe(0);
    expect(d.kpis.interviewRate).toBe(0);
    expect(d.kpis.avgMatchScore).toBeNull();
    expect(d.kpis.latestMatchScore).toBeNull();
    expect(d.kpis.overallReadiness).toBe(0);
    expect(d.performanceInsights.observations[0].type).toBe('insufficient');
    expect(d.skills.strongMatches).toEqual([]);
    expect(d.skills.missingHighDemandSkills).toEqual([]);
    expect(d.priorityUpskillingQueue).toEqual([]);
    expect(d.readiness.history).toEqual([]);
  });

  test('computes all 8 sections with deduplicated skills, insights & readiness delta', async () => {
    const resumeId = new mongoose.Types.ObjectId();
    const oldDate = new Date(Date.now() - 35 * 86400000);
    const recentDate = new Date(Date.now() - 5 * 86400000);

    jest.spyOn(JobApplication, 'aggregate').mockResolvedValue([{
      statusCounts: [
        { _id: 'Applied', count: 1 },
        { _id: 'Interviewing', count: 1 },
        { _id: 'Rejected', count: 1 }
      ],
      monthlySubmissions: [
        { _id: '2026-11', applications: 2, interviews: 0, offers: 0 },
        { _id: '2026-12', applications: 1, interviews: 1, offers: 0 }
      ]
    }]);

    jest.spyOn(JobApplication, 'find').mockReturnValue(mockQuery([
      { _id: new mongoose.Types.ObjectId(), status: 'Applied', statusHistory: [{ status: 'Applied', changedAt: oldDate }] },
      { _id: new mongoose.Types.ObjectId(), status: 'Interviewing', statusHistory: [{ status: 'Applied', changedAt: oldDate }, { status: 'Interviewing', changedAt: recentDate }] },
      { _id: new mongoose.Types.ObjectId(), status: 'Rejected', statusHistory: [{ status: 'Applied', changedAt: oldDate }, { status: 'Rejected', changedAt: recentDate }] }
    ]));

    jest.spyOn(Resume, 'find').mockReturnValue(mockQuery([
      {
        _id: resumeId,
        filename: 'Test_Resume.pdf',
        isPrimary: true,
        parsedData: {
          skills: { technical: ['Javascript', 'Rest Apis', 'React'] },
          experience: [{ description: ['Built REST APIs and React components in JavaScript.'] }],
          projects: [{ name: 'Portal' }]
        }
      }
    ]));

    jest.spyOn(ResumeAnalysis, 'find').mockReturnValue(mockQuery([
      { resumeId, overallScore: 70, atsScore: 75 }
    ]));

    jest.spyOn(JobMatch, 'find').mockReturnValue(mockQuery([
      { overallMatchScore: 64, matchedSkills: ['Javascript', 'JS', 'Rest Apis'], missingSkills: ['Docker', 'postgres'] },
      { overallMatchScore: 42, matchedSkills: ['javascript', 'REST API'], missingSkills: ['docker', 'PostgreSQL'] }
    ]));

    jest.spyOn(MockInterview, 'find').mockReturnValue(mockQuery([
      {
        status: 'completed',
        finalReport: { overallScore: 47 },
        transcript: [{ category: 'DSA', isAttempted: true, scores: { overall: 38 } }]
      }
    ]));

    jest.spyOn(AnalyticsSnapshot, 'find').mockReturnValue(mockQuery([
      { dateKey: '2026-11-24', overallReadiness: 40, resumeStrength: 55, jobCompatibility: 42, interviewPerformance: 30 }
    ]));
    jest.spyOn(AnalyticsSnapshot, 'findOneAndUpdate').mockResolvedValue({});

    const res = mockRes();
    const next = jest.fn();
    await getAnalyticsOverview({ user: { id: userId } }, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.statusCode).toBe(200);
    const d = res.body.data;

    // Section 1 KPIs
    expect(d.kpis.totalTracked).toBe(3);
    expect(d.kpis.activeCount).toBe(2);
    expect(d.kpis.closedCount).toBe(1);
    expect(d.kpis.avgMatchScore).toBe(53);
    expect(d.kpis.latestMatchScore).toBe(64);
    expect(d.kpis.interviewRateDelta).toBe(100);
    expect(d.kpis.readinessDelta).toBe(d.kpis.overallReadiness - 40);

    // Section 5 Insights
    expect(d.performanceInsights.interviewConversionRate).toBe(33.3);
    expect(d.performanceInsights.rejectionRate).toBe(33.3);
    expect(d.performanceInsights.observations.some((o) => /47\/100/.test(o.text))).toBe(true);

    // Section 6 Normalized & Deduplicated Skills
    expect(d.skills.strongMatches.map((s) => s.skill)).toEqual(expect.arrayContaining(['JavaScript', 'REST APIs']));
    expect(d.skills.strongMatches.filter((s) => s.skill === 'JavaScript')).toHaveLength(1);
    expect(d.skills.missingHighDemandSkills.map((s) => s.skill)).toEqual(expect.arrayContaining(['Docker', 'PostgreSQL']));
    expect(d.skills.missingHighDemandSkills.filter((s) => s.skill === 'PostgreSQL')).toHaveLength(1);
    expect(d.skills.groupedMissingSkills['Cloud & DevOps Tools'][0].resource.url).toMatch(/^https?:\/\//);

    // Section 8 Readiness history contains prior + today's snapshot
    expect(d.readiness.history.length).toBeGreaterThanOrEqual(2);
  });
});

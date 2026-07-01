const request = require('supertest');
const { MockAgent } = require('undici');

const { getActiveJobPosts } = require('../src/greenhouseClient');

// Node's built-in global fetch (used by src/greenhouseClient.js) is powered
// by undici. Jest runs each test file in its own vm-context realm, and
// undici's setGlobalDispatcher writes to a symbol registry scoped to that
// realm -- so relying on global dispatcher state to mock fetch is unreliable
// under Jest (the request silently escapes the mock and hits the network).
// Passing the MockAgent explicitly as the `dispatcher` fetch option sidesteps
// that entirely and still exercises the real request/pagination logic.
const GREENHOUSE_ORIGIN = 'https://harvest.greenhouse.io';

jest.mock('../src/integrationsClient', () => ({
  getConnectedIntegrations: jest.fn(),
}));

const { getConnectedIntegrations } = require('../src/integrationsClient');
const { createApp } = require('../src/server');
const { createDb } = require('../src/db');
const { TEST_COMPANY_ID } = require('../src/config');

describe('POST /audit/:companyId', () => {
  let app;
  let db;
  let mockAgent;

  beforeEach(() => {
    process.env.GREENHOUSE_API_KEY = 'test-api-key';

    mockAgent = new MockAgent();
    mockAgent.disableNetConnect();

    db = createDb(':memory:');
    app = createApp({
      db,
      deps: {
        getActiveJobPosts: (apiKey) => getActiveJobPosts(apiKey, { dispatcher: mockAgent }),
      },
    });

    jest.clearAllMocks();
  });

  afterEach(async () => {
    await mockAgent.close();
    db.close();
  });

  it('detects known AI vendors from connected integrations and stores findings', async () => {
    const pool = mockAgent.get(GREENHOUSE_ORIGIN);
    pool
      .intercept({ path: '/v1/job_posts?active=true&per_page=500', method: 'GET' })
      .reply(200, [
        { id: 1, title: 'Software Engineer', active: true },
        { id: 2, title: 'Recruiter', active: true },
      ]);

    getConnectedIntegrations.mockResolvedValue([
      { name: 'HireVue Assessments' },
      { name: 'Slack' },
      { name: 'Paradox' },
    ]);

    const res = await request(app).post(`/audit/${TEST_COMPANY_ID}`).send();

    expect(res.status).toBe(200);
    expect(res.body.activeJobPostCount).toBe(2);
    expect(res.body.connectedIntegrationCount).toBe(3);
    expect(res.body.matchedVendors.slice().sort()).toEqual(['HireVue', 'Paradox']);
    expect(res.body.findings).toHaveLength(2);

    const rows = db
      .prepare('SELECT * FROM audit_findings WHERE company_id = ? ORDER BY tool_name')
      .all(TEST_COMPANY_ID);

    expect(rows).toHaveLength(2);
    expect(rows.map((r) => r.tool_name)).toEqual(['HireVue', 'Paradox']);
    expect(rows.every((r) => r.source === 'integration_detected')).toBe(true);
    expect(rows.every((r) => r.reviewed === 0)).toBe(true);
    expect(rows.every((r) => typeof r.detected_at === 'string' && r.detected_at.length > 0)).toBe(true);
  });

  it('follows Link-header pagination when fetching job posts', async () => {
    const pool = mockAgent.get(GREENHOUSE_ORIGIN);

    pool
      .intercept({ path: '/v1/job_posts?active=true&per_page=500', method: 'GET' })
      .reply(200, [{ id: 1, title: 'Page 1 Job' }], {
        headers: {
          link: `<${GREENHOUSE_ORIGIN}/v1/job_posts?active=true&per_page=500&page=2>; rel="next"`,
        },
      });

    pool
      .intercept({ path: '/v1/job_posts?active=true&per_page=500&page=2', method: 'GET' })
      .reply(200, [{ id: 2, title: 'Page 2 Job' }]);

    getConnectedIntegrations.mockResolvedValue([]);

    const res = await request(app).post(`/audit/${TEST_COMPANY_ID}`).send();

    expect(res.status).toBe(200);
    expect(res.body.activeJobPostCount).toBe(2);
    expect(res.body.matchedVendors).toEqual([]);
  });

  it('returns 404 for a company with no configured API key', async () => {
    const res = await request(app).post('/audit/some-other-company').send();
    expect(res.status).toBe(404);
  });

  it('returns 502 when the Greenhouse API call fails', async () => {
    const pool = mockAgent.get(GREENHOUSE_ORIGIN);
    pool
      .intercept({ path: '/v1/job_posts?active=true&per_page=500', method: 'GET' })
      .reply(401, { message: 'Unauthorized' });

    getConnectedIntegrations.mockResolvedValue([]);

    const res = await request(app).post(`/audit/${TEST_COMPANY_ID}`).send();
    expect(res.status).toBe(502);
  });
});

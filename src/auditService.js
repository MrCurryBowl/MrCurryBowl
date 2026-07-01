const { getActiveJobPosts } = require('./greenhouseClient');
const { getConnectedIntegrations } = require('./integrationsClient');
const { matchVendors } = require('./vendorMatcher');
const { insertFinding } = require('./db');

async function runAudit({
  companyId,
  apiKey,
  db,
  deps = {},
}) {
  const fetchJobPosts = deps.getActiveJobPosts || getActiveJobPosts;
  const fetchIntegrations = deps.getConnectedIntegrations || getConnectedIntegrations;

  const [jobPosts, integrations] = await Promise.all([
    fetchJobPosts(apiKey),
    fetchIntegrations(apiKey),
  ]);

  const integrationNames = integrations.map((i) => (typeof i === 'string' ? i : i.name));
  const matchedVendors = matchVendors(integrationNames);

  const detectedAt = new Date().toISOString();
  const findings = matchedVendors.map((toolName) =>
    insertFinding(db, {
      companyId,
      toolName,
      source: 'integration_detected',
      detectedAt,
    })
  );

  return {
    companyId,
    activeJobPostCount: jobPosts.length,
    connectedIntegrationCount: integrations.length,
    matchedVendors,
    findings,
  };
}

module.exports = { runAudit };

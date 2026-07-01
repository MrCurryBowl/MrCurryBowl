// Single hardcoded test company for now -- one Greenhouse API key per company,
// read from an env var. Replace with a real per-company key lookup (e.g. a
// companies table) once you're onboarding more than one company.
const TEST_COMPANY_ID = 'test-company';

function getApiKeyForCompany(companyId) {
  if (companyId !== TEST_COMPANY_ID) {
    return null;
  }
  return process.env.GREENHOUSE_API_KEY || null;
}

module.exports = { TEST_COMPANY_ID, getApiKeyForCompany };

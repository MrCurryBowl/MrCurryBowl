const express = require('express');
const { getApiKeyForCompany, TEST_COMPANY_ID } = require('./config');
const { runAudit } = require('./auditService');
const { createDb } = require('./db');

function createApp({ db, dbPath, deps } = {}) {
  const app = express();
  app.use(express.json());

  const sharedDb = db || createDb(dbPath);

  app.post('/audit/:companyId', async (req, res) => {
    const { companyId } = req.params;
    const apiKey = getApiKeyForCompany(companyId);

    if (!apiKey) {
      return res.status(404).json({
        error: `No Greenhouse API key configured for company "${companyId}". Only "${TEST_COMPANY_ID}" is configured (via the GREENHOUSE_API_KEY env var).`,
      });
    }

    try {
      const result = await runAudit({ companyId, apiKey, db: sharedDb, deps });
      return res.json(result);
    } catch (err) {
      return res.status(502).json({ error: `Greenhouse audit failed: ${err.message}` });
    }
  });

  return app;
}

module.exports = { createApp };

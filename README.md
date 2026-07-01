# Greenhouse AI Audit Service

Audits a company's Greenhouse account for AI-related hiring vendor usage
(Illinois HB 3773 / California FEHA-CCPA disclosure prep).

## What this does right now

- `POST /audit/:companyId` -- runs an audit for a company.
- Pulls **active job posts** from Greenhouse's real Harvest API
  (`GET /v1/job_posts?active=true`), following pagination via the `Link`
  header.
- Checks connected integrations against `vendors.json`
  (`src/vendorMatcher.js`) and writes one row per match to a local SQLite
  database (`data/audit.db`, table `audit_findings`): `company_id`,
  `tool_name`, `source` (`"integration_detected"`), `detected_at`, `reviewed`
  (defaults to `false`).
- Returns the audit result as JSON.

## Known limitation: integrations are stubbed

Greenhouse's Harvest API has **no endpoint that lists an account's connected
marketplace apps/integrations**. That data only exists as a page in
Greenhouse's UI (Dev Center -> Connected Integrations) -- it's not exposed via
any of the ~28 Harvest API resources (job posts, jobs, candidates,
applications, custom fields, job stages, scorecards, etc.).

`src/integrationsClient.js` is currently a stub that always returns `[]`, so
the audit will run and correctly report **0 connected integrations / 0
matched vendors** until a real data source is wired in. The rest of the
pipeline (fetching job posts, vendor matching, SQLite writes) is real and
tested. When you're ready to fill this in, options include:

- Scanning `job_stages` / `custom_fields` values for vendor name mentions (a
  heuristic, not authoritative -- misses integrations that don't leave text
  traces).
- A manual export/CSV of the Dev Center "Connected Integrations" page.
- Any other Greenhouse product API you have access to that exposes this.

## Setup

```bash
npm install
cp .env.example .env   # then fill in GREENHOUSE_API_KEY
```

## Running the tests (no real credentials needed)

```bash
npm test
```

Tests mock the Greenhouse HTTP call using `undici`'s `MockAgent` (passed in
via the `dispatcher` fetch option) so they exercise the real request/pagination
logic in `src/greenhouseClient.js` without hitting the network. They also
verify rows land correctly in an in-memory SQLite database. See
`test/audit.test.js` and `test/vendorMatcher.test.js`.

## Testing against your real Greenhouse account

1. In Greenhouse, go to **Configure -> Dev Center -> API Credential
   Management** and create a Harvest API key. Grant it at least read access to
   Job Posts (`GET /job_posts`). Note that Harvest v2 key/value API keys and
   Harvest v3 OAuth partner integrations are different auth models -- this
   client uses the v2 Basic Auth key/blank-password scheme described in
   Greenhouse's Harvest API docs.
2. Set the env var:
   ```bash
   export GREENHOUSE_API_KEY=your-real-harvest-api-key
   ```
3. Start the service:
   ```bash
   npm start
   ```
4. Call the endpoint for the hardcoded test company (`test-company` --
   see `src/config.js`):
   ```bash
   curl -X POST http://localhost:3000/audit/test-company
   ```
5. Check `activeJobPostCount` in the response against what you see in your
   Greenhouse job board to sanity-check the pull. `connectedIntegrationCount`
   and `matchedVendors` will be `0` / `[]` until the integrations stub above
   is replaced with a real data source.
6. Inspect stored findings directly:
   ```bash
   sqlite3 data/audit.db "select * from audit_findings;"
   ```

## Adding a second company later

`src/config.js` currently hardcodes a single `test-company` -> one env var
mapping. When you're ready to onboard more companies, replace
`getApiKeyForCompany` with a real lookup (e.g. a `companies` table storing an
encrypted API key per company) rather than adding more env vars.

## Not built yet (by design, this session)

- Claude-based classification of ambiguous tools.
- Notice/disclosure generation.
- Any UI.

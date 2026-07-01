// STUB: Greenhouse's Harvest API has no endpoint that lists an account's
// connected marketplace apps/integrations -- that data only exists on the
// UI-only "Connected Integrations" page in Greenhouse's Dev Center settings
// (confirmed against the public Harvest API resource docs). Until a real
// data source is chosen (manual export, scanning interview stage/custom
// field names, etc.), this always returns an empty list so the rest of the
// pipeline (vendor matching, SQLite writes) can be built and tested now.
async function getConnectedIntegrations(_apiKey) {
  return [];
}

module.exports = { getConnectedIntegrations };

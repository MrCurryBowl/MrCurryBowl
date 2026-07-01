const fs = require('fs');
const path = require('path');

const DEFAULT_VENDORS_PATH = path.join(__dirname, '..', 'vendors.json');

function loadVendors(vendorsPath = DEFAULT_VENDORS_PATH) {
  return JSON.parse(fs.readFileSync(vendorsPath, 'utf8'));
}

function normalize(str) {
  return String(str).toLowerCase().trim();
}

// Substring match (either direction) since a connected integration's display
// name may include extra words, e.g. "HireVue Assessments" vs vendor "HireVue".
function matchVendors(integrationNames, vendors = loadVendors()) {
  const matched = new Set();
  for (const rawName of integrationNames) {
    const name = normalize(rawName);
    if (!name) continue;
    for (const vendor of vendors) {
      const normalizedVendor = normalize(vendor);
      if (name.includes(normalizedVendor) || normalizedVendor.includes(name)) {
        matched.add(vendor);
      }
    }
  }
  return [...matched];
}

module.exports = { loadVendors, matchVendors, DEFAULT_VENDORS_PATH };

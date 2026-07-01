const BASE_URL = process.env.GREENHOUSE_HARVEST_BASE_URL || 'https://harvest.greenhouse.io/v1';

function authHeader(apiKey) {
  return `Basic ${Buffer.from(`${apiKey}:`).toString('base64')}`;
}

// Greenhouse paginates via the RFC-5988 Link header, not by incrementing a
// page query param -- their docs explicitly warn the paging scheme can change.
function parseNextLink(linkHeader) {
  if (!linkHeader) return null;
  for (const part of linkHeader.split(',')) {
    const match = part.match(/<([^>]+)>;\s*rel="next"/);
    if (match) return match[1];
  }
  return null;
}

// `dispatcher` is undici's standard per-request transport override -- left
// undefined in production (uses the default global transport) and supplied
// by tests to route requests through a MockAgent instead of the network.
async function getActiveJobPosts(apiKey, { dispatcher } = {}) {
  let url = `${BASE_URL}/job_posts?active=true&per_page=500`;
  const results = [];

  while (url) {
    const res = await fetch(url, {
      headers: { Authorization: authHeader(apiKey) },
      ...(dispatcher ? { dispatcher } : {}),
    });

    if (!res.ok) {
      throw new Error(`Greenhouse job_posts request failed: ${res.status} ${res.statusText}`);
    }

    results.push(...(await res.json()));
    url = parseNextLink(res.headers.get('link'));
  }

  return results;
}

module.exports = { getActiveJobPosts, parseNextLink, BASE_URL };

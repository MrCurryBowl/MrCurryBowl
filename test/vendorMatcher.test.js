const { matchVendors, loadVendors } = require('../src/vendorMatcher');

describe('matchVendors', () => {
  const vendors = loadVendors();

  it('matches vendor names case-insensitively as substrings', () => {
    const matches = matchVendors(['hirevue assessments', 'SLACK', 'paradox'], vendors);
    expect(matches.slice().sort()).toEqual(['HireVue', 'Paradox']);
  });

  it('returns no matches for unrelated integrations', () => {
    expect(matchVendors(['Zoom', 'DocuSign', 'Slack'], vendors)).toEqual([]);
  });

  it('ignores empty or blank integration names', () => {
    expect(matchVendors(['', '   '], vendors)).toEqual([]);
  });
});

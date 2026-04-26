const {
  resolveTicker,
  getSubmissions,
  getRecentFilings,
  filingUrl
} = require('./lib/sec');
const {
  detectInsiderSelling,
  detectFootnoteAndAuditSignals,
  detectFilingTimeliness,
  aggregateResults
} = require('./lib/rules');

async function fetchTextSample(url) {
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'red-flag-detector/1.0 (public tooling)' }
    });
    if (!res.ok) return '';
    const txt = await res.text();
    return txt.slice(0, 200000);
  } catch {
    return '';
  }
}

module.exports = async (req, res) => {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const ticker = String(req.query.ticker || '').trim().toUpperCase();
    if (!ticker) return res.status(400).json({ error: 'Ticker is required' });

    const company = await resolveTicker(ticker);
    const submissions = await getSubmissions(company.cik);

    const filings = getRecentFilings(submissions, ['10-K', '10-Q', '8-K', '4', 'DEF 14A', 'NT 10-Q', 'NT 10-K'], 100)
      .map((f) => ({
        ...f,
        url: filingUrl(company.cik, f.accessionNumber, f.primaryDocument)
      }));

    const form4 = filings.filter((f) => f.form === '4');
    const textFilings = filings.filter((f) => ['10-K', '10-Q', '8-K'].includes(f.form)).slice(0, 6);

    const textSnippets = [];
    for (const f of textFilings) {
      const text = await fetchTextSample(f.url);
      if (text) {
        textSnippets.push({ form: f.form, filingDate: f.filingDate, url: f.url, text });
      }
    }

    const results = [
      detectInsiderSelling(form4),
      detectFootnoteAndAuditSignals(textSnippets),
      detectFilingTimeliness(filings)
    ];

    const out = aggregateResults(results);

    return res.status(200).json({
      ticker: company.ticker,
      companyName: company.companyName,
      analyzedAt: new Date().toISOString(),
      ...out,
      limitations: [
        'V1 uses deterministic pattern matching on filing text, not full semantic analysis.',
        'Free transcript and lien datasets are not fully integrated in this release.',
        'Results are a screening aid and may miss context.'
      ]
    });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Unexpected error' });
  }
};

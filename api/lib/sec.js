const SEC_BASE = 'https://data.sec.gov';
const SEC_ARCHIVES = 'https://www.sec.gov/Archives';

function getUserAgent() {
  const appName = process.env.APP_USER_AGENT_NAME || 'red-flag-detector';
  const email = process.env.SEC_USER_AGENT_EMAIL || 'no-contact-provided@example.com';
  return `${appName}/1.0 (${email})`;
}

async function secFetchJson(url) {
  const res = await fetch(url, {
    headers: {
      'User-Agent': getUserAgent(),
      'Accept-Encoding': 'gzip, deflate',
      Accept: 'application/json'
    }
  });
  if (!res.ok) {
    throw new Error(`SEC request failed (${res.status}) for ${url}`);
  }
  return res.json();
}

function cik10(cik) {
  return String(cik).padStart(10, '0');
}

async function resolveTicker(ticker) {
  const map = await secFetchJson(`${SEC_BASE}/files/company_tickers.json`);
  const match = Object.values(map).find((x) => x.ticker?.toUpperCase() === ticker.toUpperCase());
  if (!match) throw new Error(`Ticker ${ticker} not found in SEC mapping.`);
  return {
    ticker: match.ticker,
    companyName: match.title,
    cik: cik10(match.cik_str)
  };
}

async function getSubmissions(cik) {
  return secFetchJson(`${SEC_BASE}/submissions/CIK${cik}.json`);
}

function filingUrl(cik, accession, primaryDoc) {
  const cleanAccession = accession.replace(/-/g, '');
  return `${SEC_ARCHIVES}/edgar/data/${Number(cik)}/${cleanAccession}/${primaryDoc}`;
}

function getRecentFilings(submissions, forms, maxItems = 40) {
  const recent = submissions?.filings?.recent;
  if (!recent?.form) return [];
  const out = [];
  for (let i = 0; i < recent.form.length; i += 1) {
    if (!forms.includes(recent.form[i])) continue;
    out.push({
      form: recent.form[i],
      filingDate: recent.filingDate[i],
      accessionNumber: recent.accessionNumber[i],
      primaryDocument: recent.primaryDocument[i]
    });
  }
  return out.slice(0, maxItems);
}

module.exports = {
  resolveTicker,
  getSubmissions,
  getRecentFilings,
  filingUrl,
  secFetchJson,
  getUserAgent
};

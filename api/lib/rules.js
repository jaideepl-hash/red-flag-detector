const LOOKBACK_DAYS = 370;

function daysBetween(a, b) {
  const d1 = new Date(a).getTime();
  const d2 = new Date(b).getTime();
  return Math.floor((d2 - d1) / (1000 * 60 * 60 * 24));
}

function withinLookback(dateIso) {
  return daysBetween(dateIso, new Date().toISOString().slice(0, 10)) <= LOOKBACK_DAYS;
}

function scoreFromFlags(flags, weight) {
  if (!flags.length) return 0;
  const severity = flags.reduce((acc, f) => acc + (f.severity === 'high' ? 1 : 0.5), 0);
  return Math.min(weight, Math.round((severity / 3) * weight));
}

function detectInsiderSelling(form4Filings) {
  const recent = form4Filings.filter((f) => withinLookback(f.filingDate));
  const count = recent.length;
  const flags = [];
  if (count >= 8) {
    flags.push({
      title: 'Heavy recent insider activity (Form 4 volume)',
      severity: 'high',
      whyFlagged: `${count} Form 4 filings in the last ~4 quarters may indicate elevated insider trading activity.`,
      evidence: recent.slice(0, 3).map((f) => ({ source: 'SEC Form 4', date: f.filingDate, form: f.form, url: f.url }))
    });
  } else if (count >= 4) {
    flags.push({
      title: 'Moderate insider activity spike',
      severity: 'medium',
      whyFlagged: `${count} Form 4 filings in the last ~4 quarters.`,
      evidence: recent.slice(0, 2).map((f) => ({ source: 'SEC Form 4', date: f.filingDate, form: f.form, url: f.url }))
    });
  }

  return {
    category: 'Insider Trading',
    flags,
    score: scoreFromFlags(flags, 30),
    detail: {
      category: 'Insider Trading',
      check: 'Form 4 filing frequency',
      outcome: count ? `${count} Form 4 filings observed in lookback period.` : 'No Form 4 filings observed in lookback period.',
      evidence: recent.slice(0, 5).map((f) => ({ source: 'SEC Form 4', date: f.filingDate, url: f.url }))
    }
  };
}

function detectFootnoteAndAuditSignals(textSnippets) {
  const patterns = [
    { re: /going concern/i, title: 'Going concern language detected', severity: 'high' },
    { re: /material weakness/i, title: 'Material weakness disclosed', severity: 'high' },
    { re: /covenant breach|waiver/i, title: 'Debt covenant stress language', severity: 'high' },
    { re: /related party transaction/i, title: 'Related-party transaction language', severity: 'medium' },
    { re: /adverse opinion|qualified opinion|disclaimer of opinion/i, title: 'Potentially negative audit opinion language', severity: 'high' }
  ];

  const flags = [];
  for (const s of textSnippets) {
    for (const p of patterns) {
      if (p.re.test(s.text)) {
        flags.push({
          title: p.title,
          severity: p.severity,
          whyFlagged: `Matched keyword pattern in ${s.form} filing text.`,
          evidence: [{ source: `SEC ${s.form}`, date: s.filingDate, form: s.form, url: s.url }]
        });
      }
    }
  }

  return {
    category: 'Footnotes & Audit',
    flags,
    score: scoreFromFlags(flags, 45),
    detail: {
      category: 'Footnotes & Audit',
      check: 'Keyword scan in recent 10-Q/10-K/8-K text',
      outcome: flags.length ? `${flags.length} potential concern patterns matched.` : 'No high-risk keyword patterns matched in fetched text.',
      evidence: textSnippets.slice(0, 5).map((s) => ({ source: `SEC ${s.form}`, date: s.filingDate, url: s.url }))
    }
  };
}

function detectFilingTimeliness(filings) {
  const late8k = filings.filter((f) => f.form === 'NT 10-Q' || f.form === 'NT 10-K');
  const flags = late8k.map((f) => ({
    title: 'Late periodic filing notice detected',
    severity: 'medium',
    whyFlagged: `${f.form} indicates delayed filing.`,
    evidence: [{ source: `SEC ${f.form}`, date: f.filingDate, form: f.form, url: f.url }]
  }));

  return {
    category: 'Disclosure Quality',
    flags,
    score: scoreFromFlags(flags, 10),
    detail: {
      category: 'Disclosure Quality',
      check: 'NT filing presence',
      outcome: flags.length ? `${flags.length} late-filing notices found.` : 'No NT late filing notices found.',
      evidence: late8k.slice(0, 3).map((f) => ({ source: `SEC ${f.form}`, date: f.filingDate, url: f.url }))
    }
  };
}

function aggregateResults(results) {
  const categoryScores = {};
  const detailedReport = [];
  let overallScore = 0;
  const allFlags = [];

  for (const r of results) {
    categoryScores[r.category] = r.score;
    overallScore += r.score;
    detailedReport.push(r.detail);
    allFlags.push(...r.flags);
  }

  overallScore = Math.min(100, overallScore);

  const topFlags = allFlags
    .sort((a, b) => (a.severity === 'high' ? 1 : 0) < (b.severity === 'high' ? 1 : 0) ? 1 : -1)
    .slice(0, 3);

  return { overallScore, categoryScores, detailedReport, topFlags };
}

module.exports = {
  detectInsiderSelling,
  detectFootnoteAndAuditSignals,
  detectFilingTimeliness,
  aggregateResults
};

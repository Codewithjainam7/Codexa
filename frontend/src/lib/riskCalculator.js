/**
 * Weighted risk score calculator based on finding severities.
 */
const SEVERITY_WEIGHTS = {
  CRITICAL: 25,
  HIGH: 10,
  MEDIUM: 3,
  LOW: 1,
  INFO: 0,
};

export function calculateRiskScore(findings = []) {
  if (!findings || findings.length === 0) return 0;
  const rawScore = findings.reduce((acc, f) => {
    const sev = (f.severity || 'LOW').toUpperCase();
    return acc + (SEVERITY_WEIGHTS[sev] || 1);
  }, 0);
  return Math.min(100, Math.round(rawScore));
}

export function getRiskLevel(score) {
  if (score >= 75) return { label: 'CRITICAL', color: 'rose' };
  if (score >= 40) return { label: 'HIGH', color: 'orange' };
  if (score >= 15) return { label: 'MEDIUM', color: 'amber' };
  return { label: 'LOW', color: 'emerald' };
}

export function calculateSeverityBreakdown(findings = []) {
  const counts = { critical: 0, high: 0, medium: 0, low: 0, info: 0, total: 0 };
  for (const f of findings || []) {
    const key = String(f.severity || 'INFO').toLowerCase();
    if (key in counts && key !== 'total') {
      counts[key] += 1;
    } else {
      counts.info += 1;
    }
    counts.total += 1;
  }
  return counts;
}

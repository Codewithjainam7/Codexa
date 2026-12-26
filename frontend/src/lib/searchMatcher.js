/**
 * Multi-token fuzzy-like search matcher for findings and files.
 */
export function matchSearchQuery(text, query) {
  if (!query || !query.trim()) return true;
  if (!text) return false;

  const target = text.toLowerCase();
  const tokens = query.toLowerCase().trim().split(/\s+/);
  return tokens.every(token => target.includes(token));
}

export function matchFindingFields(finding, query) {
  if (!query || !query.trim()) return true;
  if (!finding) return false;
  const tokens = query.toLowerCase().trim().split(/\s+/);
  const combined = [finding.ruleId, finding.title, finding.filePath, finding.category, finding.severity]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  return tokens.every(token => {
    if (token.startsWith('rule:')) {
      return String(finding.ruleId || '').toLowerCase().includes(token.slice(5));
    }
    if (token.startsWith('sev:')) {
      return String(finding.severity || '').toLowerCase().includes(token.slice(4));
    }
    return combined.includes(token);
  });
}

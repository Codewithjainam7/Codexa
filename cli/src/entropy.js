/**
 * Shannon Entropy calculation module for CLI secret scanning.
 */

function calculateShannonEntropy(str) {
  if (!str || str.length === 0) return 0;
  const freqs = {};
  for (let i = 0; i < str.length; i++) {
    const c = str[i];
    freqs[c] = (freqs[c] || 0) + 1;
  }
  let entropy = 0;
  const len = str.length;
  for (const count of Object.values(freqs)) {
    const p = count / len;
    entropy -= p * Math.log2(p);
  }
  return Math.round(entropy * 1000) / 1000;
}

function isHighEntropyToken(token) {
  if (!token || token.length < 16) return false;
  // Exempt standard UUIDv4 / RFC 4122 identifiers from secret entropy alerts
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(token)) {
    return false;
  }
  const entropy = calculateShannonEntropy(token);
  if (/^[0-9a-fA-F]+$/.test(token)) {
    return entropy >= 3.2 && token.length >= 24;
  }
  return entropy >= 4.5 && token.length >= 20;
}

/**
 * Classifies a candidate secret token by Shannon entropy and encoding format.
 */
function classifyTokenEntropy(token) {
  const entropy = calculateShannonEntropy(token);
  const isHex = /^[0-9a-fA-F]+$/.test(token || "");
  const isBase64Like = /^[A-Za-z0-9+/=_-]+$/.test(token || "");
  const highRisk = isHighEntropyToken(token);
  const confidence = highRisk ? (entropy >= 4.8 ? "CONFIRMED" : "HIGH") : "LOW";
  return {
    entropy,
    isHex,
    isBase64Like,
    highRisk,
    confidence
  };
}

module.exports = {
  calculateShannonEntropy,
  isHighEntropyToken,
  classifyTokenEntropy
};

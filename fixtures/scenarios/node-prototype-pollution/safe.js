function mergeObjectsSafe(target, source) {
  const safeTarget = Object.create(null);
  Object.assign(safeTarget, target);
  for (const key of Object.keys(source)) {
    if (key === "__proto__" || key === "constructor" || key === "prototype") {
      continue;
    }
    safeTarget[key] = source[key];
  }
  return safeTarget;
}

module.exports = { mergeObjectsSafe };

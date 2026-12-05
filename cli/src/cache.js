/**
 * Codexa CLI Incremental Scan Cache Engine
 * Uses SHA-256 hashes of file contents to skip unchanged files on repeat audits.
 */

const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const CACHE_FILE = ".codexacache";

function computeHash(content) {
  return crypto.createHash("sha256").update(content).digest("hex");
}

function computeFileHashFast(filePath) {
  try {
    const stat = fs.statSync(filePath);
    const content = fs.readFileSync(filePath, "utf8");
    return {
      hash: computeHash(content),
      size: stat.size,
      mtimeMs: stat.mtimeMs
    };
  } catch {
    return null;
  }
}

function loadCache(projectDir) {
  const cachePath = path.join(projectDir, CACHE_FILE);
  if (fs.existsSync(cachePath)) {
    try {
      return JSON.parse(fs.readFileSync(cachePath, "utf8"));
    } catch {
      return {};
    }
  }
  return {};
}

function saveCache(projectDir, cacheData) {
  const cachePath = path.join(projectDir, CACHE_FILE);
  try {
    fs.writeFileSync(cachePath, JSON.stringify(cacheData, null, 2), "utf8");
  } catch {
    // Ignore cache save failure
  }
}

/**
 * Checks if a cached entry matches the current file size/mtime or hash.
 */
function isCacheHit(entry, filePath) {
  if (!entry || !entry.hash) return false;
  try {
    const stat = fs.statSync(filePath);
    if (entry.size === stat.size && entry.mtimeMs === stat.mtimeMs) return true;
    const content = fs.readFileSync(filePath, "utf8");
    return computeHash(content) === entry.hash;
  } catch {
    return false;
  }
}

/**
 * Removes stale cache keys for files that no longer exist on disk.
 */
function pruneStaleEntries(cacheData, rootDir) {
  const cleaned = {};
  for (const [relPath, entry] of Object.entries(cacheData || {})) {
    const full = path.isAbsolute(relPath) ? relPath : path.join(rootDir, relPath);
    if (fs.existsSync(full)) {
      cleaned[relPath] = entry;
    }
  }
  return cleaned;
}

module.exports = {
  CACHE_FILE,
  computeHash,
  computeFileHashFast,
  loadCache,
  saveCache,
  isCacheHit,
  pruneStaleEntries
};

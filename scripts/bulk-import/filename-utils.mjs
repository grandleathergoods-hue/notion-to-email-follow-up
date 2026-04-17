/**
 * Utilities for cleaning Notion export filenames.
 *
 * Notion filenames look like:
 *   "Page Title abc123def456789012345678abcdef01.md"
 *   "@January 13, 2026 9 30 AM 2e7c8623762f80a09983f62b97da7c84.md"
 *
 * The hex ID is always 32 characters, preceded by a space.
 * Some filenames also have URL-encoded characters (%20, etc.)
 */

/**
 * Strip the 32-char hex Notion ID from a filename.
 * @param {string} filename - e.g. "Page Title abc123def456.md"
 * @returns {string} - e.g. "Page Title.md"
 */
export function stripNotionId(filename) {
  // Match a space followed by exactly 32 hex chars, optionally followed by extension
  // The ID can appear before .md, .csv, or at end of directory name
  return filename.replace(/ [0-9a-f]{32}(?=\.\w+$|$)/, '');
}

/**
 * Clean a full path: strip Notion IDs from each path segment.
 * @param {string} relativePath
 * @returns {string}
 */
export function cleanPath(relativePath) {
  return relativePath
    .split('/')
    .map(segment => stripNotionId(segment))
    .join('/');
}

/**
 * Make a filename safe for the filesystem.
 * Removes characters that are problematic on macOS/Windows.
 * @param {string} name
 * @returns {string}
 */
export function sanitizeFilename(name) {
  // Replace characters that are problematic in filenames
  return name
    .replace(/[<>:"|?*]/g, '')  // Windows-illegal chars
    .replace(/\/{2,}/g, '/')     // Double slashes
    .trim();
}

/**
 * YAML frontmatter generation for Obsidian files.
 */

import yaml from 'js-yaml';

/**
 * Prepend YAML frontmatter to markdown content.
 * If the content already has frontmatter (---), it is replaced.
 *
 * @param {string} content - Markdown content
 * @param {object} meta - Frontmatter fields
 * @returns {string}
 */
export function addFrontmatter(content, meta) {
  // Strip existing frontmatter if present
  const stripped = content.replace(/^---\n[\s\S]*?\n---\n?/, '');

  const fm = yaml.dump(meta, {
    lineWidth: -1,       // don't wrap
    quotingType: '"',
    forceQuotes: false,
  }).trim();

  return `---\n${fm}\n---\n\n${stripped.trim()}\n`;
}

/**
 * Build frontmatter metadata for a Notion page.
 * @param {object} opts
 * @param {string} opts.title
 * @param {string} opts.notionId
 * @param {string} opts.sourcePath - original path in Notion export
 * @returns {object}
 */
export function buildPageMeta({ title, notionId, sourcePath }) {
  return {
    title,
    source: 'notion',
    notion_id: notionId || null,
    date_imported: new Date().toISOString().split('T')[0],
    aliases: [],
    tags: [],
  };
}

/**
 * Build frontmatter from a CSV database row.
 * @param {object} row - Parsed CSV row (key-value pairs)
 * @param {string} title - Page title
 * @returns {object}
 */
export function buildDatabaseRowMeta(row, title) {
  const meta = {
    title,
    source: 'notion-database',
    date_imported: new Date().toISOString().split('T')[0],
  };

  // Add all CSV columns as frontmatter fields
  for (const [key, value] of Object.entries(row)) {
    if (key === 'Name' || key === 'Title') continue; // already used as title
    const cleanKey = key.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '');
    if (cleanKey && value) {
      meta[cleanKey] = value;
    }
  }

  return meta;
}

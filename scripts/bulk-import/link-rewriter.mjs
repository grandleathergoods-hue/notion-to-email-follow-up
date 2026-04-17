/**
 * Rewrites Notion-style markdown links to Obsidian [[wikilinks]].
 *
 * Notion export links look like:
 *   [Display Text](Folder/Page%20Name%20abc123def456.md)
 *   [Display Text](../Folder/Page%20Name%20abc123def456.md)
 *
 * This module converts them to:
 *   [[Clean Page Name]]  or  [[Clean Page Name|Display Text]]
 */

import { stripNotionId } from './filename-utils.mjs';

/**
 * Rewrite all markdown links in content to Obsidian wikilinks.
 * @param {string} content - Markdown file content
 * @param {Map<string, string>} fileIndex - Maps original (decoded) relative paths to clean names
 * @returns {{ content: string, brokenLinks: string[] }}
 */
export function rewriteLinks(content, fileIndex) {
  const brokenLinks = [];

  // Match markdown links: [text](path)
  // But NOT image links: ![text](path)
  const linkRegex = /(?<!!)\[([^\]]*)\]\(([^)]+)\)/g;

  const rewritten = content.replace(linkRegex, (match, displayText, rawPath) => {
    // Skip external URLs
    if (rawPath.startsWith('http://') || rawPath.startsWith('https://') || rawPath.startsWith('mailto:')) {
      return match;
    }

    // Decode URL-encoded path
    const decodedPath = decodeURIComponent(rawPath);

    // Strip anchor fragments
    const [filePath, anchor] = decodedPath.split('#');

    // Skip non-markdown links (already handled as assets)
    if (!filePath.endsWith('.md') && !filePath.endsWith('.csv')) {
      return match;
    }

    // Extract just the filename (no directory path)
    const fileName = filePath.split('/').pop();

    // Strip the Notion ID and extension to get clean name
    const cleanName = stripNotionId(fileName).replace(/\.(md|csv)$/, '');

    if (!cleanName) {
      brokenLinks.push(rawPath);
      return match;
    }

    // Build wikilink
    let wikilink = cleanName;
    if (anchor) {
      wikilink += `#${anchor}`;
    }

    // Only add alias if display text differs from the clean name
    if (displayText && displayText !== cleanName && displayText.trim() !== '') {
      return `[[${wikilink}|${displayText}]]`;
    }

    return `[[${wikilink}]]`;
  });

  return { content: rewritten, brokenLinks };
}

/**
 * Rewrite image references to use Obsidian format.
 * Notion exports store images in subfolders next to the page.
 * We move them to a central assets/ folder and update references.
 *
 * Input:  ![alt](Subfolder/image.png)
 * Output: ![[image.png]]
 *
 * @param {string} content - Markdown file content
 * @returns {{ content: string, imageRefs: string[] }}
 */
export function rewriteImageLinks(content) {
  const imageRefs = [];

  // Match image links: ![alt](path)
  const imageRegex = /!\[([^\]]*)\]\(([^)]+)\)/g;

  const rewritten = content.replace(imageRegex, (match, altText, rawPath) => {
    // Skip external URLs
    if (rawPath.startsWith('http://') || rawPath.startsWith('https://')) {
      return match;
    }

    const decodedPath = decodeURIComponent(rawPath);
    const fileName = decodedPath.split('/').pop();

    imageRefs.push(decodedPath);

    return `![[${fileName}]]`;
  });

  return { content: rewritten, imageRefs };
}

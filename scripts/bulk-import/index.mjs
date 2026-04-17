#!/usr/bin/env node

/**
 * Notion → Obsidian Bulk Import
 *
 * Converts a Notion markdown export into an Obsidian-compatible vault:
 *   1. Strips Notion hex IDs from filenames and folders
 *   2. Rewrites markdown links to [[wikilinks]]
 *   3. Rewrites image references to ![[image.png]]
 *   4. Copies images/assets to a central assets/ folder
 *   5. Adds YAML frontmatter to each page
 *   6. Handles CSV database exports
 *
 * Usage:
 *   node index.mjs --input /path/to/notion-export --output /path/to/obsidian-vault/Notion
 */

import { readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync, statSync } from 'fs';
import { join, relative, dirname, extname, basename } from 'path';
import { glob } from 'glob';
import { parse } from 'csv-parse/sync';
import { stripNotionId, cleanPath, sanitizeFilename } from './filename-utils.mjs';
import { rewriteLinks, rewriteImageLinks } from './link-rewriter.mjs';
import { addFrontmatter, buildPageMeta, buildDatabaseRowMeta } from './frontmatter.mjs';

// --- CLI argument parsing ---
const args = process.argv.slice(2);
const inputIdx = args.indexOf('--input');
const outputIdx = args.indexOf('--output');

if (inputIdx === -1 || outputIdx === -1) {
  console.error('Usage: node index.mjs --input <notion-export-dir> --output <obsidian-vault-dir>');
  process.exit(1);
}

const INPUT_DIR = args[inputIdx + 1];
const OUTPUT_DIR = args[outputIdx + 1];

if (!existsSync(INPUT_DIR)) {
  console.error(`Input directory not found: ${INPUT_DIR}`);
  process.exit(1);
}

// --- Stats tracking ---
const stats = {
  mdFiles: 0,
  csvFiles: 0,
  images: 0,
  otherAssets: 0,
  skipped: 0,
  errors: [],
  brokenLinks: [],
  duplicates: new Map(), // track clean names to detect collisions
};

// --- Step 1: Build the file index ---
console.log(`\nScanning ${INPUT_DIR}...\n`);

const allFiles = glob.sync('**/*', {
  cwd: INPUT_DIR,
  nodir: true,
  dot: false,
});

// Filter out .obsidian config files
const files = allFiles.filter(f => !f.startsWith('.obsidian/'));

console.log(`Found ${files.length} files total`);

// Build index: original relative path → clean relative path
const fileIndex = new Map();
const cleanNameCount = new Map(); // detect duplicates after ID stripping

for (const file of files) {
  const cleanedPath = cleanPath(file);
  const sanitized = sanitizeFilename(cleanedPath);

  // Track duplicates
  const key = sanitized.toLowerCase();
  const count = (cleanNameCount.get(key) || 0) + 1;
  cleanNameCount.set(key, count);

  let finalPath = sanitized;
  if (count > 1) {
    const ext = extname(sanitized);
    const base = sanitized.slice(0, -ext.length);
    finalPath = `${base} ${count}${ext}`;
  }

  fileIndex.set(file, finalPath);
}

// --- Step 2: Process files ---
console.log(`\nProcessing files...\n`);

const ASSET_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.gif', '.svg', '.webp', '.pdf', '.mp4', '.mov', '.mp3']);
const assetsDir = join(OUTPUT_DIR, '..', 'assets');
mkdirSync(assetsDir, { recursive: true });
mkdirSync(OUTPUT_DIR, { recursive: true });

for (const [originalPath, cleanedPath] of fileIndex) {
  const ext = extname(originalPath).toLowerCase();
  const srcPath = join(INPUT_DIR, originalPath);

  try {
    if (ext === '.md') {
      processMarkdownFile(srcPath, originalPath, cleanedPath);
      stats.mdFiles++;
    } else if (ext === '.csv') {
      processCsvFile(srcPath, originalPath, cleanedPath);
      stats.csvFiles++;
    } else if (ASSET_EXTENSIONS.has(ext)) {
      processAsset(srcPath, originalPath);
      stats.images++;
    } else {
      // Copy other files as-is to assets
      processAsset(srcPath, originalPath);
      stats.otherAssets++;
    }
  } catch (err) {
    stats.errors.push({ file: originalPath, error: err.message });
    console.error(`  ERROR: ${originalPath}: ${err.message}`);
  }

  // Progress
  const total = stats.mdFiles + stats.csvFiles + stats.images + stats.otherAssets + stats.skipped;
  if (total % 50 === 0) {
    process.stdout.write(`  Processed ${total}/${files.length} files\r`);
  }
}

// --- Step 3: Copy .obsidian config if it exists ---
const obsidianConfigSrc = join(INPUT_DIR, '.obsidian');
if (existsSync(obsidianConfigSrc)) {
  const vaultRoot = join(OUTPUT_DIR, '..');
  const obsidianConfigDst = join(vaultRoot, '.obsidian');
  if (!existsSync(obsidianConfigDst)) {
    console.log(`\nCopying .obsidian config to vault root...`);
    copyDirRecursive(obsidianConfigSrc, obsidianConfigDst);
  }
}

// --- Step 4: Print report ---
console.log(`\n${'='.repeat(50)}`);
console.log(`IMPORT COMPLETE`);
console.log(`${'='.repeat(50)}`);
console.log(`  Markdown files: ${stats.mdFiles}`);
console.log(`  CSV databases:  ${stats.csvFiles}`);
console.log(`  Images:         ${stats.images}`);
console.log(`  Other assets:   ${stats.otherAssets}`);
console.log(`  Errors:         ${stats.errors.length}`);
console.log(`  Broken links:   ${stats.brokenLinks.length}`);

if (stats.errors.length > 0) {
  console.log(`\nErrors:`);
  for (const { file, error } of stats.errors.slice(0, 20)) {
    console.log(`  ${file}: ${error}`);
  }
  if (stats.errors.length > 20) {
    console.log(`  ... and ${stats.errors.length - 20} more`);
  }
}

if (stats.brokenLinks.length > 0) {
  console.log(`\nBroken links (first 20):`);
  for (const link of stats.brokenLinks.slice(0, 20)) {
    console.log(`  ${link}`);
  }
}

console.log(`\nOutput: ${OUTPUT_DIR}`);
console.log(`Assets: ${assetsDir}\n`);


// === Processing functions ===

function processMarkdownFile(srcPath, originalPath, cleanedPath) {
  let content = readFileSync(srcPath, 'utf-8');

  // Extract Notion ID from original filename
  const originalFilename = basename(originalPath);
  const idMatch = originalFilename.match(/ ([0-9a-f]{32})\.\w+$/);
  const notionId = idMatch ? idMatch[1] : null;

  // Clean title from filename
  const title = stripNotionId(basename(originalPath)).replace(/\.md$/, '');

  // Rewrite markdown links to wikilinks
  const linkResult = rewriteLinks(content, fileIndex);
  content = linkResult.content;
  stats.brokenLinks.push(...linkResult.brokenLinks);

  // Rewrite image links and track referenced images
  const imageResult = rewriteImageLinks(content);
  content = imageResult.content;

  // Copy referenced images to assets/
  for (const imgRef of imageResult.imageRefs) {
    const imgSrcPath = join(dirname(srcPath), imgRef);
    if (existsSync(imgSrcPath)) {
      const imgName = basename(imgRef);
      const imgDstPath = join(assetsDir, imgName);
      if (!existsSync(imgDstPath)) {
        copyFileSync(imgSrcPath, imgDstPath);
      }
    }
  }

  // Add frontmatter
  const meta = buildPageMeta({
    title,
    notionId,
    sourcePath: originalPath,
  });
  content = addFrontmatter(content, meta);

  // Write to output
  const dstPath = join(OUTPUT_DIR, cleanedPath);
  mkdirSync(dirname(dstPath), { recursive: true });
  writeFileSync(dstPath, content, 'utf-8');
}

function processCsvFile(srcPath, originalPath, cleanedPath) {
  // Skip _all.csv files (they're duplicates with different views)
  if (originalPath.includes('_all.csv')) {
    stats.skipped++;
    return;
  }

  const csvContent = readFileSync(srcPath, 'utf-8');

  let records;
  try {
    records = parse(csvContent, {
      columns: true,
      skip_empty_lines: true,
      relax_column_count: true,
    });
  } catch {
    // If CSV parsing fails, copy as-is but still rename to .md
    const mdPath = cleanedPath.replace(/\.csv$/, '.md');
    const dstPath = join(OUTPUT_DIR, mdPath);
    mkdirSync(dirname(dstPath), { recursive: true });
    const rawContent = readFileSync(srcPath, 'utf-8');
    const title = stripNotionId(basename(originalPath)).replace(/\.csv$/, '');
    const meta = { title, source: 'notion-database', date_imported: new Date().toISOString().split('T')[0] };
    writeFileSync(dstPath, addFrontmatter(`# ${title}\n\n\`\`\`\n${rawContent}\n\`\`\`\n`, meta), 'utf-8');
    return;
  }

  if (records.length === 0) {
    stats.skipped++;
    return;
  }

  // Convert CSV to a markdown table file with frontmatter
  const dbTitle = stripNotionId(basename(originalPath)).replace(/\.csv$/, '');
  const columns = Object.keys(records[0]);

  let md = `# ${dbTitle}\n\n`;

  // Build markdown table
  md += '| ' + columns.join(' | ') + ' |\n';
  md += '| ' + columns.map(() => '---').join(' | ') + ' |\n';
  for (const row of records) {
    const values = columns.map(col => (row[col] || '').replace(/\|/g, '\\|').replace(/\n/g, ' '));
    md += '| ' + values.join(' | ') + ' |\n';
  }

  const meta = {
    title: dbTitle,
    source: 'notion-database',
    date_imported: new Date().toISOString().split('T')[0],
    row_count: records.length,
  };

  const content = addFrontmatter(md, meta);

  // Write as .md instead of .csv
  const mdPath = cleanedPath.replace(/\.csv$/, '.md');
  const dstPath = join(OUTPUT_DIR, mdPath);
  mkdirSync(dirname(dstPath), { recursive: true });
  writeFileSync(dstPath, content, 'utf-8');
}

function processAsset(srcPath, originalPath) {
  const fileName = basename(originalPath);
  const dstPath = join(assetsDir, fileName);

  // Avoid overwriting if same-named file already exists
  if (!existsSync(dstPath)) {
    mkdirSync(dirname(dstPath), { recursive: true });
    copyFileSync(srcPath, dstPath);
  }
}

function copyDirRecursive(src, dst) {
  mkdirSync(dst, { recursive: true });
  const entries = glob.sync('**/*', { cwd: src, nodir: false, dot: true });
  for (const entry of entries) {
    const srcEntry = join(src, entry);
    const dstEntry = join(dst, entry);
    if (statSync(srcEntry).isDirectory()) {
      mkdirSync(dstEntry, { recursive: true });
    } else {
      mkdirSync(dirname(dstEntry), { recursive: true });
      copyFileSync(srcEntry, dstEntry);
    }
  }
}

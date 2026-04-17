#!/usr/bin/env node

/**
 * Move meeting files from Notion/ to Meetings/ and enrich frontmatter
 * with a parsed date and type: meeting tag for Dataview queries.
 *
 * Meeting files start with "@" and contain a date in the title like:
 *   @August 26, 2025 11 59 AMMeeting with Sam at USGS.md
 *   @January 13, 2026 9 30 AM.md
 */

import { readFileSync, writeFileSync, renameSync, mkdirSync, existsSync } from 'fs';
import { join, basename } from 'path';
import { glob } from 'glob';

const VAULT_DIR = process.argv[2] || '/Users/nickgrandis/Obsidian/Vault';
const NOTION_DIR = join(VAULT_DIR, 'Notion');
const MEETINGS_DIR = join(VAULT_DIR, 'Meetings');

mkdirSync(MEETINGS_DIR, { recursive: true });

// Find all @ files (meeting notes from Notion Calendar)
const meetingFiles = glob.sync('**/@*.md', { cwd: NOTION_DIR });

console.log(`Found ${meetingFiles.length} meeting files\n`);

let moved = 0;
let errors = 0;

for (const relPath of meetingFiles) {
  const srcPath = join(NOTION_DIR, relPath);
  const fileName = basename(relPath);

  try {
    let content = readFileSync(srcPath, 'utf-8');

    // Parse date from filename: @Month DD, YYYY H MM AM/PM...
    const dateMatch = fileName.match(
      /^@(\w+ \d{1,2}, \d{4}) (\d{1,2}) (\d{2}) (AM|PM)/
    );

    let meetingDate = null;
    let meetingTime = null;
    let meetingSubject = '';

    if (dateMatch) {
      const [, dateStr, hour, minute, ampm] = dateMatch;
      const parsed = new Date(`${dateStr} ${hour}:${minute} ${ampm}`);
      if (!isNaN(parsed.getTime())) {
        meetingDate = parsed.toISOString().split('T')[0];
        meetingTime = `${hour}:${minute} ${ampm}`;
      }

      // Extract subject: everything after the time portion, before .md
      const afterTime = fileName.replace(/^@\w+ \d{1,2}, \d{4} \d{1,2} \d{2} (AM|PM)/, '').replace(/\.md$/, '').trim();
      meetingSubject = afterTime || null;
    }

    // Update frontmatter: add type, meeting_date, meeting_time, subject
    if (content.startsWith('---')) {
      const endIdx = content.indexOf('---', 3);
      if (endIdx !== -1) {
        let fm = content.substring(0, endIdx);

        // Add new fields before the closing ---
        if (meetingDate) fm += `meeting_date: ${meetingDate}\n`;
        if (meetingTime) fm += `meeting_time: "${meetingTime}"\n`;
        if (meetingSubject) fm += `meeting_subject: "${meetingSubject.replace(/"/g, '\\"')}"\n`;
        fm += `type: meeting\n`;

        // Replace tags: [] with tags: [meeting]
        fm = fm.replace(/tags: \[\]/, 'tags:\n  - meeting');

        content = fm + content.substring(endIdx);
      }
    }

    // Write to Meetings/ folder
    const dstPath = join(MEETINGS_DIR, fileName);
    writeFileSync(dstPath, content, 'utf-8');

    // Remove from Notion/ folder
    renameSync(srcPath, srcPath); // noop — we wrote a copy, now delete original
    const { unlinkSync } = await import('fs');
    unlinkSync(srcPath);

    moved++;
  } catch (err) {
    console.error(`  ERROR: ${fileName}: ${err.message}`);
    errors++;
  }
}

console.log(`\nDone: ${moved} meetings moved to ${MEETINGS_DIR}`);
if (errors > 0) console.log(`Errors: ${errors}`);

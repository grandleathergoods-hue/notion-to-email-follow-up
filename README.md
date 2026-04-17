# notion-to-email-followup

An n8n workflow that automatically processes Notion meeting transcripts, extracts structured data using Claude API, and generates follow-up emails.

## How It Works

1. **Poll Notion** — Checks every 10 minutes for new meeting transcripts from Notion Calendar
2. **Extract & Enrich** — Uses Claude API to pull structured data (action items, contacts, topics) from transcripts
3. **Draft Follow-ups** — Generates ready-to-send follow-up emails based on extracted data
4. **Slack Approval** — Posts email drafts to Slack for review before sending
5. **Obsidian Export** — Exports enriched markdown to an Obsidian vault for RAG/local search

## Project Structure

```
prompts/              # Claude API prompt templates
workflows/            # n8n workflow JSON exports
templates/            # Output templates (Obsidian, email, etc.)
```

## Setup

Requires n8n with the following credentials configured:
- Notion API
- Claude/Anthropic API
- Slack (bot token or webhook)

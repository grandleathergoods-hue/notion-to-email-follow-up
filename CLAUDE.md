# notion-to-email-followup

## Environment
- n8n running in Docker on a 2020 27" iMac (Intel i5, 64GB RAM, macOS Sonoma)
- n8n is pinned to a specific Docker version for stability
- Access via Tailscale for remote management
- Supabase available for data storage if needed

## What This Workflow Does
- Polls Notion every 10 min for new meeting transcripts
- Uses Claude API to extract structured data and generate follow-up emails
- Posts email drafts to Slack for approval
- Exports enriched markdown to Obsidian vault for RAG/local search

## Context
- Owner is a Rubrik AE covering Federal/Tribal Nations accounts
- Meeting transcripts come from Notion Calendar's built-in meeting notes
- Goal is to auto-enrich transcripts with account/contact/topic tagging and generate ready-to-send follow-ups

## Credentials (already configured in n8n)
- Notion API
- Claude/Anthropic API
- Slack (bot token or webhook)

## File Paths
- Obsidian vault: TBD (likely local folder accessible to Docker container)
- n8n workflows import via: http://localhost:5678 or Tailscale hostname

## Related Projects
- MeetScribe (meeting transcription app)
- SIGNAL pipeline (federal sales intelligence)
- GrandBot (Slack AI assistant)

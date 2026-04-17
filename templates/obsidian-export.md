# Obsidian Export Template

Used in the n8n workflow to generate a markdown file written to the Obsidian vault.
Variables use `{{dot.path}}` notation mapping to the JSON output from extraction-prompt.md.

---

```
---
<!-- JSON field: (runtime) -->
date: {{date}}
<!-- JSON field: account.name -->
account: "[[{{account.name}}]]"
<!-- JSON field: account.type -->
account_type: {{account.type}}
<!-- JSON field: contacts[].name — each contact becomes a wikilink -->
contacts:
{{#contacts}}
  - "[[{{name}}]]"
{{/contacts}}
<!-- JSON field: topics[] — each topic becomes a tag -->
tags:
{{#topics}}
  - {{.}}
{{/topics}}
<!-- JSON field: current_state.incumbent_backup -->
incumbent: {{current_state.incumbent_backup}}
<!-- JSON field: opportunity.timeline -->
timeline: {{opportunity.timeline}}
<!-- JSON field: opportunity.budget_status -->
budget_status: {{opportunity.budget_status}}
<!-- JSON field: current_state.dr_maturity -->
dr_maturity: {{current_state.dr_maturity}}
<!-- JSON field: (runtime — Notion page URL) -->
notion_url: {{notion_url}}
---

## Summary
<!-- JSON field: summary -->
{{summary}}

## Contacts
<!-- JSON field: contacts[] -->
| Name | Title | Reports To | Budget Authority | Champion Potential |
|------|-------|------------|------------------|--------------------|
{{#contacts}}
| [[{{name}}]] | {{title}} | {{reports_to}} | {{has_budget_authority}} | {{champion_potential}} |
{{/contacts}}

## Pain Points
<!-- JSON field: current_state.pain_points[] -->
{{#current_state.pain_points}}
- {{.}}
{{/current_state.pain_points}}

## Action Items
<!-- JSON field: action_items[] -->
{{#action_items}}
- [ ] **{{task}}** — _{{owner}}_ {{#deadline}}(by {{deadline}}){{/deadline}}
{{/action_items}}

## Opportunity
<!-- JSON field: opportunity -->
- **Timeline:** {{opportunity.timeline}}
- **Budget:** {{opportunity.budget_status}}
- **Blockers:**
{{#opportunity.blockers}}
  - {{.}}
{{/opportunity.blockers}}

## Follow-Up Email Draft
<!-- JSON field: follow_up_email -->
**To:** {{follow_up_email.to}}
**Subject:** {{follow_up_email.subject}}

{{follow_up_email.body}}
```

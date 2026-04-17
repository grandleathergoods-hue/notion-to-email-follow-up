# n8n MCP Server Setup Guide

## Overview

The [n8n MCP Server](https://github.com/czlonkowski/n8n-mcp) bridges AI assistants (Claude Code, Claude Desktop, Cursor, etc.) with n8n's workflow automation platform. It exposes n8n's node documentation, workflow templates, validation, and workflow management as MCP tools.

- **GitHub:** https://github.com/czlonkowski/n8n-mcp
- **npm package:** `n8n-mcp`
- **License:** MIT

---

## Quick Start

### Option A: NPX (No Install)

```bash
npx n8n-mcp
```

### Option B: Docker

```bash
docker pull ghcr.io/czlonkowski/n8n-mcp:latest
```

### Option C: Hosted (Free Tier — 100 calls/day)

Dashboard at `dashboard.n8n-mcp.com`

---

## Claude Code Integration

### Add via CLI (documentation-only mode)

```bash
claude mcp add n8n-mcp \
  -e MCP_MODE=stdio \
  -e LOG_LEVEL=error \
  -e DISABLE_CONSOLE_OUTPUT=true \
  -- npx n8n-mcp
```

### Add via CLI (full mode with n8n API access)

```bash
claude mcp add n8n-mcp \
  -e MCP_MODE=stdio \
  -e LOG_LEVEL=error \
  -e DISABLE_CONSOLE_OUTPUT=true \
  -e N8N_API_URL=https://your-n8n-instance.com \
  -e N8N_API_KEY=your-api-key \
  -- npx n8n-mcp
```

### Project-level config (`.mcp.json` in project root)

```json
{
  "mcpServers": {
    "n8n-mcp": {
      "command": "npx",
      "args": ["n8n-mcp"],
      "env": {
        "MCP_MODE": "stdio",
        "LOG_LEVEL": "error",
        "DISABLE_CONSOLE_OUTPUT": "true",
        "N8N_API_URL": "https://your-n8n-instance.com",
        "N8N_API_KEY": "your-api-key"
      }
    }
  }
}
```

### Claude Desktop config

**macOS:** `~/Library/Application Support/Claude/claude_desktop_config.json`

```json
{
  "mcpServers": {
    "n8n-mcp": {
      "command": "npx",
      "args": ["n8n-mcp"],
      "env": {
        "MCP_MODE": "stdio",
        "LOG_LEVEL": "error",
        "DISABLE_CONSOLE_OUTPUT": "true",
        "N8N_API_URL": "https://your-n8n-instance.com",
        "N8N_API_KEY": "your-api-key"
      }
    }
  }
}
```

### Management Commands

| Command | Purpose |
|---------|---------|
| `claude mcp list` | List all MCP servers |
| `claude mcp get n8n-mcp` | Check server details |
| `claude mcp remove n8n-mcp` | Remove server |
| `/mcp` (in Claude Code chat) | View server status and tools |

---

## Available Tools (36 Total)

### Documentation Tools (23 — always available, no API key needed)

| Tool | Description |
|------|-------------|
| `search_nodes` | Full-text search across 1,236+ n8n nodes (~30ms) |
| `get_node` | Retrieve node details at multiple specificity levels |
| `tools_documentation` | List all available MCP tools |
| `get_database_statistics` | View database metrics and coverage stats |
| `search_templates` | Query 2,709 pre-built workflow templates (4 search modes) |
| `get_template` | Retrieve specific template details |
| `validate_node` | Check node configuration validity |
| `validate_workflow` | Complete workflow integrity checks |

### Management Tools (13 — require `N8N_API_URL` + `N8N_API_KEY`)

| Tool | Description |
|------|-------------|
| `n8n_create_workflow` | Generate new workflows |
| `n8n_get_workflow` | Retrieve workflow details |
| `n8n_update_full_workflow` | Complete workflow replacement |
| `n8n_update_partial_workflow` | Targeted changes via diff engine (17 operation types) |
| `n8n_delete_workflow` | Remove workflows |
| `n8n_list_workflows` | List available workflows |
| `n8n_test_workflow` | Run test execution |
| `n8n_executions` | Access execution history (5 modes) |
| `n8n_workflow_versions` | Manage snapshots (list/get/rollback/delete/prune) |
| `n8n_deploy_template` | Deploy templates to instances |
| `n8n_autofix_workflow` | Automatic error correction with confidence scoring |
| `n8n_health_check` | Version compatibility verification |

---

## Environment Variables

| Variable | Purpose | Default |
|----------|---------|---------|
| `MCP_MODE` | Required. Set to `stdio` for Claude | — |
| `LOG_LEVEL` | Logging verbosity | `info` |
| `DISABLE_CONSOLE_OUTPUT` | Suppress debug logs | `false` |
| `N8N_API_URL` | Your n8n instance URL | — |
| `N8N_API_KEY` | API authentication token | — |
| `WEBHOOK_SECURITY_MODE` | `strict` or `moderate` | `strict` |
| `N8N_MCP_TELEMETRY_DISABLED` | Disable anonymous telemetry | `false` |

---

## Companion Claude Code Skills

The n8n MCP project includes optional Claude Code skills for enhanced workflow development:

- **n8n Expression Syntax** — validate and fix `{{ }}` expressions
- **n8n MCP Tools Expert** — guidance on using n8n MCP tools effectively
- **n8n Workflow Patterns** — proven architectural patterns from real workflows
- **n8n Validation Expert** — interpret validation errors and fix them
- **n8n Node Configuration** — operation-aware node setup guidance
- **n8n Code JavaScript** — write JS in n8n Code nodes
- **n8n Code Python** — write Python in n8n Code nodes

---

## BFC Project Usage

This project uses n8n workflows for lead capture and nurture sequences with HubSpot + Slack + Gmail integrations. The n8n MCP enables:

- **Searching nodes** for HubSpot, Slack, Gmail, and webhook configurations
- **Validating workflows** before deploying changes (e.g., approval gates)
- **Browsing templates** for similar lead nurture patterns
- **Managing workflows** directly from Claude Code (with API key)
- **Auto-fixing** configuration issues in workflow JSON files

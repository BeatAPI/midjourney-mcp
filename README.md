<p align="center">
  <a href="https://beatapi.io/midjourney-api?utm_source=github&utm_medium=readme&utm_campaign=midjourney-mcp">
    <img src="https://cdn.beatapi.io/blog/midjourney-api-pricing/cover-1200x630.webp" alt="Midjourney API MCP Server by BeatAPI" width="100%" />
  </a>
</p>

# Midjourney API MCP Server (V9 & V8.2) — by BeatAPI

[![npm version](https://img.shields.io/npm/v/@beatapi/midjourney-mcp?style=flat-square&color=1258ff)](https://www.npmjs.com/package/@beatapi/midjourney-mcp)
[![CI](https://github.com/BeatAPI/midjourney-mcp/actions/workflows/ci.yml/badge.svg)](https://github.com/BeatAPI/midjourney-mcp/actions/workflows/ci.yml)
[![Official MCP Registry](https://img.shields.io/badge/MCP%20Registry-io.github.BeatAPI%2Fmidjourney--mcp-22c55e?style=flat-square)](https://registry.modelcontextprotocol.io)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=flat-square)](LICENSE)

**[Midjourney API Docs](https://beatapi.io/midjourney-api?utm_source=github&utm_medium=readme&utm_campaign=midjourney-mcp) · [SDK & Starter Kit](https://github.com/BeatAPI/midjourney-api) · [n8n Node](https://github.com/BeatAPI/n8n-nodes-midjourney) · [ComfyUI Nodes](https://github.com/BeatAPI/midjourney-comfyui) · [Prompt Gallery](https://github.com/BeatAPI/awesome-midjourney-v9-prompts)**

Official BeatAPI Model Context Protocol (MCP) server (`io.github.BeatAPI/midjourney-mcp`) for calling **Midjourney V9 (`mj-v9`)** and **Midjourney V8.2 (`mj-v8.2`)** directly from Claude Desktop, Claude Code, Cursor, Codex, Windsurf, and OpenCode — no Discord bots or cookies required.

## Quick Start (`npx`)

```json
{
  "mcpServers": {
    "midjourney": {
      "command": "npx",
      "args": ["-y", "@beatapi/midjourney-mcp"],
      "env": {
        "BEATAPI_API_KEY": "sk-your-beatapi-key"
      }
    }
  }
}
```

Or connect to [BeatAPI Hosted MCP](https://beatapi.io/mcp?utm_source=github&utm_medium=readme&utm_campaign=midjourney-mcp) at `https://beatapi.io/mcp` with `Authorization: Bearer <BEATAPI_API_KEY>`.

## Included MCP Tools

| Tool | Auth Required | Purpose |
| --- | :---: | --- |
| `midjourney_generate` | Yes | Generate images on `mj-v9` (`standard`/`hd` $0.06, `4k` $0.10) or `mj-v8.2` (`relax` $0.055, `fast` $0.08, `fast hd` $0.11, `draft` 24×512px) |
| `midjourney_action` | Yes | Run `variation`, `upscale` ($0.02), `reroll`, `retexture`, `edit`, `blend`, or `describe` ($0.02) |
| `midjourney_task_status` | Yes | Poll `GET /v1/tasks/{task_id}` for output image URLs and `follow_ups` |
| `midjourney_estimate_cost` | **No (Offline)** | Compute exact BeatAPI USD cost before submitting jobs |
| `midjourney_validate_prompt` | **No (Offline)** | Validate Midjourney flags (`--ar`, `--s`, `--sref`) and catch refused flags (`--v`, `--fast`, `--hd`) |

## Pricing Summary (Pay-As-You-Go USD)

- **Midjourney V9 (`mj-v9`)**: Standard ~1K **$0.06/call** · HD ~2K **$0.06/call** · 4K ~6K **$0.10/call**
- **Midjourney V8.2 (`mj-v8.2`)**: Relax Standard & ~2K HD **$0.055/call** · Fast Standard **$0.08/call** · Fast ~2K HD **$0.11/call** · Upscale **$0.02/call** · Describe **$0.02/call**
- Failed or moderated jobs are **100% automatically refunded**.

[Get API Key](https://beatapi.io/dashboard/apikeys?utm_source=github&utm_medium=readme&utm_campaign=midjourney-mcp) · [Pricing Guide](https://beatapi.io/blog/midjourney-api-pricing?utm_source=github&utm_medium=readme&utm_campaign=midjourney-mcp) · [Documentation](https://beatapi.io/docs?utm_source=github&utm_medium=readme&utm_campaign=midjourney-mcp)

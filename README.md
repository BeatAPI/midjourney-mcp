<p align="center">
  <a href="https://beatapi.io/midjourney-api?utm_source=github&utm_medium=referral&utm_campaign=midjourney-mcp">
    <img src="https://cdn.beatapi.io/blog/midjourney-api-pricing/cover-1200x630.webp" alt="Midjourney API MCP Server by BeatAPI" width="100%" />
  </a>
</p>

[**Try Midjourney V9**](https://beatapi.io/midjourney-api?variant=mj-v9&utm_source=github&utm_medium=referral&utm_campaign=midjourney-mcp) · [Prompt gallery](https://beatapi.io/midjourney-v9-prompts?utm_source=github&utm_medium=referral&utm_campaign=midjourney-mcp) · [API docs](https://beatapi.io/docs/api-reference/image-api/mj-v9?utm_source=github&utm_medium=referral&utm_campaign=midjourney-mcp)

[YouTube · V9 演示](https://www.youtube.com/watch?v=4RQqiC8I4Ng) · [Spotify · EP11](https://open.spotify.com/episode/2V1xLy5Jz8kV6KP7djeA9J)\
[日本語](https://www.youtube.com/watch?v=pgZFgEG4P0w) · [한국어](https://www.youtube.com/watch?v=CP7FsIsz2vA) · [Русский](https://www.youtube.com/watch?v=k_BJpT3mQMA)

# Midjourney V9 & V8.2 API MCP Server — by BeatAPI

[![npm version](https://img.shields.io/npm/v/@beatapi/midjourney-mcp?style=flat-square&color=1258ff)](https://www.npmjs.com/package/@beatapi/midjourney-mcp)
[![CI](https://github.com/BeatAPI/midjourney-mcp/actions/workflows/ci.yml/badge.svg)](https://github.com/BeatAPI/midjourney-mcp/actions/workflows/ci.yml)
[![Official MCP Registry](https://img.shields.io/badge/MCP%20Registry-io.github.BeatAPI%2Fmidjourney--mcp-22c55e?style=flat-square)](https://registry.modelcontextprotocol.io)
[![Glama MCP Server](https://glama.ai/mcp/servers/BeatAPI/midjourney-mcp/badge)](https://glama.ai/mcp/servers/BeatAPI/midjourney-mcp)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=flat-square)](LICENSE)
[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-beatapi-midjourney-mcp-1c518667/badge.svg)](https://www.tensorblock.co/mcp/servers/github-beatapi-midjourney-mcp-1c518667)


**[Midjourney API Overview](https://beatapi.io/midjourney-api?utm_source=github&utm_medium=referral&utm_campaign=midjourney-mcp) · [GitBook Guide](https://wmhub.gitbook.io/beatapi/model-guides/midjourney-v9-api-pricing-thinking-mode-and-4k-guide) · [GitHub Gallery (107 V9 Cases)](https://github.com/BeatAPI/awesome-midjourney-v9-prompts) · [SDK & Starter Kit](https://github.com/BeatAPI/midjourney-api) · [n8n Node](https://github.com/BeatAPI/n8n-nodes-midjourney) · [ComfyUI Nodes](https://github.com/BeatAPI/midjourney-comfyui)**

Official **Midjourney V9 API** & **Midjourney V8.2 API** Model Context Protocol (MCP) server (`io.github.BeatAPI/midjourney-mcp`) by BeatAPI for calling **`mj-v9`** and **`mj-v8.2`** directly from Claude Desktop, Claude Code, Cursor, Codex, Windsurf, and OpenCode — no Discord bots or cookies required.

- **107 Verified Midjourney V9 Prompts & Outputs:** Explore the interactive gallery at [beatapi.io/midjourney-v9-prompts](https://beatapi.io/midjourney-v9-prompts?utm_source=github&utm_medium=referral&utm_campaign=midjourney-mcp) or browse the open catalog at [BeatAPI/awesome-midjourney-v9-prompts](https://github.com/BeatAPI/awesome-midjourney-v9-prompts).

V9 generation on BeatAPI costs **$0.085 per call for four Standard or HD images** or **$0.10 for one 4K image**. For thinking mode, append `--thinking` to `prompt` at Standard or HD only. Omit it for 4K.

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

Or connect to [BeatAPI Hosted MCP](https://beatapi.io/mcp?utm_source=github&utm_medium=referral&utm_campaign=midjourney-mcp) at `https://beatapi.io/mcp` with `Authorization: Bearer <BEATAPI_API_KEY>`.

## Included MCP Tools

| Tool | Auth Required | Purpose |
| --- | :---: | --- |
| `midjourney_generate` | Yes | Generate images on `mj-v9` (`standard` $0.085 4×~1K, `hd` $0.085 4×~2K, `4k` $0.10 1×~6K) or `mj-v8.2` (`relax` $0.055, `fast` $0.08, `fast hd` $0.11, `draft` 24×512px) |
| `midjourney_action` | Yes | Run `variation`, `upscale` ($0.02), `reroll`, `retexture`, `edit`, `blend`, or `describe` ($0.02) |
| `midjourney_task_status` | Yes | Poll `GET /v1/tasks/{task_id}` for output image URLs and `follow_ups` |
| `midjourney_estimate_cost` | **No (Offline)** | Compute exact BeatAPI USD cost before submitting jobs |
| `midjourney_validate_prompt` | **No (Offline)** | Validate Midjourney flags (`--ar`, `--s`, `--sref`) and catch refused flags (`--v`, `--fast`, `--hd`) |

## Pricing Summary (Pay-As-You-Go USD)

- **Midjourney V9 (`mj-v9`)**: Standard ~1K (4 images) **$0.085/call** · HD ~2K (4 images) **$0.085/call** · 4K ~6K (1 image) **$0.10/call**
- **Midjourney V8.2 (`mj-v8.2`)**: Relax Standard & ~2K HD **$0.055/call** · Fast Standard **$0.08/call** · Fast ~2K HD **$0.11/call** · Upscale **$0.02/call** · Describe **$0.02/call**
- Failed or moderated jobs are **100% automatically refunded**; results are retained for **7 days**.

[Model Overview](https://beatapi.io/midjourney-api?utm_source=github&utm_medium=referral&utm_campaign=midjourney-mcp) · [V9 Prompt Gallery](https://beatapi.io/midjourney-v9-prompts?utm_source=github&utm_medium=referral&utm_campaign=midjourney-mcp) · [Official API Reference](https://beatapi.io/docs/api-reference/image-api/mj-v9?utm_source=github&utm_medium=referral&utm_campaign=midjourney-mcp) · [GitBook Guide](https://wmhub.gitbook.io/beatapi/model-guides/midjourney-v9-api-pricing-thinking-mode-and-4k-guide) · [GitHub Gallery (107 V9 Cases)](https://github.com/BeatAPI/awesome-midjourney-v9-prompts) · [Get API Key](https://beatapi.io/dashboard/apikeys?utm_source=github&utm_medium=referral&utm_campaign=midjourney-mcp) · [Pricing Guide](https://beatapi.io/blog/midjourney-api-pricing?utm_source=github&utm_medium=referral&utm_campaign=midjourney-mcp)

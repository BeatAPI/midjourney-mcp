#!/usr/bin/env node
import { randomUUID } from 'node:crypto';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';

const BASE_URL = (process.env.BEATAPI_BASE_URL || 'https://api.beatapi.io').trim().replace(/\/+$/, '');
const DEFAULT_MODEL = (process.env.BEATAPI_MODEL === 'mj-v8.2' ? 'mj-v8.2' : 'mj-v9') as 'mj-v9' | 'mj-v8.2';

const ACCEPTED_FLAGS = new Set([
  '--ar', '--s', '--c', '--seed', '--exp', '--q', '--raw', '--no', '--tile', '--weird', '--iw', '--sref', '--sw',
]);
const REFUSED_FLAGS = new Set([
  '--v', '--niji', '--fast', '--relax', '--turbo', '--hd', '--draft', '--oref', '--cref', '--stop', '--p', '--bs',
  '--repeat', '--edit', '--stealth', '--public',
]);

const ASPECT_RATIOS = [
  '1:1', '4:3', '3:4', '3:2', '2:3', '16:9', '9:16', '21:9', '9:21', '5:4', '4:5', '2:1', '1:2',
] as const;

export function validatePrompt(prompt: string) {
  const tokens = prompt.match(/--[a-zA-Z]+/g) ?? [];
  const refused: string[] = [];
  const accepted: string[] = [];
  const unknown: string[] = [];

  for (const raw of tokens) {
    const f = raw.toLowerCase();
    if (REFUSED_FLAGS.has(f)) {
      if (!refused.includes(f)) refused.push(f);
    } else if (ACCEPTED_FLAGS.has(f)) {
      if (!accepted.includes(f)) accepted.push(f);
    } else if (!unknown.includes(raw)) {
      unknown.push(raw);
    }
  }

  return {
    valid: refused.length === 0 && prompt.length > 0 && prompt.length <= 2048,
    char_count: prompt.length,
    accepted_flags: accepted,
    refused_flags: refused,
    unknown_flags: unknown,
    hint:
      refused.length > 0
        ? `Remove refused flags (${refused.join(', ')}) and pass model/speed/quality/draft as JSON tool arguments instead.`
        : 'Prompt flags look valid for BeatAPI Midjourney gateway.',
  };
}

export function estimateCost(input: {
  model: 'mj-v9' | 'mj-v8.2';
  action: 'generate' | 'variation' | 'upscale' | 'reroll' | 'retexture' | 'edit' | 'blend' | 'describe';
  quality?: 'standard' | 'hd' | '4k';
  speed?: 'fast' | 'relax';
  calls: number;
}) {
  const { model, action, calls } = input;
  if (model === 'mj-v9') {
    if (!['generate', 'variation', 'blend'].includes(action)) {
      throw new Error('mj-v9 supports generate, variation, and blend (switch to mj-v8.2 for upscale/reroll/retexture/edit/describe).');
    }
    const q = input.quality ?? 'standard';
    if (q === '4k' && action !== 'generate') {
      throw new Error('mj-v9 quality=4k is only valid on action=generate.');
    }
    const unit = q === '4k' ? 0.1 : 0.085;
    return {
      model,
      action,
      tier: `mj-v9-${q}`,
      unit_usd: unit,
      calls,
      total_usd: Number((unit * calls).toFixed(4)),
      output: q === '4k' ? '1 image (~6K long side)' : q === 'hd' ? '4 images (~2K HD)' : '4 images (~1K)',
    };
  }

  if (action === 'upscale' || action === 'describe') {
    const unit = 0.02;
    return {
      model,
      action,
      tier: `mj-v8.2-${action}`,
      unit_usd: unit,
      calls,
      total_usd: Number((unit * calls).toFixed(4)),
      output: action === 'upscale' ? '1 standalone tile' : '4 suggested text prompts',
    };
  }

  const speed = input.speed ?? 'fast';
  const quality = input.quality === 'hd' ? 'hd' : 'standard';
  if (input.quality === '4k') {
    throw new Error('mj-v8.2 supports standard or hd; use mj-v9 for 4k.');
  }
  const unit = speed === 'relax' ? 0.055 : quality === 'hd' ? 0.11 : 0.08;
  return {
    model,
    action,
    tier: `mj-v8.2-${speed}${quality === 'hd' ? '-hd' : ''}`,
    unit_usd: unit,
    calls,
    total_usd: Number((unit * calls).toFixed(4)),
    output: speed === 'relax' ? '4 images (2-5 min; Relax HD = same $0.055 rate)' : '4 images (1-3 min)',
  };
}

async function gwRequest(method: 'GET' | 'POST', path: string, body?: Record<string, unknown>) {
  const apiKey = (process.env.BEATAPI_API_KEY || '').trim();
  if (!apiKey) {
    throw new Error('Missing BEATAPI_API_KEY environment variable. Create a key at https://beatapi.io/dashboard/apikeys');
  }
  const headers: Record<string, string> = {
    Authorization: `Bearer ${apiKey}`,
    'User-Agent': 'beatapi-midjourney-mcp/1.0.1',
  };
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    headers['Idempotency-Key'] = randomUUID();
  }
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  const parsed = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  if (!res.ok) {
    const err = (parsed.error as Record<string, unknown> | undefined) ?? parsed;
    throw new Error((typeof err.message === 'string' && err.message) || `BeatAPI HTTP ${res.status}`);
  }
  return ((parsed.data as Record<string, unknown> | undefined) ?? parsed);
}

async function pollTask(taskId: string, timeoutSeconds = 300) {
  const deadline = Date.now() + timeoutSeconds * 1000;
  while (true) {
    const task = await gwRequest('GET', `/v1/tasks/${encodeURIComponent(taskId)}`);
    const status = String(task.status || '');
    if (status === 'succeeded' || status === 'failed' || status === 'canceled') {
      return task;
    }
    if (Date.now() >= deadline) {
      return { ...task, note: `Still ${status} after ${timeoutSeconds}s; poll again with midjourney_task_status.` };
    }
    const waitMs = Math.max(2000, Math.min(12000, Number(task.poll_after_seconds || 5) * 1000));
    await new Promise((r) => setTimeout(r, waitMs));
  }
}

function okJson(data: unknown) {
  return { content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] };
}

function errJson(message: string) {
  return { isError: true, content: [{ type: 'text' as const, text: JSON.stringify({ error: message }) }] };
}

const server = new McpServer({ name: 'midjourney-mcp', version: '1.0.1' });

server.tool(
  'midjourney_generate',
  'Generate images with Midjourney V9 (mj-v9: standard/hd $0.085 for 4 images, 4k $0.10 for 1x~6K image) or Midjourney V8.2 (mj-v8.2: relax $0.055, fast $0.08, fast hd $0.11, draft 24x512px) on BeatAPI.',
  {
    prompt: z.string().min(1).max(2048).describe('Prompt text with optional accepted flags (--ar, --s, --sref, --raw, --seed, --tile, --weird). Do NOT include --v, --fast, --hd, or --draft.'),
    model: z.enum(['mj-v9', 'mj-v8.2']).optional().describe('Target model: mj-v9 (default) or mj-v8.2.'),
    aspect_ratio: z.enum(ASPECT_RATIOS).optional().describe('Output aspect ratio (default 1:1; --ar in prompt overrides it).'),
    quality: z.enum(['standard', 'hd', '4k']).optional().describe('standard (~1K), hd (~2K), or 4k (~6K single image, mj-v9 only).'),
    speed: z.enum(['fast', 'relax']).optional().describe('mj-v8.2 only: fast (1-3 min) or relax (2-5 min, $0.055 for both standard & hd).'),
    draft: z.boolean().optional().describe('mj-v8.2 generate only: returns 24 quick 512px explorations; cannot combine with hd.'),
    images: z.array(z.string().url()).max(5).optional().describe('Optional HTTPS reference image URLs (max 1 on mj-v9 standard/hd; 1-5 on mj-v8.2; forbidden on 4k).'),
    callback_url: z.string().url().optional().describe('Optional HTTPS webhook URL.'),
    wait: z.boolean().optional().default(true).describe('Wait for task completion (default true; set false to return task_id immediately).'),
  },
  async (args) => {
    try {
      const model = args.model ?? DEFAULT_MODEL;
      const check = validatePrompt(args.prompt);
      if (check.refused_flags.length > 0) {
        return errJson(check.hint);
      }
      const payload: Record<string, unknown> = { model, action: 'generate', prompt: args.prompt };
      if (args.aspect_ratio) payload.aspect_ratio = args.aspect_ratio;
      if (args.callback_url) payload.callback_url = args.callback_url;
      if (args.images?.length) {
        if (model === 'mj-v9' && args.quality === '4k') {
          return errJson('mj-v9 quality=4k does not accept input images.');
        }
        payload.images = args.images;
      }
      if (model === 'mj-v9') {
        if (args.quality) payload.quality = args.quality;
      } else {
        if (args.quality === '4k') return errJson('mj-v8.2 does not support quality=4k; use mj-v9.');
        if (args.draft && args.quality === 'hd') return errJson('mj-v8.2 draft mode cannot be combined with quality=hd.');
        if (args.quality) payload.quality = args.quality;
        if (args.speed) payload.speed = args.speed;
        if (args.draft !== undefined) payload.draft = args.draft;
      }
      const created = await gwRequest('POST', '/v1/images/tasks', payload);
      if (args.wait === false) return okJson(created);
      return okJson(await pollTask(String(created.id)));
    } catch (e) {
      return errJson(e instanceof Error ? e.message : String(e));
    }
  },
);

server.tool(
  'midjourney_action',
  'Run Midjourney follow-up or image-to-image actions: variation, upscale, reroll, retexture, edit, blend, or describe.',
  {
    action: z.enum(['variation', 'upscale', 'reroll', 'retexture', 'edit', 'blend', 'describe']),
    model: z.enum(['mj-v9', 'mj-v8.2']).optional().describe('mj-v9 supports variation and blend; mj-v8.2 supports all 7 actions.'),
    source_task_id: z.string().regex(/^task_[0-9A-Za-z]{32}$/).optional().describe('Required for variation, upscale, and reroll.'),
    index: z.number().int().min(1).max(4).optional().describe('1-based image tile index (1-4). Required for variation and upscale.'),
    prompt: z.string().min(1).max(2048).optional().describe('Required for retexture and edit; optional for variation and reroll.'),
    images: z.array(z.string().url()).min(1).max(5).optional().describe('Required for retexture (1), edit (1 masked PNG), describe (1), blend (2-5).'),
    aspect_ratio: z.enum(['1:1', '3:2', '2:3']).optional().describe('Optional for blend (1:1, 3:2, or 2:3).'),
    speed: z.enum(['fast', 'relax']).optional().describe('Optional speed tier for mj-v8.2.'),
    quality: z.enum(['standard', 'hd']).optional().describe('Optional quality tier for mj-v8.2.'),
    wait: z.boolean().optional().default(true).describe('Wait for task completion (default true).'),
  },
  async (args) => {
    try {
      const model =
        args.model ??
        (['upscale', 'reroll', 'retexture', 'edit', 'describe'].includes(args.action) ? 'mj-v8.2' : DEFAULT_MODEL);
      if (model === 'mj-v9' && !['variation', 'blend'].includes(args.action)) {
        return errJson(`Action "${args.action}" requires model "mj-v8.2".`);
      }
      const payload: Record<string, unknown> = { model, action: args.action };
      if (args.source_task_id) payload.source_task_id = args.source_task_id;
      if (args.index !== undefined) payload.index = args.index;
      if (args.prompt) {
        const check = validatePrompt(args.prompt);
        if (check.refused_flags.length > 0) return errJson(check.hint);
        payload.prompt = args.prompt;
      }
      if (args.images) payload.images = args.images;
      if (args.aspect_ratio) payload.aspect_ratio = args.aspect_ratio;
      if (model === 'mj-v8.2') {
        if (args.speed) payload.speed = args.speed;
        if (args.quality) payload.quality = args.quality;
      }
      const created = await gwRequest('POST', '/v1/images/tasks', payload);
      if (args.wait === false) return okJson(created);
      return okJson(await pollTask(String(created.id)));
    } catch (e) {
      return errJson(e instanceof Error ? e.message : String(e));
    }
  },
);

server.tool(
  'midjourney_task_status',
  'Poll GET /v1/tasks/{task_id} for an existing Midjourney task to fetch status, output image URLs, and accepted follow_ups.',
  {
    task_id: z.string().min(5).describe('BeatAPI task ID (task_...).'),
  },
  async ({ task_id }) => {
    try {
      return okJson(await gwRequest('GET', `/v1/tasks/${encodeURIComponent(task_id)}`));
    } catch (e) {
      return errJson(e instanceof Error ? e.message : String(e));
    }
  },
);

server.tool(
  'midjourney_estimate_cost',
  'Offline USD cost estimator for BeatAPI Midjourney V9 & V8.2 calls (no API key required).',
  {
    model: z.enum(['mj-v9', 'mj-v8.2']).default('mj-v9'),
    action: z
      .enum(['generate', 'variation', 'upscale', 'reroll', 'retexture', 'edit', 'blend', 'describe'])
      .default('generate'),
    quality: z.enum(['standard', 'hd', '4k']).optional(),
    speed: z.enum(['fast', 'relax']).optional(),
    calls: z.number().int().min(1).default(1),
  },
  async (args) => {
    try {
      return okJson(estimateCost(args));
    } catch (e) {
      return errJson(e instanceof Error ? e.message : String(e));
    }
  },
);

server.tool(
  'midjourney_validate_prompt',
  'Offline prompt flag checker: verifies accepted flags (--ar, --s, --sref, --raw, etc.) and catches gateway-refused flags (--v, --fast, --hd, --draft) before billing.',
  {
    prompt: z.string().min(1).describe('Midjourney prompt to validate.'),
  },
  async ({ prompt }) => okJson(validatePrompt(prompt)),
);

const transport = new StdioServerTransport();
await server.connect(transport);

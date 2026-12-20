import assert from 'node:assert/strict';
import test from 'node:test';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

test('stdio MCP server lists 5 tools and runs offline pricing & prompt validation without an API key', async () => {
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: ['dist/index.js'],
    env: { ...process.env, BEATAPI_API_KEY: '' },
  });
  const client = new Client({ name: 'midjourney-mcp-smoke', version: '1.0.0' });
  await client.connect(transport);
  try {
    const { tools } = await client.listTools();
    assert.equal(tools.length, 5);

    const priceRes = await client.callTool({
      name: 'midjourney_estimate_cost',
      arguments: { model: 'mj-v9', action: 'generate', quality: '4k', calls: 5 },
    });
    assert.ok(!priceRes.isError);
    assert.equal(JSON.parse(priceRes.content[0].text).total_usd, 0.5);

    const hdRes = await client.callTool({
      name: 'midjourney_estimate_cost',
      arguments: { model: 'mj-v9', action: 'generate', quality: 'hd', calls: 10 },
    });
    assert.ok(!hdRes.isError);
    assert.equal(JSON.parse(hdRes.content[0].text).total_usd, 0.85);

    const checkRes = await client.callTool({
      name: 'midjourney_validate_prompt',
      arguments: { prompt: 'Studio ceramic vase --ar 4:5 --v 7 --fast' },
    });
    const parsedCheck = JSON.parse(checkRes.content[0].text);
    assert.equal(parsedCheck.valid, false);
    assert.deepEqual(parsedCheck.refused_flags, ['--v', '--fast']);

    const missingKey = await client.callTool({
      name: 'midjourney_generate',
      arguments: { prompt: 'Sunset coast', wait: false },
    });
    assert.equal(missingKey.isError, true);
  } finally {
    await client.close();
  }
});

test('online tools submit and poll cleanly through mocked gateway fetch', async () => {
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: ['--import', './tests/mock-fetch.mjs', 'dist/index.js'],
    env: { ...process.env, BEATAPI_API_KEY: 'test-fixture-key' },
  });
  const client = new Client({ name: 'midjourney-mcp-online', version: '1.0.0' });
  await client.connect(transport);
  try {
    const gen = await client.callTool({
      name: 'midjourney_generate',
      arguments: { model: 'mj-v9', prompt: 'Minimal concrete villa --s 150', quality: 'hd', wait: false },
    });
    assert.ok(!gen.isError, gen.content[0].text);
    const created = JSON.parse(gen.content[0].text);
    assert.equal(created.received.model, 'mj-v9');
    assert.equal(created.received.quality, 'hd');

    const status = await client.callTool({
      name: 'midjourney_task_status',
      arguments: { task_id: 'task_0123456789abcdef0123456789abcdef' },
    });
    assert.ok(!status.isError);
    assert.equal(JSON.parse(status.content[0].text).status, 'succeeded');
  } finally {
    await client.close();
  }
});

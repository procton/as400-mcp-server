import { test } from 'node:test';
import assert from 'node:assert/strict';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';

process.env.AS400_HOST ??= 'test';
process.env.AS400_USER ??= 'test';
process.env.AS400_PASSWORD ??= 'test';

const { setLocale } = await import('../src/i18n.js');
const { registerTools } = await import('../src/toolspecs.js');

setLocale('EN');

const EXPECTED = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: true,
} as const;

test('tools/list: tutti i 27 tool espongono i quattro hint come booleani espliciti', async () => {
  const server = new McpServer({ name: 'test', version: '0.0.0' });
  registerTools(server);
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  const client = new Client({ name: 'test', version: '0.0.0' });
  await server.connect(serverTransport);
  await client.connect(clientTransport);
  try {
    const { tools } = await client.listTools();
    assert.equal(tools.length, 27);
    for (const tool of tools) {
      const annotations = tool.annotations as Record<string, unknown> | undefined;
      assert.ok(annotations, `${tool.name}: annotations mancanti`);
      for (const [key, value] of Object.entries(EXPECTED)) {
        assert.equal(typeof annotations[key], 'boolean', `${tool.name}: ${key} deve essere booleano`);
        assert.equal(annotations[key], value, `${tool.name}: ${key}`);
      }
    }
  } finally {
    await client.close();
    await server.close();
  }
});

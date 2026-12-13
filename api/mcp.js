import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { z } from 'zod';
import { quotes, isOwner, check } from '../lib/db.js';

const fields = {
  client_name: z.string().min(1),
  title: z.string().min(1).describe('Short name of the job'),
  scope: z.string().describe('What the client will get, in plain language'),
  items: z.array(z.object({ name: z.string(), amount: z.number().nonnegative() })).min(1)
    .describe('Line items, amounts in Indian rupees'),
  advance_percent: z.number().int().min(0).max(100),
  valid_until: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).describe('YYYY-MM-DD'),
  terms: z.string()
};
const reply = data => ({ content: [{ type: 'text', text: JSON.stringify(data) }] });

export default async function handler(req, res) {
  if (!isOwner(req.query.key)) return res.status(401).json({ error: 'Wrong key' });
  if (req.method !== 'POST') return res.status(405).end();
  const appUrl = `https://${req.headers.host}`;
  const server = new McpServer({ name: 'quotelink', version: '1.0.0' });

  server.registerTool('create_quote', {
    description: 'Save a new draft quote. The owner reviews and publishes it in the QuoteLink app.',
    inputSchema: fields
  }, async args => {
    const q = check(await quotes().insert(args).select().single());
    return reply({ id: q.id, status: q.status, review_at: appUrl });
  });

  server.registerTool('list_quotes', {
    description: 'List quotes with status (draft, published, accepted, declined) and view time.',
    inputSchema: {}
  }, async () => reply(check(await quotes().select('*').order('created_at', { ascending: false }).limit(50))));

  server.registerTool('update_quote', {
    description: 'Change a draft quote. Published quotes can only be changed in the app.',
    inputSchema: { id: z.string().uuid(), ...z.object(fields).partial().shape }
  }, async ({ id, ...changes }) => {
    const rows = check(await quotes().update(changes).eq('id', id).eq('status', 'draft').select());
    return reply(rows.length ? rows[0] : { error: 'No draft quote with that id' });
  });

  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  await server.connect(transport);
  await transport.handleRequest(req, res, req.body);
}

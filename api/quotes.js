import { quotes, isOwner, check } from '../lib/db.js';

export default async function handler(req, res) {
  if (!isOwner(req.headers['x-key'])) return res.status(401).json({ error: 'Wrong password' });
  try {
    if (req.method === 'GET')
      return res.json(check(await quotes().select('*').order('created_at', { ascending: false })));
    if (req.method === 'PUT') {
      const { id, client_name, title, scope, items, advance_percent, valid_until, terms, status } = req.body;
      if (!['draft', 'published'].includes(status)) return res.status(400).json({ error: 'Bad status' });
      const rows = check(await quotes()
        .update({ client_name, title, scope, items, advance_percent, valid_until, terms, status })
        .eq('id', id).in('status', ['draft', 'published']).select());
      return rows.length ? res.json(rows[0]) : res.status(409).json({ error: 'Client already replied' });
    }
    res.status(405).end();
  } catch (e) { res.status(400).json({ error: e.message }); }
}

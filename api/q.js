import { quotes, check, today } from '../lib/db.js';

export default async function handler(req, res) {
  try {
    const { id } = req.query;
    const q = check(await quotes().select('*').eq('id', id).neq('status', 'draft').maybeSingle());
    if (!q) return res.status(404).json({ error: 'This quote is not available' });
    const expired = q.status === 'published' && q.valid_until < today();
    if (req.method === 'POST') {
      const { answer } = req.body;
      if (expired || !['accepted', 'declined'].includes(answer))
        return res.status(400).json({ error: 'This quote cannot be answered' });
      check(await quotes().update({ status: answer, responded_at: new Date().toISOString() })
        .eq('id', id).eq('status', 'published'));
      return res.json({ ok: true });
    }
    if (!q.viewed_at && !req.query.preview)
      check(await quotes().update({ viewed_at: new Date().toISOString() }).eq('id', id));
    res.json({ ...q, expired });
  } catch { res.status(404).json({ error: 'This quote is not available' }); }
}

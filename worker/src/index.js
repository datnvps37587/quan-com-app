// API for Cơm trưa Mây: a small document store on D1, guarded by the shop code.
const COLLS = new Set(['menu', 'customers', 'orders', 'settings', 'shots']);
const ID = /^[A-Za-z0-9_-]{1,80}$/;
const MAX_BODY = 1500000;

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, PUT, POST, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, X-Key',
  'Access-Control-Max-Age': '86400',
};
const json = (body, status = 200) => new Response(JSON.stringify(body), {status, headers: {'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...cors}});

async function sha(text) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}
async function meta(env, k) { const r = await env.DB.prepare('SELECT v FROM meta WHERE k = ?').bind(k).first(); return r ? r.v : null; }
function same(a, b) { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }
async function keyOk(env, key) {
  if (!key || key.length < 6 || key.length > 100) return false;
  const [salt, hash] = [await meta(env, 'salt'), await meta(env, 'keyhash')];
  return !!(salt && hash && same(await sha(salt + key), hash));
}
// a clock that never goes back, so devices can ask "what changed since N"
async function stamp(env) {
  const r = await env.DB.prepare('SELECT MAX(updated) AS m FROM docs').first();
  return Math.max(Date.now(), ((r && r.m) || 0) + 1);
}
const row = r => ({coll: r.coll, id: r.id, deleted: !!r.deleted, updated: r.updated, data: r.deleted ? null : JSON.parse(r.data)});

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, {status: 204, headers: cors});
    const url = new URL(req.url), p = url.pathname.split('/').filter(Boolean);
    try {
      if (p[0] === 'ping') return json({ok: true, setup: !!(await meta(env, 'keyhash'))});
      if (p[0] === 'setup' && req.method === 'POST') {
        if (await meta(env, 'keyhash')) return json({error: 'Mã quán đã được đặt'}, 409);
        const {key} = await req.json();
        if (typeof key !== 'string' || key.length < 6 || key.length > 100) return json({error: 'Mã quán cần ít nhất 6 ký tự'}, 400);
        const salt = crypto.randomUUID();
        const r = await env.DB.batch([
          env.DB.prepare('INSERT OR IGNORE INTO meta (k, v) VALUES (?, ?)').bind('salt', salt),
          env.DB.prepare('INSERT OR IGNORE INTO meta (k, v) VALUES (?, ?)').bind('keyhash', await sha(salt + key)),
        ]);
        if (!r[1].meta.changes) return json({error: 'Mã quán đã được đặt'}, 409);
        return json({ok: true});
      }
      if (!(await keyOk(env, req.headers.get('X-Key')))) {
        await new Promise(r => setTimeout(r, 600));
        return json({error: 'Sai mã quán'}, 401);
      }
      if (p[0] === 'check') return json({ok: true});
      if (p[0] === 'sync' && req.method === 'GET') {
        const since = Number(url.searchParams.get('since')) || 0, day = url.searchParams.get('day') || '';
        const {results} = await env.DB.prepare("SELECT * FROM docs WHERE updated > ? AND coll != 'shots' AND (coll != 'orders' OR day = ?) ORDER BY updated LIMIT 2000").bind(since, day).all();
        return json({docs: results.map(row)});
      }
      if (p[0] === 'doc' && p.length === 3) {
        const [, coll, id] = p;
        if (!COLLS.has(coll) || !ID.test(id)) return json({error: 'Sai đường dẫn'}, 400);
        if (req.method === 'GET') {
          const r = await env.DB.prepare('SELECT * FROM docs WHERE coll = ? AND id = ?').bind(coll, id).first();
          return json(r && !r.deleted ? {exists: true, data: JSON.parse(r.data), updated: r.updated} : {exists: false});
        }
        if (req.method === 'PUT') {
          const len = Number(req.headers.get('Content-Length') || 0);
          if (len > MAX_BODY) return json({error: 'Dữ liệu quá lớn'}, 413);
          const text = await req.text();
          if (text.length > MAX_BODY) return json({error: 'Dữ liệu quá lớn'}, 413);
          const {data, merge} = JSON.parse(text);
          if (!data || typeof data !== 'object' || Array.isArray(data)) return json({error: 'Thiếu dữ liệu'}, 400);
          let next = data;
          if (merge) {
            const r = await env.DB.prepare('SELECT data, deleted FROM docs WHERE coll = ? AND id = ?').bind(coll, id).first();
            if (!r || r.deleted) return json({error: 'Không tìm thấy'}, 404);
            next = {...JSON.parse(r.data), ...data};
          }
          const updated = await stamp(env);
          await env.DB.prepare('INSERT INTO docs (coll, id, data, day, updated, deleted) VALUES (?, ?, ?, ?, ?, 0) ON CONFLICT (coll, id) DO UPDATE SET data = excluded.data, day = excluded.day, updated = excluded.updated, deleted = 0')
            .bind(coll, id, JSON.stringify(next), typeof next.day === 'string' ? next.day : null, updated).run();
          return json({ok: true, updated, data: next});
        }
        if (req.method === 'DELETE') {
          const updated = await stamp(env);
          await env.DB.prepare('UPDATE docs SET data = NULL, deleted = 1, updated = ? WHERE coll = ? AND id = ?').bind(updated, coll, id).run();
          return json({ok: true, updated});
        }
      }
      return json({error: 'Không có'}, 404);
    } catch (e) {
      return json({error: 'Lỗi máy chủ'}, 500);
    }
  },
};

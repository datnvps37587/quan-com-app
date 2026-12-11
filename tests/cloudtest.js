// Runs the page outside Claude against the real Worker code, with D1 played by node:sqlite (sample data only).
const fs = require('fs'); const {JSDOM} = require('jsdom'); const {DatabaseSync} = require('node:sqlite');
const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const sql = new DatabaseSync(':memory:');
sql.exec(fs.readFileSync(__dirname + '/../worker/schema.sql', 'utf8'));
const stmt = (q, args = []) => ({
  bind: (...a) => stmt(q, a),
  first: async () => sql.prepare(q).get(...args) || null,
  all: async () => ({results: sql.prepare(q).all(...args)}),
  run: async () => { const r = sql.prepare(q).run(...args); return {meta: {changes: Number(r.changes)}}; },
});
const env = {DB: {prepare: q => stmt(q), batch: async list => { const out = []; for (const s of list) out.push(await s.run()); return out; }}};
const mod = {}; new Function('module', fs.readFileSync(__dirname + '/../worker/src/index.js', 'utf8').replace('export default', 'module.exports =') )(mod);
const worker = mod.exports;
let calls = 0;
const now = Date.now();
[['m1', 'Thịt kho trứng', 35000, 'Cơm', 1], ['m2', 'Canh cải thảo', 15000, 'Canh', 1]].forEach(([id, name, price, cat, order], i) =>
  sql.prepare('INSERT INTO docs (coll, id, data, day, updated) VALUES (?, ?, ?, NULL, ?)').run('menu', id, JSON.stringify({name, price, cat, order, active: true}), now - 10 + i));
function mk(hash, code) {
  const errs = [];
  const dom = new JSDOM(html, {url: 'https://shop.example/' + hash, runScripts: 'dangerously', pretendToBeVisual: true, beforeParse(w) {
    w.fetch = async (url, opts = {}) => { calls++; const r = await worker.fetch(new Request(url, {method: opts.method || 'GET', headers: opts.headers, body: opts.body}), env); const text = await r.text(); return {ok: r.ok, status: r.status, json: async () => JSON.parse(text)}; };
    if (code) w.localStorage.setItem('comTruaMayKey', code);
    w.addEventListener('error', e => errs.push(e.message));
  }});
  dom.errs = errs; return dom;
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
let fail = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++; };
const submit = (d, key, key2) => { d.querySelector('#gKey').value = key; if (key2 != null) d.querySelector('#gKey2').value = key2; d.querySelector('#gate form').dispatchEvent(new d.defaultView.Event('submit', {cancelable: true})); };
(async () => {
  const A = mk('#nhan-don'); await sleep(200);
  const a = A.window.document;
  ok(a.querySelector('#gate') && !a.querySelector('#gKey2').hidden, 'first device is asked to set a shop code');
  submit(a, 'maymay123', 'maymay123'); await sleep(600);
  ok(!a.querySelector('#gate'), 'shop code set, app opens');
  ok(a.querySelectorAll('#menuGrid [data-m]').length === 2, 'menu loaded from D1');
  const K = mk('#bep'); await sleep(200);
  const k = K.window.document;
  ok(k.querySelector('#gate') && k.querySelector('#gKey2').hidden, 'second device is asked for the code');
  submit(k, 'saima999'); await sleep(900);
  ok(k.querySelector('#gate') && /Sai mã/.test(k.querySelector('#gMsg').textContent), 'wrong code refused');
  submit(k, 'maymay123'); await sleep(600);
  ok(!k.querySelector('#gate'), 'right code opens the kitchen');
  a.querySelector('#cName').value = 'Khách Mẫu'; a.querySelector('#cAddr').value = '12 Đường Mẫu';
  a.querySelector('[data-m="m1"]').click(); a.querySelector('[data-m="m1"]').click(); a.querySelector('[data-m="m2"]').click();
  a.querySelector('#oSubmit').click(); await sleep(800);
  const row = sql.prepare("SELECT * FROM docs WHERE coll = 'orders'").get();
  ok(row && JSON.parse(row.data).items.length === 2 && row.day, 'order saved in D1 with its day');
  await sleep(3500);
  ok(k.querySelectorAll('#bepList .ord').length === 1, 'kitchen sees the order after a sync');
  k.querySelector('#bepList [data-st="xong"]').click(); await sleep(800);
  ok(JSON.parse(sql.prepare("SELECT data FROM docs WHERE coll = 'orders'").get().data).status === 'xong', 'kitchen marks it done in D1');
  await sleep(3500);
  ok(/xong|Xong|giao/i.test(a.querySelector('#todayList').textContent), 'order desk sees the new status');
  const B = mk('#giao', 'maymay123'); await sleep(700);
  ok(!B.window.document.querySelector('#gate') && B.window.document.querySelectorAll('#giaoList .ord').length === 1, 'saved code skips the gate; delivery sees the finished order');
  console.log('errors:', A.errs, K.errs, B.errs, 'calls:', calls);
  process.exit(fail ? 1 : 0);
})();

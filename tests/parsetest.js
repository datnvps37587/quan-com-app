// Checks how chat lines are read into dishes, notes and address (sample text only).
const fs = require('fs');
const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const a = html.indexOf('const SKIP = /'), b = html.indexOf('function guessAddr(lines)');
const src = html.slice(a, html.indexOf('\n', b));
const S = {menu: [{id: 'a', name: 'Thịt kho trứng'}, {id: 'b', name: 'Canh cải thảo'}]};
const f = new Function('norm', 'S', src + ';return {parseChat, parseItem}')(norm, S);
const L = (t, y) => ({t, x: 0.16, x1: 0.6, y, y1: y + 0.022});
let fail = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++; };
let pc = f.parseChat([L('Tên mẫu', 0.07), L('Ship em 1 phần cơm thịt xào', 0.30), L('chua ngọt, ít cơm nhiều rau', 0.325)]);
ok(!pc.addr && pc.items.length === 1 && pc.items[0].text === 'Cơm thịt xào chua ngọt', '"Ship em 1 phần ..." is a dish, not an address');
ok(pc.items[0].note === 'Ít cơm nhiều rau' && !pc.notes.length, 'wrapped note goes on its dish');
pc = f.parseChat([L('Tên mẫu', 0.07), L('Lấy em 2 thịt kho trứng', 0.30), L('Ship hẻm 12 đường mẫu nha', 0.40)]);
ok(pc.addr === 'hẻm 12 đường mẫu' && pc.items[0].qty === 2, 'ship line with street is the address');
pc = f.parseChat([L('Tên mẫu', 0.07), L('Ship 12 Lê Lợi giúp em', 0.40)]);
ok(pc.addr === '12 Lê Lợi' && !pc.items.length, 'ship + house number is the address');
ok(f.parseItem('Ship em 1 phần cơm thịt xào').text === 'Cơm thịt xào', 'parseItem drops "Ship em"');
const T = (t, y, o = {}) => ({t, x: o.x ?? 0.16, x1: o.x1 ?? 0.6, y, y1: y + (o.h ?? 0.022)});
// Zalo-style screen: yesterday's order and call cards above today's
pc = f.parseChat([T('Tên Mẫu', 0.07, {h: 0.03}), T('10:51 Hôm qua', 0.25, {x: 0.39, h: 0.013}), T('1 thịt kho trứng', 0.30),
  T('Cuộc gọi thoại đến', 0.35), T('0 phút 5 giây', 0.38), T('GỌI LẠI', 0.42, {x: 0.31, h: 0.013}),
  T('10:40 Hôm nay', 0.55, {x: 0.39, h: 0.013}), T('2 phần thịt kho trứng', 0.60), T('1 canh cải thảo', 0.625),
  T('Cuộc gọi thoại đến', 0.70), T('0 phút 10 giây', 0.73), T('GỌI LẠI', 0.77, {x: 0.31, h: 0.013}), T('Tin nhắn', 0.92, {x: 0.12})]);
ok(pc.items.length === 2 && pc.items[0].qty === 2 && pc.items[0].m && pc.items[0].m.id === 'a' && pc.items[1].m && pc.items[1].m.id === 'b', "only today's lines are read, call cards skipped");
// Messenger-style: friend notice, unread marker, reply quote with small picture text, words missing their accents
pc = f.parseChat([T('Tên Mẫu', 0.07, {h: 0.034}), T('Bạn và Tên Mẫu hiện đã là bạn bè.', 0.37, {x: 0.22, x1: 0.78, h: 0.012}),
  T('Tin nhắn chưa đọc', 0.43, {x: 0.37, x1: 0.62, h: 0.016}), T('Tên Mẫu đã trả lời tin của bạn', 0.53, {x: 0.19, h: 0.011}),
  T('THỰC ĐƠN HÔM NAY', 0.58, {x: 0.2, h: 0.006}), T('Thịt kho trứng 35k', 0.61, {x: 0.2, h: 0.005}),
  T('Lây em phân thịt kho trung qua tiệm sửa xe mẫu', 0.72, {h: 0.0175}), T('ạ', 0.75, {h: 0.02})]);
ok(pc.items.length === 1 && pc.items[0].m && pc.items[0].m.id === 'a' && pc.addr === 'tiệm sửa xe mẫu', 'system lines and picture text skipped, landmark after "qua" is the address');
// a shop bubble on the right with the shop phone, a place on its own, the customer's phone
pc = f.parseChat([T('Tên Mẫu', 0.07, {h: 0.033}), T('Quán mẫu xin chào, gọi 0900000000', 0.30, {x: 0.31, x1: 0.95}),
  T('Ship em 1 phần thịt kho trứng, ít cơm nhiều rau nhé shop', 0.50), T('Cửa Hàng Mẫu Số Một', 0.60), T('0911111111', 0.65, {h: 0.028})]);
ok(pc.items.length === 1 && pc.items[0].note === 'Ít cơm nhiều rau' && pc.addr === 'Cửa Hàng Mẫu Số Một' && pc.phone === '0911111111', 'shop bubble ignored, place and phone taken from the customer');
process.exit(fail ? 1 : 0);

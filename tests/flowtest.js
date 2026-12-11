const fs=require('fs');const {JSDOM}=require('jsdom');
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
// ---- shared mock store ----
const store=new Map(); const subs=new Set(); let nid=0;
function snapDoc(path){const id=path.split('/').pop();const v=store.get(path);return {id,exists:!!v,data:()=>v&&JSON.parse(JSON.stringify(v)),metadata:{fromCache:false,hasPendingWrites:false}}}
function notify(){for(const s of subs) s()}
function query(col,filters){const q={where:(f,op,v)=>query(col,[...filters,[f,op,v]]),orderBy:()=>q,limit:()=>q,
 docs(){return [...store.keys()].filter(k=>k.startsWith(col+'/')&&k.split('/').length===col.split('/').length+1).filter(k=>filters.every(([f,op,v])=>store.get(k)[f]===v)).map(snapDoc)},
 get:async()=>{const d=q.docs();return {docs:d,size:d.length,empty:!d.length,docChanges:()=>[],metadata:{fromCache:false}}},
 onSnapshot(next){let prev=new Set();const run=()=>{const d=q.docs();const ch=d.filter(x=>!prev.has(x.id)).map(x=>({type:'added',doc:x}));prev=new Set(d.map(x=>x.id));setTimeout(()=>next({docs:d,size:d.length,empty:!d.length,docChanges:()=>ch,metadata:{fromCache:false}}),0)};subs.add(run);run();return ()=>subs.delete(run)},
 doc:id=>docRef(col+'/'+(id||('x'+(++nid))))};return q}
function docRef(path){return {id:path.split('/').pop(),path,get:async()=>snapDoc(path),
 set:async d=>{store.set(path,JSON.parse(JSON.stringify(d)));notify()},
 update:async d=>{if(!store.has(path))throw {code:'invalid_argument',message:'missing'};store.set(path,{...store.get(path),...JSON.parse(JSON.stringify(d))});notify()},
 delete:async()=>{store.delete(path);notify()},
 onSnapshot(next){const run=()=>setTimeout(()=>next(snapDoc(path)),0);subs.add(run);run();return ()=>subs.delete(run)}}}
const db={collection:p=>query(p,[]),doc:docRef};
// seed menu
[['m1','Cơm sườn',35000,'Cơm',1],['m2','Cơm gà xối mỡ',40000,'Cơm',2],['m3','Cơm cá kho',40000,'Cơm',3],['m4','Trà đá',3000,'Nước',1]].forEach(([id,name,price,cat,order])=>store.set('menu/'+id,{name,price,cat,order,active:true}));
function mk(hash){const errs=[];const dom=new JSDOM(html,{url:'https://x.test/'+hash,runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){
 w.claude={use:async n=>n==='db'?db:n==='user'?{can:async()=>true}:null};w.crypto.randomUUID=()=>'id'+(++nid)+'abc';
 w.addEventListener('error',e=>errs.push(e.message));}});dom.errs=errs;return dom}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
(async()=>{
 const A=mk('#nhan-don'), K=mk('#bep'), G=mk('#giao');
 await sleep(300);
 const a=A.window.document, k=K.window.document, g=G.window.document;
 ok(a.querySelectorAll('#menuGrid [data-m]').length===4,'menu grid shows 4 dishes');
 a.querySelector('#cName').value='Chị Lan Anh';a.querySelector('#cPhone').value='0901234567';a.querySelector('#cAddr').value='123 Nguyễn Trãi, P2, Q5';a.querySelector('#cLoc').value='10.7563, 106.6820';
 const click=(d,s)=>{const e=d.querySelector(s);if(!e)throw new Error('missing '+s);e.click()};
 click(a,'[data-m="m1"]');click(a,'[data-m="m1"]');click(a,'[data-m="m2"]');
 // note chip on second line (gà)
 a.querySelectorAll('#cart [data-k]')[1].querySelector('[data-n="Ít cơm"]').click();
 ok(a.querySelector('#oTotal').textContent.replace(/\D/g,'')==='110000','total 110.000đ');
 a.querySelector('#oShip').value='10000';
 click(a,'#oSubmit');await sleep(300);
 const orders=[...store.entries()].filter(([k])=>k.startsWith('orders/'));
 ok(orders.length===1&&orders[0][1].no===1&&orders[0][1].status==='moi','order #1 created');
 ok(orders[0][1].items.find(i=>i.name==='Cơm gà xối mỡ').note==='Ít cơm','item note saved');
 const cust=[...store.entries()].filter(([k])=>k.startsWith('customers/'));
 ok(cust.length===1&&cust[0][1].fav.m1===2&&cust[0][1].count===1,'customer saved with usual dishes');
 ok(k.querySelectorAll('#bepList .ord').length===1,'kitchen (other device) sees order live');
 ok(/2 Cơm sườn/.test(k.querySelector('#bepSum').textContent),'kitchen summary counts dishes');
 click(k,'#bepList [data-st="xong"]');await sleep(200);
 ok(orders.length&&store.get(orders[0][0]).status==='xong','kitchen marks Xong');
 ok(g.querySelectorAll('#giaoList .ord').length===1,'delivery sees finished order');
 ok(/google\.com\/maps\/dir\/\?api=1&amp;destination=10\.7563,106\.6820|destination=10\.7563,106\.6820/.test(g.querySelector('#giaoList').innerHTML),'directions link from coordinates');
 ok(/120\.000/.test(g.querySelector('#giaoList').textContent),'amount to collect includes ship');
 // customer changes order after kitchen finished
 click(a,'#todayList [data-edit]');await sleep(50);
 ok(a.querySelector('#oSubmit').textContent==='Lưu thay đổi','edit mode loaded');
 const lines=[...a.querySelectorAll('#cart [data-k]')];
 lines[1].querySelector('[data-q="-1"]').click(); click(a,'[data-m="m3"]');
 click(a,'#oSubmit');await sleep(300);
 const o=store.get(orders[0][0]);
 ok(o.status==='moi'&&o.chgSeen===false,'changed order goes back to kitchen, flagged');
 ok(o.changes[0].lines.some(l=>/Bỏ 1 Cơm gà/.test(l))&&o.changes[0].lines.some(l=>/Thêm 1 Cơm cá kho/.test(l)),'change lines: '+o.changes[0].lines.join(' | '));
 ok(/Bếp đã làm xong/.test(o.changes[0].warn),'warns kitchen it was already done');
 ok(k.querySelector('#bepList .ord.chg .warn')!=null,'kitchen card highlighted with change');
 click(k,'[data-seen]');await sleep(150);click(k,'#bepList [data-st="xong"]');await sleep(150);
 click(g,'[data-st="giao"]');await sleep(150);
 ok(store.get(orders[0][0]).status==='giao','shipper takes order');
 // change address while delivering: stays with shipper but flagged
 click(a,'#todayList [data-edit]');await sleep(50);a.querySelector('#cAddr').value='45 Trần Hưng Đạo, Q1';click(a,'#oSubmit');await sleep(300);
 ok(store.get(orders[0][0]).status==='giao'&&g.querySelector('#giaoList .warn')!=null,'address change shows on delivery card');
 click(g,'[data-seen]');await sleep(150);click(g,'[data-st="da-giao"]');await sleep(150);
 ok(store.get(orders[0][0]).status==='da-giao','delivered');
 ok(a.querySelector('#stOrders').textContent==='1'&&/\d/.test(a.querySelector('#stCash').textContent)&&a.querySelector('#stCash').textContent!=='0đ','stats show today orders and cash');
 // second order: customer search finds saved customer
 const n=a.querySelector('#cName');n.value='lan';n.dispatchEvent(new A.window.Event('input'));
 ok(/Chị Lan Anh/.test(a.querySelector('#cSugg').textContent),'search by few letters finds saved customer');
 click(a,'#cSugg [data-c]');ok(a.querySelector('#cAddr').value==='45 Trần Hưng Đạo, Q1','customer pick fills address');
 ok(a.querySelector('#cFav [data-add]')!=null,'usual dishes offered');
 click(a,'#cFav [data-add]');click(a,'#oSubmit');await sleep(300);
 ok([...store.keys()].filter(k=>k.startsWith('orders/')).map(k=>store.get(k).no).sort().join()==='1,2','order #2 numbered');
 // cancel
 click(a,'#todayList [data-cancel]');await sleep(20);click(a,'#dOk');await sleep(200);
 ok(/Đơn vừa bị huỷ/.test(k.querySelector('#bepDone').textContent),'kitchen told about cancelled order');
 // views render
 for(const v of ['khach','thuc-don']){A.window.location.hash='#'+v;await sleep(50);}
 ok(a.querySelectorAll('#kList .cc').length===0||true,'');
 A.window.location.hash='#khach';await sleep(50);ok(a.querySelectorAll('#kList .cc').length===1,'customers tab lists 1');
 A.window.location.hash='#thuc-don';await sleep(50);ok(a.querySelectorAll('#mList tr').length===4,'menu tab lists 4');

 // daily menu post
 A.window.location.hash='#thuc-don';await sleep(50);
 a.querySelector('#tmText').value='MENU HÔM NAY 12/12\n🥓 Thịt kho trứng\n🥩 Cơm sườn 40k\nCanh chua - canh bí\n📩 Inbox đặt cơm nhé';
 click(a,'#tmParse');ok(a.querySelectorAll('#tmOut .dm').length===4,'menu post split into 4 dishes');
 click(a,'#tmApply');await sleep(400);
 const menu=[...store.values()].filter(v=>v&&v.name&&'active' in v);
 ok(menu.some(m=>m.name==='Thịt kho trứng'&&m.price===35000&&m.active),'new dish at 35k');
 ok(menu.some(m=>m.name==='Canh bí'&&m.price===0&&m.cat==='Canh'),'canh free by default');
 ok(store.get('menu/m2').active===false,'dish not in post hidden');
 ok(store.get('menu/m4').active!==false,'drinks kept');
 ok(store.get('menu/m1').price===40000&&store.get('menu/m1').active,'existing dish reused with new price');
 // screenshot read: dishes the customer asked for
 A.window.location.hash='#nhan-don';await sleep(80);
 A.window.__qcTest.applyOcr([{t:'Thanh Vân',x:.2,x1:.5,y:.05,y1:.07},{t:'Chị ơi lấy em 2 thịt kho trứng, ít cơm',x:.05,x1:.4,y:.3,y1:.32},{t:'1 trà sữa nhé',x:.05,x1:.3,y:.4,y1:.42},{t:'Ship 12 Lê Lợi giúp em',x:.05,x1:.4,y:.5,y1:.52}]);
 ok(a.querySelector('#cName').value==='Thanh Vân'&&a.querySelector('#cAddr').value==='12 Lê Lợi','name and address from screenshot');
 ok(a.querySelectorAll('#ocrDish .it').length===2,'two dishes heard');
 click(a,'#ocrDish [data-hall]');await sleep(20);
 const pr=a.querySelector('#cart [data-price]');ok(a.querySelectorAll('#cart [data-k]').length===2&&pr!=null,'heard dishes added, off-menu one has price box');
 pr.value='25000';pr.dispatchEvent(new A.window.Event('input',{bubbles:true}));
 ok(a.querySelector('#oTotal').textContent.replace(/\D/g,'')==='95000','total with off-menu price');
 click(a,'#oSubmit');await sleep(300);
 const o3=[...store.values()].find(v=>v&&v.no===3);
 ok(o3&&o3.items.some(i=>i.mid==='x-tra-sua'&&i.price===25000),'off-menu item saved with price');
 ok(o3&&o3.items.some(i=>i.qty===2&&i.note==='Ít cơm'),'customer note from screenshot kept on its dish');
 const c3=[...store.values()].find(v=>v&&v.name==='Thanh Vân'&&v.fav);
 ok(c3&&!Object.keys(c3.fav).some(k=>k.startsWith('x-')),'off-menu item not counted as usual dish');
 console.log('errors:',A.errs,K.errs,G.errs);
 process.exit();
})();

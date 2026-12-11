const fs=require('fs');const T=require('tesseract.js');
const src=fs.readFileSync(__dirname+'/../index.html','utf8');
const norm=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[đĐ]/g,'d').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const heur=src.slice(src.indexOf('const SKIP'),src.indexOf('function applyOcr'));
const S={menu:[{id:'a',name:'Cơm sườn'},{id:'b',name:'Cơm gà xối mỡ'},{id:'c',name:'Cơm cá kho'},{id:'d',name:'Canh chua'}]};
const f=new Function('norm','S',heur+';return {guessName,guessPhone,guessAddr,guessDishes}')(norm,S);
(async()=>{const w=await T.createWorker('vie',1,{langPath:__dirname+'/lang',cacheMethod:'none'});
for(const p of process.argv.slice(2)){const r=await w.recognize(p,{}, {blocks:true,text:true});
const H=1920;const lines=[];r.data.blocks.forEach(b=>b.paragraphs.forEach(pp=>pp.lines.forEach(l=>{const t=l.text.replace(/\s+/g,' ').trim();if(t)lines.push({t,y:l.bbox.y0/H})})));
console.log(p);lines.forEach(l=>console.log(' ',l.y.toFixed(2),l.t));
const text=lines.map(l=>l.t).join('\n');
console.log('name=',f.guessName(lines),'| phone=',f.guessPhone(text),'| addr=',f.guessAddr(lines));
console.log('dishes=',f.guessDishes(lines).map(d=>d.qty+' '+d.m.name).join(', '));}
await w.terminate();})();

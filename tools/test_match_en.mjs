import fs from 'fs';
const stem=(function(){
  const s2={ational:'ate',tional:'tion',enci:'ence',anci:'ance',izer:'ize',bli:'ble',alli:'al',entli:'ent',eli:'e',ousli:'ous',ization:'ize',ation:'ate',ator:'ate',alism:'al',iveness:'ive',fulness:'ful',ousness:'ous',aliti:'al',iviti:'ive',biliti:'ble',logi:'log'};
  const s3={icate:'ic',ative:'',alize:'al',iciti:'ic',ical:'ic',ful:'',ness:''};
  const c='[^aeiou]',v='[aeiouy]',C=c+'[^aeiouy]*',V=v+'[aeiou]*';
  const mgr0=new RegExp('^('+C+')?'+V+C), meq1=new RegExp('^('+C+')?'+V+C+'('+V+')?$'),
        mgr1=new RegExp('^('+C+')?'+V+C+V+C), sv=new RegExp('^('+C+')?'+v);
  const S2=/^(.+?)(ational|tional|enci|anci|izer|bli|alli|entli|eli|ousli|ization|ation|ator|alism|iveness|fulness|ousness|aliti|iviti|biliti|logi)$/;
  const S3=/^(.+?)(icate|ative|alize|iciti|ical|ful|ness)$/;
  const S4=/^(.+?)(al|ance|ence|er|ic|able|ible|ant|ement|ment|ent|ou|ism|ate|iti|ous|ive|ize)$/;
  const S4b=/^(.+?)(s|t)(ion)$/;
  return function(w){
    w=(w||'').toLowerCase(); if(w.length<3) return w;
    let m,st,re,re2,fp;
    if(w[0]==='y') w='Y'+w.slice(1);
    re=/^(.+?)(ss|i)es$/; re2=/^(.+?)([^s])s$/;
    if(re.test(w)) w=w.replace(re,'$1$2'); else if(re2.test(w)) w=w.replace(re2,'$1$2');
    re=/^(.+?)eed$/; re2=/^(.+?)(ed|ing)$/;
    if(re.test(w)){ m=re.exec(w); if(mgr0.test(m[1])) w=w.slice(0,-1); }
    else if(re2.test(w)){ m=re2.exec(w); st=m[1];
      if(sv.test(st)){ w=st; re2=/(at|bl|iz)$/; const r3=/([^aeiouylsz])\1$/, r4=new RegExp('^'+C+v+'[^aeiouwxy]$');
        if(re2.test(w)) w+='e'; else if(r3.test(w)) w=w.slice(0,-1); else if(r4.test(w)) w+='e'; } }
    re=/^(.+?)y$/; if(re.test(w)){ m=re.exec(w); if(sv.test(m[1])) w=m[1]+'i'; }
    if(S2.test(w)){ m=S2.exec(w); if(mgr0.test(m[1])) w=m[1]+s2[m[2]]; }
    if(S3.test(w)){ m=S3.exec(w); if(mgr0.test(m[1])) w=m[1]+s3[m[2]]; }
    if(S4.test(w)){ m=S4.exec(w); if(mgr1.test(m[1])) w=m[1]; }
    else if(S4b.test(w)){ m=S4b.exec(w); st=m[1]+m[2]; if(mgr1.test(st)) w=st; }
    re=/^(.+?)e$/; if(re.test(w)){ m=re.exec(w); st=m[1]; const r4=new RegExp('^'+C+v+'[^aeiouwxy]$');
      if(mgr1.test(st)||(meq1.test(st)&&!r4.test(st))) w=st; }
    if(/ll$/.test(w)&&mgr1.test(w)) w=w.slice(0,-1);
    if(w[0]==='Y') w='y'+w.slice(1);
    return w;
  };
})();
const STOP=new Set('the a an of to in on and or for with is are was were be been by at as it its that this these those you your will if he she they them his her their from but not into over under than then there here what which who whom when where how all any can could would should has have had do does did say says said after before about out up down off more most some such only also just very our we us my me i no nor so too per via new'.split(/\s+/));
const tok=s=>(s.toLowerCase().match(/[a-z]+/g)||[]);
const DICT=JSON.parse(fs.readFileSync(new URL('../src/sonnik_en.json',import.meta.url)));
const NEWS=JSON.parse(fs.readFileSync(new URL('../src/news_en_fallback.json',import.meta.url)));
const INDEX=new Map();
DICT.forEach((e,idx)=>{const words=tok(e.w).filter(x=>x.length>=3&&!STOP.has(x));const stems=[...new Set(words.map(stem))].filter(s=>s.length>=3);e._stems=stems;const all=tok(e.w);e._phrase=all.length>1&&stems.length===1?all.map(stem).join(' '):'';stems.forEach(s=>{if(!INDEX.has(s))INDEX.set(s,[]);INDEX.get(s).push(idx);});});
// headline first, body only when the headline has nothing (mirror of match/matchIn in index_en.html)
function match(item){for(const src of ['title','text']){const e=matchIn(item[src]||'');if(e)return{w:e.w,_stems:e._stems,src};}return null;}
function matchIn(str){const toks=tok(str).filter(x=>x.length>=3&&!STOP.has(x));const ns=new Set(toks.map(stem));const cand=new Map();const seq=' '+tok(str).map(stem).join(' ')+' ';ns.forEach(s=>{const a=INDEX.get(s);if(a)a.forEach(i=>cand.set(i,(cand.get(i)||0)+1));});let best=null,bs=-1;cand.forEach((cnt,idx)=>{const e=DICT[idx];const need=e._stems.length;const full=cnt>=need;if(need>1&&!full)return;if(e._phrase&&!seq.includes(' '+e._phrase+' '))return;const len=e._phrase?e._stems[0].length:e.w.length;let sc=(full?1000:0)+(need>1?400:0)+len*3;if(sc>bs){bs=sc;best=e;}});return best;}
// "years" alone must not reach "New Year"; the written phrase still does
let phraseBad=0;
for(const [title,want] of [['A thousand years',false],['Plans for the new year',true]]){ if((match({title,text:''})?.w==='New Year')!==want){ phraseBad++; console.log('PHRASE FAIL',title); } }
// priority: a headline word beats a higher-scoring body word; the body is only a fallback
let prioBad=0;
for(const [title,text,w,src] of [
  ['Snow expected','The observatory reported an earthquake.','Snow','title'],
  ['Nothing to report','There was an earthquake.','Earthquake','text'],
  ['Nothing to report','Nothing at all.',null,null],
]){ const m=match({title,text}); if((m?.w??null)!==w||(m?.src??null)!==src){ prioBad++; console.log('PRIORITY FAIL',title,'|',text,'->',m?.w,m?.src); } }
let ok=0, fromTitle=0;
for(const it of NEWS){const m=match(it);if(m){ok++;if(m.src==='title')fromTitle++;
  // the source must be honest: a body match only when the headline has nothing, and the word is in that field
  if((m.src==='text'&&matchIn(it.title))||!tok(it[m.src]).some(x=>m._stems.includes(stem(x)))){prioBad++;console.log('SOURCE FAIL',it.title);}}
  console.log((m?'✓ '+m.w:'✗ —').padEnd(32),(m?m.src:'-').padEnd(6),'|',it.title.slice(0,46));}
console.log(`\n${ok}/${NEWS.length} news items matched: ${fromTitle} from the headline, ${ok-fromTitle} from the body`);
const pct=ok/NEWS.length*100;
const chk=[['snake','snakes'],['dog','dogs'],['flood','floods'],['storm','storms'],['flood','flooding'],['dream','dreams']];
let bad=0;for(const [a,b] of chk){if(stem(a)!==stem(b)){bad++;console.log('STEM MISMATCH',a,b,stem(a),stem(b));}}
console.log('stem pairs ok:',chk.length-bad+'/'+chk.length,'| match rate',pct.toFixed(0)+'%');
process.exit(pct>=90&&fromTitle>NEWS.length/2&&!bad&&!phraseBad&&!prioBad?0:1);

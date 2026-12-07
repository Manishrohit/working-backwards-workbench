export function initApp(){
'use strict';
const $=(s,r=document)=>r.querySelector(s);
const esc=s=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const store={get(k,d){try{return JSON.parse(localStorage.getItem('wb_'+k))??d}catch(e){return d}},set(k,v){clearTimeout(this._t&&this._t[k]);(this._t=this._t||{})[k]=setTimeout(()=>{try{localStorage.setItem('wb_'+k,JSON.stringify(v))}catch(e){}notify(k)},k==='doc'?0:250)}};
let listener=()=>{};function notify(k){if(!muted)listener(k)}
let muted=false;
function download(name,text){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'text/markdown'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),500)}
function copy(text,btn){
  const done=ok=>{const t=btn.dataset.t||btn.textContent;btn.dataset.t=t;btn.textContent=ok?'Copied':'Copy failed: select and copy manually';setTimeout(()=>btn.textContent=t,1600)};
  const legacy=()=>{try{const ta=document.createElement('textarea');ta.value=text;ta.setAttribute('readonly','');ta.style.cssText='position:fixed;left:-9999px';document.body.appendChild(ta);ta.select();const ok=document.execCommand('copy');ta.remove();done(ok)}catch(e){done(false)}};
  if(navigator.clipboard&&window.isSecureContext)navigator.clipboard.writeText(text).then(()=>done(true),legacy);else legacy();
}

/* tabs */
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>{
  document.querySelectorAll('nav button').forEach(x=>{x.classList.toggle('active',x===b);x.setAttribute('aria-selected',x===b)});
  document.querySelectorAll('.panel').forEach(p=>p.classList.toggle('active',p.id===b.dataset.tab));
});

/* ---------- Doc Linter ---------- */
const WEASEL=['significantly','substantially','many','several','some','various','numerous','a lot','a lot of','very','really','robust','seamless','seamlessly','best-in-class','world-class','leverage','synergy','innovative','cutting-edge','state-of-the-art','easy','easily','simple','quickly','soon','fast','faster','better','improve','improved','greatly','tremendous','huge','massive','majority','minority','often','usually','generally','mostly','might','perhaps','probably','arguably','relatively','fairly','quite','approximately','almost','nearly','basically','clearly','obviously','of course'];
const CLAIM=/\b(increase[sd]?|decrease[sd]?|reduce[sd]?|improve[sd]?|faster|slower|better|worse|save[sd]?|grow[sn]?|growth|higher|lower|more|less|fewer|cheaper)\b/i;
const IRREG='made|done|seen|given|taken|built|known|shown|written|chosen|held|run|set|found|kept|sent|lost|left|put|told|thought|brought|bought|begun|broken|driven|gone';
const PASSIVE=new RegExp('\\b(is|are|was|were|be|been|being)\\s+(\\w+ly\\s+)?(\\w+ed|'+IRREG+')\\b','gi');
const SECTIONS=[['Problem / customer',/problem|customer|pain|need/i],['Tenets / principles',/tenet|principle/i],['Options / alternatives',/option|alternative|tradeoff|trade-off/i],['Ask / recommendation',/\bask\b|recommend|proposal|we request|decision/i],['Risks',/risk|mitigat|dependenc/i],['Metrics / success',/metric|success|measure|goal|kpi/i]];
const WORD=/[\p{L}\p{N}][\p{L}\p{M}\p{N}'\u2019-]*/gu;
const countWords=t=>(t.match(WORD)||[]).length;
function segment(t,start,out){
  const re=/(?:[^.!?]|[.!?]+(?=[^\s]))+[.!?]*/g;let m;
  while((m=re.exec(t))){
    const raw=m[0],lead=raw.length-raw.trimStart().length,txt=raw.trim();
    if(txt&&countWords(txt)>0)out.push({s:txt,i:start+m.index+lead});
    if(m[0].length===0)re.lastIndex++;
  }
}
function sentences(t){
  const out=[];let idx=0,pStart=-1,pEnd=0;
  const flush=()=>{if(pStart>=0){segment(t.slice(pStart,pEnd),pStart,out);pStart=-1}};
  for(const line of t.split('\n')){
    const tr=line.trim(),wc=countWords(tr);
    if(!tr)flush();
    else if(wc<=6&&!/[.!?:;,]$/.test(tr)){flush();out.push({s:tr,i:idx+line.indexOf(tr)})}
    else{if(pStart<0)pStart=idx;pEnd=idx+line.length}
    idx+=line.length+1;
  }
  flush();return out;
}
function latinShare(t){const l=(t.match(/\p{L}/gu)||[]);if(!l.length)return 1;return l.filter(c=>/[A-Za-z\u00C0-\u024F]/.test(c)).length/l.length}
const ignored=new Set(store.get('ignored',[]));
function analyze(text){
  const words=text.match(WORD)||[];
  const sents=sentences(text);
  const finds=[],ranges=[];
  const wRe=new RegExp('\\b('+WEASEL.map(w=>w.replace(/[-]/g,'\\-')).join('|')+')\\b','gi');
  let m,counts={};
  while((m=wRe.exec(text))){const k=m[0].toLowerCase();if(ignored.has(k))continue;counts[k]=(counts[k]||0)+1;ranges.push([m.index,m.index+m[0].length,'w'])}
  const wTotal=Object.values(counts).reduce((a,b)=>a+b,0);
  if(wTotal)finds.push({k:'w',hi:wTotal>5,t:`<b>${wTotal} vague word(s):</b> ${Object.entries(counts).map(([k,v])=>`${esc(k)}${v>1?' ×'+v:''}`).join(', ')}. Replace with a number, a date, or a named source.`});
  let pCount=0;
  while((m=PASSIVE.exec(text))){pCount++;ranges.push([m.index,m.index+m[0].length,'p'])}
  if(pCount)finds.push({k:'p',hi:pCount>4,t:`<b>${pCount} passive construction(s).</b> Say who does what: "the team will ship" beats "it will be shipped".`});
  let long=0,noNum=0;
  sents.forEach(({s,i})=>{
    const n=countWords(s);
    if(n>30){long++;ranges.push([i,i+s.length,'l'])}
    if(CLAIM.test(s)&&!/\d/.test(s)){noNum++;ranges.push([i,i+s.length,'n'])}
  });
  if(long)finds.push({k:'l',hi:long>2,t:`<b>${long} sentence(s) over 30 words.</b> Split them; one idea per sentence.`});
  if(noNum)finds.push({k:'n',hi:noNum>2,t:`<b>${noNum} claim(s) with no number.</b> Words like "increase" or "faster" need a baseline and a target (for example "from 4 days to 1 day").`});
  const sec=SECTIONS.map(([n,re])=>[n,re.test(text)]);
  const missing=sec.filter(s=>!s[1]).map(s=>s[0]);
  if(words.length>40&&missing.length)finds.push({hi:missing.length>3,t:`<b>Sections not detected:</b> ${missing.join(', ')}.`});
  const avg=sents.length?words.length/sents.length:0;
  const latin=latinShare(text);
  let score=100-Math.min(30,wTotal*2)-Math.min(15,pCount*2)-Math.min(15,long*3)-Math.min(20,noNum*4)-(words.length>40?missing.length*4:0);
  score=Math.max(0,Math.round(score));
  return{latin,words:words.length,sents:sents.length,avg,minutes:Math.max(1,Math.round(words.length/238)),finds,ranges,sec,score};
}
function highlight(text,ranges){
  const pri={n:1,l:0,p:2,w:3};
  const marks=ranges.filter(r=>r[2]!=='l'&&r[2]!=='n');
  const long=ranges.filter(r=>r[2]==='l'||r[2]==='n');
  const cls=new Array(text.length).fill('');
  long.forEach(([a,b,c])=>{for(let i=a;i<b;i++)cls[i]=c});
  marks.forEach(([a,b,c])=>{for(let i=a;i<b;i++)if(!cls[i]||pri[c]>=pri[cls[i]])cls[i]=c});
  let out='',cur='',buf='',start=0;
  const flush=(end)=>{if(!buf)return;out+=(cur&&buf.trim())?`<mark class="${cur}" tabindex="0" role="button" data-s="${start}" data-e="${end}">${esc(buf)}</mark>`:esc(buf);buf=''};
  for(let i=0;i<text.length;i++){if(cls[i]!==cur){flush(i);cur=cls[i];start=i}buf+=text[i]}
  flush(text.length);return out;
}
const FIX={significantly:['by X%'],substantially:['by X%'],greatly:['by X%'],many:['N','at least N'],several:['N'],some:['N'],numerous:['N'],majority:['X%'],minority:['X%'],soon:['by <date>'],quickly:['in <N minutes>'],fast:['in <N hours>'],faster:['<N>x faster, from A to B'],easily:['in <N steps>'],easy:['<N-step>'],leverage:['use'],robust:['',' (state the SLA)'],seamless:[''],seamlessly:[''],innovative:[''],'cutting-edge':[''],'state-of-the-art':[''],'best-in-class':[''],'world-class':[''],very:[''],really:[''],quite:[''],fairly:[''],basically:[''],clearly:[''],obviously:[''],huge:['<N>'],massive:['<N>'],improve:['raise <metric> from A to B'],improved:['raised <metric> from A to B'],might:['will','will not'],perhaps:[''],probably:['will'],arguably:[''],often:['<N% of the time>'],usually:['<N% of the time>'],generally:[''],mostly:['<N%>'],approximately:['~N'],'a lot':['N'],'a lot of':['N']};
const SAMPLE=`Problem
Many customers are having a hard time finding products quickly. Our search is not very good and it was decided that a robust, seamless new experience should be built.

Proposal
We will leverage innovative technology to significantly improve conversion. The new system will be launched soon and it is expected that the majority of users will be happy, although there might be some risks that could possibly affect the timeline, which has not been fully confirmed by the teams that are involved in the delivery of the overall project.

Ask
We recommend approving the budget so the work can start.`;
const hidden=new Set();
function applyHidden(){const p=$('#preview');['w','p','n','l'].forEach(k=>p.classList.toggle('hide-'+k,hidden.has(k)))}
const pop=document.createElement('div');pop.id='pop';pop.hidden=true;document.body.appendChild(pop);
function closePop(){pop.hidden=true;pop.onclick=null;pop.innerHTML=''}
const doc=$('#doc');
let shown=0,baseline=null,raf=0,lastA=null;
function animateScore(to){
  const sn=$('#scoreNum');const from=shown;cancelAnimationFrame(raf);
  const paint=v=>{sn.textContent=v;sn.style.color=v>=80?'#14532d':v>=60?'#b45309':'#b91c1c'};
  if(document.hidden||matchMedia('(prefers-reduced-motion: reduce)').matches){shown=to;paint(to)}else{
  const t0=performance.now();
  const step=t=>{const k=Math.min(1,(t-t0)/450);shown=Math.round(from+(to-from)*k);sn.textContent=shown;sn.style.color=shown>=80?'#14532d':shown>=60?'#b45309':'#b91c1c';if(k<1)raf=requestAnimationFrame(step)};
  raf=requestAnimationFrame(step)}
  if(baseline===null)baseline=to;
  const d=to-baseline;$('#delta').textContent=d===0?'':(d>0?'▲ +'+d:'▼ '+d)+' since your first check';
  $('#delta').style.color=d>0?'#14532d':'#b91c1c';
  $('#bar').style.width=to+'%';$('#bar').style.background=to>=80?'#2e7d32':to>=60?'#d97706':'#c62828';
}
let saveT=0;
function runLint(){
  const t=doc.value;clearTimeout(saveT);saveT=setTimeout(()=>store.set('doc',t),400);
  if(!t.trim()){lastA=null;$('#langNote').hidden=true;shown=0;baseline=null;$('#delta').textContent='';$('#bar').style.width='0';$('#scoreNum').textContent='--';$('#meta').textContent='Paste text to begin';$('#checks').innerHTML='';$('#findings').innerHTML='Nothing yet.';$('#preview').innerHTML='';return}
  const a=analyze(t);
  const foreign=a.latin<0.5&&a.words>5;
  $('#langNote').hidden=!foreign;
  if(foreign){cancelAnimationFrame(raf);shown=0;baseline=null;lastA=null;$('#scoreNum').textContent='n/a';$('#scoreNum').style.color='#5b6675';$('#delta').textContent='';$('#bar').style.width='0';$('#meta').textContent=a.words+' words';$('#checks').innerHTML='';$('#findings').innerHTML='';$('#preview').textContent=t;return}
  lastA=a;
  animateScore(a.score);
  $('#meta').textContent=`${a.words} words · ${a.sents} sentences · avg ${a.avg.toFixed(1)} words/sentence · ~${a.minutes} min read`;
  $('#checks').innerHTML=a.sec.map(([n,ok])=>`<span class="chk ${ok?'ok':''}">${ok?'✓':'✗'} ${n}</span>`).join('');
  $('#findings').innerHTML=a.finds.length?a.finds.map(f=>`<div class="find ${f.hi?'hi':''}" ${f.k?`data-k="${f.k}" tabindex="0" title="Click to jump to it"`:''}>${f.t}</div>`).join(''):'<div class="find" style="border-left-color:#14532d">No issues found. Nice and specific.</div>';
  $('#preview').innerHTML=highlight(t,a.ranges)+'<div class="muted" style="margin-top:10px;font-size:12px">'+['w:vague word','p:passive','n:claim without number','l:long sentence'].map(x=>{const[k,l]=x.split(':');return `<button class="leg ${hidden.has(k)?'off':''}" data-leg="${k}" aria-pressed="${!hidden.has(k)}"><span class="sw ${k}">${l}</span></button>`}).join(' ')+'</div>';
  applyHidden();
}
doc.value=store.get('doc','');let lintT=0;
doc.oninput=()=>{clearTimeout(lintT);const n=doc.value.length;if(n<4000)runLint();else lintT=setTimeout(runLint,Math.min(300,60+n/200))};
function openPop(m){
  const kind=m.className,st=+m.dataset.s,en=+m.dataset.e,word=m.textContent;
  let html='';
  if(kind==='w'){
    const opts=FIX[word.toLowerCase()]||['[add a number]'];
    html=`<div class="pt">Replace "<b>${esc(word)}</b>"</div>`+opts.map((o,i)=>`<button data-i="${i}">${o===''?'Delete it':esc(o)}</button>`).join('')+`<button class="ghost" data-i="-1">Keep this one</button><button class="ghost" data-i="-2">Never flag "${esc(word.toLowerCase())}"</button>`;
    pop.onclick=e=>{const b=e.target.closest('button');if(!b)return;const i=+b.dataset.i;closePop();if(i===-2){ignored.add(word.toLowerCase());store.set('ignored',[...ignored]);runLint();return}if(i<0)return;
      let rep=opts[i];if(/^[A-Z]/.test(word)&&rep)rep=rep[0].toUpperCase()+rep.slice(1);
      let nt=doc.value.slice(0,st)+rep+doc.value.slice(en);
      nt=nt.replace(/ {2,}/g,' ').replace(/ ([.,;])/g,'$1');
      doc.value=nt;runLint()};
  }else{
    const msg={p:'Passive voice. Name who does the action: "the team ships it".',n:'This claim has no number. Add a baseline and a target, for example "from 4 days to 1 day".',l:'Over 30 words. Split it into two sentences, one idea each.'}[kind];
    html=`<div class="pt">${msg}</div><button class="ghost" data-i="-1">Got it</button>`;pop.onclick=closePop;
  }
  pop.innerHTML=html;pop.hidden=false;
  const r=m.getBoundingClientRect();pop.style.left=Math.min(r.left+scrollX,innerWidth-260)+'px';pop.style.top=(r.bottom+scrollY+6)+'px';
  const f=pop.querySelector('button');if(f)f.focus();
}
$('#preview').addEventListener('click',e=>{
  const l=e.target.closest('.leg');
  if(l){const k=l.dataset.leg;hidden.has(k)?hidden.delete(k):hidden.add(k);runLint();return}
  const m=e.target.closest('mark[data-s]');if(m)openPop(m);
});
$('#preview').addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('mark[data-s]')){e.preventDefault();openPop(e.target)}});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closePop()});
document.addEventListener('mousedown',e=>{if(!pop.hidden&&!pop.contains(e.target)&&!e.target.closest('mark[data-s]'))closePop()});
$('#findings').addEventListener('click',e=>{const f=e.target.closest('.find[data-k]');if(!f)return;const m=$('#preview mark.'+f.dataset.k);if(m){m.scrollIntoView({block:'center',behavior:'smooth'});m.focus({preventScroll:true});m.classList.add('flash');setTimeout(()=>m.classList.remove('flash'),1200)}});
$('#sample').onclick=()=>{doc.value=SAMPLE;runLint()};
$('#clear').onclick=()=>{doc.value='';runLint()};
$('#copyFixed').onclick=e=>copy(doc.value,e.target);
$('#copySummary').onclick=e=>{
  if(!lastA){copy('Try it: '+location.origin+location.pathname,e.target);return}
  const d=lastA.score-(baseline??lastA.score);
  const txt=`My document's clarity score: ${lastA.score}/100${d>0?' (up '+d+' points after fixes)':''}. ${lastA.words} words, ${lastA.finds.filter(f=>f.k).length} issue types left.\nChecked privately in the browser with Working Backwards Workbench: ${location.origin}${location.pathname}`;
  copy(txt,e.target)};
$('#resetIgnored').onclick=()=>{ignored.clear();store.set('ignored',[]);runLint()};
runLint();

/* ---------- generic form helper ---------- */
function fieldHTML(f,v){
  const id='f_'+f.k;
  return `<label for="${id}">${f.l}${f.h?` <span class="hint">${f.h}</span>`:''}</label><div class="f"><textarea id="${id}" data-k="${f.k}" rows="3">${esc(v||'')}</textarea></div>`;
}

const PR_EX={cust:'Small shop owners who keep their own books',prob:'They spend 4 hours a week chasing late invoices, and 1 in 5 invoices is paid more than 30 days late.',head:'ShopPay Reminders gets small shops paid 10 days faster',sol:'A free tool that sends polite, automatic text reminders before and after an invoice is due.',quote:'I stopped chasing people. The money just arrives sooner. (shop owner)',start:'Sign up with a phone number and upload last month\'s invoices; reminders start the same day.',faqc:'Is it free? Yes, for up to 50 invoices a month.\nDo my customers need an app? No, they get a normal text message.',faqi:'What does it cost us to run? About $0.02 per invoice in SMS fees, covered by the paid tier.\nWhy now? Late payment is the top cash problem for small shops and SMS is now cheap enough.\nWhat could kill it? Customers who find reminders pushy; we will test message tone with 20 shops first.'};
const IN_EX={title:'Checkout errors after a config change',impact:'1,200 customers saw payment errors for 38 minutes; about 140 orders were lost.',detect:'An alarm on payment error rate fired at 14:07 UTC.',tl:[{t:'14:02',e:'Config change deployed to all regions'},{t:'14:07',e:'Error-rate alarm fired'},{t:'14:15',e:'On-call identified the config change'},{t:'14:40',e:'Change rolled back; errors stopped'}],whys:['Payments failed','The new config pointed to a retired endpoint','The change went to all regions at once','There is no staged rollout for config changes','Config changes were not treated as releases'],fix:[{a:'Roll out config changes region by region with automatic rollback',o:'Platform team',d:'2027-01-31'},{a:'Add endpoint validation to the config deploy check',o:'Payments team',d:'2027-01-15'}],learn:'Config changes carry the same risk as code and need the same staged rollout.'};
function prog(n,t,l){const p=Math.round(n/t*100);return `<div class="prog"><div class="track"><div style="width:${p}%"></div></div><span>${n}/${t} ${l}</span></div>`}
/* ---------- PRFAQ ---------- */
const PR=[
 {k:'cust',l:'Who is the customer?',h:'One specific person, not "everyone"'},
 {k:'prob',l:'What problem do they have today?',h:'Include a number: time lost, cost, failure rate'},
 {k:'head',l:'Headline',h:'One sentence a customer would understand'},
 {k:'sol',l:'What do you launch?',h:'Plain words, no jargon'},
 {k:'quote',l:'Customer quote',h:'What would a happy customer say?'},
 {k:'start',l:'How do they get started?'},
 {k:'faqc',l:'Customer FAQs',h:'One per line, as Question? Answer'},
 {k:'faqi',l:'Internal FAQs (the hard ones)',h:'Cost, risks, why now, what could kill this. One per line, as Question? Answer'}
];
const prData=store.get('pr',{});
$('#prfaqForm').innerHTML=PR.map(f=>fieldHTML(f,prData[f.k])).join('');
function prMd(){
  const d=prData;const g=k=>(d[k]||'').trim()||'_TBD_';
  const faq=k=>(d[k]||'').split('\n').filter(x=>x.trim()).map(l=>{const i=l.indexOf('?');return i>0?`**Q: ${l.slice(0,i+1).trim()}**\nA: ${l.slice(i+1).trim()||'_TBD_'}\n`:`**Q: ${l.trim()}**\nA: _TBD_\n`}).join('\n')||'_TBD_';
  return `# ${g('head')}\n\n## Press release\n\n${g('sol')}\n\n**The problem:** ${g('prob')}\n\n**Customer:** ${g('cust')}\n\n> "${(d.quote||'_TBD_').trim()}"\n\n**Getting started:** ${g('start')}\n\n## Customer FAQ\n\n${faq('faqc')}\n## Internal FAQ\n\n${faq('faqi')}`;
}
function prRun(){
  store.set('pr',prData);const md=prMd();$('#prOut').textContent=md;
  const warn=[];
  if(prData.head&&prData.head.split(/\s+/).length>25)warn.push('Headline over 25 words');
  if(prData.prob&&!/\d/.test(prData.prob))warn.push('Problem has no number');
  const hard=(prData.faqi||'').split('\n').filter(x=>x.trim()).length;
  if(hard<3)warn.push('Fewer than 3 internal FAQs');
  const vague=analyze((prData.sol||'')+' '+(prData.prob||'')).finds.length;
  if(vague)warn.push('Vague wording detected, run it through the Doc Linter');
  const done=PR.filter(f=>(prData[f.k]||'').trim()).length;
  $('#prProg').innerHTML=prog(done,PR.length,'fields complete');
  $('#prChecks').innerHTML=warn.length?warn.map(w=>`<span class="chk">✗ ${w}</span>`).join(''):'<span class="chk ok">✓ Looks review-ready</span>';
}
$('#prfaqForm').oninput=e=>{if(e.target.dataset.k){prData[e.target.dataset.k]=e.target.value;prRun()}};
$('#prEx').onclick=()=>{Object.keys(prData).forEach(k=>delete prData[k]);Object.assign(prData,PR_EX);document.querySelectorAll('#prfaqForm textarea').forEach(t=>t.value=prData[t.dataset.k]||'');prRun()};
$('#prCopy').onclick=e=>copy(prMd(),e.target);
$('#prDl').onclick=()=>download('prfaq.md',prMd());
prRun();

/* ---------- Incident review ---------- */
const BLAME=/\b(careless|negligen\w*|fault|blame[sd]?|should have|failed to|stupid|lazy|incompetent|sloppy|mistake by|human error|forgot)\b/i;
const inc=store.get('inc',{title:'',impact:'',detect:'',tl:[{t:'',e:''}],whys:['','','','',''],fix:[{a:'',o:'',d:''}],learn:''});
function incForm(){
  $('#incForm').innerHTML=`
  <label for="i_title">Title</label><input id="i_title" value="${esc(inc.title)}">
  <label for="i_impact">Customer impact <span class="hint">Who, how many, how long</span></label><div class="f"><textarea id="i_impact">${esc(inc.impact)}</textarea></div>
  <label for="i_detect">How was it detected?</label><div class="f"><textarea id="i_detect">${esc(inc.detect)}</textarea></div>
  <label>Timeline <span class="hint">Time and what happened</span></label>
  ${inc.tl.map((r,i)=>`<div class="grid t"><input data-tl="${i}" data-f="t" value="${esc(r.t)}" placeholder="14:05 UTC" aria-label="Time ${i+1}"><input data-tl="${i}" data-f="e" value="${esc(r.e)}" placeholder="Event" aria-label="Event ${i+1}"><button class="x" data-rmtl="${i}" aria-label="Remove row">×</button></div>`).join('')}
  <button class="ghost" id="addTl">+ Add row</button>
  <label>5 Whys <span class="hint">Each answer should explain the one above it</span></label>
  ${inc.whys.map((w,i)=>`<input data-why="${i}" value="${esc(w)}" placeholder="Why ${i+1}?" style="margin-bottom:6px" aria-label="Why ${i+1}">`).join('')}
  <label>Action items <span class="hint">Action, owner, due date</span></label>
  ${inc.fix.map((r,i)=>`<div class="grid"><input data-fx="${i}" data-f="a" value="${esc(r.a)}" placeholder="Action" aria-label="Action ${i+1}"><input data-fx="${i}" data-f="o" value="${esc(r.o)}" placeholder="Owner (team or role)" aria-label="Owner ${i+1}"><input type="date" data-fx="${i}" data-f="d" value="${esc(r.d)}" aria-label="Due ${i+1}"><button class="x" data-rmfx="${i}" aria-label="Remove action">×</button></div>`).join('')}
  <button class="ghost" id="addFx">+ Add action</button>
  <label for="i_learn">What did we learn?</label><div class="f"><textarea id="i_learn">${esc(inc.learn)}</textarea></div>`;
}
function incMd(){
  const tl=inc.tl.filter(r=>r.t||r.e).map(r=>`| ${r.t} | ${r.e} |`).join('\n');
  const why=inc.whys.filter(x=>x.trim()).map((w,i)=>`${i+1}. ${w}`).join('\n');
  const fx=inc.fix.filter(r=>r.a||r.o||r.d).map(r=>`| ${r.a} | ${r.o||'_no owner_'} | ${r.d||'_no date_'} |`).join('\n');
  return `# Incident review: ${inc.title||'_TBD_'}\n\n## Customer impact\n${inc.impact||'_TBD_'}\n\n## Detection\n${inc.detect||'_TBD_'}\n\n## Timeline\n| Time | Event |\n|---|---|\n${tl}\n\n## Root cause (5 Whys)\n${why||'_TBD_'}\n\n## Action items\n| Action | Owner | Due |\n|---|---|---|\n${fx}\n\n## Lessons\n${inc.learn||'_TBD_'}\n`;
}
function incRun(){
  store.set('inc',inc);$('#inOut').textContent=incMd();
  const w=[];const all=JSON.stringify([inc.impact,inc.detect,inc.whys,inc.tl,inc.learn,inc.fix.map(f=>f.a)]);
  if(BLAME.test(all))w.push('Blame-style wording found ("'+all.match(BLAME)[0]+'"). Describe systems and decisions, not people');
  const f=inc.fix.filter(r=>r.a.trim());
  if(!f.length)w.push('No action items');
  else if(f.some(r=>!r.o.trim()||!r.d))w.push('Every action needs an owner and a date');
  if(inc.whys.filter(x=>x.trim()).length<3)w.push('Fewer than 3 whys: root cause may be too shallow');
  if(inc.impact&&!/\d/.test(inc.impact))w.push('Impact has no number');
  const parts=[inc.title,inc.impact,inc.detect,inc.tl.some(r=>r.t&&r.e),inc.whys.filter(x=>x.trim()).length>=3,inc.fix.some(r=>r.a&&r.o&&r.d),inc.learn];
  $('#inProg').innerHTML=prog(parts.filter(x=>x&&String(x).trim()!=='').length,parts.length,'sections complete');
  $('#inChecks').innerHTML=w.length?w.map(x=>`<span class="chk">✗ ${esc(x)}</span>`).join(''):'<span class="chk ok">✓ Looks review-ready</span>';
}
const incEl=$('#incForm');
incEl.oninput=e=>{const t=e.target;
  if(t.id==='i_title')inc.title=t.value;else if(t.id==='i_impact')inc.impact=t.value;else if(t.id==='i_detect')inc.detect=t.value;else if(t.id==='i_learn')inc.learn=t.value;
  else if(t.dataset.tl!==undefined)inc.tl[+t.dataset.tl][t.dataset.f]=t.value;
  else if(t.dataset.why!==undefined)inc.whys[+t.dataset.why]=t.value;
  else if(t.dataset.fx!==undefined)inc.fix[+t.dataset.fx][t.dataset.f]=t.value;
  incRun()};
incEl.addEventListener('keydown',e=>{const t=e.target;if(e.key==='Enter'&&t.dataset.fx!==undefined&&t.dataset.f==='d'){inc.fix.push({a:'',o:'',d:''});incForm();incRun();const n=incEl.querySelectorAll('[data-fx][data-f=a]');n[n.length-1].focus()}});
incEl.onclick=e=>{const t=e.target;let ch=true;
  if(t.id==='addTl')inc.tl.push({t:'',e:''});
  else if(t.id==='addFx')inc.fix.push({a:'',o:'',d:''});
  else if(t.dataset.rmtl!==undefined&&inc.tl.length>1)inc.tl.splice(+t.dataset.rmtl,1);
  else if(t.dataset.rmfx!==undefined&&inc.fix.length>1)inc.fix.splice(+t.dataset.rmfx,1);
  else ch=false;
  if(ch){incForm();incRun()}};
$('#inEx').onclick=()=>{Object.assign(inc,JSON.parse(JSON.stringify(IN_EX)));incForm();incRun()};
$('#inCopy').onclick=e=>copy(incMd(),e.target);
$('#inDl').onclick=()=>download('incident-review.md',incMd());
incForm();incRun();

return{
  onChange(fn){listener=fn},
  snapshot(){return{lint:doc.value,prfaq:prData,incident:inc}},
  restore(kind,val){
    muted=true;
    try{
      if(kind==='lint'){doc.value=val||'';runLint()}
      else if(kind==='prfaq'){
        Object.keys(prData).forEach(k=>delete prData[k]);Object.assign(prData,val||{});
        document.querySelectorAll('#prfaqForm textarea').forEach(t=>t.value=prData[t.dataset.k]||'');
        prRun();
      }
      else if(kind==='incident'){
        Object.assign(inc,{title:'',impact:'',detect:'',tl:[{t:'',e:''}],whys:['','','','',''],fix:[{a:'',o:'',d:''}],learn:''},val||{});
        incForm();incRun();
      }
    }finally{muted=false}
  }
};
}

/* Independent source question bank; no answer-writing or automatic grading. */
(()=>{
'use strict';
const previousRender=render;
let state={subject:subjects[0],scope:'chapter',chapter:'',mixed:[],shuffle:false,seed:0,index:0,revealed:false,view:'questions',sourcePage:1};
const documents=TM_PDF_QB;
const accent=()=>['#7652d6','#0e947c','#2876c5','#c97125'][documents.indexOf(doc())]||'#7652d6';
const visited=new Set();
const stop=new Set('about above across after again against almost also always among another any apart are around because been before being both but can cannot could did does doing done down during each either every first for from further given had has have having here how however its itself just last later least like may might more most much must near need next neither nor not now off once only other ought our out over own per rather same shall should since some such than that the their them then there these they this those through thus till too under until upon use used very was well were what when where whether which while who will with within without would year years your question answer solution page chapter'.split(' '));
const terms=s=>{const words=String(s||'').match(/[A-Za-z][A-Za-z-]{4,}/g)||[];const freq=new Map();for(const w of words){const k=w.toLowerCase();if(!stop.has(k))freq.set(k,(freq.get(k)||0)+1)}return [...freq].sort((a,b)=>b[1]-a[1]||b[0].length-a[0].length).slice(0,9).map(x=>x[0]);};
const mark=(text,ts)=>{const set=new Set(ts);return String(text||'').split(/([A-Za-z][A-Za-z-]{4,})/g).map(x=>set.has(x.toLowerCase())?'<mark>'+esc(x)+'</mark>':esc(x)).join('')};
const doc=()=>documents.find(d=>d.subject===state.subject);
const chapters=()=>[...new Set(doc().pages.map(p=>p.ch).filter(c=>c!=='Front matter'))];
const allows=c=>state.scope==='full'||state.scope==='chapter'&&c===state.chapter||state.scope==='mixed'&&state.mixed.includes(c);
const rawPool=()=>doc().questions.filter(q=>allows(q.ch));
const order=(items)=>{const ar=items.slice();if(!state.shuffle)return ar;let x=state.seed||1;for(let j=ar.length-1;j>0;j--){x=(Math.imul(1664525,x)+1013904223)>>>0;const k=x%(j+1);[ar[j],ar[k]]=[ar[k],ar[j]]}return ar};
const pool=()=>order(rawPool());
const relevantPages=()=>doc().pages.filter(p=>allows(p.ch));
const reset=()=>{state.index=0;state.revealed=false;state.sourcePage=relevantPages()[0]?.p||1;state.seed=(Date.now()>>>0)||1};
const opt=(value,label,sel)=>'<option value="'+esc(value)+'" '+(sel?'selected':'')+'>'+esc(label)+'</option>';
// Presentation-only reflow. The source bank is untouched. Preserve explicit markers,
// do not split after abbreviations or isolated labels, and leave ambiguous tables intact.
function points(t){
 const result=[];let current=null, pending='';
 const marker=/^(?:[•●▪*+©«–]|\([A-Za-z0-9ivxIVX]{1,5}\)|[a-zA-Z][.)]|\d{1,3}[.)]|[ivxIVX]{2,5}[.)])(?:\s+|$)/;
 const onlyMarker=/^(?:[•●▪*+©«–]|\([A-Za-z0-9ivxIVX]{1,5}\)|[a-zA-Z][.)]|\d{1,3}[.)]|[ivxIVX]{2,5}[.)])$/;
 const finish=()=>{if(current){result.push(current);current=null}};
 for(const block of String(t||'').trim().split(/\n\s*\n/)){
  const lines=block.split(/\r?\n/), nonempty=lines.filter(l=>l.trim());
  const pipe=nonempty.length>1&&nonempty.every(l=>l.includes('|'))&&nonempty.every(l=>l.split('|').length===nonempty[0].split('|').length);
  const columnish=nonempty.filter(l=>/\S[ \t]{3,}\S/.test(l.trim().replace(marker,''))).length>=2;
  if(pipe||columnish){finish();if(pending){result.push({text:pending,kind:'paragraph'});pending=''}result.push({text:block.trim(),kind:pipe?'table':'layout'});continue}
  for(let raw of lines){const line=raw.trim();if(!line)continue;
   if(onlyMarker.test(line)){finish();pending+=(pending?' ':'')+line;continue}
   const m=line.match(marker);
   if(pending){finish();current={text:pending+' '+line,kind:'numbered'};pending='';continue}
   if(m){finish();current={text:line,kind:'numbered',nested:/^\([ivx]+\)|^[ivx]{2,5}[.)]/i.test(line)}}
   else if(current)current.text+=' '+line;
   else current={text:line,kind:'paragraph'};
  }
  finish();
 }
 if(pending)result.push({text:pending,kind:'paragraph'});
 return result;
}
function answerRows(text,ts,original=false){
 const chunks=points(text),paint=t=>original?esc(t):mark(t,ts);
 return '<div class="qb-reading '+(original?'qb-reading-original':'')+'">'+chunks.map(chunk=>{
  if(chunk.kind==='table'){const rows=chunk.text.split('\n').map(l=>l.split('|').map(x=>x.trim()));return '<div class="qb-table-scroll"><table><tbody>'+rows.map(row=>'<tr>'+row.map(x=>'<td>'+paint(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'}
  if(chunk.kind==='layout')return '<div class="qb-preserved-layout">'+paint(chunk.text)+'</div>';
  if(chunk.kind==='numbered'){const m=chunk.text.match(/^(\S+)\s+([\s\S]+)$/);if(m)return '<div class="qb-numbered'+(chunk.nested?' qb-nested':'')+'"><span class="qb-point-label">'+esc(m[1])+'</span><div>'+paint(m[2])+'</div></div>'}
  // For plain answer paragraphs, keep whole paragraphs instead of fragmenting sentences.
  return '<p class="qb-paragraph">'+paint(chunk.text)+'</p>';
 }).join('')+'</div>';
}
function answer(q){
 if(!q.a)return '<p class="muted">Answer boundary could not be identified. Open the source-page view below; no answer was invented.</p>';
 const ts=terms(q.a);
 return answerRows(q.a,ts)+'<div class="tm-map-keywords">'+ts.map(t=>'<span>'+esc(t)+'</span>').join('')+'</div>';
}
function controls(){
 const d=doc(),cs=chapters(), counts=documents.map(x=>x.questions.length);
 return '<div class="mcq-subjects">'+documents.map((x,i)=>'<button data-qb-sub="'+i+'" class="mcq-subject '+(x===d?'selected':'')+'" style="--mcq-accent:'+['#7652d6','#0e947c','#2876c5','#c97125'][i]+'"><strong>'+counts[i]+'</strong><span>'+esc(x.subject)+'</span></button>').join('')+'</div>'+
 '<section class="card tm-writing-controls"><div class="tm-form-grid"><div><label for="qb-sub">Subject</label><select id="qb-sub">'+documents.map(x=>opt(x.subject,x.subject,x===d)).join('')+'</select></div><div><label for="qb-scope">Scope</label><select id="qb-scope">'+[['chapter','Single chapter'],['mixed','Mixed chapters'],['full','Full subject']].map(([v,l])=>opt(v,l,state.scope===v)).join('')+'</select></div>'+(state.scope==='chapter'?'<div><label for="qb-chapter">Chapter</label><select id="qb-chapter">'+cs.map(c=>opt(c,c,state.chapter===c)).join('')+'</select></div>':'')+'</div>'+
 (state.scope==='mixed'?'<div class="tm-checks">'+cs.map(c=>'<label><input type="checkbox" data-qb-mixed="'+esc(c)+'" '+(state.mixed.includes(c)?'checked':'')+'> '+esc(c)+'</label>').join('')+'</div>':'')+
 '<div class="row spread subline"><label><input type="checkbox" id="qb-shuffle" '+(state.shuffle?'checked':'')+'> Shuffle questions</label><button data-qb="reshuffle">Reshuffle</button><strong>'+rawPool().length+' extracted question records</strong></div><div class="row subline"><button data-qb="questions" class="'+(state.view==='questions'?'primary':'')+'">Question & answer</button><button data-qb="pages" class="'+(state.view==='pages'?'primary':'')+'">Source pages ('+relevantPages().length+')</button></div><p class="small muted">'+esc(d.source)+' · '+d.total+' PDF pages. '+(d.subject==='Audit'||d.subject==='Strategic Management'?'Scanned material: OCR and automatic question boundaries need checking.':'Extracted PDF text; table layout and question boundaries may need checking.')+' Keywords are highlighted automatically; no model answers are rewritten.</p></section>';
}
function pageView(){
 const d=doc(),ps=relevantPages(); if(!ps.length)return '<div class="card empty">Select at least one chapter.</div>';
 const i=Math.max(0,ps.findIndex(p=>p.p===state.sourcePage)),p=ps[i];state.sourcePage=p.p;
 return '<section class="card"><div class="row spread"><span class="tag">'+esc(p.ch)+'</span><span>PDF page '+p.p+' / '+d.total+'</span></div><div class="row subline"><label for="qb-page">PDF page</label><select id="qb-page">'+ps.map(x=>opt(x.p,'Page '+x.p,x.p===p.p)).join('')+'</select><button data-qb="prev-page" '+(i===0?'disabled':'')+'>← Previous</button><button data-qb="next-page" '+(i===ps.length-1?'disabled':'')+'>Next →</button></div><pre class="qb-transcript">'+esc(p.text||'No text recognized on this page. Check original PDF.')+'</pre><p class="small muted">Use the original PDF to check any unclear text, diagrams or tables.</p></section>';
}
function content(){
 const d=doc();if(!chapters().includes(state.chapter))state.chapter=chapters()[0]||'';
 let s=header('Question Bank','Chapter-wise questions and supplied answers. Read and revise; no answer writing or scoring.')+controls();
 if(state.view==='pages')return '<div class="qb-shell" style="--mcq-accent:'+accent()+'">'+s+pageView()+'</div>';
 const a=pool();if(!a.length)return s+'<div class="card empty">No separate questions recognized in this selection. Use Source pages to read the material.</div>';
 state.index=Math.max(0,Math.min(state.index,a.length-1));const q=a[state.index],num=state.index+1;
 visited.add(q.id);const pos=Math.floor(state.index/40)*40;let palette='<details class="qb-palette"><summary>Jump to question · '+a.filter(x=>visited.has(x.id)).length+' visited</summary><div class="mcq-palette-grid">'+a.slice(pos,pos+40).map((x,i)=>'<button data-qb="jump" data-index="'+(pos+i)+'" class="mcq-palette-item '+(x.id===q.id?'current':visited.has(x.id)?'seen':'')+'">'+(pos+i+1)+'</button>').join('')+'</div></details>';return '<div class="qb-shell" style="--mcq-accent:'+accent()+'">'+s+'<section class="card tm-writing qb-card"><div class="row spread"><span class="tag">'+esc(q.ch)+'</span><strong>Question '+num+' / '+a.length+'</strong></div><div class="qb-progress" style="--progress:'+(num/a.length*100)+'%"></div><label for="qb-jump">Go to question</label><select id="qb-jump">'+a.map((x,i)=>opt(i,(i+1)+'. '+x.q.replace(/\s+/g,' ').slice(0,105),i===state.index)).join('')+'</select>'+palette+'<div class="qb-question">'+esc(q.q)+'</div><p class="small muted">PDF page '+q.p+(q.end!==q.p?'–'+q.end:'')+(q.uncertain?' · Automatic question/answer split; check source.':'')+'</p><div class="row spread"><button data-qb="prev" '+(num===1?'disabled':'')+'>← Previous</button><button class="primary" data-qb="reveal">'+(state.revealed?'Hide answer':'Show answer')+'</button><button data-qb="next" '+(num===a.length?'disabled':'')+'>Next →</button></div>'+(state.revealed?'<div class="qb-answer-wrap"><h2>Answer</h2>'+answer(q)+'<details class="qb-extract"><summary>Original extracted answer</summary>'+answerRows(q.a,[],true)+'</details></div>':'')+'<button data-qb="source" class="subline">View source page '+q.p+'</button></section></div>';
}
function draw(){app.innerHTML=content()}
render=function(){if(!session&&page==='writing'){draw();return}previousRender()};
document.addEventListener('change',e=>{if(page!=='writing')return;const t=e.target;if(t.id==='qb-sub'){state.subject=t.value;state.chapter=chapters()[0];state.mixed=[];reset()}else if(t.id==='qb-scope'){state.scope=t.value;reset()}else if(t.id==='qb-chapter'){state.chapter=t.value;reset()}else if(t.dataset.qbMixed!==undefined){let c=t.dataset.qbMixed;state.mixed=t.checked?[...state.mixed,c]:state.mixed.filter(x=>x!==c);reset()}else if(t.id==='qb-shuffle'){state.shuffle=t.checked;reset()}else if(t.id==='qb-jump'){state.index=+t.value;state.revealed=false}else if(t.id==='qb-page')state.sourcePage=+t.value;else return;draw()});
document.addEventListener('click',e=>{if(page!=='writing')return;const b=e.target.closest('button[data-qb],button[data-qb-sub]');if(!b||b.disabled)return;e.preventDefault();e.stopImmediatePropagation();if(b.dataset.qbSub!==undefined){state.subject=documents[+b.dataset.qbSub].subject;state.chapter=chapters()[0];state.mixed=[];reset();draw();return}
const a=b.dataset.qb;if(a==='reshuffle'){state.shuffle=true;reset()}else if(a==='questions'||a==='pages'){state.view=a}else if(a==='jump'){state.index=+b.dataset.index;state.revealed=false}else if(a==='reveal')state.revealed=!state.revealed;else if(a==='prev'||a==='next'){state.index+=a==='next'?1:-1;state.revealed=false}else if(a==='source'){state.sourcePage=pool()[state.index].p;state.view='pages'}else if(a==='prev-page'||a==='next-page'){const ps=relevantPages(),i=ps.findIndex(p=>p.p===state.sourcePage);state.sourcePage=ps[i+(a==='next-page'?1:-1)]?.p||state.sourcePage}draw()},true);
render();
})();

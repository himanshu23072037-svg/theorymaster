/* TheoryMaster — free, local study tools. No API calls or AI. */
'use strict';
  // Display-only segmentation: retain every word, number and qualification in the bank.
  const tmSentenceSegmenter=typeof Intl.Segmenter==='function'?new Intl.Segmenter('en',{granularity:'sentence'}):null;
  function tmBulletPoints(value){
    const text=String(value||'').trim();
    if(!text)return [];
    const sentences=tmSentenceSegmenter?Array.from(tmSentenceSegmenter.segment(text),x=>x.segment):text.split(/(?<=[.!?])\s+(?=[A-Z])/);
    return sentences.flatMap(sentence=>sentence.split(/(?<=[;:])\s+|\r?\n+/)).flatMap(clause=>{
      const part=clause.trim();
      // Long enumerations: make independent visual lines but never paraphrase or drop text.
      return part.split(/\s+/).length>=26 && (part.match(/,\s+/g)||[]).length>=2
        ? part.split(/(?<=,)\s+/).filter(Boolean) : [part];
    }).map(point=>point.trim()).filter(Boolean);
  }
  function tmBulletList(q,text,cssClass="tm-map-points"){
    return '<ul class="'+cssClass+'">'+tmBulletPoints(text).map(point=>'<li>'+highlighted(q,point)+'</li>').join('')+'</ul>';
  }

let tmCoverageChapter='';
function coveragePanel(){
  const chapters=chapterNames();
  const ch=(scopeMode==='chapter'&&chapters.includes(chapterPick))?chapterPick:chapters.includes(tmCoverageChapter)?tmCoverageChapter:chapters[0];
  if(!ch)return '';
  tmCoverageChapter=ch;
  return '<details class="card tm-coverage subline" id="tm-coverage"><summary>Chapter coverage checklist</summary><p class="small muted subline">Inspect mapped subtopics and source references for the selected chapter. Candidate matching does not certify completeness.</p><label for="tm-coverage-chapter">Chapter</label><select id="tm-coverage-chapter">'+opts(chapters,ch)+'</select><div id="tm-coverage-body">'+coverage(filter,ch)+'</div></details>';
}
(()=>{
  const baseRender=render;
  const accents=['#7652d6','#0e947c','#2876c5','#c97125'];
  const subjectStyle=subject=>'--subject-accent:'+accents[Math.max(0,subjects.indexOf(subject))];
  const chaptersFor=subject=>[...new Set([...(CHAPTERS[subject]||[]),...sm(subject).map(q=>q.chapter||'General')])];
  const state={subject:subjects[0],scope:'chapter',chapter:chaptersFor(subjects[0])[0],picks:[],qid:'',checked:false,mapSubject:subjects[0],mapChapter:chaptersFor(subjects[0])[0]};
  const drafts=()=>{if(!store.writingDrafts||typeof store.writingDrafts!=='object'||Array.isArray(store.writingDrafts))store.writingDrafts={};return store.writingDrafts;};
  const deck=()=>eligible('flashdeck',sm(state.subject)).filter(q=>state.scope==='full'||state.scope==='chapter'&&(q.chapter||'General')===state.chapter||state.scope==='mixed'&&state.picks.includes(q.chapter||'General'));
  const selected=()=>{let a=deck();let q=a.find(q=>q.id===state.qid)||a[0];state.qid=q?.id||'';return q};
  // Literal phrase matches, ignoring case/punctuation/whitespace only. No synonyms or grading claims.
  const normalize=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  function evaluateKeywords(q,response){
    const raw=keywords(q),seen=new Set(),terms=raw.filter(k=>{const n=normalize(k);if(!n||seen.has(n))return false;seen.add(n);return true});
    const answer=' '+normalize(response)+' ';
    const matched=terms.filter(k=>answer.includes(' '+normalize(k)+' '));
    const missing=terms.filter(k=>!matched.includes(k));
    return {matched,missing,total:terms.length,percent:terms.length?Math.round(100*matched.length/terms.length):null};
  }
  function resultHTML(q,response){
    const r=evaluateKeywords(q,response);
    return '<section class="card tm-result"><div class="row spread"><h2>Keyword comparison</h2><span class="tm-result-score">'+(r.percent===null?'Not available':r.percent+'%')+'</span></div><p class="small muted">'+(r.total?r.matched.length+' of '+r.total+' stored keywords matched.':'This question has no stored keywords. Compare manually.')+' This is keyword coverage, not ICAI marks or a correctness check. Negation, context and paraphrasing are not assessed.</p>'+(r.total?'<div class="bar subline"><i style="width:'+r.percent+'%"></i></div><div class="tm-match-grid"><div><h3>Matched keywords</h3>'+ (r.matched.length?r.matched.map(k=>'<span class="tm-key matched">✓ '+esc(k)+'</span>').join(''):'<p class="small muted">None found.</p>')+'</div><div><h3>Missing keywords</h3>'+(r.missing.length?r.missing.map(k=>'<span class="tm-key missing">• '+esc(k)+'</span>').join(''):'<p class="small muted">None missing.</p>')+'</div></div>':'')+'<div class="tm-compare"><div><h3>Your answer</h3><p class="preserve">'+esc(response)+'</p></div><div><h3>English model answer</h3><p class="preserve">'+highlighted(q,q.answer)+'</p></div></div></section>';
  }
  function writingPage(){
    const a=deck(),q=selected(),i=a.findIndex(v=>v.id===q?.id),response=q?((Object.hasOwn(drafts(),q.id)&&typeof drafts()[q.id]==='string'?drafts()[q.id]:'')):'';
    const ch=chaptersFor(state.subject);
    return header('Answer Writing','Write from memory, then compare your response with the stored English model answer.')+
      '<section class="card tm-writing-controls" style="'+subjectStyle(state.subject)+'"><div class="tm-form-grid"><div><label for="aw-subject">Subject</label><select id="aw-subject">'+opts(subjects,state.subject)+'</select></div><div><label for="aw-scope">Study scope</label><select id="aw-scope"><option value="chapter" '+(state.scope==='chapter'?'selected':'')+'>Single chapter</option><option value="full" '+(state.scope==='full'?'selected':'')+'>Full subject</option><option value="mixed" '+(state.scope==='mixed'?'selected':'')+'>Mixed chapters</option></select></div>'+(state.scope==='chapter'?'<div><label for="aw-chapter">Chapter</label><select id="aw-chapter">'+opts(ch,state.chapter)+'</select></div>':'')+'</div>'+(state.scope==='mixed'?'<div class="tm-checks">'+ch.map(c=>'<label><input type="checkbox" data-aw-chapter="'+esc(c)+'" '+(state.picks.includes(c)?'checked':'')+'> '+esc(c)+'</label>').join('')+'</div>':'')+'<p class="small muted subline">'+a.length+' available theory questions</p></section>'+
      (q?'<section class="card tm-writing" style="'+subjectStyle(q.subject)+'"><div class="row spread"><span class="tag">'+esc(q.chapter)+'</span><span class="small muted">Question '+(i+1)+' / '+a.length+'</span></div><h2 class="tm-writing-question">'+esc(q.question)+'</h2><label for="aw-question">Go to question</label><select id="aw-question">'+a.map((v,j)=>'<option value="'+esc(v.id)+'" '+(v.id===q.id?'selected':'')+'>'+(j+1)+'. '+esc(v.question)+'</option>').join('')+'</select><label for="aw-answer">Your answer (English)</label><textarea id="aw-answer" rows="8" placeholder="Write the answer without looking at the model…">'+esc(response)+'</textarea><div class="row spread"><span class="small muted" id="aw-word-count">'+(response.trim()?response.trim().split(/\s+/).length:0)+' words · saved locally when you compare or leave the field</span><button class="primary" data-aw="compare">Compare answer</button></div><div class="row spread subline"><button data-aw="prev" '+(i<=0?'disabled':'')+'>← Previous</button><button data-aw="next" '+(i>=a.length-1?'disabled':'')+'>Next →</button></div></section><div id="aw-result" class="subline">'+(state.checked&&response.trim()?resultHTML(q,response):'')+'</div>':'<div class="card empty">Select a chapter with theory questions.</div>');
  }
  const mapCards=(sub,ch)=>sm(sub).filter(q=>(q.chapter||'General')===ch);
  function mapLeaf(q){
    const terms=keywords(q), source=q.sourceDetail||q.source;
    return '<details class="tm-map-leaf"><summary>'+esc(q.question)+'</summary><div class="tm-map-answer"><h4>Model answer</h4>'+tmBulletList(q,q.answer)+
      (q.explanationEn?'<h4>Detailed explanation</h4>'+tmBulletList(q,q.explanationEn):'')+
      (q.amended&&(q.old||q.new||q.effective)?'<h4>January 2027 amendment</h4><ul class="tm-map-points">'+[['Earlier provision',q.old],['Amended provision',q.new],['Effective date',q.effective]].filter(x=>x[1]).map(([label,text])=>'<li><strong>'+label+':</strong> '+highlighted(q,text)+'</li>').join('')+'</ul>':'')+
      (terms.length?'<h4>Key words to recall</h4><div class="tm-map-keywords">'+terms.map(k=>'<span>'+esc(k)+'</span>').join('')+'</div>':'')+
      (source?'<details class="tm-map-source"><summary>Source reference'+(q.verified?' · Source checked':'')+'</summary><p>'+esc(source)+'</p></details>':'')+
      '<button data-study="'+esc(q.id)+'">Review flashcard</button></div></details>';
  }
  function mindMapPage(){
    const ch=chaptersFor(state.mapSubject),chapter=state.mapChapter,topics=TOPICS[state.mapSubject]?.[chapter]||[],cards=mapCards(state.mapSubject,chapter);
    const rows=topics.map(t=>({t,items:candidateCards(t,cards)}));
    const linked=new Set(rows.flatMap(r=>r.items.map(x=>x.id)));
    const other=cards.filter(q=>!linked.has(q.id));
    const leaf=mapLeaf;
    return header('Mind Maps','Explore chapter → subtopic → bullet-point model answers and explanations.')+'<div class="card tm-writing-controls" style="'+subjectStyle(state.mapSubject)+'"><div class="tm-form-grid"><div><label for="mm-subject">Subject</label><select id="mm-subject">'+opts(subjects,state.mapSubject)+'</select></div><div><label for="mm-chapter">Chapter</label><select id="mm-chapter">'+opts(ch,chapter)+'</select></div></div><div class="row spread subline"><span class="small muted">'+topics.length+' indexed subtopics · '+cards.length+' question records</span><div class="row"><button data-mm="expand">Expand topics</button><button data-mm="collapse">Collapse topics</button></div></div></div><div class="card tm-map" style="'+subjectStyle(state.mapSubject)+'"><div class="tm-map-root"><span>'+esc(state.mapSubject)+'</span><h2>'+esc(chapter)+'</h2></div><div class="tm-map-branches">'+rows.map(({t,items},i)=>'<details class="tm-map-branch" style="--branch:'+accents[i%accents.length]+'"><summary><strong>'+esc(t)+'</strong><span class="tag">'+(items.length?(items.some(q=>q.coverageTopic===t)?'Linked':'Candidate')+' · '+items.length:'Pending')+'</span></summary><div class="tm-map-leaves">'+(items.length?items.map(leaf).join(''):'<p class="small muted">No linked question yet.</p>')+'</div></details>').join('')+(other.length?'<details class="tm-map-branch" style="--branch:var(--subject-accent)"><summary><strong>Additional chapter questions</strong><span class="tag">'+other.length+'</span></summary><div class="tm-map-leaves">'+other.map(leaf).join('')+'</div></details>':'')+'</div><p class="small muted subline">Maps use the existing topic index and card links. Candidate links are not independently verified; they do not certify exhaustive coverage.</p></div>';
  }
  render=function(){
    if(session)return baseRender();
    if(page==='writing'){app.innerHTML=writingPage();return}
    if(page==='mindmaps'){app.innerHTML=mindMapPage();return}
    return baseRender();
  };
  function saveDraft(){
    const input=$('#aw-answer');
    if(page!=='writing'||!input||!state.qid)return;
    if(input.value!==drafts()[state.qid]){Object.defineProperty(drafts(),state.qid,{value:input.value,writable:true,enumerable:true,configurable:true});save()}
  }
  // Save draft on change, navigation and comparison, without creating revision history.
  document.addEventListener('focusout',e=>{if(e.target.id==='aw-answer')saveDraft()});
  document.addEventListener('input',e=>{if(e.target.id==='aw-answer'){state.checked=false;const out=$('#aw-result');if(out)out.innerHTML='';const c=$('#aw-word-count');if(c)c.textContent=(e.target.value.trim()?e.target.value.trim().split(/\s+/).length:0)+' words · draft not yet saved'}});
  const oldGo=go;go=function(p){saveDraft();return oldGo(p)};
  window.addEventListener('pagehide',saveDraft);
  document.addEventListener('change',e=>{
    let t=e.target;
    if(t.id==='tm-coverage-chapter'){tmCoverageChapter=t.value;$('#tm-coverage-body').innerHTML=coverage(filter,t.value);return}
    if(page==='writing'&&(t.id.startsWith('aw-')||t.dataset.awChapter!==undefined)&&t.id!=='aw-answer'){
      saveDraft();state.checked=false;
      if(t.id==='aw-subject'){state.subject=t.value;state.chapter=chaptersFor(t.value)[0];state.picks=[];state.qid=''}
      else if(t.id==='aw-scope'){state.scope=t.value;state.qid=''}
      else if(t.id==='aw-chapter'){state.chapter=t.value;state.qid=''}
      else if(t.id==='aw-question')state.qid=t.value;
      else if(t.dataset.awChapter!==undefined){let c=t.dataset.awChapter;state.picks=t.checked?[...new Set([...state.picks,c])]:state.picks.filter(x=>x!==c);state.qid=''}
      render();return
    }
    if(page==='mindmaps'&&t.id==='mm-subject'){state.mapSubject=t.value;state.mapChapter=chaptersFor(t.value)[0];render()}
    else if(page==='mindmaps'&&t.id==='mm-chapter'){state.mapChapter=t.value;render()}
  });
  document.addEventListener('click',e=>{
    const b=e.target.closest('button[data-aw],button[data-mm]');if(!b||b.disabled)return;
    e.preventDefault();e.stopImmediatePropagation();
    if(b.dataset.aw){saveDraft();const q=selected(),a=deck(),i=a.findIndex(x=>x.id===q?.id);if(!q)return;
      if(b.dataset.aw==='compare'){let response=(Object.hasOwn(drafts(),q.id)&&typeof drafts()[q.id]==='string'?drafts()[q.id]:'');if(!response.trim()){alert('Write an answer first.');return}state.checked=true;$('#aw-result').innerHTML=resultHTML(q,response);$('#aw-result').scrollIntoView?.({behavior:'smooth',block:'nearest'});}
      else {const next=a[i+(b.dataset.aw==='prev'?-1:1)];if(next){state.qid=next.id;state.checked=false;render()}}
    }else document.querySelectorAll('.tm-map-branch').forEach(x=>x.open=b.dataset.mm==='expand');
  },true);
  render();
})();

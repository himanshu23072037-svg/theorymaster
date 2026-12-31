/* TheoryMaster flashcards — isolated revision UI; legacy practice and storage remain intact. */
(() => {
  'use strict';
  const SESSION_KEY='theorymaster-flash-session-v2', PREF_KEY='theorymaster-flash-prefs-v2';
  const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))||fallback}catch{return fallback}};
  const put=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));return true}catch{return false}};
  const clear=()=>{try{localStorage.removeItem(SESSION_KEY)}catch{}};
  const prefs={detail:'quick',shuffle:false,...read(PREF_KEY,{})};
  const dedicated=m=>['flashdeck','concept','flash','review'].includes(m);
  const enhanced=()=>session?.flashV2===true;
  const original={start,drawSession,go,nextCard,reveal,flashcardsPage,conceptPage};
  const duration=n=>{n=Math.max(0,Math.floor(n/1000));return [Math.floor(n/3600),Math.floor(n/60)%60,n%60].map(v=>String(v).padStart(2,'0')).join(':')};
  const elapsed=s=>s.finished?s.elapsed:Math.max(0,Date.now()-s.start);
  const current=()=>session?.items[session.i];
  const reviewed=s=>Object.keys(s.done||{}).filter(id=>s.done[id]===true).length;
  const skipped=s=>Object.keys(s.done||{}).filter(id=>s.done[id]===false).length;
  function snapshot(){
    if(!enhanced()||session.finished)return;
    const s=session;
    const ok=put(SESSION_KEY,{mode:s.mode,page:s.returnPage,ids:s.items.map(q=>q.id),i:s.i,done:s.done,shown:s.shown,hints:s.hints,revealed:s.revealed,elapsed:elapsed(s),detail:s.detail,filter,scopeMode,chapterPick,mixedPicks,amendOnly,search,explanationLang});
    if(!ok){const el=document.querySelector('.fc-save-note');if(el)el.textContent='Session could not be saved on this device.'}
  }
  function savedDeck(){
    const x=read(SESSION_KEY,null);
    if(!x||!dedicated(x.mode)||!Array.isArray(x.ids))return null;
    const map=new Map(store.items.map(q=>[q.id,q])),items=x.ids.map(id=>map.get(id)).filter(Boolean);
    return items.length?{x,items}:null;
  }
  function resumeBanner(){
    const saved=savedDeck();if(!saved)return '';
    const {x,items}=saved,n=items.filter(q=>x.done?.[q.id]===true).length;
    return '<section class="fc-resume card"><div><span class="fc-eyebrow">Continue revision</span><h3>'+esc(items[0].subject)+'</h3><p class="small muted">'+n+' / '+items.length+' reviewed · '+duration(x.elapsed||0)+' study time</p></div><button class="primary" data-fc="resume">Resume session →</button></section>';
  }
  function settings(){
    return '<div class="fc-options"><div><span class="fc-label">Revision mode</span><div class="fc-segment" role="group" aria-label="Revision mode"><button data-fc="quick" aria-pressed="'+(prefs.detail==='quick')+'">Quick</button><button data-fc="detailed" aria-pressed="'+(prefs.detail==='detailed')+'">Detailed</button></div><p class="fc-option-note">'+(prefs.detail==='quick'?'Model answer and keywords':'Model answer, explanations and references')+'</p></div><button data-fc="shufflePref" aria-pressed="'+prefs.shuffle+'">⇄ Shuffle '+(prefs.shuffle?'on':'off')+'</button></div>';
  }
  flashcardsPage=function(){
    const a=eligible('flashdeck',filtered()),saved=a.filter(bookmarked),scope=scopeMode==='chapter'?chapterPick:scopeMode==='mixed'?'Mixed chapters':'Full syllabus';
    return header('Flashcards','Active recall, one concept at a time.')+resumeBanner()+
    '<div class="flash-setup fc-setup"><div>'+controls()+'</div><section class="card flash-ready"><div class="fc-deck-art" aria-hidden="true"><span></span><span></span><span>?</span></div><p class="fc-eyebrow">'+esc(filter)+' · '+esc(scope)+'</p><div class="flash-total">'+a.length+'</div><h2>Flashcards ready</h2>'+settings()+'<div class="fc-launch-actions"><button class="primary" data-mode="flashdeck" '+(!a.length?'disabled':'')+'>Start revision →</button><button data-action="savedFlash" '+(!saved.length?'disabled':'')+'>★ Saved ('+saved.length+')</button></div></section></div><details class="card fc-deck-list"><summary>Browse all selected questions · '+filtered().length+'</summary>'+questionList(filtered())+'</details>'+coveragePanel();
  };
  conceptPage=function(){return resumeBanner()+original.conceptPage()};
  function makeSession(mode,items){
    let a=eligible(mode,[...new Map(items.map(q=>[q.id,q])).values()]);
    if(!a.length){alert('No eligible questions for this selection.');return}
    if(prefs.shuffle)a=shuffled(a);
    return {flashV2:true,mode,items:a,i:0,revealed:false,done:{},shown:{},hints:{},detail:prefs.detail==='detailed'?'detailed':'quick',finished:false,start:Date.now(),returnPage:page};
  }
  start=function(mode,items){
    if(!dedicated(mode)){snapshot();return original.start(mode,items)}
    const s=makeSession(mode,items);if(!s)return;
    // A new deck deliberately replaces only the paused flashcard session, never review history.
    session=s;drawSession();snapshot();window.scrollTo(0,0);
  };
  go=function(p){snapshot();return original.go(p)};
  function resume(){
        const saved=savedDeck();if(!saved)return render();
    const {x,items}=saved,qid=x.ids[x.i],pos=items.findIndex(q=>q.id===qid);
    page=['flashcards','weak','bookmarks','home','settings','writing','mindmaps'].includes(x.page)?x.page:'flashcards';
    filter=subjects.includes(x.filter)?x.filter:items[0].subject;
    scopeMode=x.scopeMode||'full';chapterPick=x.chapterPick||'';mixedPicks=Array.isArray(x.mixedPicks)?x.mixedPicks:[];amendOnly=!!x.amendOnly;search=x.search||'';explanationLang=x.explanationLang==='hi'?'hi':'en';
    document.querySelectorAll('.nav').forEach(b=>b.classList.toggle('active',b.dataset.page===page));
    const ids=new Set(items.map(q=>q.id)),valid=o=>Object.fromEntries(Object.entries(o||{}).filter(([id])=>ids.has(id)));
    session={flashV2:true,mode:x.mode,items,i:pos<0?0:pos,done:valid(x.done),shown:valid(x.shown),hints:valid(x.hints),revealed:pos>=0&&!!x.revealed,detail:x.detail==='detailed'?'detailed':'quick',finished:false,start:Date.now()-Math.max(0,x.elapsed||0),returnPage:page};
    drawSession();snapshot();window.scrollTo(0,0);
  }
  function record(){
    const s=session,q=current();if(!q)return;
    if(s.shown[q.id]&&s.done[q.id]!==true){
      const now=Date.now();q.reviews=(q.reviews||0)+1;q.next=Math.max(q.next||0,now+86400000);
      store.history.push({id:q.id,reviewed:true,time:now,mode:'flash'});s.done[q.id]=true;save();
    }else if(s.done[q.id]!==true)s.done[q.id]=false;
  }
  function finish(){
    record();session.elapsed=elapsed(session);session.finished=true;clear();drawSession();window.scrollTo(0,0);
  }
  function move(delta){
    const s=session;if(!enhanced()||s.finished||flipping)return;
    if(delta<0&&s.i===0)return;
    if(delta>0&&s.i===s.items.length-1){finish();return}
    record();s.i+=delta;s.revealed=false;drawSession();snapshot();window.scrollTo(0,0);
  }
  let flipping=false,flipToken=0;
  async function flip(){
    if(!enhanced()||session.finished||flipping)return;
    const s=session,card=document.querySelector('.fc-face'),token=++flipToken;
    flipping=true;
    const animate=card?.animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
    if(animate){try{await card.animate([{transform:'rotateY(0deg)',opacity:1},{transform:'rotateY(88deg)',opacity:.65}],{duration:130,easing:'ease-in',fill:'forwards'}).finished}catch{}}
    if(session!==s||token!==flipToken||s.finished){flipping=false;return}
    s.revealed=!s.revealed;if(s.revealed)s.shown[current().id]=true;
    drawSession();snapshot();
    const face=document.querySelector('.fc-face');
    if(animate&&face){try{await face.animate([{transform:'rotateY(-88deg)',opacity:.65},{transform:'rotateY(0deg)',opacity:1}],{duration:180,easing:'ease-out'}).finished}catch{}}
    flipping=false;
    document.querySelector('[data-fc="flip"]')?.focus({preventScroll:true});
  }
  reveal=function(){return enhanced()?flip():original.reveal()};
  nextCard=function(){return enhanced()?move(1):original.nextCard()};
  function summary(s){
    const n=reviewed(s),skip=skipped(s),unvisited=s.items.length-n-skip;
    return '<div class="study fc-study fc-summary card"><div class="fc-complete-icon" aria-hidden="true">✓</div><h1>Revision complete</h1><p class="muted">'+esc(s.items[0].subject)+' · '+s.items.length+' cards</p><div class="fc-summary-grid"><div><strong>'+n+'</strong><span>Reviewed</span></div><div><strong>'+skip+'</strong><span>Skipped</span></div><div><strong>'+unvisited+'</strong><span>Not reached</span></div><div><strong>'+duration(s.elapsed)+'</strong><span>Study time</span></div></div><p class="small muted">Revealed cards are recorded once in your revision history.</p><div class="row fc-summary-actions"><button class="primary" data-fc="return">Back to flashcards</button><button data-fc="repeat">Revise same deck</button>'+(skip+unvisited?'<button data-fc="unreviewed">Review remaining</button>':'')+'</div></div>';
  }
  // Read-only display formatting shared with Mind Maps.
  function flashAnswerPoints(q,text){return typeof tmBulletList==='function'?tmBulletList(q,text,'fc-answer-points'):'<div class="preserve">'+highlighted(q,text)+'</div>';}
  function flashModelAnswer(q){let hi=store.answerLang==='hi',translated=answerHi(q);return '<div class="answer model-answer"><div class="row spread"><h3>Model answer</h3><div class="row" role="group" aria-label="Model answer language"><button data-answer-lang="en" aria-pressed="'+!hi+'" class="'+(!hi?'primary':'')+'">English</button><button data-answer-lang="hi" aria-pressed="'+hi+'" class="'+(hi?'primary':'')+'">Hinglish</button></div></div>'+(!hi?flashAnswerPoints(q,q.answer):q.expandedEnglishOnly?'<div class="fc-recall-summary"><strong>Hinglish concept recap</strong>'+flashAnswerPoints(q,q.explanationHi||translated||'')+'</div>'+(translated?'<details><summary>Original Hinglish model</summary>'+flashAnswerPoints(q,translated)+'</details>':'')+'<h3 style="margin-top:16px">Complete expanded English model answer</h3>'+flashAnswerPoints(q,q.answer):translated?flashAnswerPoints(q,translated):'<p class="small muted">Full Hinglish model translation not added yet. The Hinglish recall aid is not the full model answer.</p>'+(q.explanationHi?flashAnswerPoints(q,q.explanationHi):'')+'<h3 style="margin-top:16px">Complete English model answer</h3>'+flashAnswerPoints(q,q.answer))+(keywords(q).length?'<p style="margin-top:12px"><strong>Key terms:</strong> '+keywords(q).map(k=>'<span class="tag">'+esc(k)+'</span>').join(' ')+'</p>':'')+'</div>'}
  function flashExtraAnswer(q){let lang=explanationLang==='hi'?q.explanationHi:q.explanationEn;let link=/^https:\/\/(www\.icai\.org|resource\.cdn\.icai\.org)\//.test(q.sourceUrl||'')?'<p><a href="'+esc(q.sourceUrl)+'" target="_blank" rel="noopener">Official ICAI reference ↗</a></p>':'';return (q.explanationEn||q.explanationHi?'<div class="answer"><div class="row spread"><h3>Understand the concept</h3><div class="row"><button data-lang="en" class="'+(explanationLang==='en'?'primary':'')+'">English</button><button data-lang="hi" class="'+(explanationLang==='hi'?'primary':'')+'">Hinglish</button></div></div>'+flashAnswerPoints(q,lang||'Explanation not added yet.')+'</div>':'')+(typeof tmRelatedPrinciple==='function'?tmRelatedPrinciple(q,explanationLang,'fc-answer-points'):'')+(q.amended?'<div class="answer"><h3>January 2027 amendment</h3><ul class="fc-answer-points"><li><strong>Earlier:</strong> '+highlighted(q,q.old||'')+'</li><li><strong>Updated:</strong> '+highlighted(q,q.new||'')+'</li><li><strong>Effective:</strong> '+highlighted(q,q.effective||'')+'</li></ul></div>':'')+((q.sourceDetail||q.source)?'<p class="small muted">'+esc(q.sourceDetail||q.source)+(q.verified?' · Source checked':' · Verification pending')+'</p>':'')+link}
  function renderFlash(){
    const s=session;if(s.finished){app.innerHTML=summary(s);return}
    const q=typeof tmRevisionCard==="function"?tmRevisionCard(current()):current(),n=reviewed(s),total=s.items.length,terms=keywords(q),isBack=s.revealed,hasHints=!!s.hints[q.id];
    const colors=typeof tmSubjectPalette==="function"?tmSubjectPalette(q.subject):["#7652d6","#433078"];
    app.innerHTML='<div class="study fc-study" style="--fc-accent:'+colors[0]+';--fc-deep:'+colors[1]+'"><div class="fc-top"><button data-fc="pause">← Save & exit</button><div class="fc-deck-title"><strong>'+esc(s.mode==='concept'?'Concept revision':'Flashcard revision')+'</strong><span>'+esc(q.subject)+'</span></div><span id="timer" class="clock" aria-label="Session timer"></span></div>'+
      '<div class="fc-progress-label"><span>Card '+(s.i+1)+' of '+total+'</span><span>'+n+' reviewed · '+Math.round(n/total*100)+'%</span></div><div class="session-progress" role="progressbar" aria-label="Cards reviewed" aria-valuenow="'+n+'" aria-valuemin="0" aria-valuemax="'+total+'"><i style="width:'+n/total*100+'%"></i></div>'+
      '<div class="fc-toolbar"><div class="fc-segment" role="group" aria-label="Revision mode"><button data-fc="quick" aria-pressed="'+(s.detail==='quick')+'">Quick</button><button data-fc="detailed" aria-pressed="'+(s.detail==='detailed')+'">Detailed</button></div><button data-fc="shuffle" '+(s.i>=total-2?'disabled':'')+' title="Shuffle upcoming cards">⇄ Shuffle remaining</button><button data-fc="finish">Finish</button></div>'+
      '<article class="fc-card" aria-label="Flashcard"><div class="fc-card-head"><div><span class="fc-eyebrow">'+(isBack?'Answer':'Question')+' · '+(s.i+1)+' / '+total+'</span><h3>'+esc(q.chapter||'General')+'</h3></div><button data-bookmark="'+esc(q.id)+'" aria-pressed="'+bookmarked(q)+'">'+(bookmarked(q)?'★ Saved':'☆ Save question')+'</button></div><div class="fc-perspective"><div class="fc-face '+(isBack?'fc-back':'fc-front')+'" data-fc-swipe="true">'+
      (isBack?'<div class="fc-answer-question">'+esc(q.question)+'</div>'+flashModelAnswer(q)+(s.detail==='detailed'?flashExtraAnswer(q):'')+(q.amended&&s.detail!=='detailed'?'<p class="fc-amend-note">January 2027 amendment · switch to Detailed for the update.</p>':''):'<div class="fc-question">'+esc(q.question)+'</div><p class="fc-recall-hint">Recall the answer before turning the card.</p>'+(q.amended?'<span class="fc-amend-chip">January 2027 amendment</span>':''))+
      '</div></div><div class="fc-card-actions"><button class="primary fc-flip" data-fc="flip">'+(isBack?'↶ Back to question':'↻ Reveal answer')+'</button>'+(!isBack&&terms.length?'<button data-fc="hint" aria-expanded="'+hasHints+'">'+(hasHints?'Hide keywords':'Reveal keywords')+'</button>':'')+'</div>'+(!isBack&&hasHints?'<div class="fc-hints">'+terms.map(k=>'<span class="tag">'+esc(k)+'</span>').join(' ')+'</div>':'')+'</article>'+
      '<div class="fc-nav"><button data-fc="prev" '+(s.i===0?'disabled':'')+'>← Previous</button><span class="fc-save-note small muted">Swipe or use ← → · Space to flip</span><button class="primary" data-fc="next">'+(s.i===total-1?'Finish session ✓':'Next →')+'</button></div></div>';
    tick();
  }
  drawSession=function(){if(enhanced())renderFlash();else original.drawSession()};
  function setDetail(value){prefs.detail=value;put(PREF_KEY,prefs);if(enhanced()){session.detail=value;drawSession();snapshot()}else render()}
  document.addEventListener('click',e=>{
    const b=e.target.closest('button[data-fc]');if(!b||b.disabled)return;
    e.preventDefault();e.stopImmediatePropagation();
    const action=b.dataset.fc;
    if(action==='quick'||action==='detailed'){setDetail(action);return}
    if(action==='shufflePref'){prefs.shuffle=!prefs.shuffle;put(PREF_KEY,prefs);render();return}
    if(action==='resume'){resume();return}
    if(!enhanced())return;
    const s=session;
    switch(action){




      case 'flip':flip();break;
      case 'hint':s.hints[current().id]=!s.hints[current().id];drawSession();snapshot();break;
      case 'prev':move(-1);break;
      case 'next':move(1);break;
      case 'pause':if(s.shown[current().id])record();snapshot();go(s.returnPage);break;
      case 'finish':if(!flipping)finish();break;
      case 'shuffle':s.items.splice(s.i+1,s.items.length-s.i-1,...shuffled(s.items.slice(s.i+1)));drawSession();snapshot();break;
      case 'return':go(s.returnPage);break;
      case 'repeat':start(s.mode,s.items);break;
      case 'unreviewed':start(s.mode,s.items.filter(q=>s.done[q.id]!==true));break;
    }
  },true);
  // Persist language changes without altering the existing language/bookmark handlers.
  document.addEventListener('click',e=>{if(enhanced()&&e.target.closest('[data-answer-lang],[data-lang]'))snapshot()});
  document.addEventListener('keydown',e=>{
    if(!enhanced()||session.finished||e.altKey||e.ctrlKey||e.metaKey||e.repeat||e.target.closest('input,textarea,select,[contenteditable],#modal:not(.hidden)'))return;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();move(e.key==='ArrowLeft'?-1:1)}
    else if(e.code==='Space'&&!e.target.closest('button,a')){e.preventDefault();flip()}
  });
  let touch=null;
  document.addEventListener('touchstart',e=>{if(enhanced()&&e.touches.length===1&&e.target.closest('[data-fc-swipe]')&&!e.target.closest('button,a')){let t=e.touches[0];touch={x:t.clientX,y:t.clientY}}else touch=null},{passive:true});
  document.addEventListener('touchend',e=>{if(!touch||!enhanced())return;const t=e.changedTouches[0],dx=t.clientX-touch.x,dy=t.clientY-touch.y;touch=null;if(Math.abs(dx)>65&&Math.abs(dx)>Math.abs(dy)*1.5)move(dx<0?1:-1)},{passive:true});
  document.addEventListener('touchcancel',()=>{touch=null},{passive:true});
  window.addEventListener('pagehide',()=>{snapshot()});
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')snapshot()});
  setInterval(()=>{if(enhanced()&&!session.finished)snapshot()},15000);
  render();
})();

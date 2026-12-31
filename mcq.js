/* TheoryMaster MCQ: independent local revision, no AI/API or external storage. */
(()=>{
  'use strict';
  const bank=TM_MCQ_BANK,bankById=new Map(bank.map(q=>[q.id,q])),sourceById=new Map(BANK.map(q=>[q.id,q]));
  const storageKey='theorymaster-mcq-v1', baseRender=render, baseGo=go;
  // Case questions remain intact; classify each by its principal SM concept.
  const smChapterNames=['Introduction to Strategic Management','Strategic Analysis: External Environment','Strategic Analysis: Internal Environment','Strategic Choices','Strategy Implementation and Evaluation'];
  const smCaseChapterRows=['25442','43115','23152','14532','13424','54515','35234','14421','43155','41455','53551','42314','23413','15243','15234','13242','12434','25533','33454','12231','43344','43434','23443','31233','43545','33155','21333','14235','12225','13353'];
  const chapterOf=q=>{const m=q.id.match(/^tm-pdf-sm-case-(\d+)-(\d+)$/);return m?smChapterNames[Number(smCaseChapterRows[Number(m[1])-1]?.[Number(m[2])-1])-1]||q.chapter:q.chapter};
  const chaptersFor=s=>[...new Set(bank.filter(q=>q.subject===s).map(chapterOf))].sort((a,b)=>s==='Strategic Management'?smChapterNames.indexOf(a)-smChapterNames.indexOf(b):0);
  const sourceText=(q,src)=>q.sourceLabel||('TheoryMaster original'+(src?.sourceDetail||src?.source?' · Concept reference: '+(src.sourceDetail||src.source):''));
  const load=()=>{try{return JSON.parse(localStorage.getItem(storageKey))||{}}catch{return {}}};
  let saved=load(),state={subject:subjects[0],scope:'full',chapter:chaptersFor(subjects[0])[0],mixed:[],length:'20',subset:'all',shuffle:true,...(saved.settings||{})};
  // Migrate only obsolete filters, retaining old sessions, bookmarks and progress.
  delete state.style;
  if(state.chapter==='Case Scenario MCQs'){state.chapter=chaptersFor(state.subject)[0];if(state.scope==='chapter')state.scope='full'}
  if(state.mixed.includes('Case Scenario MCQs')){state.mixed=state.mixed.filter(c=>c!=='Case Scenario MCQs');if(!state.mixed.length&&state.scope==='mixed')state.scope='full'}
  let bookmarks=new Set((Array.isArray(saved.bookmarks)?saved.bookmarks:[]).filter(id=>bankById.has(id))), mistakes=new Set((Array.isArray(saved.mistakes)?saved.mistakes:[]).filter(id=>bankById.has(id)));
  let active=null,paused=saved.session&&!saved.session.finished&&Array.isArray(saved.session.ids)&&saved.session.ids.length?saved.session:null,warning='';
  const persist=()=>{try{localStorage.setItem(storageKey,JSON.stringify({settings:state,bookmarks:[...bookmarks],mistakes:[...mistakes],session:active?(active.finished?null:{...active,opened:false}):paused}));warning=''}catch{warning='Progress could not be saved on this device.'}};
  const getPool=()=>bank.filter(q=>q.subject===state.subject&&(state.scope==='full'||state.scope==='chapter'&&chapterOf(q)===state.chapter||state.scope==='mixed'&&state.mixed.includes(chapterOf(q)))&&(state.subset==='all'||state.subset==='wrong'&&mistakes.has(q.id)||state.subset==='saved'&&bookmarks.has(q.id)));
  const accent=s=>['#7652d6','#0e947c','#2876c5','#c97125'][Math.max(0,subjects.indexOf(s))];
  const safeOpt=(v,t,selected)=>'<option value="'+esc(v)+'" '+(v===selected?'selected':'')+'>'+esc(t)+'</option>';
  const letters=['A','B','C','D'];
  const correctCount=()=>active.ids.filter(id=>active.responses[id]===bankById.get(id)?.correct).length;
  const answeredCount=()=>active.ids.filter(id=>Number.isInteger(active.responses[id])).length;
  const savedBanner=()=>paused?'<section class="card mcq-resume"><div><strong>Resume MCQ session</strong><p class="small muted">'+esc(bankById.get(paused.ids[0])?.subject||'Saved session')+' · '+Object.keys(paused.responses||{}).length+'/'+paused.ids.length+' answered</p></div><button class="primary" data-mcq="resume">Resume →</button></section>':'';
  function setup(){
    const pool=getPool(),chs=chaptersFor(state.subject),counts=subjects.map(s=>bank.filter(q=>q.subject===s).length);
    return header('MCQ Practice','Choose the best answer. Check your result, then reveal the English explanation.')+
     '<div class="mcq-subjects">'+subjects.map((s,i)=>'<button data-mcq-subject="'+i+'" class="mcq-subject '+(s===state.subject?'selected':'')+'" style="--mcq-accent:'+accent(s)+'"><strong>'+counts[i].toLocaleString('en-IN')+'</strong><span>'+esc(s)+'</span></button>').join('')+'</div>'+savedBanner()+
     '<section class="card mcq-setup" style="--mcq-accent:'+accent(state.subject)+'"><div class="tm-form-grid"><div><label for="mcq-subject">Subject</label><select id="mcq-subject">'+opts(subjects,state.subject)+'</select></div><div><label for="mcq-scope">Scope</label><select id="mcq-scope">'+[['full','Full subject'],['chapter','Single chapter'],['mixed','Mixed chapters']].map(([v,t])=>safeOpt(v,t,state.scope)).join('')+'</select></div>'+(state.scope==='chapter'?'<div><label for="mcq-chapter">Chapter</label><select id="mcq-chapter">'+opts(chs,state.chapter)+'</select></div>':'')+'<div><label for="mcq-subset">Question set</label><select id="mcq-subset">'+[['all','All questions'],['wrong','Previously incorrect'],['saved','Bookmarked MCQs']].map(([v,t])=>safeOpt(v,t,state.subset)).join('')+'</select></div><div><label for="mcq-length">Session length</label><select id="mcq-length">'+['10','20','50','100','all'].map(v=>safeOpt(v,v==='all'?'All selected':v+' questions',state.length)).join('')+'</select></div></div>'+
     (state.scope==='mixed'?'<div class="tm-checks">'+chs.map(c=>'<label><input type="checkbox" data-mcq-chapter="'+esc(c)+'" '+(state.mixed.includes(c)?'checked':'')+'> '+esc(c)+'</label>').join('')+'</div>':'')+
     '<div class="row spread subline"><label class="mcq-shuffle"><input id="mcq-shuffle" type="checkbox" '+(state.shuffle?'checked':'')+'> Shuffle questions</label><strong>'+pool.length.toLocaleString('en-IN')+' available MCQs</strong></div><div class="row subline"><button class="primary" data-mcq="start" '+(!pool.length?'disabled':'')+'>Start MCQs →</button></div></section>'+
     '<p class="small muted subline">All question types are included together. Each question shows its source. Source verification follows the existing bank; this is not an independently validated ICAI mock exam.</p>';
  }
  // Compare against the immutable concept bank rather than against revised display text.
  const keyText=t=>String(t||'').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  const indexConcept=(field)=>{const map=new Map();for(const q of BANK){const k=q.subject+'|'+keyText(q[field]);if(!map.has(k))map.set(k,[]);map.get(k).push(q)}return map};
  const answerIndex=indexConcept('answer'),questionIndex=indexConcept('question');
  function explanationBody(q,src,src0){
    let out='<div class="mcq-answer-key"><strong>Correct option '+letters[q.correct]+':</strong> '+esc(q.choices[q.correct])+'</div>';
    const selected=q.choices[q.correct],recall=/\[\s*blank\s*\]/i.test(q.stem);
    if(recall){const completed=q.stem.replace(/^Which option completes the following statement\?\s*/i,'').replace(/\[\s*blank\s*\]/i,selected);
      out+='<h4>Completed statement</h4>'+tmBulletList({...src,keywords:[selected].join(',')},completed,'fc-answer-points');
    }
    if(q.reason)out+='<h4>Reasoning</h4>'+tmBulletList(src||{keywords:[]},q.reason,'fc-answer-points');
    if(src){
      out+='<h4>Concept behind the answer</h4><p class="mcq-concept-title">'+esc(src.question)+'</p>';
      if(keyText(src.answer)!==keyText(selected))out+=tmBulletList(src,src.answer,'fc-answer-points');
      if(src.explanationEn&&keyText(src.explanationEn)!==keyText(q.reason))out+=tmBulletList(src,src.explanationEn,'fc-answer-points');
      const key=q.subject+'|'+keyText(selected),index=answerIndex.get(key)?.some(x=>x.id===src0?.id)?answerIndex:questionIndex.get(key)?.some(x=>x.id===src0?.id)?questionIndex:null;
      const others=[];
      if(index)q.choices.forEach((value,i)=>{if(i===q.correct)return;const matches=index.get(q.subject+'|'+keyText(value));if(matches?.length===1&&matches[0].id!==src0?.id){const match=matches[0];others.push('<li><strong>'+letters[i]+'.</strong> '+(index===answerIndex?'This answer belongs to: '+esc(match.question):'This question concerns: '+esc(match.answer))+'</li>')}});
      if(others.length)out+='<h4>Why the other matched options do not fit</h4><ul class="fc-answer-points">'+others.join('')+'</ul>';
      out+='<p class="small muted">Concept source: '+esc(src.sourceDetail||src.source||'Existing TheoryMaster concept')+' · Independent answer-key verification pending</p>';
    }
    if(!src&&!q.reason)out+='<p class="small muted">The source provides an answer key, but no independently checked reasoning is available yet.</p>';
    return out;
  }
  function questionView(){
    if(active.finished)return summary();
    const q=bankById.get(active.ids[active.i]);if(!q){active=null;persist();return setup()}
    const selected=active.responses[q.id],answered=Number.isInteger(selected),right=answered&&selected===q.correct,src0=sourceById.get(q.sourceId),src=typeof tmRevisionCard==="function"?tmRevisionCard(src0):src0,count=answeredCount(),correct=correctCount();
    const palette='<section class="mcq-palette card" aria-label="Question navigator"><div class="mcq-palette-head"><strong>Question navigator</strong><span class="small muted">'+count+' / '+active.ids.length+' answered</span></div><div class="mcq-palette-grid" role="group" aria-label="Jump to question">'+active.ids.map((id,i)=>{const r=active.responses[id],c=Number.isInteger(r)?r===bankById.get(id)?.correct?' right':' wrong':'';return '<button data-mcq="jump" data-index="'+i+'" class="mcq-palette-item'+c+(i===active.i?' current':'')+'" aria-label="Question '+(i+1)+(c===' right'?' correct':c===' wrong'?' incorrect':' unanswered')+'" aria-current="'+(i===active.i?'step':'false')+'">'+(i+1)+'</button>'}).join('')+'</div><div class="mcq-palette-legend"><span><i class="right"></i> Correct</span><span><i class="wrong"></i> Incorrect</span><span><i class="current"></i> Current</span><span><i></i> Unanswered</span></div></section>';
    return '<div class="study mcq-study" style="--mcq-accent:'+accent(q.subject)+'"><div class="row spread"><button data-mcq="pause">← Save & exit</button><span class="small muted">'+esc(q.subject)+'</span><button data-mcq="finish">Finish</button></div><div class="mcq-session-kpis"><div><strong>'+correct+'</strong><span>Correct</span></div><div><strong>'+(count-correct)+'</strong><span>Incorrect</span></div><div><strong>'+(active.ids.length-count)+'</strong><span>Remaining</span></div></div><div class="mcq-progress-label"><span>Question '+(active.i+1)+' / '+active.ids.length+'</span><span>'+count+' answered · '+correct+' correct</span></div><div class="bar"><i style="width:'+Math.round(count/active.ids.length*100)+'%"></i></div>'+
     '<div class="mcq-workspace"><div><section class="card mcq-card"><div class="row spread"><span class="tag">'+esc(chapterOf(q))+'</span><button data-mcq="bookmark" aria-pressed="'+bookmarks.has(q.id)+'">'+(bookmarks.has(q.id)?'★ Saved':'☆ Bookmark')+'</button></div>'+(q.caseText?'<details class="mcq-case" open><summary>Case scenario</summary><div class="preserve">'+esc(q.caseText)+'</div></details>':'')+'<h2 class="mcq-stem preserve"><span class="mcq-question-number">Q.'+(active.i+1)+'.</span> '+esc(q.stem)+'</h2>'+(q.matrix?'<div class="qb-table-scroll mcq-matrix"><table><tbody>'+q.matrix.map(row=>'<tr>'+row.map(cell=>'<td>'+esc(cell)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>':'')+(q.sourceIssue?'<p class="small muted mcq-source-warning">Source issue: '+esc(q.sourceIssue)+'</p>':'')+'<div class="mcq-choices" role="group" aria-label="Answer options">'+q.choices.map((c,i)=>'<button class="mcq-choice '+(answered?(i===q.correct?'right':i===selected?'wrong':''):'')+'" data-mcq-choice="'+i+'" '+(answered?'disabled':'')+'><span class="mcq-letter">'+letters[i]+'</span><span>'+esc(c)+'</span>'+(answered&&i===q.correct?'<strong class="mcq-choice-mark">✓</strong>':answered&&i===selected?'<strong class="mcq-choice-mark">✕</strong>':'')+'</button>').join('')+'</div><p class="small muted mcq-source-note" style="font-size:12px;line-height:1.5;margin-top:12px;overflow-wrap:anywhere">Source: '+esc(sourceText(q,src))+'</p>'+
     (answered?'<div class="mcq-feedback '+(right?'is-right':'is-wrong')+'" role="status"><strong>'+(right?'✓ Correct!':'✕ Incorrect')+'</strong><span>Correct answer: '+letters[q.correct]+'</span></div><button class="mcq-explain-toggle" data-mcq="explain" aria-expanded="'+!!active.opened+'">'+(active.opened?'Hide explanation':'Show explanation')+'</button>'+(active.opened?'<div class="mcq-explanation"><h3>English explanation</h3>'+explanationBody(q,src,src0)+'</div>':''):'<p class="small muted subline">Select one option to check your answer.</p>')+'</section>'+
     '<div class="mcq-nav"><button data-mcq="prev" '+(active.i===0?'disabled':'')+'>← Previous</button><button class="primary" data-mcq="next">'+(active.i===active.ids.length-1?'Finish session':'Next →')+'</button></div></div>'+palette+'</div></div>';
  }
  function summary(){const n=answeredCount(),c=correctCount(),wrong=n-c,un=active.ids.length-n;return header('MCQ session complete','Your answers are recorded separately from flashcard revision history.')+'<div class="card mcq-result"><h2>'+c+' / '+active.ids.length+' correct</h2><div class="mcq-kpis"><div><strong>'+c+'</strong>Correct</div><div><strong>'+wrong+'</strong>Incorrect</div><div><strong>'+un+'</strong>Unanswered</div><div><strong>'+(n?Math.round(c/n*100):0)+'%</strong>Accuracy</div></div><div class="row subline"><button class="primary" data-mcq="return">Choose another set</button><button data-mcq="retry" '+(!wrong?'disabled':'')+'>Retry incorrect</button></div></div>'}
  function draw(){app.innerHTML=active?questionView():setup();if(warning)app.innerHTML+='<p class="small muted">'+esc(warning)+'</p>';const grid=app.querySelector('.mcq-palette-grid'),current=grid?.querySelector('.current');if(grid&&current){const y=current.offsetTop;if(y<grid.scrollTop||y+current.offsetHeight>grid.scrollTop+grid.clientHeight)grid.scrollTop=Math.max(0,y-grid.clientHeight/2);}}
  function begin(ids){if(!ids.length)return;active={ids,i:0,responses:{},opened:false,finished:false};paused=null;persist();draw();window.scrollTo(0,0)}
  function resetSubject(s){state.subject=s;state.chapter=chaptersFor(s)[0];state.mixed=[]}
  function pause(){if(active){paused=active.finished?null:{...active,opened:false};active=null;persist()}}
  render=function(){if(!session&&page==='mcq'){draw();return}return baseRender()};
  go=function(p){if(page==='mcq'&&p!=='mcq')pause();return baseGo(p)};
  document.addEventListener('change',e=>{
    if(page!=='mcq'||active)return;
    const t=e.target;if(t.id==='mcq-subject')resetSubject(t.value);else if(t.id==='mcq-scope')state.scope=t.value;else if(t.id==='mcq-chapter')state.chapter=t.value;else if(t.id==='mcq-subset')state.subset=t.value;else if(t.id==='mcq-length')state.length=t.value;else if(t.id==='mcq-shuffle')state.shuffle=t.checked;else if(t.dataset.mcqChapter!==undefined){const ch=t.dataset.mcqChapter;state.mixed=t.checked?[...new Set([...state.mixed,ch])]:state.mixed.filter(x=>x!==ch)}else return;
    persist();draw();
  });
  document.addEventListener('click',e=>{
    const b=e.target.closest('button[data-mcq],button[data-mcq-choice],button[data-mcq-subject]');if(!b||b.disabled||page!=='mcq')return;
    e.preventDefault();e.stopImmediatePropagation();const d=b.dataset;
    if(d.mcqSubject!==undefined){resetSubject(subjects[+d.mcqSubject]);persist();draw();return}
    if(d.mcqChoice!==undefined&&active&&!active.finished){const q=bankById.get(active.ids[active.i]);if(Number.isInteger(active.responses[q.id]))return;const pick=+d.mcqChoice;active.responses[q.id]=pick;if(pick===q.correct)mistakes.delete(q.id);else mistakes.add(q.id);persist();draw();return}
    if(d.mcq==='start'){let p=getPool().map(q=>q.id);if(state.shuffle)p=shuffled(p);if(state.length!=='all')p=p.slice(0,+state.length);begin(p);return}
    if(d.mcq==='resume'&&paused){const ids=paused.ids.filter(id=>bankById.has(id));if(!ids.length){paused=null;persist();draw();return}active={...paused,ids,i:Math.min(paused.i||0,ids.length-1),responses:paused.responses||{},opened:false,finished:false};paused=null;persist();draw();return}
    if(!active)return;
    const q=bankById.get(active.ids[active.i]);
    switch(d.mcq){
      case 'jump':active.i=Math.max(0,Math.min(active.ids.length-1,+d.index));active.opened=false;break;
      case 'explain':active.opened=!active.opened;break;
      case 'bookmark':if(bookmarks.has(q.id))bookmarks.delete(q.id);else bookmarks.add(q.id);break;
      case 'prev':active.i=Math.max(0,active.i-1);active.opened=false;break;
      case 'next':if(active.i<active.ids.length-1){active.i++;active.opened=false;break}active.finished=true;paused=null;break;
      case 'finish':active.finished=true;paused=null;break;
      case 'pause':pause();draw();return;
      case 'return':active=null;paused=null;persist();draw();return;
      case 'retry':begin(active.ids.filter(id=>Number.isInteger(active.responses[id])&&active.responses[id]!==bankById.get(id).correct));return;
      default:return;
    }
    persist();draw();
  },true);
  window.addEventListener('pagehide',()=>{if(active?.finished){active=null;paused=null}persist()});
  render();
})();

const $ = (s, root=document) => root.querySelector(s);
const allLessons = curriculum.flatMap((section, sectionIndex) => section.items.map((item, itemIndex) => ({
  id: `${sectionIndex}-${itemIndex}`, section: section.section, sectionIndex, itemIndex,
  title: item[0], definition: item[1], explanation: item[2], real: item[3], example: item[4],
  code: item[5], output: item[6], steps: item[7]
})));
const state = { active: -1, step: 0, completed: new Set(), xp: 0, quizDone: new Set() };
try {
  const saved = JSON.parse(localStorage.getItem('pwa-concept-progress') || '{}');
  state.completed = new Set(saved.completed || []); state.xp = saved.xp || 0; state.quizDone = new Set(saved.quizDone || []);
} catch {}
const persist = () => localStorage.setItem('pwa-concept-progress', JSON.stringify({completed:[...state.completed], xp:state.xp, quizDone:[...state.quizDone]}));
const esc = value => String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const sectionNav = $('#sectionNav');
function renderNav(filter='') {
  sectionNav.innerHTML = curriculum.map((section, si) => {
    const matches = section.items.map((item, ii) => ({item, ii})).filter(({item}) => `${section.section} ${item[0]}`.toLowerCase().includes(filter.toLowerCase()));
    if (!matches.length) return '';
    const open = filter || (state.active >= 0 && allLessons[state.active].sectionIndex === si) || si === 0;
    return `<div class="nav-section ${open ? 'expanded':''}" data-section="${si}"><button class="nav-section-head" aria-expanded="${!!open}"><span class="nav-icon ${section.color}">${section.icon}</span><span class="nav-section-name">${esc(section.section)}</span><span class="nav-count">${matches.length}</span><span class="nav-chevron">⌄</span></button><div class="nav-lessons">${matches.map(({item,ii}) => {const index=allLessons.findIndex(x=>x.sectionIndex===si&&x.itemIndex===ii);return `<button class="nav-lesson ${state.active===index?'active':''} ${state.completed.has(allLessons[index].id)?'done':''}" data-lesson="${index}"><span class="lesson-dot">${state.completed.has(allLessons[index].id)?'✓':'›'}</span><span>${esc(item[0])}</span></button>`}).join('')}</div></div>`;
  }).join('');
  sectionNav.querySelectorAll('.nav-section-head').forEach(btn=>btn.addEventListener('click',()=>btn.parentElement.classList.toggle('expanded')));
  sectionNav.querySelectorAll('[data-lesson]').forEach(btn=>btn.addEventListener('click',()=>openLesson(Number(btn.dataset.lesson))));
}
function updateProgress(){
 const done=state.completed.size, pct=Math.round(done/allLessons.length*100);
 $('#sidePercent').textContent=pct+'%'; $('#sideProgress').style.width=pct+'%'; $('#doneCount').textContent=done;
 $('#headerXp').textContent=state.xp; $('#mobileXp').textContent=state.xp;
}
function showToast(message){const el=$('#toastMessage');el.textContent=message;el.classList.add('show');clearTimeout(showToast.timer);showToast.timer=setTimeout(()=>el.classList.remove('show'),2300)}
function openLesson(index){
 if(index<0||index>=allLessons.length)return;
 state.active=index;state.step=0;const lesson=allLessons[index];
 $('#welcomeView').classList.add('d-none');$('#lessonView').classList.remove('d-none');
 $('#crumbSection').textContent=lesson.section.toUpperCase();$('#pageHeading').textContent=lesson.title;
 $('#lessonIndex').textContent=`CONCEPT ${String(index+1).padStart(2,'0')} / ${allLessons.length}`;
 $('#lessonCategory').textContent=lesson.section.toUpperCase();$('#lessonTitle').textContent=lesson.title;
 $('#lessonSubtitle').textContent=`A clear, practical lesson in ${lesson.section.toLowerCase()}. Learn the idea, connect it to real life and practise the code.`;
 $('#lessonDefinition').textContent=lesson.definition;$('#lessonExplanation').textContent=lesson.explanation;
 $('#lessonReal').textContent=lesson.real;$('#lessonExampleText').textContent=lesson.example;
 $('#lessonCode').textContent=lesson.code;$('#lessonOutput').textContent=lesson.output;
 $('#lessonTip').textContent='Understand the logic first. Trace the values, predict the output and then run the code yourself.';
 const isDone=state.completed.has(lesson.id);$('#completeBtn').textContent=isDone?'✓ Completed · undo':'☆ Mark as complete';$('#completeBtn').classList.toggle('completed',isDone);
 $('#asidePath').textContent=`${lesson.section} → ${lesson.title}`;
 $('#asideProgress').style.width=`${Math.round(state.completed.size/allLessons.length*100)}%`;
 $('#asideProgressText').textContent=`${state.completed.size} of ${allLessons.length} concepts completed`;
 $('#upNextTitle').textContent=allLessons[index+1]?.title||'You completed the learning path!';
 renderSteps();renderQuiz();renderNav($('#navSearch').value);updateProgress();
 $('#lessonView').scrollIntoView({behavior:'smooth',block:'start'});
 closeMobileSidebar();
}
function renderSteps(){
 const lesson=allLessons[state.active];
 $('#visualSteps').innerHTML=lesson.steps.map((step,i)=>`<div class="visual-step ${i===state.step?'current':''} ${i<state.step?'passed':''}"><span class="step-number">${i<state.step?'✓':i+1}</span><div><b>Step ${i+1}</b><p>${esc(step)}</p></div>${i===state.step?'<span class="step-spark">✦</span>':''}</div>`).join('');
 $('#stepCounter').textContent=`Step ${state.step+1} of ${lesson.steps.length}`;
 $('#prevStep').disabled=state.step===0;$('#nextStep').disabled=state.step===lesson.steps.length-1;
}
function makeQuiz(lesson){return [
 {q:`What is the main idea of “${lesson.title}”?`, options:[lesson.definition,'It is only used to decorate a program.','It is a hardware component, not a programming concept.','It means writing code without understanding the problem.'], answer:0,why:lesson.definition},
 {q:'Which statement is the best learning approach?',options:['Memorise the output without tracing.','Understand the logic, test an example and check edge cases.','Skip examples and move directly to advanced topics.','Assume every input will be valid.'],answer:1,why:'A good programmer understands the logic and tests normal as well as edge-case inputs.'},
 {q:'Where can this concept be useful?',options:[lesson.real,'Only when creating a video game.','Only when installing Python.','It has no practical use.'],answer:0,why:lesson.real}
]}
function renderQuiz(){
 const lesson=allLessons[state.active], questions=makeQuiz(lesson), key=lesson.id;
 $('#lessonQuiz').innerHTML=questions.map((q,qi)=>`<div class="quiz-question" data-q="${qi}"><p><b>${qi+1}.</b> ${esc(q.q)}</p><div class="quiz-options">${q.options.map((opt,oi)=>`<button class="quiz-option" data-option="${oi}">${String.fromCharCode(65+oi)}. ${esc(opt)}</button>`).join('')}</div><div class="quiz-feedback" aria-live="polite"></div></div>`).join('')+`<div class="quiz-footer"><span>3 quick checks · Learn as you go</span><span id="quizScore">${state.quizDone.has(key)?'✓ Completed earlier':''}</span></div>`;
 $('#lessonQuiz').querySelectorAll('.quiz-option').forEach(btn=>btn.addEventListener('click',()=>{
  const wrap=btn.closest('.quiz-question'),qi=Number(wrap.dataset.q),q=questions[qi];
  if(wrap.dataset.answered)return;wrap.dataset.answered='1';
  const correct=Number(btn.dataset.option)===q.answer;
  wrap.querySelectorAll('.quiz-option').forEach((b,i)=>{b.disabled=true;if(i===q.answer)b.classList.add('correct');else if(b===btn)b.classList.add('incorrect')});
  wrap.querySelector('.quiz-feedback').textContent=(correct?'Correct! ✨ ':'Not quite. ') + q.why;
  if(correct){state.xp+=5;$('#headerXp').textContent=state.xp;$('#mobileXp').textContent=state.xp;persist()}
  const answered=$('#lessonQuiz').querySelectorAll('[data-answered]').length;
  if(answered===3){state.quizDone.add(key);$('#quizScore').textContent='Quiz completed · XP earned for correct answers';persist()}
 }));
}
function completeCurrent(){const lesson=allLessons[state.active];if(state.completed.has(lesson.id)){state.completed.delete(lesson.id);showToast('Concept moved back to in progress.')}else{state.completed.add(lesson.id);state.xp+=20;showToast('Concept completed! +20 XP 🌟')}persist();updateProgress();renderNav($('#navSearch').value);const done=state.completed.has(lesson.id);$('#completeBtn').textContent=done?'✓ Completed · undo':'☆ Mark as complete';$('#completeBtn').classList.toggle('completed',done);$('#asideProgress').style.width=`${Math.round(state.completed.size/allLessons.length*100)}%`;$('#asideProgressText').textContent=`${state.completed.size} of ${allLessons.length} concepts completed`}
function closeMobileSidebar(){document.body.classList.remove('sidebar-open')}
$('#openSidebar').addEventListener('click',()=>document.body.classList.add('sidebar-open'));
$('#closeSidebar').addEventListener('click',closeMobileSidebar);$('#sidebarScrim').addEventListener('click',closeMobileSidebar);
$('#navSearch').addEventListener('input',e=>renderNav(e.target.value));
$('#startLearning').addEventListener('click',()=>openLesson(0));
$('#completeBtn').addEventListener('click',completeCurrent);
$('#prevStep').addEventListener('click',()=>{if(state.step>0){state.step--;renderSteps()}});
$('#nextStep').addEventListener('click',()=>{if(state.step<allLessons[state.active].steps.length-1){state.step++;renderSteps()}});
$('#previousLesson').addEventListener('click',()=>openLesson(state.active-1));
$('#nextLesson').addEventListener('click',()=>openLesson(state.active+1));
$('#asideNext').addEventListener('click',()=>openLesson(state.active+1));
$('#copyCode').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(allLessons[state.active].code);$('#copyCode').textContent='Copied ✓';setTimeout(()=>$('#copyCode').textContent='Copy code',1400)}catch{showToast('Select the code and copy it manually.')}});
$('#statSections').textContent=curriculum.length;$('#statConcepts').textContent=allLessons.length;
renderNav();updateProgress();

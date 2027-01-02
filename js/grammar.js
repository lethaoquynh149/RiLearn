// Original lessons and independent practice for every unit.
let grammarUnit=1,grammarAttempted=false;
function initGrammar(){
  const select=$('#grammarUnit');
  RI_COURSE.forEach(c=>select.append(new Option('Unit '+c.id+' — '+c.title,c.id)));
  select.onchange=()=>{grammarUnit=Number(select.value);renderGrammar();};
  $('#grammarSearch').oninput=renderGrammarMatches;
  $('#grammarPrev').onclick=()=>{if(grammarUnit>1){grammarUnit--;renderGrammar();}};
  $('#grammarNext').onclick=()=>{if(grammarUnit<RI_COURSE.length){grammarUnit++;renderGrammar();}};
  $('#grammarExercise').onclick=()=>{exerciseUnit=grammarUnit;exerciseGroupIndex=0;navigate('exercises');};
  $('#grammarVocab').onclick=()=>{studyUnit='unit'+grammarUnit;studyPage=1;$('#studySearch').value='';$('#studyStatus').value='all';$('#studyKind').value='all';navigate('study');};
}
function renderGrammarMatches(){
  const term=searchKey($('#grammarSearch').value.trim());
  const list=$('#grammarMatches');list.replaceChildren();list.hidden=!term;
  if(!term)return;
  const matches=RI_COURSE.filter(c=>searchKey('unit '+c.id+' '+c.title+' '+RI_GRAMMAR[c.id][0]).includes(term)).slice(0,15);
  for(const c of matches)list.append(action('Unit '+c.id+' — '+c.title,'grammar-match',()=>{grammarUnit=c.id;$('#grammarSearch').value='';renderGrammarMatches();renderGrammar();}));
  if(!matches.length)list.append(el('p','muted','Không tìm thấy chủ điểm phù hợp.'));
}
function renderGrammar(){
  const lesson=RI_GRAMMAR[grammarUnit],course=RI_COURSE[grammarUnit-1];
  if(!lesson||!course)return;
  grammarAttempted=false;
  $('#grammarUnit').value=String(grammarUnit);
  $('#grammarTitle').textContent='Unit '+grammarUnit+' — '+course.title;
  $('#grammarRule').textContent=lesson[0];
  $('#grammarPattern').textContent=lesson[1];
  $('#grammarExample').textContent=lesson[2];
  $('#grammarTranslation').textContent=lesson[3];
  $('#grammarListen').onclick=()=>speakText(lesson[2],'en-GB');
  $('#grammarQuestion').textContent=lesson[4].replace('__','_____');
  const options=$('#grammarAnswers');options.replaceChildren();
  $('#grammarFeedback').hidden=true;
  $('#grammarPrev').disabled=grammarUnit===1;
  $('#grammarNext').disabled=grammarUnit===RI_COURSE.length;
  const completed=!!progress.grammar[grammarUnit]?.done;
  $('#grammarCurrentStatus').textContent=completed?'✓ Đã luyện đúng':'Chưa hoàn thành';
  $('#grammarTotal').textContent=Object.values(progress.grammar).filter(r=>r.done).length+'/'+RI_COURSE.length+' Unit đã luyện đúng';
  shuffle(lesson.slice(5)).forEach(choice=>{
    const button=action(choice==='–'?'∅ (không dùng từ)':choice,'grammar-choice',()=>checkGrammar(choice,button));options.append(button);
  });
  $('#grammarReplay').hidden=true;
  $('#grammarReplay').onclick=renderGrammar;
}
function checkGrammar(choice,button){
  if(grammarAttempted)return;
  grammarAttempted=true;
  const lesson=RI_GRAMMAR[grammarUnit],correct=choice===lesson[5], rec=progress.grammar[grammarUnit]||{attempts:0,done:false};
  rec.attempts++;rec.done=rec.done||correct;progress.grammar[grammarUnit]=rec;saveProgress();
  const feedback=$('#grammarFeedback');feedback.hidden=false;feedback.className='exercise-check '+(correct?'correct':'incorrect');
  feedback.replaceChildren(el('strong','',correct?'✓ Chính xác!':'Chưa đúng — thử lại nhé.'),el('p','',lesson[4].replace('__',lesson[5]==='–'?'':lesson[5]).replace(/\s+/g,' ')),el('p','',lesson[0]));
  feedback.append(action('🔊 Nghe câu đúng','text-link',()=>speakText(lesson[4].replace('__',lesson[5]==='–'?'':lesson[5]),'en-GB')));
  button.className+=' '+(correct?'right':'wrong');
  $('#grammarAnswers').querySelectorAll('button').forEach(b=>{b.disabled=true;if(b.textContent===(lesson[5]==='–'?'∅ (không dùng từ)':lesson[5])&&!correct)b.className+=' right';});
  $('#grammarCurrentStatus').textContent=rec.done?'✓ Đã luyện đúng':'Chưa hoàn thành';
  $('#grammarTotal').textContent=Object.values(progress.grammar).filter(r=>r.done).length+'/'+RI_COURSE.length+' Unit đã luyện đúng';
  $('#grammarReplay').hidden=false;
}

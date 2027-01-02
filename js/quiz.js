// Timed multiple choice; distinct displayed labels and one correct answer.
const quizSettings={units:new Set(UNITS_LIST.slice(0,1).map(u=>u.id)),mode:'en-vi',count:'50',seconds:5};
let quiz=null,ticker=null,nextTimer=null;
function filterQuizUnits(){const query=$('#quizUnitSearch').value.trim().toLowerCase();$('#quizUnits').querySelectorAll('button').forEach(b=>{const n=Number(b.dataset.value.replace('unit',''));const title=RI_COURSE[n-1]?.title||'';b.hidden=!!query&&!('unit '+n+' '+title).toLowerCase().includes(query);});}
function initQuiz(){
  const units=$('#quizUnits');
  UNITS_LIST.forEach(u=>{const b=action(u.name,'choice',()=>{if(quizSettings.units.has(u.id)){if(quizSettings.units.size>1)quizSettings.units.delete(u.id);}else quizSettings.units.add(u.id);renderQuizSetup();});b.dataset.value=u.id;b.append(el('small','',VOCAB_DATA.filter(w=>w.unit===u.id).length+' từ'));units.append(b);});
  for(const [selector,key] of [['#quizDirections','mode'],['#quizCounts','count'],['#quizTimes','seconds']]){
    $(selector).querySelectorAll('button').forEach(b=>b.onclick=()=>{quizSettings[key]=key==='seconds'?Number(b.dataset.value):b.dataset.value;renderQuizSetup();});
  }
  $('#quizUnitSearch').oninput=filterQuizUnits;$('#quizSelectAll').onclick=()=>{quizSettings.units=new Set(UNITS_LIST.map(u=>u.id));renderQuizSetup();};$('#quizSelectFirst').onclick=()=>{quizSettings.units=new Set([UNITS_LIST[0].id]);renderQuizSetup();};
  $('#startQuiz').onclick=()=>startQuiz();
  $('#quitQuiz').onclick=()=>navigate('quizSetup');
  $('#quizSpeak').onclick=()=>{const q=currentWord();if(q)speakText(q.en);};
  $('#quizNext').onclick=nextQuestion;
  $('#retryWrong').onclick=()=>{if(quiz?.wrong.length)startQuiz(quiz.wrong,{...quiz.config,source:'Làm lại từ sai'});};
  $('#retryQuiz').onclick=()=>{if(quiz)startQuiz(quiz.pool,quiz.config);};
  document.addEventListener('keydown',e=>{
    if(activeScreen!=='quiz'||!quiz||e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.target.matches('input,textarea,select'))return;
    if(quiz.answered&&e.key==='Enter'){e.preventDefault();nextQuestion();return;}
    const k=e.key.toLowerCase(),i='1234'.includes(k)&&k.length===1?Number(k)-1:'abcd'.indexOf(k);
    if(k.length===1&&i>=0&&i<4&&!quiz.answered){const b=$('#quizOptions').children[i];if(b){e.preventDefault();b.click();}}
  });
}
function renderQuizSetup(){
  $('#quizUnits').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(quizSettings.units.has(b.dataset.value))));
  for(const [selector,key] of [['#quizDirections','mode'],['#quizCounts','count'],['#quizTimes','seconds']])$(selector).querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(String(quizSettings[key])===b.dataset.value)));
  const n=VOCAB_DATA.filter(w=>quizSettings.units.has(w.unit)).length;
  $('#quizAvailable').textContent='Bài kiểm tra: '+Math.min(n,quizSettings.count==='all'?n:Number(quizSettings.count))+' câu từ '+n+' mục từ vựng.';
  $('#startQuiz').disabled=!n;
}
function clearQuizTimers(){clearInterval(ticker);clearTimeout(nextTimer);ticker=nextTimer=null;}
function startQuiz(custom, config){
  const base=custom?[...custom]:VOCAB_DATA.filter(w=>quizSettings.units.has(w.unit));
  const pool=shuffle(base).slice(0,custom||quizSettings.count==='all'?base.length:Number(quizSettings.count));if(!pool.length)return;
  clearQuizTimers();ensureAudioContext();
  quiz={pool,index:0,correct:0,wrong:[],timeout:0,answered:false,finished:false,config:config||{mode:quizSettings.mode,seconds:quizSettings.seconds,source:'Kiểm tra'}};
  showScreen('quiz');renderQuizQuestion();
}
function currentWord(){return quiz?.pool[quiz.index];}
function renderQuizQuestion(){
  clearQuizTimers();const q=currentWord();if(!q)return;quiz.answered=false;
  quiz.direction=quiz.config.mode==='mixed'?(Math.random()<.5?'en-vi':'vi-en'):quiz.config.mode;
  const en=quiz.direction==='en-vi',answerField=en?'vi':'en',promptField=en?'en':'vi';
  const norm=s=>String(s).trim().toLowerCase();
  const samePrompt=new Set(VOCAB_DATA.filter(w=>norm(w[promptField])===norm(q[promptField])).map(w=>norm(w[answerField])));
  // Exclude alternatives that are also valid translations of the same prompt.
  const seen=new Set(samePrompt),distractors=[];
  for(const w of shuffle(VOCAB_DATA)){const v=norm(w[answerField]);if(seen.has(v))continue;seen.add(v);distractors.push(w);if(distractors.length===3)break;}
  const choices=shuffle([q,...distractors]);
  $('#quizCounter').textContent='Câu '+(quiz.index+1)+' / '+quiz.pool.length;$('#rightScore').textContent=quiz.correct;$('#wrongScore').textContent=quiz.wrong.length;
  $('#quizDirection').textContent=en?'EN → VI':'VI → EN';$('#quizDeck').textContent=q.deckName;$('#quizWord').textContent=q[promptField];$('#quizSpeak').hidden=!en;
  if(en)speakText(q.en);
  $('#quizOptions').replaceChildren();choices.forEach((w,i)=>{const b=el('button','answer');b.type='button';b.dataset.correct=String(w===q);b.append(el('span','',String.fromCharCode(65+i)),el('span','',w[answerField]));b.onclick=()=>answerQuiz(w===q,b,false);$('#quizOptions').append(b);});
  $('#quizFeedback').hidden=true;$('#quizNext').hidden=true;
  const duration=quiz.config.seconds*1000;
  if(duration){quiz.deadline=performance.now()+duration;quiz.lastSecond=quiz.config.seconds;tick();ticker=setInterval(tick,50);}
  else {quiz.deadline=null;$('#quizTimerLabel').textContent='Không giới hạn thời gian';$('#quizTimer').textContent='∞';$('#quizTimerBar').style.width='100%';}
}
function tick(){
  if(!quiz||quiz.answered||activeScreen!=='quiz')return;
  const remaining=Math.max(0,quiz.deadline-performance.now()),pct=remaining/(quiz.config.seconds*1000)*100;
  $('#quizTimerLabel').textContent='Thời gian còn lại';$('#quizTimer').textContent=(remaining/1000).toFixed(1)+'s';$('#quizTimerBar').style.width=pct+'%';
  const sec=Math.ceil(remaining/1000);if(sec<=2&&sec>0&&sec<quiz.lastSecond)playSFX('tick');quiz.lastSecond=sec;
  if(remaining<=0)answerQuiz(false,null,true);
}
function answerQuiz(correct,chosen,timeout){
  if(!quiz||quiz.answered||activeScreen!=='quiz')return;
  if(!timeout&&quiz.deadline!==null&&performance.now()>=quiz.deadline){correct=false;chosen=null;timeout=true;}
  quiz.answered=true;clearQuizTimers();const q=currentWord();
  if(correct)quiz.correct++;else quiz.wrong.push(q);if(timeout)quiz.timeout++;
  recordAttempt(q,correct);$('#rightScore').textContent=quiz.correct;$('#wrongScore').textContent=quiz.wrong.length;
  $('#quizOptions').querySelectorAll('button').forEach(b=>{b.disabled=true;b.classList.add(b.dataset.correct==='true'?'correct':b===chosen?'incorrect':'dim');});
  if(quiz.direction==='vi-en')speakText(q.en);playSFX(correct?'correct':'wrong');
  const feedback=$('#quizFeedback');feedback.className='feedback '+(correct?'correct':timeout?'timeout':'');feedback.textContent=(correct?'Chính xác! ':timeout?'Hết giờ! ':'Chưa đúng! ')+q.en+' = '+q.vi;feedback.hidden=false;
  if(timeout){$('#quizTimer').textContent='0.0s';$('#quizTimerBar').style.width='0%';}
  $('#quizNext').textContent=quiz.index+1===quiz.pool.length?'Xem kết quả →':'Tiếp theo →';$('#quizNext').hidden=false;
  // Keep original timed flow, but allow untimed study to read feedback at own pace.
  if(quiz.config.seconds)nextTimer=setTimeout(nextQuestion,1700);
}
function nextQuestion(){
  if(!quiz||!quiz.answered||quiz.finished||activeScreen!=='quiz')return;
  clearQuizTimers();quiz.index++;if(quiz.index<quiz.pool.length)renderQuizQuestion();else showResult();
}
function showResult(){
  quiz.finished=true;const total=quiz.pool.length,acc=Math.round(quiz.correct/total*100);
  recordQuiz({date:Date.now(),total,correct:quiz.correct,timeout:quiz.timeout,mode:quiz.config.source});
  showScreen('result');$('#resAccuracy').textContent=acc+'%';$('#resRight').textContent=quiz.correct;$('#resWrong').textContent=quiz.wrong.length-quiz.timeout;$('#resTimeout').textContent=quiz.timeout;
  $('#resultMessage').textContent=acc>=90?'Tuyệt vời! Tiếp tục ôn tập để ghi nhớ lâu hơn.':acc>=70?'Làm tốt lắm! Hãy ôn lại những từ chưa nhớ.':'Cố gắng thêm một chút mỗi ngày nhé!';
  $('#retryWrong').disabled=!quiz.wrong.length;$('#wrongTitle').textContent=quiz.wrong.length?'Từ cần ôn lại ('+quiz.wrong.length+')':'Không có từ sai!';$('#wrongList').replaceChildren();
  quiz.wrong.forEach(w=>{const row=el('div','list-row'),info=el('div');info.append(el('strong','',w.en),el('p','',w.vi));row.append(info,action('🔊','secondary small',()=>speakText(w.en)));$('#wrongList').append(row);});
}

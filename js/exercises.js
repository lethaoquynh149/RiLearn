// All 145 textbook units. Units 1–10 have manually normalized, graded items (except free writing 8.3);
// other units keep the exact scanned page and raw key with self-check notes.
let exerciseUnit=1,exerciseGroupIndex=0,currentSource=null,sourceRequest=0;
let translatorPromise,exerciseViewSignature='';
function exerciseGroupSignature(id){return JSON.stringify([progress.exercises[id],progress.exerciseReviews[id]]);}
function rememberExerciseView(id){exerciseViewSignature=exerciseGroupSignature(id);}
function refreshExerciseAfterSync(){
  if(activeScreen!=='exercises'||!currentSource||lookupIsOpen())return;
  const g=currentSource.groups[exerciseGroupIndex];if(!g)return;
  currentSource.groups.forEach((group,i)=>{const option=$('#exerciseGroup').options[i];if(option)option.textContent=exerciseOptionText(group.id);});
  if(exerciseGroupSignature(g.id)===exerciseViewSignature)return;
  const focused=document.activeElement;
  if(focused&&['INPUT','TEXTAREA','SELECT'].includes(focused.tagName)&&$('#exerciseBody').contains?.(focused))return;
  renderExerciseGroup();
}
function openExerciseById(id){const unit=Number(id.split('.')[0]);if(unit>=1&&unit<=145){showScreen('exercises');selectExerciseUnit(unit,0,id);}}
function gradeItem(item,values){
  return {inputs:[...values],correct:values.every((v,i)=>matchesAnswer(v,item.answers[i])),solution:item.answers.map(displayAnswerOptions).join(' · '),completed:item.completed,at:Date.now()};
}
function legacyItemGrade(item,record,index){return gradeItem(item,item.answers.map((_,i)=>String(record.answers[index]?.[i]||'')));}
function exerciseGradeSummary(id){
  const rec=progress.exercises[id];if(!rec)return null;
  const curated=RI_CURATED[id],review=progress.exerciseReviews[id];
  if(curated){
    let checked=0,correct=0;
    curated.items.forEach((item,i)=>{
      const values=item.answers.map((_,j)=>String(rec.answers[i]?.[j]||''));
      const saved=review?.items?.[i];
      if(validItemReview(saved,values)){checked++;if(saved.correct)correct++;}
      else if(rec.checked){checked++;if(gradeItem(item,values).correct)correct++;}
    });
    // Migration from older source-only groups: keep their self-score visible
    // until an interactive item has actually been graded.
    if(!checked){const self=activeSelfReview(id,rec);if(self)return {checked:self.total,correct:self.correct,total:self.total,self:true};}
    return {checked,correct,total:curated.items.length,self:false};
  }
  const self=activeSelfReview(id,rec);return self?{checked:self.total,correct:self.correct,total:self.total,self:true}:null;
}
function exerciseOptionText(id){
  const rec=progress.exercises[id],score=exerciseGradeSummary(id);
  return 'Bài '+id+(rec?.done?' ✓':'')+(score?.checked?' · '+score.correct+'/'+score.checked+(score.checked<score.total?' ('+score.checked+'/'+score.total+' đã chấm)':''):'');
}
const sourcePromises=new Map();
function sourceRecord(id){return progress.exercises[id]||(progress.exercises[id]={draft:'',answers:[],checked:false,done:false});}
function exercisePackPath(n){
  const start=Math.floor((n-1)/5)*5+1,end=Math.min(145,start+4);
  return 'data/exercise-packs/pack-'+String(start).padStart(3,'0')+'-'+String(end).padStart(3,'0')+'.js';
}
function loadSource(n){
  if(!Number.isInteger(n)||n<1||n>145)return Promise.reject(Error('Unit không hợp lệ.'));
  if(window.RI_SOURCE?.[n])return Promise.resolve(window.RI_SOURCE[n]);
  const path=exercisePackPath(n);
  if(!sourcePromises.has(path)){
    const task=new Promise((resolve,reject)=>{
      const script=document.createElement('script');script.src=path;
      script.onload=()=>resolve();
      script.onerror=()=>{script.remove();reject(Error('Không tải được Unit. Hãy kiểm tra mạng và thử lại.'));};
      document.head.append(script);
    }).catch(e=>{sourcePromises.delete(path);throw e;});
    sourcePromises.set(path,task);
  }
  return sourcePromises.get(path).then(()=>{
    if(window.RI_SOURCE?.[n])return window.RI_SOURCE[n];
    sourcePromises.delete(path);throw Error('Không có dữ liệu.');
  });
}
function initExercises(){
  const select=$('#exerciseUnit');RI_COURSE.forEach(c=>select.append(new Option('Unit '+c.id+' — '+c.title,c.id)));
  select.onchange=()=>selectExerciseUnit(Number(select.value));
  $('#exerciseGroup').onchange=()=>{exerciseGroupIndex=Number($('#exerciseGroup').value);renderExerciseGroup();};
  $('#exercisePrevUnit').onclick=()=>selectExerciseUnit(exerciseUnit-1);
  $('#exerciseNextUnit').onclick=()=>selectExerciseUnit(exerciseUnit+1);
  $('#exerciseVocab').onclick=()=>{studyUnit='unit'+exerciseUnit;studyPage=1;$('#studySearch').value='';$('#studyStatus').value='all';$('#studyKind').value='all';navigate('study');};
  $('#exerciseGrammar').onclick=()=>{grammarUnit=exerciseUnit;navigate('grammar');};
  $('#exercisePrevGroup').onclick=()=>stepExercise(-1);
  $('#exerciseNextGroup').onclick=()=>stepExercise(1);
  $('#exerciseBody').addEventListener('focusout',()=>setTimeout(refreshExerciseAfterSync,0));
}
function openExercises(){selectExerciseUnit(exerciseUnit,exerciseGroupIndex);}
async function selectExerciseUnit(n,index=0,groupId=null){
  if(n<1||n>145)return;
  const token=++sourceRequest;exerciseUnit=n;exerciseGroupIndex=index;currentSource=null;
  $('#exerciseUnit').value=String(n);$('#exerciseGroup').replaceChildren();$('#exerciseBody').replaceChildren(el('p','panel empty','Đang tải bài tập...'));
  $('#exercisePrevUnit').disabled=n===1;$('#exerciseNextUnit').disabled=n===145;$('#exercisePrevGroup').disabled=true;$('#exerciseNextGroup').disabled=true;
  $('#exerciseMeta').textContent='Unit '+n+' — '+RI_COURSE[n-1].title;
  try{
    const data=await loadSource(n);if(token!==sourceRequest)return;
    currentSource=data;
    exerciseGroupIndex=groupId?Math.max(0,data.groups.findIndex(g=>g.id===groupId)):Math.max(0,Math.min(index,data.groups.length-1));
    data.groups.forEach((g,i)=>$('#exerciseGroup').append(new Option(exerciseOptionText(g.id),i)));
    renderExerciseGroup();
  }catch(e){if(token!==sourceRequest)return;const panel=el('div','panel');panel.append(el('p','',e.message),action('Thử lại','primary',()=>selectExerciseUnit(n,index,groupId)));$('#exerciseBody').replaceChildren(panel);}
}
function stepExercise(delta){
  if(!currentSource)return;
  const next=exerciseGroupIndex+delta;
  if(next<0){if(exerciseUnit>1)selectExerciseUnit(exerciseUnit-1,RI_COURSE[exerciseUnit-2].count-1);return;}
  if(next>=currentSource.groups.length){if(exerciseUnit<145)selectExerciseUnit(exerciseUnit+1,0);return;}
  exerciseGroupIndex=next;renderExerciseGroup();window.scrollTo(0,0);
}
function renderExerciseGroup(){
  if(!currentSource)return;const group=currentSource.groups[exerciseGroupIndex];if(!group)return;
  $('#exerciseGroup').value=String(exerciseGroupIndex);
  $('#exercisePrevGroup').disabled=exerciseUnit===1&&exerciseGroupIndex===0;
  $('#exerciseNextGroup').disabled=exerciseUnit===145&&exerciseGroupIndex===currentSource.groups.length-1;
  const curated=RI_CURATED[group.id],record=sourceRecord(group.id);
  $('#exerciseMeta').textContent='Trang sách '+currentSource.page+' · Bài '+(exerciseGroupIndex+1)+'/'+currentSource.groups.length+' · '+(curated?'Chấm tự động / dịch Việt có sẵn':'Bài gốc / tự đối chiếu');
  const panel=el('div','panel'),head=el('div','exercise-header');head.append(el('h2','','Bài '+group.id),el('span','tag',curated?'Tương tác':'Tự luyện'));panel.append(head,curated?el('p','',curated.title):lookupLine('p','',group.title,group.title,true));
  const imageDetails=el('details','exercise-source');imageDetails.open=!curated||curated.showSource||['1.1','4.2'].includes(group.id);imageDetails.append(el('summary','','Xem bài tập trong sách'));
  const img=el('img');img.src=group.image;img.alt='Bài '+group.id+' trong giáo trình, trang '+currentSource.page;img.loading='lazy';imageDetails.append(img);
  if(curated){const textDetails=el('details','exercise-source lookup-source-text');textDetails.append(el('summary','','Văn bản trích từ sách · chạm từ để tra nghĩa'));for(const line of group.lines||[])textDetails.append(lookupLine('p','',line,line,true));imageDetails.append(textDetails);}
  panel.append(imageDetails);
  $('#exerciseBody').replaceChildren(panel);
  if(curated){renderLegacyManual(group,record,panel);renderCuratedGroup(group,curated,record,panel);}else renderSourceGroup(group,record,panel);
  rememberExerciseView(group.id);
}
// Compare complete token sequences, not fuzzy substrings. Preserve possessives.
function answerTokens(value){
  return String(value??'').normalize('NFKC').toLowerCase().replace(/[’‘ʼ`]/g,"'")
    .replace(/[^\p{L}\p{N}\s']/gu,' ').trim().replace(/\s+/g,' ').split(' ').filter(Boolean);
}
function answerVariants(value){
  const tokens=answerTokens(value);
  const negatives={ "can't":'cannot',"cannot":'cannot',"won't":'will not',"shan't":'shall not',"ain't":"ain't" };
  const helpers={m:['am'],re:['are'],ve:['have'],ll:['will'],d:['had','would'],s:['is','has']};
  const pronouns=/^(i|you|he|she|it|we|they|who|what|where|when|how|that|there|here|everyone|everybody|someone|somebody|nobody|something|everything)$/;
  const participle=/^(been|gone|done|seen|had|made|got|gotten|taken|written|read|heard|lost|found|left|said|told|bought|brought|broken|eaten|drunk|known|come|given|put|run|finished|started|changed|arrived)$/;
  let combinations=[''];
  for(let i=0;i<tokens.length;i++){
    const token=tokens[i],next=tokens[i+1]||'';
    let options=[token];
    if(token==='can'&&next==='not'){options=['cannot'];i++;}
    else if(token in negatives)options=[negatives[token]];
    else if(/^(is|are|was|were|do|does|did|have|has|had|could|should|would|must|need|dare|might)n't$/.test(token))options=[token.slice(0,-3)+' not'];
    else{
      const match=token.match(/^([a-z]*)'(m|re|ve|ll|d|s)$/);
      if(match){
        const [,subject,suffix]=match;
        // 's may mean is/has, but a noun possessive stays a possessive.
        // Only expand a non-pronoun 's before an unmistakably verbal form.
        const verbal=next.endsWith('ing')||participle.test(next)||next==='not';
        if(!subject||suffix!=='s'||pronouns.test(subject)||verbal){
          let expansions=helpers[suffix];
          if(suffix==='s'&&next.endsWith('ing'))expansions=['is'];
          if(suffix==='s'&&next==='been')expansions=['has'];
          options=[token,...expansions.map(x=>subject?subject+' '+x:x)];
        }
      }
    }
    combinations=combinations.flatMap(left=>options.map(right=>(left+' '+right).trim())).slice(0,512);
  }
  return new Set(combinations.filter(Boolean));
}
function matchesAnswer(value,accepted){
  const actual=answerVariants(value);
  return actual.size>0&&accepted.some(a=>[...answerVariants(a)].some(v=>actual.has(v)));
}
function displayAnswerOptions(accepted){
  const visible=new Set(accepted);
  const contractions={is:"’s",are:"’re",am:"’m",have:"’ve",has:"’s",would:"’d",had:"’d",will:"’ll"};
  for(const a of accepted){
    const m=a.match(/^(am|is|are|have|has|would|had|will) (.+)$/i);
    if(m){const short=contractions[m[1].toLowerCase()]+' '+m[2];if(matchesAnswer(short,[a]))visible.add(short);}
  }
  return [...visible].join(' / ');
}
function listenSentence(text){if('speechSynthesis' in window){if(!sfxEnabled)toggleSFX();speakText(text,$('#exerciseAccent').value);}else alert('Thiết bị này chưa hỗ trợ giọng đọc trình duyệt.');}
function curatedItem(item,index,group,curated,record,onScore){
  const card=el('article','exercise-question'),number=el('span','exercise-number','Câu '+(item.number||index+1));
  card.append(number,lookupLine('p','prompt',item.prompt));const fields=el('div','exercise-fields'),inputs=[];
  item.answers.forEach((accepted,part)=>{
    let input;
    if(curated.choices){input=el('select');input.append(new Option('Chọn câu phù hợp',''));Object.entries(curated.choices).forEach(([k,v])=>input.append(new Option(k+'. '+v,k)));}
    else{input=el('input');input.type='text';input.placeholder=item.answers.length>1?'Ô '+(part+1):'Nhập đáp án';input.maxLength=1000;input.autocomplete='off';input.autocapitalize='off';input.spellcheck=false;}
    input.setAttribute('aria-label','Đáp án câu '+(item.number||index+1)+', ô '+(part+1));input.value=record.answers[index]?.[part]||'';
    inputs.push(input);fields.append(input);
  });
  card.append(fields);
  const feedback=el('div','exercise-check');feedback.hidden=true;
  const translation=el('div','translation-box',item.vi);translation.hidden=true;
  const controls=el('div','exercise-actions');
  const translate=action('Dịch tiếng Việt','secondary small',()=>{translation.hidden=!translation.hidden;translate.textContent=translation.hidden?'Dịch tiếng Việt':'Ẩn bản dịch';});
  const read=()=>inputs.map(input=>String(input.value||''));
  const showGrade=g=>{
    if(!g){feedback.hidden=true;return;}
    feedback.hidden=false;feedback.className='exercise-check '+(g.correct?'correct':'incorrect');
    feedback.replaceChildren(document.createTextNode((g.correct?'✓ Chính xác! · 1/1 điểm':g.inputs.some(v=>v.trim())?'Chưa khớp đáp án · 0/1 điểm':'Bạn chưa trả lời · 0/1 điểm')+'\nĐáp án: '));
    lookupText(feedback,g.solution,g.completed);feedback.append(document.createTextNode('\n'));lookupText(feedback,g.completed);
  };
  const check=(deferSave=false)=>{
    const values=read();record.answers[index]=values;
    const g=gradeItem(item,values);reviewFor(group.id).items[index]=g;showGrade(g);
    if(!deferSave){onScore(true);rememberExerciseView(group.id);saveProgress(true);}return g.correct;
  };
  const saved=progress.exerciseReviews[group.id]?.items?.[index];
  if(validItemReview(saved,read()))showGrade(saved);
  else if(record.checked)showGrade(gradeItem(item,read()));
  inputs.forEach((input,part)=>{input.oninput=()=>{
    // Edit only the changed blank, preserving another device's changes to other blanks.
    const prior=record.answers[index]||[];record.answers[index]=item.answers.map((_,j)=>j===part?String(input.value||''):String(prior[j]||''));record.done=preserveManualCompletion(group.id,record);record.checked=false;
    const r=progress.exerciseReviews[group.id];if(r?.items)delete r.items[index];
    showGrade(null);onScore(false);rememberExerciseView(group.id);saveProgress();
  };});
  controls.append(action('🔊 Nghe câu hoàn chỉnh','secondary small',()=>listenSentence(item.completed)),translate,action('Kiểm tra câu','secondary small',()=>check()));card.append(controls,translation,feedback);
  return {card,check};
}
// Existing manual answers and grades from v2.2 stay on the same group ID.
function preserveManualCompletion(id,record){
  return !!activeSelfReview(id,record)||!!(record.done&&(!record.checked||record.draft.trim()));
}
function renderLegacyManual(group,record,panel){
  const self=activeSelfReview(group.id,record),review=progress.exerciseReviews[group.id];
  if(!record.draft.trim()&&!self&&!review?.answerOpen&&!(record.done&&!record.checked))return;
  const details=el('details','exercise-source');
  details.open=!(record.answers||[]).some(a=>a.some(v=>v.trim()));
  details.append(el('summary','','Bài tự luyện đã lưu trước khi nâng cấp'));
  if(record.draft.trim())details.append(el('pre','key-block',record.draft));
  if(self)details.append(el('p','exercise-result','Điểm tự chấm đã lưu: '+self.correct+'/'+self.total+' ('+Math.round(self.correct/self.total*100)+'%).'));
  else if(record.done&&!record.checked)details.append(el('p','muted','Đã hoàn thành bản tự luyện.'));
  if(group.key)details.append(el('p','muted','Đáp án sách:'),lookupLine('pre','key-block',group.key,group.key,true));
  details.append(el('p','muted','Bản tự luyện được giữ riêng. Làm bài tương tác mới không xóa nội dung này.'));
  panel.append(details);
}
function renderCuratedGroup(group,curated,record,panel){
  if(curated.intro){
    const intro=el('div','sentence-card'),translation=el('div','translation-box',curated.introVi||'');translation.hidden=true;
    intro.append(lookupLine('p','',curated.intro),action('🔊 Nghe đoạn văn','secondary small',()=>listenSentence(curated.intro)),action('Dịch đoạn văn','secondary small',()=>{translation.hidden=!translation.hidden;}),translation);
    panel.append(intro);
  }
  panel.append(el('p','exercise-help','Có thể nhập dạng đầy đủ hoặc viết tắt chuẩn (ví dụ: is taking / ’s taking). Câu trả lời và điểm từng câu tự lưu.'));
  if(curated.choices){
    const choices=el('details','exercise-source lookup-source-text');choices.append(el('summary','','Tra từ trong các phương án ghép câu'));
    Object.entries(curated.choices).forEach(([key,value])=>{const p=el('p');p.append(el('strong','',key+'. '));lookupText(p,value);choices.append(p);});
    panel.append(choices);
  }
  const list=el('div','exercise-list'),score=el('p','exercise-result');
  // Only old completed exercises need a first-view snapshot; no regrading or
  // overwriting of already-saved grades on page open.
  if(record.checked){
    let added=false;
    curated.items.forEach((item,i)=>{
      const values=item.answers.map((_,j)=>String(record.answers[i]?.[j]||''));
      if(!validItemReview(progress.exerciseReviews[group.id]?.items?.[i],values)){
        reviewFor(group.id).items[i]=legacyItemGrade(item,record,i);added=true;
      }
    });
    if(added)saveProgress();
  }
  const updateScore=complete=>{
    const result=exerciseGradeSummary(group.id);
    if(!result?.checked||result.self)score.textContent='Bài tương tác: chưa chấm điểm.';
    else{
      if(complete&&result.checked===result.total){record.checked=true;record.done=true;}
      score.textContent=result.checked===result.total
        ?'Kết quả đã lưu: '+result.correct+'/'+result.total+' câu đúng ('+Math.round(result.correct/result.total*100)+'%).'
        :'Đã chấm '+result.checked+'/'+result.total+' câu · Đúng '+result.correct+'/'+result.checked+' câu.';
    }
    updateExerciseOption(group.id);
  };
  const questions=curated.items.map((item,i)=>curatedItem(item,i,group,curated,record,updateScore));
  questions.forEach(q=>list.append(q.card));panel.append(list);
  const bar=el('div','button-row result-actions');
  const checkAll=()=>{questions.forEach(q=>q.check(true));record.checked=true;record.done=true;updateScore(true);rememberExerciseView(group.id);saveProgress(true);};
  bar.append(action('Chấm cả bài','primary',checkAll),action('Làm lại bài','secondary',()=>{if(confirm('Xóa đáp án và điểm của bài tương tác để làm lại? Bài tự luyện cũ vẫn được giữ.')){record.done=preserveManualCompletion(group.id,record);record.answers=[];record.checked=false;const review=progress.exerciseReviews[group.id];if(review){review.items={};if(!review.self&&!review.answerOpen)delete progress.exerciseReviews[group.id];}saveProgress(true);renderExerciseGroup();}}));
  panel.append(bar,score);updateScore(false);
}
function updateExerciseOption(id){const option=$('#exerciseGroup').options[exerciseGroupIndex];if(option)option.textContent=exerciseOptionText(id);}
async function translateText(text,result){
  result.hidden=false;result.replaceChildren();
  if(!text.trim()){result.textContent='Chưa có câu để dịch.';return;}
  result.textContent='Đang kiểm tra khả năng dịch trên thiết bị...';
  try{
    const TranslatorAPI=globalThis.Translator;
    if(!TranslatorAPI||typeof TranslatorAPI.create!=='function')throw Error('Không hỗ trợ dịch tại chỗ');
    if(typeof TranslatorAPI.availability==='function'){const status=await TranslatorAPI.availability({sourceLanguage:'en',targetLanguage:'vi'});if(status==='unavailable')throw Error('Không hỗ trợ cặp ngôn ngữ');}
    if(!translatorPromise)translatorPromise=TranslatorAPI.create({sourceLanguage:'en',targetLanguage:'vi'}).catch(err=>{translatorPromise=null;throw err;});
    const translator=await translatorPromise;const vi=await translator.translate(text);result.textContent=vi;return;
  }catch(e){
    result.replaceChildren(el('p','','Thiết bị chưa hỗ trợ dịch trực tiếp. Có thể mở câu này trên Google Dịch.'));
    const link=el('a','translate-fallback','Mở Google Dịch ↗');link.href='https://translate.google.com/?sl=en&tl=vi&text='+encodeURIComponent(text)+'&op=translate';link.target='_blank';link.rel='noopener noreferrer';result.append(link);
  }
}
function sentenceCard(text){
  text=exerciseReadableText(text);
  const card=el('div','sentence-card'),result=el('div','translation-box');result.hidden=true;
  const row=el('div','exercise-actions');row.append(action('🔊 Nghe','secondary small',()=>listenSentence(text)),action('Dịch','secondary small',()=>translateText(text,result)));card.append(lookupLine('p','',text,text,true),row,result);return card;
}
function renderSourceGroup(group,record,panel){
  if(group.id==='8.3')panel.append(el('p','exercise-help','Viết bốn câu đúng về bản thân, dùng I haven’t. Bài có nhiều đáp án cá nhân nên tự chấm, không áp một đáp án duy nhất.' ));
  panel.append(el('p','exercise-help','Làm bài theo hình gốc. Nhập đáp án theo số câu, tự đối chiếu với đáp án sách và lưu điểm tự chấm. Đáp án và điểm tự lưu.'));
  const draft=el('textarea','exercise-draft');draft.maxLength=50000;draft.placeholder='1. ...\n2. ...\n3. ...';draft.setAttribute('aria-label','Đáp án tự luyện');draft.value=record.draft;panel.append(draft);
  const row=el('div','button-row');
  const done=action(record.done?'✓ Đã hoàn thành':'Đánh dấu hoàn thành','primary',()=>{
    record.done=!record.done;if(record.done){reviewFor(group.id).answerOpen=true;answer.open=true;}
    done.textContent=record.done?'✓ Đã hoàn thành':'Đánh dấu hoàn thành';updateExerciseOption(group.id);rememberExerciseView(group.id);saveProgress(true);
  });row.append(done);panel.append(row);
  const answer=el('details','exercise-source');answer.open=!!record.done||!!progress.exerciseReviews[group.id]?.answerOpen;
  answer.append(el('summary','','Xem đáp án trong sách'),group.key?lookupLine('pre','key-block',group.key,group.key,true):el('pre','key-block','Chưa trích xuất được đáp án của bài này.'));panel.append(answer);
  answer.ontoggle=()=>{if(!!progress.exerciseReviews[group.id]?.answerOpen===answer.open)return;reviewFor(group.id).answerOpen=answer.open;rememberExerciseView(group.id);saveProgress();};
  const grading=el('div','self-grade');grading.append(el('h3','','Điểm tự chấm'));
  const gradeInputs=el('div','self-grade-inputs'),right=el('input'),total=el('input'),rightLabel=el('label','','Số câu đúng'),totalLabel=el('label','','Tổng số câu');
  for(const input of [right,total]){input.type='number';input.min='0';input.max='1000';input.step='1';input.inputMode='numeric';}
  total.min='1';right.placeholder='0';total.placeholder='Ví dụ: 8';rightLabel.append(right);totalLabel.append(total);gradeInputs.append(rightLabel,totalLabel);
  const saved=activeSelfReview(group.id,record);right.value=saved?String(saved.correct):'';total.value=saved?String(saved.total):'';
  const score=el('p','exercise-result',saved?'Điểm tự chấm đã lưu: '+saved.correct+'/'+saved.total+' ('+Math.round(saved.correct/saved.total*100)+'%).':'Chưa có điểm tự chấm.');
  const save=action('Lưu điểm tự chấm','secondary',()=>{
    const c=Number(right.value),t=Number(total.value);
    if(right.value===''||total.value===''||!Number.isInteger(c)||!Number.isInteger(t)||t<1||t>1000||c<0||c>t){score.textContent='Nhập số câu đúng từ 0 đến tổng số câu (tối đa 1.000).';return;}
    const review=reviewFor(group.id);review.self={correct:c,total:t,draftStamp:draftStamp(record.draft),at:Date.now()};review.answerOpen=true;
    record.done=true;answer.open=true;done.textContent='✓ Đã hoàn thành';score.textContent='Điểm tự chấm đã lưu: '+c+'/'+t+' ('+Math.round(c/t*100)+'%).';updateExerciseOption(group.id);rememberExerciseView(group.id);saveProgress(true);
  });
  draft.oninput=()=>{record.draft=draft.value;record.done=false;const r=progress.exerciseReviews[group.id];if(r)r.self=null;right.value='';total.value='';done.textContent='Đánh dấu hoàn thành';score.textContent='Đáp án đã thay đổi · hãy tự chấm lại.';updateExerciseOption(group.id);rememberExerciseView(group.id);saveProgress();};
  grading.append(gradeInputs,save,score);panel.append(grading);
  if(group.id==='8.3'){
    const examples=el('details','exercise-source');examples.append(el('summary','','Nghe và dịch các câu mẫu'));
    for(const item of RI_OPEN_PRACTICE_8_3){
      const card=el('div','sentence-card'),translated=el('div','translation-box',item.vi);translated.hidden=true;
      card.append(lookupLine('p','',item.en),action('🔊 Nghe câu','secondary small',()=>listenSentence(item.en)),action('Dịch tiếng Việt','secondary small',()=>{translated.hidden=!translated.hidden;}),translated);
      examples.append(card);
    }
    panel.append(examples);
  }
  const study=el('div','panel');study.append(el('h2','','Nghe và dịch câu'),el('p','exercise-help','Văn bản được trích từ trang bài tập, có thể thiếu chỗ trống hoặc thứ tự cột. Đối chiếu với hình gốc. Bạn cũng có thể nhập câu hoàn chỉnh muốn nghe hoặc dịch.'));
  const custom=el('textarea','translate-input');custom.rows=3;custom.placeholder='Nhập hoặc dán câu tiếng Anh...';custom.setAttribute('aria-label','Câu tiếng Anh cần nghe hoặc dịch');const result=el('div','translation-box');result.hidden=true;const actions=el('div','exercise-actions');actions.append(action('🔊 Nghe câu','secondary small',()=>listenSentence(custom.value)),action('Dịch câu','secondary small',()=>translateText(custom.value,result)));study.append(custom,actions,result);
  const sentences=el('div','sentence-list');group.lines.forEach(line=>{const parts=line.split(/(?<=[.!?])\s+(?=[A-Z‘“])/);parts.filter(s=>s.trim().length>2&&/[A-Za-z]/.test(s)).forEach(s=>sentences.append(sentenceCard(s)));});study.append(sentences);$('#exerciseBody').append(study);
}

// All 145 textbook units. Units 1–4 have manually normalized, graded items;
// other units keep the exact scanned page and raw key with self-check notes.
let exerciseUnit=1,exerciseGroupIndex=0,currentSource=null,sourceRequest=0;
let translatorPromise;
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
}
function openExercises(){selectExerciseUnit(exerciseUnit,exerciseGroupIndex);}
async function selectExerciseUnit(n,index=0){
  if(n<1||n>145)return;
  const token=++sourceRequest;exerciseUnit=n;exerciseGroupIndex=index;currentSource=null;
  $('#exerciseUnit').value=String(n);$('#exerciseGroup').replaceChildren();$('#exerciseBody').replaceChildren(el('p','panel empty','Đang tải bài tập...'));
  $('#exercisePrevUnit').disabled=n===1;$('#exerciseNextUnit').disabled=n===145;$('#exercisePrevGroup').disabled=true;$('#exerciseNextGroup').disabled=true;
  $('#exerciseMeta').textContent='Unit '+n+' — '+RI_COURSE[n-1].title;
  try{
    const data=await loadSource(n);if(token!==sourceRequest)return;
    currentSource=data;
    exerciseGroupIndex=Math.max(0,Math.min(index,data.groups.length-1));
    data.groups.forEach((g,i)=>$('#exerciseGroup').append(new Option('Bài '+g.id+(progress.exercises[g.id]?.done?' ✓':''),i)));
    renderExerciseGroup();
  }catch(e){if(token!==sourceRequest)return;const panel=el('div','panel');panel.append(el('p','',e.message),action('Thử lại','primary',()=>selectExerciseUnit(n,index)));$('#exerciseBody').replaceChildren(panel);}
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
  const panel=el('div','panel'),head=el('div','exercise-header');head.append(el('h2','','Bài '+group.id),el('span','tag',curated?'Tương tác':'Tự luyện'));panel.append(head,el('p','',curated?curated.title:group.title));
  const imageDetails=el('details','exercise-source');imageDetails.open=!curated||['1.1','4.2'].includes(group.id);imageDetails.append(el('summary','','Xem bài tập trong sách'));
  const img=el('img');img.src=group.image;img.alt='Bài '+group.id+' trong giáo trình, trang '+currentSource.page;img.loading='lazy';imageDetails.append(img);panel.append(imageDetails);
  $('#exerciseBody').replaceChildren(panel);
  if(curated)renderCuratedGroup(group,curated,record,panel);else renderSourceGroup(group,record,panel);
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
function curatedItem(item,index,group,curated,record,scoreNode){
  const card=el('article','exercise-question'),number=el('span','exercise-number','Câu '+(item.number||index+1));
  card.append(number,el('p','prompt',item.prompt));const fields=el('div','exercise-fields'),inputs=[];
  item.answers.forEach((accepted,part)=>{
    let input;
    if(curated.choices){input=el('select');input.append(new Option('Chọn câu phù hợp',''));Object.entries(curated.choices).forEach(([k,v])=>input.append(new Option(k+'. '+v,k)));}
    else{input=el('input');input.type='text';input.placeholder=item.answers.length>1?'Ô '+(part+1):'Nhập đáp án';input.autocomplete='off';input.autocapitalize='off';input.spellcheck=false;}
    input.setAttribute('aria-label','Đáp án câu '+(item.number||index+1)+', ô '+(part+1));input.value=record.answers[index]?.[part]||'';
    inputs.push(input);fields.append(input);
  });
  card.append(fields);
  const feedback=el('div','exercise-check');feedback.hidden=true;
  const translation=el('div','translation-box',item.vi);translation.hidden=true;
  const controls=el('div','exercise-actions');
  const translate=action('Dịch tiếng Việt','secondary small',()=>{translation.hidden=!translation.hidden;translate.textContent=translation.hidden?'Dịch tiếng Việt':'Ẩn bản dịch';});
  const check=()=>{const values=inputs.map(input=>input.value);record.answers[index]=values;const answered=values.some(v=>v.trim()),correct=values.every((v,i)=>matchesAnswer(v,item.answers[i]));feedback.hidden=false;feedback.className='exercise-check '+(correct?'correct':'incorrect');feedback.textContent=(correct?'✓ Chính xác!':answered?'Chưa khớp đáp án.':'Bạn chưa trả lời.')+'\nĐáp án: '+item.answers.map(displayAnswerOptions).join(' · ')+'\n'+item.completed;saveProgress();return correct;};
  inputs.forEach(input=>{input.oninput=()=>{record.answers[index]=inputs.map(i=>i.value);record.checked=false;record.done=false;feedback.hidden=true;scoreNode.textContent='';saveProgress();};});
  controls.append(action('🔊 Nghe câu hoàn chỉnh','secondary small',()=>listenSentence(item.completed)),translate,action('Kiểm tra câu','secondary small',check));card.append(controls,translation,feedback);
  return {card,check};
}
function renderCuratedGroup(group,curated,record,panel){
  panel.append(el('p','exercise-help','Có thể nhập dạng đầy đủ hoặc viết tắt chuẩn (ví dụ: is taking / ’s taking).'));
  const list=el('div','exercise-list');const score=el('p','exercise-result');const questions=curated.items.map((item,i)=>curatedItem(item,i,group,curated,record,score));
  questions.forEach(q=>list.append(q.card));panel.append(list);
  const bar=el('div','button-row result-actions');
  const checkAll=()=>{let correct=0;questions.forEach(q=>{if(q.check())correct++;});record.checked=true;record.done=true;saveProgress();score.textContent='Kết quả: '+correct+'/'+questions.length+' câu đúng ('+Math.round(correct/questions.length*100)+'%).';updateExerciseOption(group.id);};
  bar.append(action('Chấm cả bài','primary',checkAll),action('Làm lại bài','secondary',()=>{if(confirm('Xóa đáp án đã nhập ở bài này?')){record.answers=[];record.checked=false;record.done=false;saveProgress();renderExerciseGroup();}}));panel.append(bar,score);
  if(record.checked)checkAll();
}
function updateExerciseOption(id){const option=$('#exerciseGroup').options[exerciseGroupIndex];if(option)option.textContent='Bài '+id+(progress.exercises[id]?.done?' ✓':'');}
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
  const card=el('div','sentence-card'),result=el('div','translation-box');result.hidden=true;
  const row=el('div','exercise-actions');row.append(action('🔊 Nghe','secondary small',()=>listenSentence(text)),action('Dịch','secondary small',()=>translateText(text,result)));card.append(el('p','',text),row,result);return card;
}
function renderSourceGroup(group,record,panel){
  panel.append(el('p','exercise-help','Làm bài theo hình gốc. Nhập đáp án theo số câu; phần này tự đối chiếu với đáp án sách, chưa chấm tự động.'));
  const draft=el('textarea','exercise-draft');draft.placeholder='1. ...\n2. ...\n3. ...';draft.setAttribute('aria-label','Đáp án tự luyện');draft.value=record.draft;draft.oninput=()=>{record.draft=draft.value;record.done=false;saveProgress();};panel.append(draft);
  const row=el('div','button-row');const done=action(record.done?'✓ Đã hoàn thành':'Đánh dấu hoàn thành','primary',()=>{record.done=!record.done;saveProgress();done.textContent=record.done?'✓ Đã hoàn thành':'Đánh dấu hoàn thành';updateExerciseOption(group.id);});row.append(done);panel.append(row);
  const answer=el('details','exercise-source');answer.append(el('summary','','Xem đáp án trong sách'),el('pre','key-block',group.key||'Chưa trích xuất được đáp án của bài này.'));panel.append(answer);
  const study=el('div','panel');study.append(el('h2','','Nghe và dịch câu'),el('p','exercise-help','Văn bản được trích từ trang bài tập, có thể thiếu chỗ trống hoặc thứ tự cột. Đối chiếu với hình gốc. Bạn cũng có thể nhập câu hoàn chỉnh muốn nghe hoặc dịch.'));
  const custom=el('textarea','translate-input');custom.rows=3;custom.placeholder='Nhập hoặc dán câu tiếng Anh...';custom.setAttribute('aria-label','Câu tiếng Anh cần nghe hoặc dịch');const result=el('div','translation-box');result.hidden=true;const actions=el('div','exercise-actions');actions.append(action('🔊 Nghe câu','secondary small',()=>listenSentence(custom.value)),action('Dịch câu','secondary small',()=>translateText(custom.value,result)));study.append(custom,actions,result);
  const sentences=el('div','sentence-list');group.lines.forEach(line=>{const parts=line.split(/(?<=[.!?])\s+(?=[A-Z‘“])/);parts.filter(s=>s.trim().length>2&&/[A-Za-z]/.test(s)).forEach(s=>sentences.append(sentenceCard(s)));});study.append(sentences);$('#exerciseBody').append(study);
}

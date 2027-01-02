// Guest and account learning records are stored separately; accounts sync via Supabase.
const STORAGE_KEY = 'rilearn.progress.v1';
const intervals = [1,3,7,14,30];
const dayKey = (date = new Date()) => [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
const wordKey = w => VOCAB_BY_ID.get(w.id)?.storageKey || w.storageKey;
const wordMap = VOCAB_BY_STORAGE_KEY;
// Keep valid historical aliases even when vocabulary is retired or an older
// backup is imported; never silently delete learning records on an update.
function validWordKey(key){
  if(wordMap.has(key))return true;
  if(typeof key!=='string'||key.length>4000)return false;
  try{const a=JSON.parse(key);return Array.isArray(a)&&a.length===3&&/^unit(?:[1-9]|[1-9][0-9]|1[0-3][0-9]|14[0-5])$/.test(a[0])&&typeof a[1]==='string'&&typeof a[2]==='string';}catch{return false;}
}
function canonicalWordKey(key){return VOCAB_BY_ID.get(key)?.storageKey||key;}
function cleanReviews(raw){
  const out={};if(!raw||typeof raw!=='object'||Array.isArray(raw))return out;
  const int=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max;
  for(const [id,r] of Object.entries(raw)){
    if(!/^\d{1,3}\.\d{1,2}$/.test(id)||!r||typeof r!=='object')continue;
    const review={items:{},self:null,answerOpen:!!r.answerOpen};
    for(const [i,g] of Object.entries(r.items||{})){
      if(!/^(?:0|[1-9]\d?|1\d\d)$/.test(i)||!g||typeof g!=='object'||!Array.isArray(g.inputs)||g.inputs.length>10||typeof g.correct!=='boolean')continue;
      review.items[i]={inputs:g.inputs.map(v=>String(v).slice(0,1000)),correct:g.correct,solution:String(g.solution||'').slice(0,4000),completed:String(g.completed||'').slice(0,4000),at:int(g.at,8640000000000000)?g.at:0};
    }
    const g=r.self;
    if(g&&int(g.total,1000)&&g.total>0&&int(g.correct,g.total)&&typeof g.draftStamp==='string'&&g.draftStamp.length<=80)review.self={correct:g.correct,total:g.total,draftStamp:g.draftStamp,at:int(g.at,8640000000000000)?g.at:0};
    if(Object.keys(review.items).length||review.self||review.answerOpen)out[id]=review;
  }
  return out;
}
function draftStamp(value){const s=String(value||'');let a=2166136261,b=5381;for(let i=0;i<s.length;i++){a=Math.imul(a^s.charCodeAt(i),16777619);b=Math.imul(b,33)^s.charCodeAt(i);}return s.length+':'+(a>>>0).toString(16)+':'+(b>>>0).toString(16);}
function reviewFor(id){return progress.exerciseReviews[id]||(progress.exerciseReviews[id]={items:{},self:null,answerOpen:false});}
function validItemReview(review,inputs){return !!review&&JSON.stringify(review.inputs)===JSON.stringify(inputs.map(v=>String(v??'')));}
function activeSelfReview(id,record){const r=progress.exerciseReviews[id]?.self;return r&&r.draftStamp===draftStamp(record.draft)?r:null;}

const freshProgress = () => ({version:1,words:{},days:{},quizzes:[],exercises:{},grammar:{},exerciseReviews:{}});
let progress = freshProgress();
let storageIssue = '';
try {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw) progress = validateProgress(JSON.parse(raw));
} catch (e) { storageIssue = 'Không đọc được dữ liệu đã lưu. Tiến độ mới có thể chỉ tồn tại trong phiên này.'; }
function validateProgress(raw) {
  if (!raw || raw.version !== 1 || !raw.words || !raw.days || !Array.isArray(raw.quizzes)) throw Error('Bản sao không hợp lệ.');
  const out = freshProgress();
  const integer = (v,max=1000000) => Number.isInteger(v) && v >= 0 && v <= max ? v : 0;
  for (const [rawKey,rec] of Object.entries(raw.words)) {
    const key=canonicalWordKey(rawKey);
    if (!validWordKey(key) || !rec || typeof rec !== 'object') continue;
    out.words[key] = {attempts:integer(rec.attempts),correct:integer(rec.correct),wrong:integer(rec.wrong),level:integer(rec.level,5),due:Number.isFinite(rec.due)&&rec.due>=0&&rec.due<=8640000000000000?rec.due:0,last:Number.isFinite(rec.last)?rec.last:0};
  }
  for (const [date,keys] of Object.entries(raw.days)) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(date) && Array.isArray(keys)) out.days[date]=[...new Set(keys.map(canonicalWordKey).filter(validWordKey))];
  }
  out.quizzes = raw.quizzes.filter(q=>q && Number.isFinite(q.date) && q.date>0 && q.date<=8640000000000000 && Number.isInteger(q.total) && q.total>0 && q.total<=VOCAB_DATA.length && Number.isInteger(q.correct) && q.correct>=0 && q.correct<=q.total && Number.isInteger(q.timeout) && q.timeout>=0 && q.timeout<=q.total-q.correct).slice(0,200).map(q=>({date:q.date,total:q.total,correct:q.correct,timeout:q.timeout,mode:String(q.mode||'').slice(0,40)}));
  if(raw.exercises&&typeof raw.exercises==='object'){for(const [id,r] of Object.entries(raw.exercises)){if(!/^\d{1,3}\.\d{1,2}$/.test(id)||!r||typeof r!=='object')continue;out.exercises[id]={draft:typeof r.draft==='string'?r.draft.slice(0,50000):'',answers:Array.isArray(r.answers)?r.answers.slice(0,200).map(a=>Array.isArray(a)?a.slice(0,10).map(v=>String(v).slice(0,1000)):[]):[],checked:!!r.checked,done:!!r.done};}}
  if(raw.grammar&&typeof raw.grammar==='object'){for(const [id,r] of Object.entries(raw.grammar)){if(!/^\d{1,3}$/.test(id)||Number(id)<1||Number(id)>145||!r||typeof r!=='object')continue;out.grammar[id]={attempts:integer(r.attempts),done:!!r.done};}}
  out.exerciseReviews=cleanReviews(raw.exerciseReviews);
  return out;
}
function saveProgress(immediate=false) {
  if(typeof riAccount!=='undefined'&&riAccount){queueAccountSync(immediate);return;}
  try { localStorage.setItem(STORAGE_KEY,JSON.stringify(progress)); storageIssue=''; }
  catch(e) {storageIssue='Không lưu được trên trình duyệt. Hãy xuất bản sao để giữ tiến độ.';}
}
function getRecord(w) {return progress.words[wordKey(w)];}
function recordAttempt(w,correct) {
  const key=wordKey(w), r=progress.words[key] || {attempts:0,correct:0,wrong:0,level:0,due:0,last:0};
  r.attempts++; r.last=Date.now();
  if(correct){r.correct++;r.level=Math.min(5,r.level+1);const next=new Date();next.setDate(next.getDate()+intervals[r.level-1]);next.setHours(0,0,0,0);r.due=next.getTime();}
  else {r.wrong++;r.level=0;r.due=Date.now();}
  progress.words[key]=r;
  const date=dayKey(); const set=new Set(progress.days[date]||[]);set.add(key);progress.days[date]=[...set];
  saveProgress();
}
function dueWords() {return VOCAB_DATA.filter(w=>{const r=getRecord(w);return r&&r.due<=Date.now();}).sort((a,b)=>getRecord(a).due-getRecord(b).due);}
function weakWords() {return VOCAB_DATA.filter(w=>{const r=getRecord(w);return r&&r.level===0&&r.wrong>0;});}
function recordQuiz(q) {progress.quizzes.unshift(q);progress.quizzes=progress.quizzes.slice(0,200);saveProgress();}
function streak() {let d=new Date(),n=0;if(!(progress.days[dayKey(d)]||[]).length)d.setDate(d.getDate()-1);while((progress.days[dayKey(d)]||[]).length){n++;d.setDate(d.getDate()-1);}return n;}
function updateHome() {
  const today=(progress.days[dayKey()]||[]).length;
  $('#homeToday').textContent=today;$('#homeMeter').style.width=Math.min(100,today/20*100)+'%';
  $('#homeTodayText').textContent=today>=20?'Bạn đã hoàn thành mục tiêu hôm nay!':today?'Còn '+(20-today)+' từ để hoàn thành mục tiêu.':'Bắt đầu học để đạt mục tiêu hôm nay.';
  $('#homeDue').textContent=dueWords().length;
}
function renderReview(){
  const due=dueWords(),weak=weakWords();
  $('#reviewDue').textContent=due.length;$('#reviewWeak').textContent=weak.length;
  $('#reviewFlash').disabled=!due.length;$('#reviewQuiz').disabled=!due.length;$('#weakQuiz').disabled=!weak.length;
  $('#reviewList').replaceChildren();
  if(!due.length) {$('#reviewList').append(el('p','empty','Chưa có từ đến hạn. Học Flashcard hoặc làm bài kiểm tra để tạo lịch ôn.'));return;}
  due.forEach(w=>{const row=el('div','list-row');const details=el('div');details.append(el('strong','',w.en),el('p','',w.vi+' · '+w.deckName));row.append(details,action('🔊','secondary small',()=>speakText(w.en)));$('#reviewList').append(row);});
}
function renderProgress(){
  const practiced=VOCAB_DATA.filter(w=>getRecord(w)?.attempts>0);
  const mastered=practiced.filter(w=>getRecord(w).level>=2);
  const totals=progress.quizzes.reduce((s,q)=>({correct:s.correct+q.correct,total:s.total+q.total}),{correct:0,total:0});
  $('#statPracticed').textContent=practiced.length+'/'+VOCAB_DATA.length;$('#statMastered').textContent=mastered.length;
  $('#statAccuracy').textContent=totals.total?Math.round(totals.correct/totals.total*100)+'%':'—';$('#statStreak').textContent=streak()+' ngày';
  const days=Array.from({length:7},(_,i)=>{const d=new Date();d.setDate(d.getDate()-6+i);return {label:d.toLocaleDateString('vi-VN',{day:'2-digit',month:'2-digit'}),n:(progress.days[dayKey(d)]||[]).length};});
  const max=Math.max(20,...days.map(d=>d.n));$('#weekChart').replaceChildren();
  days.forEach(d=>{const c=el('div','day');const bar=el('div','day-bar');const fill=el('span');fill.style.height=(d.n/max*100)+'%';bar.append(fill);c.append(el('strong','',String(d.n)),bar,el('span','',d.label));$('#weekChart').append(c);});
  $('#unitProgress').replaceChildren();UNITS_LIST.forEach(u=>{const ws=VOCAB_DATA.filter(w=>w.unit===u.id),n=ws.filter(w=>getRecord(w)?.attempts>0).length;const row=el('div','unit-row');const head=el('div');head.append(el('span','',u.name),el('span','',n+'/'+ws.length));const meter=el('div','meter');const fill=el('span');fill.style.width=(ws.length?n/ws.length*100:0)+'%';meter.append(fill);row.append(head,meter);$('#unitProgress').append(row);});
  $('#quizHistory').replaceChildren();
  if (!progress.quizzes.length) $('#quizHistory').append(el('p','empty','Chưa có bài kiểm tra hoàn thành.'));
  progress.quizzes.slice(0,20).forEach(q=>{const row=el('div','list-row'),d=el('div');d.append(el('strong','',new Date(q.date).toLocaleString('vi-VN')),el('p','',q.mode+' · '+q.correct+'/'+q.total+' đúng · '+q.timeout+' hết giờ'));row.append(d,el('strong','',Math.round(q.correct/q.total*100)+'%'));$('#quizHistory').append(row);});
  const done=Object.values(progress.exercises).filter(r=>r.done).length;
  const total=RI_COURSE.reduce((n,u)=>n+u.count,0);
  $('#exerciseProgressSummary').textContent=done+'/'+total+' nhóm bài đã chấm hoặc đánh dấu hoàn thành.';$('#exerciseProgressMeter').style.width=Math.min(100,done/total*100)+'%';
  const history=$('#exerciseHistory');history.replaceChildren();
  const attempted=Object.entries(progress.exercises).filter(([id,rec])=>rec.done||rec.checked||rec.draft.trim()||rec.answers.some(a=>a.some(v=>v.trim()))||exerciseGradeSummary(id)?.checked);
  if(!attempted.length)history.append(el('p','muted','Chưa có bài đã lưu.'));
  else{
    history.append(el('h3','subheading','Bài tập đã làm'));
    const list=el('div','exercise-history-list');
    attempted.sort(([a],[b])=>Number(a.split('.')[0])-Number(b.split('.')[0])||Number(a.split('.')[1])-Number(b.split('.')[1])).forEach(([id,rec])=>{
      const result=exerciseGradeSummary(id),row=el('div','list-row'),info=el('div');
      let status=result?.checked?(result.self?'Tự chấm: ':'Điểm đã chấm: ')+result.correct+'/'+result.checked+(result.checked<result.total?' · '+result.checked+'/'+result.total+' câu đã chấm':''):rec.done?'Đã hoàn thành · chưa có điểm':'Đang làm';
      const manual=activeSelfReview(id,rec);if(manual&&result&&!result.self)status+=' · Tự chấm cũ: '+manual.correct+'/'+manual.total;
      info.append(el('strong','','Bài '+id),el('p','muted',status));row.append(info,action('Xem lại →','secondary small',()=>openExerciseById(id)));list.append(row);
    });history.append(list);
  }
  const grammarDone=Object.values(progress.grammar).filter(r=>r.done).length;
  $('#grammarProgressSummary').textContent=grammarDone+'/'+RI_COURSE.length+' Unit đã luyện đúng.';$('#grammarProgressMeter').style.width=grammarDone/RI_COURSE.length*100+'%';
  $('#storageNotice').textContent=storageIssue;
}
function initProgress(){
  $('#reviewFlash').onclick=()=>openFlash(dueWords());
  $('#reviewQuiz').onclick=()=>startQuiz(dueWords(),{mode:'mixed',seconds:5,source:'Ôn tập'});
  $('#weakQuiz').onclick=()=>startQuiz(weakWords(),{mode:'mixed',seconds:5,source:'Từ yếu'});
  $('#exportProgress').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(progress,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='rilearn-progress-'+dayKey()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);};
  $('#importProgress').onclick=()=>$('#importFile').click();
  $('#importFile').onchange=async e=>{const file=e.target.files[0];e.target.value='';if(!file)return;try{if(file.size>5e6)throw Error('Bản sao quá lớn.');const next=validateProgress(JSON.parse(await file.text()));if(!confirm('Thay thế tiến độ hiện tại bằng bản sao này?'))return;accountReplaceProgress(next);renderProgress();$('#storageNotice').textContent=storageIssue||'Đã nhập bản sao.';}catch(err){$('#storageNotice').textContent='Không nhập được bản sao: '+err.message;}};
  $('#resetProgress').onclick=()=>{if(confirm(riAccount?'Xóa toàn bộ tiến độ tài khoản và đồng bộ thay đổi này lên các thiết bị khác?':'Xóa toàn bộ tiến độ và lịch sử khách trên thiết bị này?')){accountReplaceProgress(freshProgress());renderProgress();}};
}

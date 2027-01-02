// Shared view helpers and SPA navigation. Scripts are loaded in dependency order.
const $ = selector => document.querySelector(selector);
function el(tag,cls='',text=''){const node=document.createElement(tag);if(cls)node.className=cls;if(text!=='')node.textContent=text;return node;}
function action(label,cls,callback){const b=el('button',cls,label);b.type='button';b.onclick=callback;return b;}
function shuffle(list){const result=[...list];for(let i=result.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[result[i],result[j]]=[result[j],result[i]];}return result;}
let activeScreen='home';
function showScreen(name){
  if(activeScreen==='quiz'&&name!=='quiz')clearQuizTimers();
  if('speechSynthesis' in window)speechSynthesis.cancel();
  activeScreen=name;
  document.querySelectorAll('.screen').forEach(s=>s.hidden=s.id!==name+'Screen');
  document.querySelectorAll('nav [data-go]').forEach(b=>{const match=b.dataset.go===name||(b.dataset.go==='quizSetup'&&['quiz','result'].includes(name));b.classList.toggle('active',match);if(match)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});
  window.scrollTo(0,0);
}
function navigate(name){
  if(name==='admin'&&!riAdmin){navigate('account');return;}
  if(activeScreen==='quiz'&&name!=='quiz'&&!quiz?.finished&&!confirm('Thoát bài kiểm tra? Các từ đã trả lời vẫn được lưu, nhưng bài chưa hoàn thành sẽ không vào lịch sử.'))return;
  if(name==='flash'){openFlash();return;}
  showScreen(name);
  if(name==='home')updateHome();
  if(name==='study')renderStudy();
  if(name==='grammar')renderGrammar();
  if(name==='quizSetup')renderQuizSetup();
  if(name==='stories')renderStory();
  if(name==='review')renderReview();
  if(name==='progress')renderProgress();
  if(name==='account')openAccount();
  if(name==='admin')loadAdmin();
  if(name==='exercises')openExercises();
}
document.querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click',()=>navigate(b.dataset.go)));
initStudy();initStories();initFlash();initQuiz();initProgress();initExercises();initGrammar();initAdmin();initAccount();
$('#libraryMeta').textContent=UNITS_LIST.length+' Unit · '+VOCAB_DATA.length+' mục từ vựng · '+UNITS_LIST.filter(u=>u.story).length+' truyện song ngữ';
showScreen('home');updateHome();
if('serviceWorker' in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js').catch(()=>{});

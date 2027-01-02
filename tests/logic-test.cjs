const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const root=require('path').resolve(__dirname,'..')+'/';
const html=fs.readFileSync(root+'index.html','utf8');
class Node {
 constructor(tag='div'){this.tag=tag;this.children=[];this.style={};this.dataset={};this.attrs={};this.className='';this.hidden=false;this.disabled=false;this.value='';this._text='';this.classList={add:(...n)=>this.className+=' '+n.join(' '),remove:()=>{},toggle:()=>{}}}
 set textContent(t){this._text=String(t);this.children=[]} get textContent(){return this._text+this.children.map(x=>x.textContent||'').join('')} get options(){return this.children.filter(c=>c.tag==='option')}
 append(...nodes){this.children.push(...nodes)} replaceChildren(...nodes){this.children=nodes;this._text=''}
 setAttribute(k,v){this.attrs[k]=v} removeAttribute(k){delete this.attrs[k]}
 addEventListener(k,v){this['on'+k]=v} matches(){return false}
 querySelectorAll(selector){return this.children.filter(c=>c.tag==='button')}
}
const ids={};for(const match of html.matchAll(/<([a-z]+)[^>]*?\bid="([^"]+)"[^>]*>/gi)){ids[match[2]]=new Node(match[1]);}
for(const [id,values] of Object.entries({quizDirections:['en-vi','vi-en','mixed'],quizCounts:['10','20','50','100','all'],quizTimes:['5','10','0']}))for(const value of values){const b=new Node('button');b.dataset.value=value;ids[id].append(b);}
ids.flashDirection.value='en-vi';
const storage=new Map(),document={querySelector:s=>ids[s.slice(1)],querySelectorAll:s=>s==='.screen'?Object.entries(ids).filter(([k])=>k.endsWith('Screen')).map(([,v])=>v):[],head:new Node('head'),createElement:t=>new Node(t),createTextNode:t=>({textContent:t}),addEventListener:()=>{}};
let perf=0;const context={console,document,localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},Option:function(t,v){const n=new Node('option');n.textContent=t;n.value=v;return n;},Date,performance:{now:()=>perf},navigator:{},location:{protocol:'http:'},setInterval:()=>1,clearInterval:()=>{},setTimeout:()=>2,clearTimeout:()=>{},confirm:()=>true};
context.window=context;context.scrollTo=()=>{};vm.createContext(context);
function run(s){return vm.runInContext(s,context);}
const scripts=[...html.matchAll(/<script defer src="([^"]+)"/g)].map(m=>m[1]);
for(const f of scripts)run(fs.readFileSync(root+f,'utf8'));
assert.equal(run('VOCAB_DATA.length'),7437);
assert.equal(run('wordMap.size'),7437);
assert.equal(run('VOCAB_BY_ID.size'),7437);
assert.equal(run('new Set(VOCAB_DATA.map(w=>w.id)).size'),7437);
const wireKeys=run('JSON.stringify(VOCAB_DATA.map(w=>wordKey(w)))');
assert.equal(require('crypto').createHash('sha256').update(wireKeys).digest('hex'),'bc248e30f8e2bf7088a5906d9d7b75e0263568f1f8f4dc8e7a22c28bc3150785');
assert.equal(run('wordKey({...VOCAB_DATA[0],en:"changed spelling",vi:"changed meaning"})===wordKey(VOCAB_DATA[0])'),true);
assert.equal(run('validateProgress({version:1,words:{[VOCAB_DATA[0].id]:{attempts:4}},days:{},quizzes:[]}).words[wordKey(VOCAB_DATA[0])].attempts'),4);
assert.equal(run('validateProgress({version:1,words:{[JSON.stringify(["unit1","retired","cũ"])]:{attempts:6}},days:{},quizzes:[]}).words[JSON.stringify(["unit1","retired","cũ"])].attempts'),6);
assert.match(ids.libraryMeta.textContent,/7437/);assert.equal(run('UNITS_LIST.length'),145);assert.equal(ids.exerciseUnit.options.length,145);
run('navigate("study")');assert.equal(ids.studyGrid.children.length,36);assert.equal(run('filteredStudyWords().length'),90);
run('studyUnit="unit2";renderStudy()');assert.equal(ids.studyGrid.children.length,36);assert.equal(run('filteredStudyWords().length'),115);
run('studyUnit="unit145";renderStudy()');assert.equal(ids.studyGrid.children.length,36);assert.equal(run('filteredStudyWords().length'),51);ids.studySearch.value='<script>' ;run('renderStudy()');assert.match(ids.studyGrid.textContent,/Không tìm/);ids.studySearch.value='';
assert.equal(ids.storiesScreen,undefined);assert.equal(run('typeof renderStory'),'undefined');
run('navigate("flash");');assert.equal(ids.flashKnown.disabled,true);run('flashFlipped=true;drawFlash();rateFlash(false)');assert.equal(run('dueWords().length'),1);run('flashFlipped=true;drawFlash();rateFlash(true)');assert.equal(run('progress.days[dayKey()].length'),2);
run('navigate("review");openFlash(dueWords());flashFlipped=true;drawFlash();rateFlash(true)');assert.equal(run('dueWords().length'),0);
run('quizSettings.count="10";quizSettings.seconds=0;quizSettings.mode="mixed";startQuiz()');
for(let i=0;i<10;i++){const labels=ids.quizOptions.children.map(x=>x.children[1].textContent.toLowerCase());assert.equal(new Set(labels).size,labels.length);run('answerQuiz('+String(i!==0)+',null,false);nextQuestion()');}
assert.equal(ids.resAccuracy.textContent,'90%');assert.equal(ids.resWrong.textContent,'1');assert.equal(run('progress.quizzes.length'),1);
run('startQuiz(quiz.wrong,{mode:"mixed",seconds:0,source:"Retry"});answerQuiz(true,null,false);nextQuestion()');assert.equal(ids.resAccuracy.textContent,'100%');assert.equal(run('progress.quizzes.length'),2);
run('startQuiz(VOCAB_DATA.slice(0,1),{mode:"en-vi",seconds:5,source:"Quiz"})');perf=5200;run('tick()');assert.match(ids.quizFeedback.textContent,/Hết giờ/);run('nextQuestion()');assert.equal(ids.resTimeout.textContent,'1');
run('navigate("progress")');assert.equal(ids.quizHistory.children.length,3);assert.equal(run('validateProgress(JSON.parse(localStorage.getItem(STORAGE_KEY))).quizzes.length'),3);
assert.throws(()=>run('validateProgress({})'));assert.equal(run('validateProgress({version:1,words:{"unknown":{}},days:{},quizzes:[]}).words.unknown'),undefined);
// Exercise content and persistence tests.
for(const file of fs.readdirSync(root+'data/exercise-packs'))run(fs.readFileSync(root+'data/exercise-packs/'+file,'utf8'));
assert.equal(run('exercisePackPath(1)'), 'data/exercise-packs/pack-001-005.js');
assert.equal(run('exercisePackPath(145)'), 'data/exercise-packs/pack-141-145.js');
assert.equal(run('Object.values(RI_SOURCE).flatMap(u=>u.groups).filter(g=>g.image.startsWith("data:image/webp;base64,")).length'),566);
assert.equal(run('Object.values(RI_SOURCE).reduce((n,u)=>n+u.groups.length,0)'),566);
assert.equal(run('Object.values(RI_CURATED).reduce((n,g)=>n+g.items.length,0)'),282);
assert.equal(run('matchesAnswer("I’m not listening",["I am not listening"])'),true);
assert.equal(run('matchesAnswer("doesn’t drink",["does not drink"])'),true);
assert.equal(run('matchesAnswer("do you go",["does he go"])'),false);
for(const [a,b] of [["  ’s taking  ","is taking"],["is taking","'s taking"],["he’s taking","he is taking"],["isn’t taking","is not taking"],["she's gone","she has gone"],["I'd like","I would like"],["can not go","can't go"],["'re walking","are walking"],["we’ve finished","we have finished"],["John's taking","John is taking"]]){
 assert.equal(run('matchesAnswer('+JSON.stringify(a)+','+JSON.stringify([b])+')'),true,a+' = '+b);
}
for(const [a,b] of [["was taking","is taking"],["has taking","'s taking"],["John's book","John is book"],["taken","taking"],["doesn't drink","don't drink"]]){
 assert.equal(run('matchesAnswer('+JSON.stringify(a)+','+JSON.stringify([b])+')'),false,a+' != '+b);
}
assert.match(run('displayAnswerOptions(["is taking"])'),/’s taking/);
assert.equal(run('Object.keys(RI_GRAMMAR).length'),145);
assert.equal(run('Object.values(RI_GRAMMAR).filter(l=>l.length===8&&l[4].includes("__")&&new Set(l.slice(5)).size===3).length'),145);
for(let n=1;n<=145;n++){run('grammarUnit='+n+';renderGrammar()');assert.equal(ids.grammarAnswers.children.length,3);assert.match(ids.grammarTitle.textContent,new RegExp('Unit '+n+' —'));}
run('grammarUnit=1;navigate("grammar");checkGrammar(RI_GRAMMAR[1][5],document.querySelector("#grammarAnswers").children[0])');
assert.match(ids.grammarFeedback.textContent,/Chính xác/);assert.equal(run('progress.grammar[1].done'),true);
assert.equal(run('validateProgress(JSON.parse(localStorage.getItem(STORAGE_KEY))).grammar[1].done'),true);
run('studyUnit="all";renderStudy()');assert.equal(run('filteredStudyWords().length'),7437);assert.equal(ids.studyGrid.children.length,36);
ids.studySearch.value='kien truc su';run('renderStudy()');assert.ok(run('filteredStudyWords().some(w=>w.en==="architect")'));
ids.studySearch.value='';ids.studyKind.value='extra';run('renderStudy()');assert.equal(run('filteredStudyWords().length'),6410);ids.studyKind.value='all';
run('studyUnit="unit145";studyPage=2;renderStudy()');assert.equal(ids.studyGrid.children.length,15);assert.equal(ids.studyNextPage.disabled,true);

run('currentSource=RI_SOURCE[1];exerciseUnit=1;exerciseGroupIndex=0;renderExerciseGroup()');
assert.match(ids.exerciseBody.textContent,/Bài 1.1/);
run('const rec=sourceRecord("1.1");rec.answers=[["is taking"]];rec.done=true;saveProgress()');
assert.equal(run('validateProgress(JSON.parse(localStorage.getItem(STORAGE_KEY))).exercises["1.1"].answers[0][0]'),'is taking');
// Per-question grading restores feedback and score without regrading.
function descendants(node,predicate){return [...(predicate(node)?[node]:[]),...node.children.flatMap(c=>c?.children?descendants(c,predicate):[])];}
function buttons(label){return descendants(ids.exerciseBody,n=>n.tag==='button'&&n.textContent===label);}
function exerciseInputs(){return descendants(ids.exerciseBody,n=>n.tag==='input'||n.tag==='select');}
run('activeScreen="exercises";currentSource=RI_SOURCE[1];exerciseUnit=1;exerciseGroupIndex=0;renderExerciseGroup()');
const firstInput=exerciseInputs()[0];firstInput.value="is taking";firstInput.oninput();buttons('Kiểm tra câu')[0].onclick();
assert.match(ids.exerciseBody.textContent,/1\/1 điểm/);
assert.match(ids.exerciseBody.textContent,/Đã chấm 1\/6 câu/);
assert.equal(run('progress.exerciseReviews["1.1"].items[0].correct'),true);
run('progress=validateProgress(JSON.parse(localStorage.getItem(STORAGE_KEY)));renderExerciseGroup()');
assert.equal(exerciseInputs()[0].value,'is taking');assert.match(ids.exerciseBody.textContent,/1\/1 điểm/);
buttons('Chấm cả bài')[0].onclick();assert.match(ids.exerciseBody.textContent,/Kết quả đã lưu: 1\/6/);
const savedReview=run('JSON.stringify(progress.exerciseReviews["1.1"])');
run('renderExerciseGroup()');assert.equal(run('JSON.stringify(progress.exerciseReviews["1.1"])'),savedReview);
assert.match(ids.exerciseBody.textContent,/Kết quả đã lưu: 1\/6/);
exerciseInputs()[0].value='wrong';exerciseInputs()[0].oninput();assert.equal(run('progress.exerciseReviews["1.1"].items[0]'),undefined);
assert.match(ids.exerciseBody.textContent,/Đã chấm 5\/6 câu/);
// A v2.1 saved completed exercise is reconstructed without modifying its answers.
run('progress.exercises["1.1"]={draft:"",answers:[["is taking"]],checked:true,done:true};delete progress.exerciseReviews["1.1"];renderExerciseGroup()');
assert.equal(run('progress.exerciseReviews["1.1"].items[0].correct'),true);assert.equal(run('progress.exercises["1.1"].answers[0][0]'),'is taking');
// All original group IDs stay stable. New groups correspond to existing
// textbook groups; their numbered questions, answers and translation are populated.
assert.equal(run('Object.keys(RI_CURATED).length'),39);
assert.equal(run('Object.values(RI_SOURCE).filter(u=>u.id<=10).flatMap(u=>u.groups).filter(g=>!RI_CURATED[g.id]).map(g=>g.id).join(",")'),'8.3');
assert.equal(run('Object.entries(RI_CURATED).filter(([id])=>Number(id.split(".")[0])>=5).every(([id,g])=>g.items.every((item,i)=>item.number&&item.vi&&item.completed&&!item.completed.includes("___")&&gradeItem(item,item.answers.map(a=>a[0])).correct&&item.answers.every(a=>a.every(v=>matchesAnswer(v,a)))))'),true);
assert.equal(run('speechText("LAURA and JaMES: SUE likes TV in the US and UK.")'),'Laura and James: Sue likes TV in the US and UK.');
assert.equal(run('speechText("I met Laura in the USA.")'),'I met Laura in the USA.');
let spoken;
context.SpeechSynthesisUtterance=function(text){this.text=text;};
context.speechSynthesis={cancel(){},getVoices(){return [{lang:'en-GB'},{lang:'en-US'}]},speak(utter){spoken=utter;}};
run('speakText("LAURA met JaMES.", "en-GB")');assert.equal(spoken.text,'Laura met James.');assert.equal(spoken.lang,'en-GB');assert.equal(spoken.voice.lang,'en-GB');
run('speakText("LAURA likes TV.", "en-US")');assert.equal(spoken.text,'Laura likes TV.');assert.equal(spoken.voice.lang,'en-US');
// A v2.2 source-only group already has stored answers, a manual score and
// completion. Opening, grading, and restarting new interactive questions must
// not rewrite or remove any of that self-learning data.
run('progress.exercises["5.1"]={draft:"2. had; 3. walked to work",answers:[],checked:false,done:true};reviewFor("5.1").self={correct:3,total:4,draftStamp:draftStamp(progress.exercises["5.1"].draft),at:123};reviewFor("5.1").answerOpen=true;saveProgress();currentSource=RI_SOURCE[5];exerciseUnit=5;exerciseGroupIndex=0;renderExerciseGroup()');
assert.match(ids.exerciseBody.textContent,/Bài tự luyện đã lưu trước khi nâng cấp/);
assert.match(ids.exerciseBody.textContent,/2. had; 3. walked to work/);
assert.match(ids.exerciseBody.textContent,/Điểm tự chấm đã lưu: 3\/4/);
assert.match(ids.exerciseBody.textContent,/Bài tương tác: chưa chấm điểm/);
assert.equal(run('exerciseGradeSummary("5.1").self'),true);
const manualBefore=run('JSON.stringify(progress.exerciseReviews["5.1"].self)');
exerciseInputs()[0].value='had';exerciseInputs()[0].oninput();buttons('Kiểm tra câu')[0].onclick();
assert.match(ids.exerciseBody.textContent,/Đã chấm 1\/11 câu/);
assert.equal(run('progress.exercises["5.1"].done'),true);
assert.equal(run('JSON.stringify(progress.exerciseReviews["5.1"].self)'),manualBefore);
run('navigate("progress")');assert.match(ids.exerciseHistory.textContent,/Tự chấm cũ: 3\/4/);
run('currentSource=RI_SOURCE[5];exerciseUnit=5;exerciseGroupIndex=0;renderExerciseGroup()');
buttons('Làm lại bài')[0].onclick();
assert.equal(run('JSON.stringify(progress.exerciseReviews["5.1"].self)'),manualBefore);
assert.equal(run('progress.exercises["5.1"].draft'),'2. had; 3. walked to work');
assert.equal(run('progress.exercises["5.1"].done'),true);
assert.equal(run('exerciseGradeSummary("5.1").self'),true);
// 8.3 is personal free writing. Preserve self-check + saved score rather than
// incorrectly marking valid personal sentences as wrong.
run('currentSource=RI_SOURCE[8];exerciseUnit=8;exerciseGroupIndex=2;renderExerciseGroup()');
assert.match(ids.exerciseBody.textContent,/Viết bốn câu đúng về bản thân/);
assert.match(ids.exerciseBody.textContent,/Nghe và dịch các câu mẫu/);
const sourceDraft=descendants(ids.exerciseBody,n=>n.className==='exercise-draft')[0];
sourceDraft.value='1. example';sourceDraft.oninput();
const numbers=descendants(ids.exerciseBody,n=>n.tag==='input'&&n.type==='number');
numbers[0].value='3';numbers[1].value='4';buttons('Lưu điểm tự chấm')[0].onclick();
assert.match(ids.exerciseBody.textContent,/Điểm tự chấm đã lưu: 3\/4/);
run('progress=validateProgress(JSON.parse(localStorage.getItem(STORAGE_KEY)));renderExerciseGroup()');
assert.equal(descendants(ids.exerciseBody,n=>n.className==='exercise-draft')[0].value,'1. example');
assert.match(ids.exerciseBody.textContent,/Điểm tự chấm đã lưu: 3\/4/);
assert.equal(descendants(ids.exerciseBody,n=>n.tag==='details'&&n.children[0]?.textContent==='Xem đáp án trong sách')[0].open,true);
run('navigate("progress")');assert.match(ids.exerciseHistory.textContent,/Bài 1.1/);assert.match(ids.exerciseHistory.textContent,/Tự chấm: 3\/4/);
console.log('PASS: immutable IDs and historical key digest, partial/full score restoration, legacy completed answer reconstruction, manual score/answer restore, review history.');
run('currentSource=RI_SOURCE[145];exerciseUnit=145;exerciseGroupIndex=3;renderExerciseGroup()');
assert.match(ids.exerciseBody.textContent,/Bài 145.4/);
assert.match(ids.exerciseBody.textContent,/Nghe và dịch câu/);
assert.equal(ids.exerciseNextGroup.disabled,true);
console.log('PASS: 145 units, 566 source exercise groups, 282 interactive graded items, answer normalization, persisted exercise answers, first/last exercise screens.');
console.log('PASS: initialization, 7437 unique word records; 145 grammar lessons and expansion filters, unit search, flashcards, review, random choice uniqueness, scoring, retries, timeout, history, LocalStorage serialization, invalid import validation.');

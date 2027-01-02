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
ids.flashDirection.value='en-vi';ids.storyMode.value='bi';ids.storyAccent.value='en-GB';
const storage=new Map(),document={querySelector:s=>ids[s.slice(1)],querySelectorAll:s=>s==='.screen'?Object.entries(ids).filter(([k])=>k.endsWith('Screen')).map(([,v])=>v):[],createElement:t=>new Node(t),createTextNode:t=>({textContent:t}),addEventListener:()=>{}};
let perf=0;const context={console,document,localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},Option:function(t,v){const n=new Node('option');n.textContent=t;n.value=v;return n;},Date,performance:{now:()=>perf},navigator:{},location:{protocol:'http:'},setInterval:()=>1,clearInterval:()=>{},setTimeout:()=>2,clearTimeout:()=>{},confirm:()=>true};
context.window=context;context.scrollTo=()=>{};vm.createContext(context);
function run(s){return vm.runInContext(s,context);}
const scripts=[...html.matchAll(/<script defer src="([^"]+)"/g)].map(m=>m[1]);
for(const f of scripts)run(fs.readFileSync(root+f,'utf8'));
assert.equal(run('VOCAB_DATA.length'),1027);
assert.equal(run('wordMap.size'),1027);
assert.match(ids.libraryMeta.textContent,/1027/);assert.equal(run('UNITS_LIST.length'),145);assert.equal(ids.exerciseUnit.options.length,145);
run('navigate("study")');assert.equal(ids.studyGrid.children.length,45);
run('studyUnit="unit2";renderStudy()');assert.equal(ids.studyGrid.children.length,70);
run('studyUnit="unit145";renderStudy()');assert.equal(ids.studyGrid.children.length,6);ids.studySearch.value='<script>' ;run('renderStudy()');assert.match(ids.studyGrid.textContent,/Không tìm/);ids.studySearch.value='';
run('navigate("stories")');assert.ok(ids.storyContent.children.length>2);
assert.ok(run('document.querySelector("#storyContent").children.some(a=>a.children.some(b=>b.children?.some(c=>c.className==="highlight")))'));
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
assert.equal(run('Object.values(RI_CURATED).reduce((n,g)=>n+g.items.length,0)'),141);
assert.equal(run('matchesAnswer("I’m not listening",["I am not listening"])'),true);
assert.equal(run('matchesAnswer("doesn’t drink",["does not drink"])'),true);
assert.equal(run('matchesAnswer("do you go",["does he go"])'),false);
run('currentSource=RI_SOURCE[1];exerciseUnit=1;exerciseGroupIndex=0;renderExerciseGroup()');
assert.match(ids.exerciseBody.textContent,/Bài 1.1/);
run('const rec=sourceRecord("1.1");rec.answers=[["is taking"]];rec.done=true;saveProgress()');
assert.equal(run('validateProgress(JSON.parse(localStorage.getItem(STORAGE_KEY))).exercises["1.1"].answers[0][0]'),'is taking');
run('currentSource=RI_SOURCE[145];exerciseUnit=145;exerciseGroupIndex=3;renderExerciseGroup()');
assert.match(ids.exerciseBody.textContent,/Bài 145.4/);
assert.match(ids.exerciseBody.textContent,/Nghe và dịch câu/);
assert.equal(ids.exerciseNextGroup.disabled,true);
console.log('PASS: 145 units, 566 source exercise groups, 141 interactive graded items, answer normalization, persisted exercise answers, first/last exercise screens.');
console.log('PASS: initialization, 1027 unique words, unit search, story highlight, flashcards, review, random choice uniqueness, scoring, retries, timeout, history, LocalStorage serialization, invalid import validation.');

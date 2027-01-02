const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const root=require('path').resolve(__dirname,'..')+'/';
const html=fs.readFileSync(root+'index.html','utf8');
class Node {
 constructor(tag='div'){this.tag=tag;this.children=[];this.style={};this.dataset={};this.attrs={};this.className='';this.hidden=false;this.disabled=false;this.value='';this._text='';this.classList={add:(...n)=>this.className+=' '+n.join(' '),remove:()=>{},toggle:()=>{}}}
 set textContent(t){this._text=String(t);this.children=[]} get textContent(){return this._text+this.children.map(x=>x.textContent||'').join('')}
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
assert.equal(run('VOCAB_DATA.length'),115);
assert.equal(run('wordMap.size'),115);
assert.match(ids.libraryMeta.textContent,/115/);
run('navigate("study")');assert.equal(ids.studyGrid.children.length,45);
run('studyUnit="unit2";renderStudy()');assert.equal(ids.studyGrid.children.length,70);
ids.studySearch.value='<script>';run('renderStudy()');assert.match(ids.studyGrid.textContent,/Không tìm/);ids.studySearch.value='';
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
console.log('PASS: initialization, 115 unique words, unit search, story highlight, flashcards, review, random choice uniqueness, scoring, retries, timeout, history, LocalStorage serialization, invalid import validation.');

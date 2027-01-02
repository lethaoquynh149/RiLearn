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
let perf=0;const context={console,document,localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},Option:function(t,v){const n=new Node('option');n.textContent=t;n.value=v;return n;},Date,performance:{now:()=>perf},navigator:{},location:{protocol:'http:',origin:'https://rilearn.example.test',pathname:'/'},setInterval:()=>1,clearInterval:()=>{},setTimeout:()=>2,clearTimeout:()=>{},confirm:()=>true};
context.window=context;context.scrollTo=()=>{};vm.createContext(context);
function run(s){return vm.runInContext(s,context);}
const scripts=[...html.matchAll(/<script defer src="([^"]+)"/g)].map(m=>m[1]);
for(const f of scripts)run(fs.readFileSync(root+f,'utf8'));

(async()=>{
 const userA={id:'a',email:'a@example.test'},userB={id:'b',email:'b@example.test'};
 context.userA=userA;context.userB=userB;
 // Fake Data API with CAS and simulated RLS. Real SQL policy tests are separate.
 const rows=new Map();
 let activeId='a',fail=false,forceConflict=false,blocker=null;
 context.mockClient={from(table){assert.equal(table,'rilearn_progress');let operation='select',payload={},filters={};
   const q={select(){return q;},insert(v){operation='insert';payload=v;return q;},update(v){operation='update';payload=v;return q;},eq(k,v){filters[k]=v;return q;},
   async maybeSingle(){return finish();},async single(){return finish();}};
   async function finish(){
    if(blocker){const wait=blocker;blocker=null;await wait;}
    if(fail)return {data:null,error:{message:'offline'}};
    const id=operation==='insert'?payload.user_id:filters.user_id;
    if(id!==activeId)return {data:null,error:{code:'42501'}};
    const row=rows.get(id);
    if(operation==='select')return {data:row?JSON.parse(JSON.stringify(row)):null,error:null};
    if(operation==='insert'){if(row)return {error:{code:'23505'}};rows.set(id,JSON.parse(JSON.stringify(payload)));return {data:{revision:1},error:null};}
    if(forceConflict){forceConflict=false;rows.set(id,{...row,revision:row.revision+1,state:{...row.state,grammar:{...row.state.grammar,'8':{attempts:1,done:true}}}});return {data:null,error:null};}
    if(!row||row.revision!==filters.revision)return {data:null,error:null};
    rows.set(id,{...row,user_id:id,...JSON.parse(JSON.stringify(payload))});return {data:{revision:payload.revision},error:null};
   }
   return q;
 }};
 run('riClient=mockClient;riReady=true;navigate("account");recordAttempt(VOCAB_DATA[0],true)');
 assert.equal(run('readGuestProgress().words[wordKey(VOCAB_DATA[0])].attempts'),1);
 run('setAccountUser(userA)');await new Promise(r=>setImmediate(r));
 assert.equal(run('hasStudyData(progress)'),false,'guest is not silently imported');
 assert.equal(run('guestNotImported()'),true);
 run('importGuestToAccount()');assert.equal(run('progress.words[wordKey(VOCAB_DATA[0])].attempts'),1);
 assert.equal(await run('syncAccount()'),true);
 assert.equal(rows.get('a').state.words[run('wordKey(VOCAB_DATA[0])')].attempts,1);
 assert.equal(run('guestNotImported()'),false);
 // A second device changed grammar; local changes must not overwrite it.
 const row=rows.get('a');row.state.grammar['7']={attempts:1,done:true};row.revision++;
 run('progress.grammar["1"]={attempts:1,done:true};saveProgress()');forceConflict=true;
 assert.equal(await run('syncAccount()'),true);
 assert.equal(rows.get('a').state.grammar['1'].done,true);assert.equal(rows.get('a').state.grammar['7'].done,true);assert.equal(rows.get('a').state.grammar['8'].done,true);
 // A second already-open device must pull automatically without navigation.
 const remoteRow=rows.get('a');remoteRow.state.grammar['10']={attempts:1,done:true};remoteRow.revision++;
 await run('pollAccountRevision()');assert.equal(run('progress.grammar["10"].done'),true);
 // A reset from another device must not resurrect old quiz history.
 run('const quizBase=freshProgress();quizBase.quizzes=[{date:1,total:1,correct:1,timeout:0,mode:"Test"}];const quizReset=mergeStudyProgress(quizBase,quizBase,freshProgress());');
 assert.equal(run('quizReset.state.quizzes.length'),0);
 // No network: preserve changes locally, retry without duplicate attempt.
 fail=true;run('recordAttempt(VOCAB_DATA[1],false)');assert.equal(await run('syncAccount()'),false);
 assert.equal(run('readAccountCache("a").progress.words[wordKey(VOCAB_DATA[1])].wrong'),1);
 fail=false;assert.equal(await run('syncAccount()'),true);
 // Record exercise input object survives merge (input handlers keep reference).
 run('const activeRec={draft:"test",answers:[],checked:false,done:false};progress.exercises["1.1"]=activeRec;saveProgress()');await run('syncAccount()');
 assert.equal(run('progress.exercises["1.1"]===activeRec'),true);
 // Changes made while sync request runs must remain.
 let release;blocker=new Promise(r=>release=r);const inflight=run('syncAccount()');
 run('progress.grammar["9"]={attempts:1,done:true};saveProgress()');release();await inflight;await run('syncAccount()');assert.equal(rows.get('a').state.grammar['9'].done,true);
 // A completed answer and review are sent in different columns in one CAS.
 run('progress.exercises["1.1"]={draft:"",answers:[["is taking"]],checked:true,done:true};reviewFor("1.1").items[0]={inputs:["is taking"],correct:true,solution:"is taking",completed:"Example",at:1};saveProgress()');
 await run('syncAccount()');
 assert.equal(rows.get('a').state.exercises['1.1'].answers[0][0],'is taking');
 assert.equal(rows.get('a').state.exerciseReviews,undefined);
 assert.equal(rows.get('a').exercise_reviews['1.1'].items[0].correct,true);
 // Old v2.1 writer changes state without touching the new review column.
 rows.get('a').state.grammar['11']={attempts:1,done:true};rows.get('a').revision++;
 await run('pollAccountRevision()');
 assert.equal(run('progress.exerciseReviews["1.1"].items[0].solution'),'is taking');
 assert.equal(run('progress.grammar["11"].done'),true);
 // Revise question on remote device and retain score metadata; display validates against actual answers.
 const oldReviewed=rows.get('a');oldReviewed.state.exercises['1.1'].answers[0][0]='changed';oldReviewed.state.exercises['1.1'].checked=false;oldReviewed.revision++;
 await run('pollAccountRevision()');assert.equal(run('validItemReview(progress.exerciseReviews["1.1"].items[0],progress.exercises["1.1"].answers[0])'),false);
 // Timer-only upload and automatic retry; no manual sync button.
 const timers=new Map();let timerId=100;context.setTimeout=(f,ms)=>{timers.set(++timerId,{f,ms});return timerId;};context.clearTimeout=id=>timers.delete(id);
 const tickSync=async()=>{const id=run('riSyncTimer'),t=timers.get(id);assert.ok(t,'scheduled sync');timers.delete(id);t.f();await new Promise(r=>setImmediate(r));};
 run('recordAttempt(VOCAB_DATA[2],true)');await tickSync();
 assert.equal(rows.get('a').state.words[run('wordKey(VOCAB_DATA[2])')].correct,1);
 fail=true;run('recordAttempt(VOCAB_DATA[3],false)');await tickSync();assert.match(ids.accountSyncStatus.textContent,/tự thử lại/);
 fail=false;await tickSync();assert.equal(rows.get('a').state.words[run('wordKey(VOCAB_DATA[3])')].wrong,1);
 assert.equal(ids.accountSyncNow,undefined);
 context.setTimeout=()=>2;context.clearTimeout=()=>{};
 console.log('PASS: review column round-trip, old-client compatibility, stale grade invalidation and automatic timer/retry sync.');
 // Separate accounts and guest restoration.
 activeId='b';run('setAccountUser(userB)');await new Promise(r=>setImmediate(r));assert.equal(run('hasStudyData(progress)'),false);
 run('progress.grammar["2"]={attempts:1,done:true};saveProgress()');await run('syncAccount()');assert.equal(rows.get('b').state.grammar['2'].done,true);assert.equal(rows.get('a').state.grammar['2'],undefined);
 run('setAccountUser(null)');assert.equal(run('progress.words[wordKey(VOCAB_DATA[0])].attempts'),1);assert.equal(run('progress.grammar["2"]'),undefined);
 activeId='a';run('setAccountUser(userA)');await new Promise(r=>setImmediate(r));assert.equal(run('progress.grammar["1"].done'),true);
 run('accountReplaceProgress(freshProgress())');await run('syncAccount()');assert.deepEqual(rows.get('a').state.grammar,{});assert.equal(rows.get('b').state.grammar['2'].done,true);
 assert.equal(run('readGuestProgress().words[wordKey(VOCAB_DATA[0])].attempts'),1);
 // Google stays visible based on the verified project configuration and uses PKCE's canonical redirect.
 context.mockClient.auth={signInWithOAuth:async args=>{context.oauthArgs=args;return {data:{},error:null};}};
 run('setAccountUser(null);renderAccount()');
 assert.equal(ids.googleLogin.hidden,false);
 assert.equal(ids.googleLogin.disabled,false);
 await ids.googleLogin.onclick();
 assert.equal(context.oauthArgs.provider,'google');
 assert.equal(context.oauthArgs.options.redirectTo,'https://rilearn.example.test/');
 context.mockClient.auth.signInWithOAuth=async()=>{throw Error('network unavailable');};
 await ids.googleLogin.onclick();
 assert.match(ids.accountNotice.textContent,/Google chưa đăng nhập được/);
 assert.equal(ids.googleLogin.disabled,false);
 run('setAccountUser(userA)');await new Promise(r=>setImmediate(r));
 console.log('PASS: Google button visibility, OAuth redirect and retry after error.');
 // Admin access is controlled by RPC, never inferred from email or profile metadata.
 const adminReport={id:'b',email:'b@example.test',name:'Test learner',stats:{words:1,mastered:0,grammar:1,exercises:0,quiz_total:4,quiz_correct:3},units:[{unit:1,words:1,mastered:0,grammar:true,exercises:0}],quizzes:[]};
 context.mockClient.rpc=async (name,args)=>{
   if(name==='rilearn_admin_status')return {data:activeId==='a',error:null};
   if(activeId!=='a')return {error:{code:'42501'}};
   if(name==='rilearn_admin_list')return {data:{total:1,rows:[adminReport]},error:null};
   if(name==='rilearn_admin_detail')return {data:adminReport,error:null};
   throw Error('Unknown RPC');
 };
 await run('checkAdmin()');assert.equal(ids.adminNav.hidden,false);
 run('navigate("admin")');await new Promise(r=>setImmediate(r));
 assert.match(ids.adminRows.textContent,/Test learner/);
 await run('loadAdminDetail("b")');assert.match(ids.adminDetail.textContent,/Unit 1/);
 activeId='b';run('setAccountUser(userB)');await new Promise(r=>setImmediate(r));
 assert.equal(ids.adminNav.hidden,true);assert.equal(ids.adminDetail.textContent,'');assert.equal(ids.adminRows.textContent,'');
 run('navigate("admin")');assert.equal(run('activeScreen'),'account');
 console.log('PASS: admin navigation, roster, unit detail, and clearing student data on account switch.');
 console.log('PASS: guest import, account separation, revision conflict/retry, offline persistence, concurrent edits, reset, exercise object reference.');
})().catch(e=>{console.error(e);process.exitCode=1;});

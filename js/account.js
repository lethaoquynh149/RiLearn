// Account and local-first synchronization. Public Supabase SDK, no service key.
const riGoogleEnabled=RI_SUPABASE.google===true;
// Capture OAuth returns before the SDK removes the authorization code from the URL.
const riOAuthReturn=/[?&](?:code|error|error_code|error_description)=/.test(location.search||'')||/[#&](?:error|error_code|error_description)=/.test(location.hash||'');
let riClient=null,riAccount=null,riBase=freshProgress(),riRevision=0,riReplace=false;
let riSyncTimer=null,riPollTimer=null,riPolling=false,riBusy=false,riAgain=false,riEpoch=0,riMode='signin',riReady=false,riRecovery=false;
let riRetryMs=1500,riPendingSince=0;
let riSyncMessage='Chế độ khách · lưu trên thiết bị này.',riConflictMessage='',riAuthBusy=false;
const RI_ACCOUNT_PREFIX='rilearn.account.v2.';
const RI_SDK_URL='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.121.0';
const accountCacheKey=id=>RI_ACCOUNT_PREFIX+id;
function readGuestProgress(){try{return validateProgress(JSON.parse(localStorage.getItem(STORAGE_KEY)||JSON.stringify(freshProgress())));}catch{return freshProgress();}}
function readAccountCache(id){
  try{const parsed=JSON.parse(localStorage.getItem(accountCacheKey(id))||'null');if(parsed)return {progress:validateProgress(parsed.progress),base:validateProgress(parsed.base),revision:Number.isInteger(parsed.revision)&&parsed.revision>=0?parsed.revision:0,replace:!!parsed.replace};}catch{}
  return {progress:freshProgress(),base:freshProgress(),revision:0,replace:false};
}
function persistAccount(){
  if(!riAccount)return;
  try{localStorage.setItem(accountCacheKey(riAccount.id),JSON.stringify({progress,base:riBase,revision:riRevision,replace:riReplace}));storageIssue='';}
  catch{storageIssue='Bộ nhớ thiết bị đầy; hãy đồng bộ hoặc xuất bản sao trước khi đóng trang.';}
}
function setSyncMessage(msg){
  riSyncMessage=msg;
  const status=$('#accountSyncStatus');if(status)status.textContent=msg+(riConflictMessage?' '+riConflictMessage:'');
  const home=$('#homeAccountStatus');if(home)home.textContent=msg;
}
function queueAccountSync(immediate=false){
  if(!riAccount)return;
  persistAccount();setSyncMessage(storageIssue?'Đang chờ đồng bộ · bộ nhớ thiết bị không lưu được.':'Tiến độ đã lưu trên thiết bị · chờ đồng bộ.');
  if(!riPendingSince)riPendingSince=Date.now();
  clearTimeout(riSyncTimer);
  if(immediate||Date.now()-riPendingSince>=5000){riPendingSince=0;void syncAccount();}
  else riSyncTimer=setTimeout(()=>{riPendingSince=0;void syncAccount();},700);
}
function saveConflictBackup(conflicts){
  if(!conflicts.length||!riAccount)return;
  try{
    const key=accountCacheKey(riAccount.id)+'.conflicts',prior=JSON.parse(localStorage.getItem(key)||'[]');
    localStorage.setItem(key,JSON.stringify([...prior,...conflicts.map(c=>({...c,date:Date.now()}))].slice(-100)));
    riConflictMessage='Có câu trả lời chỉnh cùng lúc; đã lưu bản sao xung đột trên thiết bị.';
  }catch{riConflictMessage='Có câu trả lời chỉnh cùng lúc; ưu tiên câu trên thiết bị này.';}
}
// Preserve exercise record object references while an exercise screen is open.
function applyAccountState(next){
  for(const field of ['words','days','exercises','grammar','exerciseReviews']){
    const prior=progress[field];
    for(const key of Object.keys(prior))if(!Object.prototype.hasOwnProperty.call(next[field],key))delete prior[key];
    for(const [key,value] of Object.entries(next[field])){
      if(field!=='days'&&prior[key]&&typeof prior[key]==='object')Object.assign(prior[key],value);
      else prior[key]=value;
    }
  }
  progress.quizzes=next.quizzes;
}
function refreshAccountView(){
  if(activeScreen==='home')updateHome();
  if(activeScreen==='progress')renderProgress();
  if(activeScreen==='account')renderAccount();
  if(activeScreen==='exercises'&&typeof refreshExerciseAfterSync==='function')refreshExerciseAfterSync();
  // Quiz inputs stay intact; do not replace the active quiz DOM.
}
// A small revision-only request every 30 seconds while visible. Other
// devices automatically pull a changed snapshot; no repeated large downloads.
async function pollAccountRevision(){
  if(!riClient||!riAccount||riBusy||riPolling||document.visibilityState==='hidden')return;
  if(typeof navigator.onLine==='boolean'&&!navigator.onLine)return;
  if(riReplace||!equalState(progress,riBase)){await syncAccount();return;}
  const owner=riAccount.id,epoch=riEpoch;riPolling=true;
  try{
    const result=await riClient.from('rilearn_progress').select('revision').eq('user_id',owner).maybeSingle();
    if(riEpoch!==epoch||riAccount?.id!==owner)return;
    if(result.error)throw result.error;
    if(Number(result.data?.revision||0)!==riRevision)await syncAccount();
  }catch{if(riEpoch===epoch)setSyncMessage('Chưa kiểm tra được đồng bộ · sẽ tự thử lại.');}
  finally{riPolling=false;}
}
function setAccountUser(user){
  if(riAccount?.id===user?.id){riAccount=user;if(activeScreen==='account')renderAccount();return;}
  clearTimeout(riSyncTimer);clearInterval(riPollTimer);riEpoch++;riAgain=false;riRetryMs=1500;riPendingSince=0;riConflictMessage='';
  if(riAccount)persistAccount();
  riAccount=user||null;clearAdmin();
  if(!user){progress=readGuestProgress();riBase=freshProgress();riRevision=0;riReplace=false;setSyncMessage('Chế độ khách · lưu trên thiết bị này.');}
  else{
    const cached=readAccountCache(user.id);progress=cached.progress;riBase=cached.base;riRevision=cached.revision;riReplace=cached.replace;
    setSyncMessage('Đang tải tiến độ tài khoản…');
    // Import guest progress only by explicit user action. Prevent mixing users
    // on a shared tablet or computer.
    syncAccount();checkAdmin();
    riPollTimer=setInterval(pollAccountRevision,30000);
  }
  if(activeScreen==='quiz'||activeScreen==='flash'||activeScreen==='exercises')showScreen('home');
  refreshAccountView();renderAccount();
}
async function syncAccount(){
  if(!riClient||!riAccount)return false;
  if(riBusy){riAgain=true;return false;}
  const owner=riAccount.id,epoch=riEpoch;
  riBusy=true;riAgain=false;riPendingSince=0;clearTimeout(riSyncTimer);
  const current=()=>riEpoch===epoch&&riAccount?.id===owner;
  try{
    setSyncMessage('Đang đồng bộ…');
    for(let retry=0;retry<4;retry++){
      const fetched=await riClient.from('rilearn_progress').select('state,revision,exercise_reviews').eq('user_id',owner).maybeSingle();
      if(!current())return false;
      if(fetched.error)throw fetched.error;
      const cloud=fetched.data?validateProgress({...fetched.data.state,exerciseReviews:fetched.data.exercise_reviews||{}}):freshProgress();
      const rev=fetched.data?Number(fetched.data.revision):0;
      if(!Number.isSafeInteger(rev)||rev<0)throw Error('Phiên bản đồng bộ không hợp lệ.');
      const before=copyState(progress),base=copyState(riBase),wasReplace=riReplace;
      const merged=wasReplace?{state:before,conflicts:[]}:mergeStudyProgress(base,before,cloud);
      const candidate=merged.state;
      const {exerciseReviews,...wireState}=candidate;
      let nextRev=rev;
      if(!equalState(candidate,cloud)){
        const result=rev===0
          ?await riClient.from('rilearn_progress').insert({user_id:owner,state:wireState,exercise_reviews:exerciseReviews,revision:1}).select('revision').single()
          :await riClient.from('rilearn_progress').update({state:wireState,exercise_reviews:exerciseReviews,revision:rev+1,updated_at:new Date().toISOString()}).eq('user_id',owner).eq('revision',rev).select('revision').maybeSingle();
        if(!current())return false;
        if(result.error){if(result.error.code==='23505')continue;throw result.error;}
        if(!result.data)continue; // another device wrote first; refetch and merge
        nextRev=Number(result.data.revision);
      }
      if(!current())return false;
      // User may have continued studying during the request. Preserve their
      // newer changes and schedule another update rather than discarding them.
      const latest=copyState(progress),after=riReplace&&!wasReplace?{state:latest,conflicts:[]}:mergeStudyProgress(before,latest,candidate);
      if(wasReplace&&riReplace)riReplace=false;
      applyAccountState(after.state);riBase=copyState(candidate);riRevision=nextRev;
      saveConflictBackup([...merged.conflicts,...after.conflicts]);persistAccount();
      riRetryMs=1500;setSyncMessage('Đã đồng bộ · '+new Date().toLocaleTimeString('vi-VN',{hour:'2-digit',minute:'2-digit'}));
      refreshAccountView();
      if(!equalState(progress,riBase)||riReplace){riAgain=true;}
      return true;
    }
    throw Error('Có thiết bị khác đang cập nhật; thử lại sau.');
  }catch(err){
    if(current()){
      persistAccount();setSyncMessage('Chưa đồng bộ · đã lưu trên thiết bị. Sẽ tự thử lại khi có mạng.');
      if(typeof navigator.onLine!=='boolean'||navigator.onLine){
        clearTimeout(riSyncTimer);riSyncTimer=setTimeout(()=>syncAccount(),riRetryMs);riRetryMs=Math.min(30000,riRetryMs*2);
      }
    }
    return false;
  }finally{
    riBusy=false;
    if(riAgain&&riAccount){riAgain=false;clearTimeout(riSyncTimer);riSyncTimer=setTimeout(()=>syncAccount(),1200);}
  }
}
function accountReplaceProgress(next){
  progress=next;
  if(riAccount)riReplace=true;
  saveProgress();
}
function importGuestToAccount(){
  if(!riAccount)return;
  const guest=readGuestProgress();if(!hasStudyData(guest)){renderAccount();return;}
  if(!confirm('Gộp tiến độ khách trên thiết bị này vào tài khoản '+(riAccount.email||'đang đăng nhập')+'? Dữ liệu khách gốc sẽ không bị xóa.'))return;
  const combined=mergeStudyProgress(freshProgress(),guest,progress,true);
  // One-time import: keep a new local baseline? Only dirty records are sent,
  // merging with any remote changes is still revision-protected.
  progress=combined.state;saveConflictBackup(combined.conflicts);saveProgress();
  try{localStorage.setItem(accountCacheKey(riAccount.id)+'.guestImported',JSON.stringify(guest));}catch{}
  renderAccount();
}
function guestNotImported(){
  if(!riAccount)return false;
  const guest=readGuestProgress();if(!hasStudyData(guest))return false;
  try{return localStorage.getItem(accountCacheKey(riAccount.id)+'.guestImported')!==JSON.stringify(guest);}catch{return true;}
}
function setAuthMode(mode){
  riMode=mode;renderAccount();
}
function accountNotice(msg){$('#accountNotice').textContent=msg;}
function renderAccount(){
  const signed=!!riAccount;
  $('#accountNav').textContent=signed?'Tài khoản':'Đăng nhập';
  $('#homeAccountButton').textContent=signed?'Tài khoản của tôi':'Đăng nhập / Đăng ký';
  $('#accountGuest').hidden=signed&&!riRecovery;
  $('#accountSigned').hidden=!signed||riRecovery;
  $('#accountSyncStatus').textContent=riSyncMessage;
  $('#homeAccountStatus').textContent=riSyncMessage;
  $('#authHeading').textContent=riRecovery?'Đặt lại mật khẩu':riMode==='signup'?'Tạo tài khoản':riMode==='forgot'?'Quên mật khẩu':'Đăng nhập';
  $('#authEmailLabel').hidden=riRecovery;
  $('#authPasswordLabel').hidden=riMode==='forgot'&&!riRecovery;
  $('#authPassword').autocomplete=riMode==='signup'||riRecovery?'new-password':'current-password';
  $('#authPassword').required=riMode!=='forgot'||riRecovery;
  $('#authPassword').minLength=riMode==='signup'||riRecovery?8:1;
  $('#authEmail').required=!riRecovery;
  $('#authSubmit').textContent=riRecovery?'Lưu mật khẩu mới':riMode==='signup'?'Đăng ký':riMode==='forgot'?'Gửi thư khôi phục':'Đăng nhập';
  $('#authSubmit').disabled=!riReady||riAuthBusy;
  $('#googleLogin').hidden=riRecovery||!riGoogleEnabled;
  $('#googleLogin').disabled=!riReady||riAuthBusy;
  $('#authModeSwitch').hidden=riRecovery;
  $('#authModeSwitch').textContent=riMode==='signup'||riMode==='forgot'?'Quay lại đăng nhập':'Chưa có tài khoản? Đăng ký';
  $('#authForgot').hidden=riMode!=='signin'||riRecovery;
  if(signed){
    $('#accountName').textContent=riAccount.user_metadata?.full_name||riAccount.email?.split('@')[0]||'Bạn';
    $('#accountEmail').textContent=riAccount.email||'Đã đăng nhập';
    $('#accountWords').textContent=Object.values(progress.words).filter(w=>w.attempts>0).length;
    $('#accountGrammarCount').textContent=Object.values(progress.grammar).filter(g=>g.done).length+'/145';
    $('#accountExercisesCount').textContent=Object.values(progress.exercises).filter(g=>g.done).length;
    $('#guestImport').hidden=!guestNotImported();
    let backup=false;try{backup=!!localStorage.getItem(accountCacheKey(riAccount.id)+'.conflicts');}catch{}
    $('#accountConflictDownload').hidden=!backup;
  }
}
function authRedirect(){return location.origin+location.pathname;}
async function submitAccountAuth(event){
  event.preventDefault();if(!riClient||riAuthBusy)return;
  const email=$('#authEmail').value.trim(),password=$('#authPassword').value;
  riAuthBusy=true;renderAccount();accountNotice('Đang xử lý…');
  try{
    let result;
    if(riRecovery){
      result=await riClient.auth.updateUser({password});
      if(result.error)throw result.error;
      riRecovery=false;riMode='signin';accountNotice('Đã đổi mật khẩu thành công.');setAccountUser(result.data.user);
    }else if(riMode==='signup'){
      result=await riClient.auth.signUp({email,password,options:{emailRedirectTo:authRedirect()}});
      if(result.error)throw result.error;
      if(result.data.session){setAccountUser(result.data.session.user);accountNotice('Đã tạo tài khoản.');}
      else accountNotice('Kiểm tra email để xác nhận tài khoản. Nếu không nhận được thư, hãy liên hệ quản trị viên.');
    }else if(riMode==='forgot'){
      result=await riClient.auth.resetPasswordForEmail(email,{redirectTo:authRedirect()});
      if(result.error)throw result.error;
      accountNotice('Nếu tài khoản tồn tại, hãy kiểm tra email để đặt lại mật khẩu.');
    }else{
      result=await riClient.auth.signInWithPassword({email,password});
      if(result.error)throw result.error;
      setAccountUser(result.data.user);accountNotice('Đăng nhập thành công.');
    }
  }catch(err){accountNotice('Không thực hiện được: '+(err.message||'hãy thử lại sau.'));}
  finally{riAuthBusy=false;$('#authPassword').value='';renderAccount();}
}
async function signOutAccount(){
  if(!riClient||!riAccount)return;
  if(riBusy){accountNotice('Đang đồng bộ. Vui lòng thử đăng xuất sau vài giây.');return;}
  if(!await syncAccount()&&!confirm('Tiến độ chưa đồng bộ nhưng vẫn lưu trên thiết bị. Đăng xuất?'))return;
  const {error}=await riClient.auth.signOut({scope:'local'});
  if(error){accountNotice('Không đăng xuất được. Hãy thử lại.');return;}
  setAccountUser(null);accountNotice('Đã đăng xuất. Tiến độ khách vẫn còn nguyên.');
}
function openAccount(){
  renderAccount();
}
function initAccount(){
  $('#authForm').addEventListener('submit',submitAccountAuth);
  $('#authModeSwitch').onclick=()=>{setAuthMode(riMode==='signin'?'signup':'signin');accountNotice('');};
  $('#authForgot').onclick=()=>{setAuthMode('forgot');accountNotice('');};
  $('#googleLogin').onclick=async()=>{
    if(!riClient||!riGoogleEnabled||riAuthBusy)return;
    riAuthBusy=true;renderAccount();accountNotice('Đang mở đăng nhập Google…');
    try{
      const {error}=await riClient.auth.signInWithOAuth({provider:'google',options:{redirectTo:authRedirect()}});
      if(error)throw error;
    }catch{accountNotice('Google chưa đăng nhập được. Vui lòng kiểm tra mạng và thử lại.');}
    finally{riAuthBusy=false;renderAccount();}
  };
  $('#accountSignOut').onclick=signOutAccount;
  $('#guestImport').onclick=importGuestToAccount;
  $('#accountConflictDownload').onclick=()=>{
    try{const key=accountCacheKey(riAccount.id)+'.conflicts',url=URL.createObjectURL(new Blob([localStorage.getItem(key)||'[]'],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='rilearn-conflicts.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);}catch{accountNotice('Không đọc được bản sao xung đột.');}
  };
  if(typeof window.addEventListener==='function'){
    window.addEventListener('online',()=>{riRetryMs=1500;syncAccount();});window.addEventListener('focus',()=>{if(riAccount)pollAccountRevision();});
    window.addEventListener('pagehide',()=>{if(riAccount){persistAccount();void syncAccount();}});
    document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&riAccount){persistAccount();syncAccount();}else if(riAccount)pollAccountRevision();});
  }
  renderAccount();
  if(!RI_SUPABASE.url||!RI_SUPABASE.key){accountNotice('Tài khoản chưa được cấu hình. Bạn vẫn có thể học ở chế độ khách.');return;}
  // Load asynchronously (including offline) so the existing application always
  // starts immediately. Exact SDK version is pinned; no package build required.
  const script=document.createElement('script');script.src=RI_SDK_URL;script.async=true;
  script.onload=async()=>{
    try{
      riClient=window.supabase.createClient(RI_SUPABASE.url,RI_SUPABASE.key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,flowType:'pkce',storageKey:'rilearn.auth.v2'}});
      riReady=true;renderAccount();accountNotice('');
      riClient.auth.onAuthStateChange((event,session)=>{
        // Supabase calls this inside its auth lock: defer other Supabase calls.
        if(event==='SIGNED_IN'&&session?.user&&activeScreen==='home'&&riOAuthReturn)showScreen('account');
        if(event==='PASSWORD_RECOVERY'){riRecovery=true;showScreen('account');}
        setTimeout(()=>{setAccountUser(session?.user||null);if(riRecovery)renderAccount();},0);
      });
      const {data,error}=await riClient.auth.getSession();
      if(error)throw error;
      if(data.session){
        if(riOAuthReturn)showScreen('account');
        setAccountUser(data.session.user);
      }else if(riOAuthReturn){
        showScreen('account');accountNotice('Đăng nhập chưa hoàn tất. Vui lòng thử lại.');
      }
    }catch{if(riOAuthReturn)showScreen('account');accountNotice('Không kết nối được tài khoản. Chế độ khách vẫn hoạt động.');}
  };
  script.onerror=()=>accountNotice('Không tải được dịch vụ đăng nhập. Kiểm tra mạng rồi tải lại trang; bạn vẫn có thể học khách.');
  document.head.append(script);
}

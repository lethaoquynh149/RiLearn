// The server authorizes every request. Never persist student reports locally.
let riAdmin=false,adminRequest=0,adminOffset=0,adminTotal=0,adminQuery='';
const ADMIN_PAGE=25;
const adNum=n=>Number.isFinite(Number(n))?Number(n).toLocaleString('vi-VN'):'0';
const adDate=v=>{if(!v)return 'Chưa có';const d=new Date(v);return Number.isFinite(d.getTime())?d.toLocaleString('vi-VN'):'—';};
const adAccuracy=s=>s?.quiz_total?Math.round(s.quiz_correct/s.quiz_total*100)+'%':'—';
const adWordsTotal=()=>VOCAB_DATA.length;
const adExerciseTotal=()=>RI_COURSE.reduce((n,u)=>n+u.count,0);
function clearAdmin(){
  riAdmin=false;adminRequest++;adminOffset=0;adminQuery='';adminTotal=0;
  $('#adminNav').hidden=true;$('#adminSearch').value='';
  $('#adminRows').replaceChildren();$('#adminDetail').replaceChildren();$('#adminDetail').hidden=true;
  $('#adminStatus').textContent='';$('#adminPageInfo').textContent='';
  if(activeScreen==='admin')navigate('account');
}
async function checkAdmin(){
  const owner=riAccount?.id,epoch=riEpoch;
  if(!owner||!riClient?.rpc)return;
  try{
    const {data,error}=await riClient.rpc('rilearn_admin_status');
    if(riEpoch!==epoch||riAccount?.id!==owner)return;
    if(error)throw error;
    riAdmin=data===true;$('#adminNav').hidden=!riAdmin;
    if(!riAdmin&&activeScreen==='admin')clearAdmin();
  }catch{if(riEpoch===epoch&&riAccount?.id===owner)clearAdmin();}
}
function adStat(label,value,cls=''){
  const node=el('div','stat '+cls);node.append(el('span','',label),el('strong','',value));return node;
}
function adStatus(msg){$('#adminStatus').textContent=msg;}
function adCurrent(req,owner){return req===adminRequest&&riAdmin&&riAccount?.id===owner&&activeScreen==='admin';}
function adFailure(error){if(error?.code==='42501'){clearAdmin();accountNotice('Tài khoản không có quyền quản trị.');}else adStatus('Không tải được thống kê. Vui lòng thử lại.');}
async function loadAdmin(){
  if(!riAccount||!riAdmin){navigate('account');return;}
  const req=++adminRequest,owner=riAccount.id;
  $('#adminDetail').hidden=true;$('#adminDetail').replaceChildren();
  $('#adminRows').replaceChildren();adStatus('Đang tải danh sách…');
  $('#adminPrev').disabled=true;$('#adminNext').disabled=true;
  try{
    const {data,error}=await riClient.rpc('rilearn_admin_list',{p_search:adminQuery,p_offset:adminOffset,p_limit:ADMIN_PAGE});
    if(!adCurrent(req,owner))return;if(error)throw error;
    adminTotal=Number(data.total)||0;
    const rows=Array.isArray(data.rows)?data.rows:[];
    $('#adminTotal').textContent=adNum(adminTotal);
    $('#adminPageInfo').textContent=adminTotal? (adminOffset+1)+'–'+Math.min(adminOffset+ADMIN_PAGE,adminTotal)+' / '+adNum(adminTotal):'0 học viên';
    $('#adminPrev').disabled=adminOffset===0;$('#adminNext').disabled=adminOffset+ADMIN_PAGE>=adminTotal;
    if(!rows.length){$('#adminRows').append(el('p','empty','Không tìm thấy tài khoản.'));adStatus('');return;}
    rows.forEach(u=>{
      const s=u.stats||{},row=el('article','admin-person'),profile=el('div','admin-person-head'),who=el('div','admin-person-name');
      who.append(el('strong','',u.name||u.email||'Học viên'),el('p','muted',u.email||'—'),el('p','muted','Đồng bộ: '+adDate(u.updated_at)));
      profile.append(who,action('Chi tiết →','secondary small',()=>loadAdminDetail(u.id)));
      const metrics=el('div','admin-person-metrics');
      for(const [label,val] of [['Từ đã luyện',adNum(s.words)],['Ngữ pháp',adNum(s.grammar)+'/145'],['Bài tập',adNum(s.exercises)+'/'+adExerciseTotal()],['Đúng quiz',adAccuracy(s)]]){const cell=el('div');cell.append(el('strong','',val),el('span','muted',label));metrics.append(cell);}
      row.append(profile,metrics);$('#adminRows').append(row);
    });adStatus('Đã cập nhật · '+new Date().toLocaleTimeString('vi-VN'));
  }catch(e){if(adCurrent(req,owner))adFailure(e);}
}
async function loadAdminDetail(id){
  if(!riAdmin||!riAccount)return;
  const req=++adminRequest,owner=riAccount.id,detail=$('#adminDetail');
  detail.hidden=false;detail.replaceChildren(el('p','muted','Đang tải chi tiết…'));
  if(typeof detail.scrollIntoView==='function')detail.scrollIntoView({behavior:'smooth',block:'start'});
  try{
    const {data:u,error}=await riClient.rpc('rilearn_admin_detail',{p_user:id});
    if(!adCurrent(req,owner))return;if(error)throw error;
    if(!u){detail.replaceChildren(el('p','empty','Không tìm thấy tài khoản.'));return;}
    const s=u.stats||{},head=el('div','admin-person-head'),title=el('div');
    title.append(el('h2','',u.name||u.email||'Học viên'),el('p','muted',u.email||'—'));
    head.append(title,action('Đóng','secondary small',()=>{adminRequest++;detail.hidden=true;detail.replaceChildren();}));
    const dates=el('p','muted','Đăng ký: '+adDate(u.created_at)+' · Đăng nhập gần nhất: '+adDate(u.last_sign_in_at)+' · Đồng bộ: '+adDate(u.updated_at));
    const stats=el('div','stats-grid admin-detail-stats');
    stats.append(adStat('Từ đã luyện',adNum(s.words)+'/'+adWordsTotal()),adStat('Từ đã nhớ',adNum(s.mastered),'good'),adStat('Ngữ pháp',adNum(s.grammar)+'/145','good'),adStat('Nhóm bài tập',adNum(s.exercises)+'/'+adExerciseTotal(),'warm'),adStat('Bài quiz',adNum(s.quizzes)),adStat('Độ chính xác',adAccuracy(s)),adStat('Unit có tiến độ',adNum(s.units_started)+'/145'),adStat('Ngày luyện từ',adNum(s.days)));
    const unitSection=el('div','admin-units'),unitHead=el('div','admin-person-head'),unitList=el('div','admin-unit-list');
    const active=el('input');active.type='checkbox';active.checked=true;
    const label=el('label','admin-filter');label.append(active,document.createTextNode(' Chỉ Unit đã học'));
    unitHead.append(el('h3','','Tiến độ từng Unit'),label);
    const counts=new Map();VOCAB_DATA.forEach(w=>counts.set(w.unit,(counts.get(w.unit)||0)+1));
    const renderUnits=()=>{
      unitList.replaceChildren();
      const rows=(u.units||[]).filter(x=>!active.checked||x.words>0||x.grammar||x.exercises>0);
      if(!rows.length){unitList.append(el('p','empty','Chưa có Unit đã học.'));return;}
      rows.forEach(x=>{
        const course=RI_COURSE.find(c=>c.id===x.unit),total=counts.get('unit'+x.unit)||0;
        const row=el('div','admin-unit'),top=el('div','admin-unit-title'),bar=el('div','meter'),fill=el('span');
        top.append(el('strong','','Unit '+x.unit+' · '+(course?.title||'')),el('span','muted',adNum(x.words)+'/'+total+' từ'));
        fill.style.width=(total?Math.min(100,x.words/total*100):0)+'%';bar.append(fill);
        row.append(top,bar,el('p','muted',adNum(x.mastered)+' từ đã nhớ · Ngữ pháp '+(x.grammar?'✓ Hoàn thành':'chưa hoàn thành')+' · Bài tập '+x.exercises+'/'+(course?.count||0)));
        unitList.append(row);
      });
    };
    active.onchange=renderUnits;renderUnits();unitSection.append(unitHead,unitList);
    const history=el('div','admin-units');history.append(el('h3','','20 bài kiểm tra gần nhất'));
    if(!(u.quizzes||[]).length)history.append(el('p','empty','Chưa hoàn thành bài kiểm tra nào.'));
    (u.quizzes||[]).forEach(q=>{const row=el('div','list-row'),meta=el('div');meta.append(el('strong','',adDate(Number(q.date))),el('p','muted',q.correct+'/'+q.total+' đúng · '+q.timeout+' hết giờ'));row.append(meta,el('strong','',q.total?Math.round(q.correct/q.total*100)+'%':'—'));history.append(row);});
    detail.replaceChildren(head,dates,stats,unitSection,history);
  }catch(e){if(adCurrent(req,owner)){detail.replaceChildren();detail.hidden=true;adFailure(e);}}
}
function initAdmin(){
  $('#adminSearchForm').addEventListener('submit',e=>{e.preventDefault();adminQuery=$('#adminSearch').value.trim();adminOffset=0;loadAdmin();});
  $('#adminRefresh').onclick=loadAdmin;
  $('#adminPrev').onclick=()=>{adminOffset=Math.max(0,adminOffset-ADMIN_PAGE);loadAdmin();};
  $('#adminNext').onclick=()=>{if(adminOffset+ADMIN_PAGE<adminTotal){adminOffset+=ADMIN_PAGE;loadAdmin();}};
}

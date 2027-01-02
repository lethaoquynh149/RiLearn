let studyUnit = UNITS_LIST[0]?.id,studyPage=1;
const STUDY_PAGE_SIZE=36;
function searchKey(text){return String(text??'').normalize('NFD').replace(/\p{M}/gu,'').replace(/đ/g,'d').replace(/Đ/g,'D').toLowerCase();}
function initStudy(){
  const reset=()=>{studyPage=1;renderStudy();};
  $('#studySearch').addEventListener('input',reset);
  $('#studyStatus').onchange=reset;$('#studyKind').onchange=reset;
  const select=$('#studyUnitSelect');select.append(new Option('Tất cả 145 Unit','all'));UNITS_LIST.forEach(u=>select.append(new Option(u.name+' — '+(RI_COURSE.find(c=>'unit'+c.id===u.id)?.title||''),u.id)));select.onchange=()=>{studyUnit=select.value;reset();};
  $('#studyPrevPage').onclick=()=>{studyPage--;renderStudy();window.scrollTo(0,0);};
  $('#studyNextPage').onclick=()=>{studyPage++;renderStudy();window.scrollTo(0,0);};
  $('#studyGrammar').onclick=()=>{if(studyUnit!=='all'){grammarUnit=Number(studyUnit.replace('unit',''));navigate('grammar');}};
}
function filteredStudyWords(){
  const term=searchKey($('#studySearch').value.trim()),status=$('#studyStatus').value||'all',kind=$('#studyKind').value||'all';
  return VOCAB_DATA.filter(w=>{
    if(studyUnit!=='all'&&w.unit!==studyUnit)return false;
    if(term&&![w.en,w.vi,w.pos].some(s=>searchKey(s).includes(term)))return false;
    if(kind==='extra'&&!w.extra||kind==='original'&&w.extra)return false;
    const r=getRecord(w);
    return status==='all'||status==='new'&&!r?.attempts||status==='weak'&&r?.level===0&&r?.wrong>0||status==='due'&&r?.attempts&&r.due<=Date.now()||status==='known'&&r?.level>=2;
  });
}
function renderStudy(){
  $('#studyUnitSelect').value=studyUnit;
  $('#studyGrammar').disabled=studyUnit==='all';
  const list=filteredStudyWords(),pages=Math.max(1,Math.ceil(list.length/STUDY_PAGE_SIZE));studyPage=Math.max(1,Math.min(studyPage,pages));
  $('#studyCount').textContent=list.length+' mục từ · '+list.filter(w=>w.extra).length+' mục mở rộng';
  $('#studyGrid').replaceChildren();
  $('#studyPageStatus').textContent='Trang '+studyPage+' / '+pages;
  $('#studyPrevPage').disabled=studyPage===1;$('#studyNextPage').disabled=studyPage===pages;
  $('#studyPagination').hidden=pages===1;
  if(!list.length){$('#studyGrid').append(el('p','panel empty','Không tìm thấy từ phù hợp.'));return;}
  list.slice((studyPage-1)*STUDY_PAGE_SIZE,studyPage*STUDY_PAGE_SIZE).forEach(w=>{
    const card=el('article','panel word-card'),top=el('div','word-top');
    top.append(el('h2','',w.en));if(w.pos)top.append(el('span','tag',w.pos));
    if(studyUnit==='all')top.append(el('span','tag',w.deckName));
    const r=getRecord(w);if(r?.level>=2) top.append(el('span','tag','Đã nhớ'));
    card.append(top,el('p','word-meaning',w.vi));
    if(w.note)card.append(el('p','muted',w.note));
    const controls=el('div','button-row');controls.append(action('🔊 UK','secondary small',()=>speakText(w.en,'en-GB')),action('🔊 US','secondary small',()=>speakText(w.en,'en-US')));card.append(controls);
    if(w.exEn){const example=el('div','example');example.append(el('p','',w.exEn),el('p','',w.exVi||''),action('🔊 Nghe ví dụ','text-link',()=>speakText(w.exEn,'en-US')));card.append(example);}
    $('#studyGrid').append(card);
  });
}

let studyUnit = UNITS_LIST[0]?.id;
function initStudy(){
  $('#studySearch').addEventListener('input',renderStudy);
}
function renderStudy(){
  $('#studyTabs').replaceChildren();
  UNITS_LIST.forEach(u=>{const b=action(u.name,'',()=>{studyUnit=u.id;renderStudy();});b.setAttribute('aria-pressed',String(studyUnit===u.id));$('#studyTabs').append(b);});
  const term=$('#studySearch').value.trim().toLocaleLowerCase('vi');
  const list=VOCAB_DATA.filter(w=>w.unit===studyUnit && [w.en,w.vi].some(s=>s.toLocaleLowerCase('vi').includes(term)));
  $('#studyCount').textContent=list.length+' từ vựng';
  $('#studyGrid').replaceChildren();
  if(!list.length){$('#studyGrid').append(el('p','panel empty','Không tìm thấy từ phù hợp.'));return;}
  list.forEach(w=>{
    const card=el('article','panel word-card'),top=el('div','word-top');
    top.append(el('h2','',w.en));if(w.pos)top.append(el('span','tag',w.pos));
    const r=getRecord(w);if(r?.level>=2) top.append(el('span','tag','Đã nhớ'));
    card.append(top,el('p','word-meaning',w.vi));
    if(w.note)card.append(el('p','muted',w.note));
    const controls=el('div','button-row');controls.append(action('🔊 UK','secondary small',()=>speakText(w.en,'en-GB')),action('🔊 US','secondary small',()=>speakText(w.en,'en-US')));card.append(controls);
    if(w.exEn){const example=el('div','example');example.append(el('p','',w.exEn),el('p','',w.exVi||''),action('🔊 Nghe ví dụ','text-link',()=>speakText(w.exEn,'en-US')));card.append(example);}
    $('#studyGrid').append(card);
  });
}

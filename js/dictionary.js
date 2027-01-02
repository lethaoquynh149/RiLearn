// Read-only exercise dictionary. No learning record, account, or Supabase writes.
const LOOKUP_POS={n:'Danh từ',v:'Động từ',adj:'Tính từ',adv:'Trạng từ',prep:'Giới từ',conj:'Liên từ',pron:'Đại từ',det:'Từ hạn định',intj:'Thán từ',abbr:'Viết tắt',phr:'Cụm từ',phrase:'Cụm từ',idiom:'Thành ngữ',modal:'Động từ khuyết thiếu',aux:'Trợ động từ',part:'Tiểu từ',name:'Tên riêng',contraction:'Dạng viết tắt',poss:'Sở hữu cách'};
const LOOKUP_PACKS={ad:'abcd',eh:'efgh',il:'ijkl',mp:'mnop',qt:'qrst',uz:'uvwxyz'};
const lookupPacks=new Map(),lookupIndexes=new Map(),lookupCore=new Map();
let lookupVocabIndex,lookupExampleIndex,lookupRequest=0,lookupTrigger=null,lookupOnlineCache=new Map();
const lookupNorm=value=>String(value??'').normalize('NFKC').trim().toLowerCase().replace(/[’‘ʼ]/g,"'");
const lookupPOS=pos=>String(pos||'').split('/').map(p=>LOOKUP_POS[p]||({noun:'Danh từ',verb:'Động từ',adjective:'Tính từ',adverb:'Trạng từ',preposition:'Giới từ',conjunction:'Liên từ',pronoun:'Đại từ',determiner:'Từ hạn định',interjection:'Thán từ',article:'Mạo từ',auxiliary:'Trợ động từ'}[p])||p).filter(Boolean).join(' / ')||'Chưa xác định từ loại';
for(const [head,pos,uk,us,vi,en,exVi] of RI_LOOKUP_CORE_ROWS){
  const row={head,pos,uk,us,vi:[vi],example:en?[en,exVi]:null,origin:'RiLearn'};
  if(!lookupCore.has(head))lookupCore.set(head,[]);lookupCore.get(head).push(row);
}
const LOOKUP_INFLECTED={am:'be',is:'be',are:'be',was:'be',were:'be',been:'be',being:'be',does:'do',did:'do',done:'do',doing:'do',has:'have',had:'have',having:'have'};
const LOOKUP_OCR=new Set('avily coff diff een eiff elcron ered erence ernoon excit fift icult ing ll ly traff unex ve'.split(' '));
const lookupWordPattern=()=>/[\p{L}]+(?:['’‘ʼ][\p{L}]+)*|['’][\p{L}]+/gu;
function exerciseReadableText(value){
  // Restore only well-known PDF extraction splits, without changing source or saved answers.
  return String(value??'').normalize('NFKC').replace(/\bdiff\s+icult\b/gi,'difficult').replace(/\bcoff\s+ee\b/gi,'coffee')
    .replace(/\bfift\s+een\b/gi,'fifteen').replace(/\bEiff\s+el\b/g,'Eiffel')
    .replace(/\btraff\s+ic\b/gi,'traffic').replace(/\b(?:af\s+ternoon|aft\s+ernoon)\b/gi,'afternoon')
    .replace(/\bhe\s+avily\b/gi,'heavily').replace(/\boff\s+ered\b/gi,'offered').replace(/\bdiff\s+erence\b/gi,'difference');
}
function lookupContextForWord(text,word,index){
  // Use the visible sentence/line around the tapped word, not an entire answer key.
  const source=String(text||''),startIndex=Number.isInteger(index)?index:source.toLowerCase().indexOf(word.toLowerCase());
  if(startIndex<0)return source.slice(0,1000);
  let start=0,end=source.length;for(const boundary of source.matchAll(/(?:[.!?]\s+|\n+)/g)){
    const at=boundary.index+boundary[0].length;
    if(at<=startIndex)start=at;else if(boundary.index>startIndex){end=boundary.index+(boundary[0][0]==='\n'?0:1);break;}
  }
  if(end-start>1000){start=Math.max(start,startIndex-400);end=Math.min(end,startIndex+600);}
  return source.slice(start,end).trim();
}
function lookupText(node,value,context=value,normalize=false){
  const text=normalize?exerciseReadableText(value):String(value??'');
  const ctx=normalize?exerciseReadableText(context):String(context??'');
  let end=0;
  for(const m of text.matchAll(lookupWordPattern())){
    if(m.index>end)node.append(document.createTextNode(text.slice(end,m.index)));
    const word=m[0],localContext=lookupContextForWord(ctx,word,ctx===text?m.index:undefined),b=action(word,'lookup-word',()=>openWordLookup(word,localContext,b));
    b.setAttribute('aria-label','Tra từ '+word);b.setAttribute('aria-haspopup','dialog');b.title='Tra nghĩa: '+word;node.append(b);
    end=m.index+word.length;
  }
  if(end<text.length)node.append(document.createTextNode(text.slice(end)));
  return node;
}
function lookupLine(tag,cls,text,context=text,normalize=false){return lookupText(el(tag,cls),text,context,normalize);}
function loadLookupPack(group){
  if(lookupIndexes.has(group))return Promise.resolve(lookupIndexes.get(group));
  const build=()=>{
    const rows=window.RI_DICTIONARY_PACKS?.[group];
    if(!Array.isArray(rows))throw Error('Không tải được dữ liệu từ điển.');
    const index=new Map();
    for(const [id,head,pos,ipa,vi,forms,source,reviewed] of rows){
      const item={id,head,pos,ipa,vi,source,reviewed,origin:'thichhoc'};
      for(const form of forms){if(!index.has(form))index.set(form,[]);index.get(form).push(item);}
    }
    lookupIndexes.set(group,index);return index;
  };
  if(window.RI_DICTIONARY_PACKS?.[group])return Promise.resolve(build());
  if(!lookupPacks.has(group)){
    const task=new Promise((resolve,reject)=>{
      const script=document.createElement('script');script.src='data/dictionary/pack-'+group+'.js';
      script.onload=()=>{try{resolve(build());}catch(e){reject(e);}};
      script.onerror=()=>{script.remove?.();reject(Error('Không tải được gói từ điển.'));};document.head.append(script);
    }).catch(e=>{lookupPacks.delete(group);throw e;});
    lookupPacks.set(group,task);
  }
  return lookupPacks.get(group);
}
async function dictionaryRows(form){
  const group=Object.keys(LOOKUP_PACKS).find(g=>LOOKUP_PACKS[g].includes(form[0]||''));
  if(!group)return [];
  return (await loadLookupPack(group)).get(form)||[];
}
function vocabRows(form){
  if(!lookupVocabIndex){
    lookupVocabIndex=new Map();
    for(const w of VOCAB_DATA){const key=lookupNorm(w.en);if(!lookupVocabIndex.has(key))lookupVocabIndex.set(key,[]);lookupVocabIndex.get(key).push(w);}
  }
  return lookupVocabIndex.get(form)||[];
}
function lookupLocalRows(form,base){
  const words=[...vocabRows(form),...(base!==form?vocabRows(base):[])];
  const seen=new Set(),out=[];
  for(const w of words.sort((a,b)=>Number(b.unit==='unit'+exerciseUnit)-Number(a.unit==='unit'+exerciseUnit)||Number(!!b.exEn)-Number(!!a.exEn))){
    const key=lookupNorm(w.en)+'|'+w.pos+'|'+w.vi;if(seen.has(key))continue;seen.add(key);
    out.push({head:w.en,pos:w.pos,vi:[w.vi],example:w.exEn?[w.exEn,w.exVi||'']:null,origin:'RiLearn'});
  }
  return out.slice(0,8);
}
function buildLookupExamples(){
  if(lookupExampleIndex)return lookupExampleIndex;
  lookupExampleIndex=new Map();
  for(const [id,g] of Object.entries(RI_CURATED))for(const item of g.items){
    const text=String(item.completed||'');if(!text||text.includes('___'))continue;
    for(const word of new Set([...text.matchAll(lookupWordPattern())].map(m=>lookupNorm(m[0])))){
      const examples=lookupExampleIndex.get(word)||[];if(examples.length<8&&!examples.some(x=>x.en===text))examples.push({id,en:text,vi:item.vi});lookupExampleIndex.set(word,examples);
    }
  }
  return lookupExampleIndex;
}
function lookupGroup(){return currentSource?.groups[exerciseGroupIndex]?.id||'';}
function lookupExamples(form,rows,context,groupId){
  const result=[],seen=new Set([lookupNorm(context)]);
  const add=(en,vi,source)=>{const key=lookupNorm(en);if(en&&!seen.has(key)&&result.length<3){seen.add(key);result.push({en,vi,source});}};
  // Standalone examples from the authored core first; use other exercise groups
  // rather than the hidden completed answer to the question being attempted.
  rows.forEach(r=>{if(r.example)add(r.example[0],r.example[1],r.origin==='RiLearn'?'Ví dụ RiLearn':'Ví dụ từ điển');});
  const index=buildLookupExamples();
  for(const word of new Set([form,...rows.map(r=>lookupNorm(r.head))]))for(const example of index.get(word)||[])if(example.id!==groupId)add(example.en,example.vi,'Ví dụ bài '+example.id);
  return result;
}
function lookupContraction(form){
  const expansion=RI_LOOKUP_CONTRACTIONS[form];if(!expansion)return null;
  const negative=expansion.includes(' not')||expansion==='cannot';
  const meaning=negative?'Dạng phủ định rút gọn của '+expansion+'.':"Dạng rút gọn của "+expansion+". Chọn cách hiểu theo ngữ cảnh.";
  return {head:form,pos:'contraction',vi:[meaning],origin:'RiLearn'};
}
function lookupPossessive(form){
  if(!form.endsWith("'s")||form.length<3||RI_LOOKUP_CONTRACTIONS[form])return null;
  const base=form.slice(0,-2);
  return {base,row:{head:form,pos:'poss',vi:['của '+base+' (sở hữu cách); trong một số câu, ’s cũng có thể viết tắt của is hoặc has.'],origin:'RiLearn'}};
}
async function lookupDetails(word){
  const form=lookupNorm(word),poss=lookupPossessive(form),base=poss?.base||LOOKUP_INFLECTED[form]||form;
  const core=[...(lookupCore.get(form)||[]),...(base!==form?lookupCore.get(base)||[]:[])],contraction=lookupContraction(form);
  const primary=[...(contraction?[contraction]:[]),...(poss?[poss.row]:[])];
  const abbreviation={US:'United States — Hoa Kỳ',UK:'United Kingdom — Vương quốc Anh',USA:'United States of America — Hợp chúng quốc Hoa Kỳ',TV:'television — truyền hình / tivi',DVD:'digital versatile disc — đĩa DVD',BBC:'British Broadcasting Corporation — đài BBC'};
  if(Object.prototype.hasOwnProperty.call(abbreviation,word))primary.unshift({head:word,pos:'abbr',vi:[abbreviation[word]],origin:'RiLearn'});
  if(RI_LOOKUP_NAMES.has(base)&&(word[0]===word[0]?.toUpperCase()||!vocabRows(base).length))primary.push({head:base[0].toUpperCase()+base.slice(1),pos:'name',vi:['Tên riêng; thường không dịch.'],origin:'RiLearn'});
  let found=[],loadError=false;
  try{found=[...(await dictionaryRows(form)),...(base!==form?await dictionaryRows(base):[])];}catch(e){loadError=true;}
  // Exact headwords first, then inflections; never replace the clicked form.
  found.sort((a,b)=>Number(lookupNorm(b.head)===form)-Number(lookupNorm(a.head)===form));
  const unique=new Map();for(const row of found)unique.set(row.id,row);
  const local=lookupLocalRows(form,base);
  const rows=[...primary,...core,...unique.values()];
  // Local lesson vocabulary complements missing meanings without inventing POS.
  const seen=new Set(rows.map(r=>lookupNorm(r.head)+'|'+r.pos+'|'+r.vi.join('; ')));
  for(const r of local){const key=lookupNorm(r.head)+'|'+r.pos+'|'+r.vi.join('; ');if(!seen.has(key)&&(!rows.some(o=>o.head===r.head&&o.pos===r.pos)||r.example)){seen.add(key);rows.push(r);}}
  return {form,base,rows,local,loadError,ocr:LOOKUP_OCR.has(form)};
}
function lookupIsOpen(){return !!$('#wordLookupDialog')?.open;}
function closeWordLookup(){
  const dialog=$('#wordLookupDialog');if(!dialog?.open)return;
  lookupRequest++;if(typeof dialog.close==='function')dialog.close();else{dialog.open=false;dialog.hidden=true;}
  if(lookupTrigger?.isConnected!==false)lookupTrigger?.focus?.({preventScroll:true});
}
function lookupSpeak(word,lang){
  if(!('speechSynthesis' in window)){ $('#lookupVoiceStatus').textContent='Thiết bị này chưa hỗ trợ giọng đọc trình duyệt.';return;}
  if(!sfxEnabled)toggleSFX();speakText(word,lang);
  const voices=window.speechSynthesis.getVoices();$('#lookupVoiceStatus').textContent=voices.length&&!voices.some(v=>v.lang.toLowerCase()===lang.toLowerCase())?'Thiết bị chưa có giọng '+(lang==='en-GB'?'Anh–Anh':'Anh–Mỹ')+'; dùng giọng tiếng Anh khả dụng.':'';
}
function lookupLink(label,url){const a=el('a','translate-fallback',label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;}
function addLookUpContext(container,context){
  if(!context.trim())return;
  const section=el('section','lookup-section');section.append(el('h3','','Ngữ cảnh trong bài'),el('p','lookup-context',context.trim().slice(0,1200)));container.append(section);
}
function renderLookupExamples(container,examples,word){
  if(!examples.length)return;
  const block=el('section','lookup-section');block.append(el('h3','','Ví dụ'));
  for(const e of examples){const b=el('div','lookup-example');b.append(el('p','',e.en));if(e.vi)b.append(el('p','muted',e.vi));if(e.source)b.append(el('small','muted',e.source));b.append(action('🔊 Nghe ví dụ','text-link',()=>lookupSpeak(e.en,$('#exerciseAccent').value||'en-US')));block.append(b);}
  container.append(block);
}
function renderLookupDetails(result,word,context,groupId,request){
  const area=$('#lookupDetails');area.replaceChildren();
  const pronunciation=$('#lookupIPA');pronunciation.replaceChildren();
  const pair=RI_LOOKUP_IPA[result.form]||result.rows.find(r=>lookupNorm(r.head)===result.form&&r.uk&&r.us);
  if(pair){const uk=Array.isArray(pair)?pair[0]:pair.uk,us=Array.isArray(pair)?pair[1]:pair.us;pronunciation.append(el('span','','UK /'+uk+'/'),el('span','','US /'+us+'/'));}
  else{
    const ipaRows=result.rows.filter(r=>r.ipa||r.uk&&r.us);
    const ipa=[...new Set(ipaRows.map(r=>(lookupNorm(r.head)!==result.form?r.head+': ':'')+(r.ipa||('UK /'+r.uk+'/ · US /'+r.us+'/'))))].slice(0,4);
    pronunciation.append(el('span','muted',ipa.length?'IPA tham khảo: '+ipa.join(' · '):'Chưa có IPA đã xác định.'));
  }
  if(result.base!==result.form&&!RI_LOOKUP_CONTRACTIONS[result.form]){area.append(el('p','lookup-base','Dạng liên quan: '+result.base),action('🔊 Nghe từ gốc','secondary small',()=>lookupSpeak(result.base,$('#exerciseAccent').value||'en-US')));}
  if(result.rows.length){
    const groups=new Map();
    for(const r of result.rows){
      const key=lookupNorm(r.head)+'|'+r.pos;
      if(!groups.has(key))groups.set(key,{head:r.head,pos:r.pos,meanings:[],origins:new Set()});
      const g=groups.get(key);for(const vi of r.vi||[])if(vi&&!g.meanings.includes(vi))g.meanings.push(vi);
      g.origins.add(r.origin);
    }
    const block=el('section','lookup-section');block.append(el('h3','','Nghĩa theo từ loại'));
    for(const g of groups.values()){
      const card=el('div','lookup-sense'),head=el('div','lookup-sense-head');head.append(el('span','tag',lookupPOS(g.pos)));
      if(lookupNorm(g.head)!==result.form)head.append(el('strong','',g.head),el('span','muted','từ gốc / dạng liên quan'));
      card.append(head);
      const list=el('ul','lookup-meanings');for(const meaning of g.meanings)list.append(el('li','',meaning));card.append(list);block.append(card);
    }
    area.append(block);
  }else area.append(el('p','lookup-empty',result.ocr?'Văn bản trích từ sách có thể bị tách chữ. Xem hình gốc hoặc nhập lại từ đầy đủ.':result.loadError?'Gói từ điển chưa tải được. Bạn có thể thử lại khi có mạng.':'Chưa tìm thấy mục từ này trong dữ liệu tại chỗ.'));
  addLookUpContext(area,context);
  const examples=lookupExamples(result.form,[...result.rows,...result.local],context,groupId);
  renderLookupExamples(area,examples,word);
  if(!examples.length&&result.rows.length)area.append(el('p','muted','Chưa có ví dụ riêng ngoài ngữ cảnh trong bài. Có thể tra thêm trực tuyến.'));
  const online=el('section','lookup-section lookup-online');
  online.append(action('Tra thêm phiên âm / ví dụ trực tuyến','secondary small',()=>loadOnlineLookup(result.form,online,request)),lookupLink('Tra từ trên Wiktionary ↗','https://en.wiktionary.org/wiki/'+encodeURIComponent(result.form)),lookupLink('Dịch từ ↗','https://translate.google.com/?sl=en&tl=vi&text='+encodeURIComponent(result.form)+'&op=translate'));
  area.append(online);
  if(result.rows.some(r=>r.origin==='thichhoc'))area.append(el('p','lookup-credit','Nghĩa từ dữ liệu mở là bản dịch tham khảo, chưa được kiểm duyệt thủ công. IPA nguồn có thể không phân biệt US/UK.'));
  $('#lookupStatus').textContent=result.rows.length?'Đã tra từ':'Không có dữ liệu tại chỗ';
  // Only a single explicitly selected spelling is sent; never a sentence, draft, or student data.
  if(!result.rows.length&&!result.ocr&&navigator.onLine!==false&&/^[a-z][a-z'-]{1,49}$/.test(result.form))loadOnlineLookup(result.form,online,request);
}
async function loadOnlineLookup(form,box,request){
  if(box.dataset.loading==='1'||box.dataset.loaded==='1')return;
  box.dataset.loading='1';const status=el('p','muted','Đang tra từ điển trực tuyến…');box.append(status);
  try{
    let data=lookupOnlineCache.get(form);
    if(!data){
      const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),6500);
      try{const res=await fetch('https://api.dictionaryapi.dev/api/v2/entries/en/'+encodeURIComponent(form),{signal:controller.signal});if(!res.ok)throw Error(res.status===404?'Từ điển trực tuyến không có mục từ này.':'Chưa kết nối được từ điển.');data=await res.json();if(!Array.isArray(data))throw Error('Không có dữ liệu.');if(lookupOnlineCache.size>=100)lookupOnlineCache.delete(lookupOnlineCache.keys().next().value);lookupOnlineCache.set(form,data);}
      finally{clearTimeout(timer);}
    }
    if(request!==lookupRequest)return;
    status.textContent='Từ điển trực tuyến (định nghĩa tiếng Anh)';
    const ipa={uk:new Set(),us:new Set(),other:new Set()};
    for(const entry of data)for(const p of entry.phonetics||[]){
      if(!p.text)continue;
      const accent=/(?:-|_)(?:uk|gb)(?:\.|-|_)/i.test(p.audio||'')?'uk':/(?:-|_)us(?:\.|-|_)/i.test(p.audio||'')?'us':'other';
      ipa[accent].add(p.text);
    }
    for(const [key,label] of [['uk','UK'],['us','US'],['other','IPA tham khảo']])if(ipa[key].size)box.append(el('p','',label+': '+[...ipa[key]].join(' · ')));
    for(const entry of data.slice(0,2))for(const m of (entry.meanings||[]).slice(0,6)){
      const part=el('div','lookup-sense');part.append(el('span','tag',lookupPOS(m.partOfSpeech)));
      for(const d of (m.definitions||[]).slice(0,3)){
        const line=el('div','lookup-definition');line.append(el('p','',d.definition||''));
        const translated=el('div','translation-box');translated.hidden=true;line.append(action('Dịch nghĩa tiếng Việt','text-link',()=>translateText(d.definition||'',translated)),translated);
        if(d.example)line.append(el('p','lookup-context',d.example),action('🔊 Nghe ví dụ','text-link',()=>lookupSpeak(d.example,$('#exerciseAccent').value||'en-US')));
        part.append(line);
      }box.append(part);
    }
    box.append(lookupLink('Nguồn Free Dictionary API ↗','https://dictionaryapi.dev/'));
    for(const entry of data.slice(0,2)){for(const url of (entry.sourceUrls||[]).slice(0,2))if(/^https:\/\//.test(url))box.append(lookupLink('Nguồn mục từ ↗',url));if(entry.license?.url&&/^https:\/\//.test(entry.license.url))box.append(lookupLink(entry.license.name||'Giấy phép mục từ',entry.license.url));}
    box.dataset.loaded='1';
  }catch(e){if(request===lookupRequest)status.textContent=e.name==='AbortError'?'Tra trực tuyến quá lâu; bạn có thể thử lại.':e.message||'Không tra được trực tuyến.';}
  finally{box.dataset.loading='0';}
}
async function openWordLookup(word,context='',trigger=null){
  word=String(word||'').trim().slice(0,80);if(!word||!/[\p{L}]/u.test(word))return;
  const request=++lookupRequest,dialog=$('#wordLookupDialog');lookupTrigger=trigger;const groupId=lookupGroup();
  $('#lookupTitle').textContent=word;$('#lookupIPA').replaceChildren();$('#lookupDetails').replaceChildren(el('p','muted','Đang tải nghĩa…'));$('#lookupStatus').textContent='Đang tra từ';$('#lookupVoiceStatus').textContent='';
  $('#lookupSpeakUK').onclick=()=>lookupSpeak(word,'en-GB');$('#lookupSpeakUS').onclick=()=>lookupSpeak(word,'en-US');
  dialog.hidden=false;if(!dialog.open){if(typeof dialog.showModal==='function')dialog.showModal();else dialog.open=true;}
  $('#lookupClose').focus?.({preventScroll:true});
  try{const result=await lookupDetails(word);if(request===lookupRequest)renderLookupDetails(result,word,context,groupId,request);}
  catch(e){if(request===lookupRequest){$('#lookupDetails').replaceChildren(el('p','lookup-empty','Không tải được từ điển. Hãy thử lại.'),lookupLink('Tra trên Wiktionary ↗','https://en.wiktionary.org/wiki/'+encodeURIComponent(word)));$('#lookupStatus').textContent='Không tải được nghĩa';}}
}
function initLookup(){
  const dialog=$('#wordLookupDialog');
  $('#lookupClose').onclick=closeWordLookup;
  dialog.addEventListener('click',e=>{if(e.target===dialog)closeWordLookup();});
  dialog.addEventListener('close',()=>{if(dialog.open)return;lookupRequest++;if(lookupTrigger?.isConnected!==false)lookupTrigger?.focus?.({preventScroll:true});lookupTrigger=null;if(activeScreen==='exercises')refreshExerciseAfterSync();});
  const form=$('#lookupSearchForm'),input=$('#lookupSearch');
  form.addEventListener('submit',e=>{e.preventDefault();if(input.value.trim())openWordLookup(input.value,'',input);});
}

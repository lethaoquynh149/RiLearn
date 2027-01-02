let activeStory = UNITS_LIST.find(u=>u.story)?.id;
function initStories(){
  $('#storyMode').onchange=renderStory;
  $('#storyAccent').onchange=()=>{if('speechSynthesis' in window)speechSynthesis.cancel();};
}
function renderStory(){
  $('#storyTabs').replaceChildren();UNITS_LIST.filter(u=>u.story).forEach(u=>{const b=action(u.name,'',()=>{activeStory=u.id;renderStory();});b.setAttribute('aria-pressed',String(u.id===activeStory));$('#storyTabs').append(b);});
  const story=STORIES_DATA[activeStory],content=$('#storyContent');content.replaceChildren();
  if(!story){content.append(el('p','panel empty','Chưa có truyện.'));return;}
  content.append(el('h2','',story.title));
  const pattern=(story.highlights||[]).filter(Boolean).sort((a,b)=>b.length-a.length).map(s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|');
  const speak=s=>speakText(s,$('#storyAccent').value);
  story.paragraphs.forEach((p,i)=>{
    const article=el('article','panel story-paragraph'),head=el('div','paragraph-head');
    head.append(el('span','tag','Đoạn '+(i+1)),action('🔊 Nghe đoạn','secondary small',()=>speak(p.en)));article.append(head);
    const en=el('p');
    if(pattern){const re=new RegExp('\\b('+pattern+')\\b','gi');let last=0;for(const match of p.en.matchAll(re)){en.append(document.createTextNode(p.en.slice(last,match.index)),action(match[0],'highlight',()=>speak(match[0])));last=match.index+match[0].length;}en.append(document.createTextNode(p.en.slice(last)));}
    else en.textContent=p.en;
    article.append(en);if($('#storyMode').value==='bi')article.append(el('p','translation',p.vi));content.append(article);
  });
}

let flashPool=[],flashIndex=0,flashFlipped=false,flashRatings=new Map(),flashReview=false;
function initFlash(){
  const unit=$('#flashUnit');
  unit.append(new Option('Tất cả Unit','all'));UNITS_LIST.forEach(u=>unit.append(new Option(u.name,u.id)));unit.append(new Option('Từ đến hạn','due'));
  unit.onchange=()=>resetFlash();
  $('#flashDirection').onchange=()=>{flashFlipped=false;drawFlash();};
  $('#flashShuffle').onclick=()=>resetFlash(shuffle(flashPool));
  $('#flashCard').onclick=()=>{flashFlipped=!flashFlipped;drawFlash();};
  $('#flashAgain').onclick=()=>rateFlash(false);$('#flashKnown').onclick=()=>rateFlash(true);
  $('#flashPrev').onclick=()=>{if(flashIndex>0){flashIndex--;flashFlipped=false;drawFlash();}};
  $('#flashNext').onclick=()=>advanceFlash();
  $('#flashUK').onclick=()=>speakText(flashPool[flashIndex]?.en||'','en-GB');
  $('#flashUS').onclick=()=>speakText(flashPool[flashIndex]?.en||'','en-US');
  $('#flashRestart').onclick=()=>resetFlash();
}
function openFlash(pool){
  $('#flashUnit').value=pool?'due':'all';showScreen('flash');resetFlash(pool);
}
function resetFlash(pool){
  const value=$('#flashUnit').value;
  flashReview=value==='due';
  flashPool=pool ? [...pool] : value==='due'?dueWords():VOCAB_DATA.filter(w=>value==='all'||w.unit===value);
  flashIndex=0;flashFlipped=false;flashRatings=new Map();drawFlash();
}
function drawFlash(){
  const w=flashPool[flashIndex];
  $('#flashContent').hidden=!w;$('#flashDone').hidden=!!w;$('#flashShuffle').disabled=!flashPool.length;
  if(!w){$('#flashDoneSummary').textContent=flashPool.length?('Đã đánh giá '+flashRatings.size+'/'+flashPool.length+' từ; nhớ '+[...flashRatings.values()].filter(Boolean).length+' từ.'):'Không có từ trong bộ này.';return;}
  const reverse=$('#flashDirection').value==='vi-en';
  $('#flashCount').textContent=(flashIndex+1)+' / '+flashPool.length;
  $('#flashSession').textContent=flashRatings.size+' đã đánh giá';
  $('#flashMeter').style.width=(flashIndex+1)/flashPool.length*100+'%';
  $('#flashPos').textContent=w.deckName+(w.pos?' · '+w.pos:'');
  $('#flashWord').textContent=flashFlipped?(reverse?w.en:w.vi):(reverse?w.vi:w.en);
  $('#flashExample').textContent=flashFlipped?(w.exEn||''):'';
  $('#flashAudio').hidden=reverse&&!flashFlipped;
  $('#flashAgain').disabled=!flashFlipped;$('#flashKnown').disabled=!flashFlipped;$('#flashPrev').disabled=flashIndex===0;
  $('#flashCard').setAttribute('aria-label',flashFlipped?'Lật lại mặt trước':'Lật thẻ để xem đáp án');
}
function rateFlash(correct){
  const w=flashPool[flashIndex];if(!w||!flashFlipped)return;
  recordAttempt(w,correct);flashRatings.set(wordKey(w),correct);advanceFlash();
}
function advanceFlash(){if(flashIndex<flashPool.length){flashIndex++;flashFlipped=false;drawFlash();}}

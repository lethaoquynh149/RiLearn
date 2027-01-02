const VOCAB_DATA = [];
const STORIES_DATA = {};
const UNITS_LIST = window.UNIT_DATA || [];

UNITS_LIST.forEach(unit => {
  const existing = new Set(unit.words.map(w=>w.en.toLowerCase().trim()));
  const extra = (RI_VOCAB_EXTRA[Number(unit.id.replace('unit',''))]||[]).filter(([en])=>!existing.has(en.toLowerCase().trim())).map(([en,vi,pos])=>({en,vi,pos,extra:true,note:'Nghĩa tham khảo · từ/cụm từ xuất hiện trong Unit'}));
  [...unit.words,...extra].forEach(w => {
    VOCAB_DATA.push({
      ...w,
      deck: unit.id,
      unit: unit.id,
      deckName: unit.name
    });
  });

  if (unit.story) {
    STORIES_DATA[unit.id] = unit.story;
  }
});

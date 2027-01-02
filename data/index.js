// Content IDs are authored once. The original immutable storage alias is retained
// for old browsers and existing Supabase/LocalStorage records. Never derive a
// saved key from the current English spelling or Vietnamese meaning.
const VOCAB_DATA = [];
const UNITS_LIST = window.UNIT_DATA || [];
const VOCAB_BY_ID = new Map();
const VOCAB_BY_STORAGE_KEY = new Map();
UNITS_LIST.forEach(unit => {
  const extra = (RI_VOCAB_EXTRA[Number(unit.id.replace('unit',''))]||[]).map(([en,vi,pos,id,storageKey])=>({en,vi,pos,id,storageKey,extra:true,note:'Nghĩa tham khảo · từ/cụm từ xuất hiện trong Unit'}));
  [...unit.words,...extra].forEach(w => {
    if(!/^rl-w-[0-9]+$/.test(w.id||'')||VOCAB_BY_ID.has(w.id))throw Error('Vocabulary ID missing or duplicated: '+w.id);
    // For NEW vocabulary the fixed ID can be the storage alias; existing
    // storageKey values remain byte-for-byte compatible with v2.1 clients.
    const storageKey=w.storageKey||JSON.stringify([unit.id,'@'+w.id,'']);
    if(VOCAB_BY_STORAGE_KEY.has(storageKey))throw Error('Duplicate vocabulary storage alias: '+w.id);
    const entry={...w,storageKey,deck:unit.id,unit:unit.id,deckName:unit.name};
    VOCAB_DATA.push(entry);VOCAB_BY_ID.set(entry.id,entry);VOCAB_BY_STORAGE_KEY.set(storageKey,entry);
  });
});

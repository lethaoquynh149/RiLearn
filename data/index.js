const VOCAB_DATA = [];
const STORIES_DATA = {};
const UNITS_LIST = window.UNIT_DATA || [];

UNITS_LIST.forEach(unit => {
  unit.words.forEach(w => {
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

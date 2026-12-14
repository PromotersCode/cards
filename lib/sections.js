// מחלקות החנות. לכל מחלקה עמוד ועיצוב משלה. "קלפים" היא הראשית (עמוד הבית).
// מוצר בלי מחלקה שייך לראשית.
const SECTIONS = [
  { id: 'cards', name: 'קלפים ומשחקים', short: 'קלפים', page: '/' },
  { id: 'epoxy', name: 'מזוזות ועבודות אפוקסי', short: 'מזוזות', page: '/mezuzot.html' },
];
const MAIN = SECTIONS[0].id;
const sectionOf = p => (SECTIONS.some(s => s.id === p.section) ? p.section : MAIN);
const validSection = id => SECTIONS.some(s => s.id === id);

module.exports = { SECTIONS, MAIN, sectionOf, validSection };

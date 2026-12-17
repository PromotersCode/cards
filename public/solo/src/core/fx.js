// משוב חי במשחקים ליחיד: עטיפה דקה מעל /reactions.js (בנק התגובות המשותף לכל המשחקים באתר)
const R = () => window.Reactions;
export const soundOn = () => R()?.soundOn() ?? true;
export const setSound = on => R()?.setSound(on);
export const sounds = { click: () => R()?.play('click') };
export const good = (el, text) => R()?.good(el, text);
export const bad = (el, text, shakeEl) => R()?.bad(el, text, { shake: shakeEl });
export const toast = (kind, title, text) => R()?.toast(kind, title, text);
export const celebrate = text => R()?.win(text);

import { h } from './common.js';

const ids=d=>d.codeOrder||['shelf','map','letter'];
const labels={scripts:'כתבים',garden:'צמחים',music:'נגינה',timehall:'זמן',shelf:'ספר',map:'מפה',letter:'מכתב',stars:'טלסקופ',relic:'כד',mechanism:'גלגלים',words:'לשון',culture:'תרבות'};
const SCENES={
  timehall:{"image": "timehall-v12.webp", "desc": "חדר השעונים", "returnTo": "landing", "spots": []},
  music:{"image": "music-v12.webp", "desc": "חדר המוזיקה", "returnTo": "upperstudy", "spots": []},
  garden:{"image": "garden-v12.webp", "desc": "החממה", "returnTo": "hall2", "spots": []},
  scripts:{"image": "scripts-v12.webp", "desc": "כתבי היד", "returnTo": "study", "spots": []},
  stairs2:{image:'stairs2.webp',desc:'גרם מדרגות נוסף עולה אל האגף החדש, עם מעקה פליז ושטיח כחול.',returnTo:'landing',spots:[{to:'landing2',x:50,y:35,label:'עלייה לקומה השלישית',icon:'↑'}]},
  landing2:{image:'landing2.webp',desc:'גלריה מוארת ושלוש כניסות. חפשו את החדר המתאים למשימה.',returnTo:'stairs2',spots:[{to:'observatory',x:10,y:55,label:'כניסה שמאלית',icon:'↖'},{to:'relicroom',x:90,y:55,label:'כניסה ימנית',icon:'↗'},{to:'workshop',x:50,y:48,label:'הכניסה ממול',icon:'↑'}]},
  observatory:{image:'observatory.webp',desc:'חדר אסטרונומיה, טלסקופ פליז ומפת כוכבים.',returnTo:'landing2',spots:[{id:'stars',x:51,y:46,label:'טלסקופ הפליז',icon:'✦'}]},
  relicroom:{image:'relicroom.webp',desc:'אולם מלא מוצגים וכלי חרס, ובמרכז אמפורה על כן אבן.',returnTo:'landing2',spots:[{id:'relic',x:50,y:49,label:'האמפורה העתיקה',icon:'✦'}]},
  workshop:{image:'workshop.webp',desc:'בית מלאכה עם שולחן עבודה ומנגנון גלגלי שיניים.',returnTo:'landing2',spots:[{id:'mechanism',x:50,y:52,label:'מנגנון גלגלי השיניים',icon:'✦'}]},

  hall1:{image:'hall1.webp',desc:'מסדרון הכניסה. שתי דלתות משני הצדדים והמשך המסדרון לפניכם.',spots:[
    {to:'library',x:11.57,y:56.19,label:'דלת שמאלית',icon:'↖'},{to:'maproom',x:88.43,y:56.19,label:'דלת ימנית',icon:'↗'},{to:'hall2',x:50,y:53.51,label:'המשך המסדרון',icon:'↑'}]},
  hall2:{image:'hall2.webp',desc:'המסדרון הפנימי. התבוננו בדלתות ובפרטים שמסביב.',spots:[
    {to:'study',x:13.37,y:55.85,label:'דלת שמאלית',icon:'↖'},{locked:true,x:86.63,y:55.85,label:'דלת ימנית',icon:'×'},{locked:true,x:38.87,y:50.29,label:'דלת נוספת',icon:'×'},{locked:true,x:61.13,y:50.29,label:'דלת נוספת',icon:'×'},{to:'stairs',x:50,y:44,label:'גרם המדרגות',icon:'↑'}]},
  library:{image:'library.webp',desc:'ספרייה עתיקה מלאה בספרים. בפינה ממתינה תיבת עץ נעולה.',returnTo:'hall1',spots:[
    {id:'shelf',x:34.99,y:45.40,label:'מדף הספרים',icon:'✦'},{id:'chest',x:83.89,y:68.61,label:'תיבת הסודות',icon:'◇'}]},
  maproom:{image:'maproom.webp',desc:'מפה גדולה של ארץ ישראל, גלובוס ואטלסים מפוזרים בחדר.',returnTo:'hall1',spots:[
    {id:'map',x:58.13,y:45.78,label:'המפה העתיקה',icon:'✦'}]},
  stairs:{image:'stairs.webp',desc:'גרם המדרגות הגדול עולה לגלריה העליונה.',returnTo:'hall2',spots:[{to:'landing',x:50,y:35,label:'עלייה לגלריה',icon:'↑'}]},
  landing:{image:'landing.webp',desc:'גלריית הקומה העליונה, עם כניסה מקושתת לכל אחד משני החדרים.',returnTo:'stairs',spots:[{to:'upperstudy',x:13,y:55,label:'כניסה שמאלית',icon:'↖'},{to:'salon',x:87,y:55,label:'כניסה ימנית',icon:'↗'},{to:'stairs2',x:50,y:44,label:'המדרגות לקומה השלישית',icon:'↑'}]},
  upperstudy:{image:'upperstudy.webp',desc:'חדר המכתבים, ובו שולחן כתיבה וארונות מגירות.',returnTo:'landing',spots:[{id:'letter',x:53,y:58,label:'המכתב החתום',icon:'✦'}]},
  salon:{image:'salon.webp',desc:'טרקלין אורחים מרוהט. חפשו את החדר האחר בגלריה.',returnTo:'landing',spots:[]},
  study:{image:'studyroom.webp',desc:'חדר עבודה שקט, ובו ארון מגירות, ניירות ומכתבים.',returnTo:'hall2',spots:[
    {id:'letter',x:45.98,y:58.50,label:'המכתב על השולחן',icon:'✦'}]}
};
const STATIONS=[...[{"id": "scripts", "room": "scripts", "spot": "scripts1", "label": "רמז", "x": -13.96, "y": 4.87, "z": 1, "w": 0.57, "d": 0.57, "h": 1.3, "reach": 1.12, "model": "display", "mark": [-13.959999999999999, 4.87, 1.48]}, {"id": "scripts", "room": "scripts", "spot": "scripts2", "label": "רמז", "x": -9.57, "y": 4.87, "z": 1, "w": 0.57, "d": 0.57, "h": 1.3, "reach": 1.12, "model": "display", "mark": [-9.569999999999999, 4.87, 1.48]}, {"id": "scripts", "room": "scripts", "spot": "scripts3", "label": "רמז", "x": -13.83, "y": 9.44, "z": 1, "w": 0.57, "d": 0.57, "h": 1.3, "reach": 1.12, "model": "display", "mark": [-13.83, 9.440000000000001, 1.48]}, {"id": "scripts", "room": "scripts", "spot": "scripts4", "label": "רמז", "x": -9.57, "y": 9.44, "z": 1, "w": 0.57, "d": 0.57, "h": 1.3, "reach": 1.12, "model": "display", "mark": [-9.569999999999999, 9.440000000000001, 1.48]}, {"id": "garden", "room": "garden", "spot": "garden1", "label": "רמז", "x": -7.83, "y": 4.87, "z": 1, "w": 0.57, "d": 0.57, "h": 1.3, "reach": 1.12, "model": "display", "mark": [-7.829999999999999, 4.87, 1.48]}, {"id": "garden", "room": "garden", "spot": "garden2", "label": "רמז", "x": -3.54, "y": 4.87, "z": 1, "w": 0.57, "d": 0.57, "h": 1.3, "reach": 1.12, "model": "display", "mark": [-3.54, 4.87, 1.48]}, {"id": "garden", "room": "garden", "spot": "garden3", "label": "רמז", "x": -7.83, "y": 9.44, "z": 1, "w": 0.57, "d": 0.57, "h": 1.3, "reach": 1.12, "model": "display", "mark": [-7.829999999999999, 9.440000000000001, 1.48]}, {"id": "garden", "room": "garden", "spot": "garden4", "label": "רמז", "x": -3.54, "y": 9.44, "z": 1, "w": 0.57, "d": 0.57, "h": 1.3, "reach": 1.12, "model": "display", "mark": [-3.54, 9.440000000000001, 1.48]}, {"id": "music", "room": "music", "spot": "music1", "label": "רמז", "x": -12.13, "y": 27.08, "z": 4.2, "w": 0.57, "d": 0.57, "h": 1.3, "reach": 1.12, "model": "display", "mark": [-12.13, 27.080000000000002, 4.68]}, {"id": "music", "room": "music", "spot": "music2", "label": "רמז", "x": -7.99, "y": 27.08, "z": 4.2, "w": 0.57, "d": 0.57, "h": 1.3, "reach": 1.12, "model": "display", "mark": [-7.99, 27.080000000000002, 4.68]}, {"id": "music", "room": "music", "spot": "music3", "label": "רמז", "x": -12.13, "y": 31.34, "z": 4.2, "w": 0.57, "d": 0.57, "h": 1.3, "reach": 1.12, "model": "display", "mark": [-12.13, 31.340000000000003, 4.68]}, {"id": "music", "room": "music", "spot": "music4", "label": "רמז", "x": -8.27, "y": 31.34, "z": 4.2, "w": 0.57, "d": 0.57, "h": 1.3, "reach": 1.12, "model": "display", "mark": [-8.27, 31.340000000000003, 4.68]}, {"id": "timehall", "room": "timehall", "spot": "timehall1", "label": "רמז", "x": -6.53, "y": 27.08, "z": 4.2, "w": 0.57, "d": 0.57, "h": 1.3, "reach": 1.12, "model": "display", "mark": [-6.53, 27.080000000000002, 4.68]}, {"id": "timehall", "room": "timehall", "spot": "timehall2", "label": "רמז", "x": -4.005, "y": 27.08, "z": 4.2, "w": 0.57, "d": 0.57, "h": 1.3, "reach": 1.12, "model": "display", "mark": [-4.005000000000001, 27.080000000000002, 4.68]}, {"id": "timehall", "room": "timehall", "spot": "timehall3", "label": "רמז", "x": -6.53, "y": 31.34, "z": 4.2, "w": 0.57, "d": 0.57, "h": 1.3, "reach": 1.12, "model": "display", "mark": [-6.53, 31.340000000000003, 4.68]}, {"id": "timehall", "room": "timehall", "spot": "timehall4", "label": "רמז", "x": -2.52, "y": 31.34, "z": 4.2, "w": 0.57, "d": 0.57, "h": 1.3, "reach": 1.12, "model": "display", "mark": [-2.52, 31.340000000000003, 4.68]}],
 {
  "id": "shelf",
  "room": "library",
  "spot": "shelf1",
  "label": "הספרים על המדף",
  "x": -13.95,
  "y": -7.8,
  "z": 1.9,
  "w": 0.58,
  "d": 1.35,
  "h": 1.55,
  "reach": 1.25,
  "model": null,
  "mark": [
   -13.63,
   -7.8,
   2.0
  ]
 },
 {
  "id": "shelf",
  "room": "library",
  "spot": "shelf2",
  "label": "ספר הקלף הפתוח",
  "x": -10.9,
  "y": -9.9,
  "z": 1.04,
  "w": 0.78,
  "d": 0.78,
  "h": 1.65,
  "reach": 1.15,
  "model": "book",
  "mark": [
   -10.9,
   -9.9,
   1.54
  ]
 },
 {
  "id": "shelf",
  "room": "library",
  "spot": "shelf3",
  "label": "חותם הנחושת",
  "x": -4.2,
  "y": -5.15,
  "z": 1.04,
  "w": 0.78,
  "d": 0.78,
  "h": 1.65,
  "reach": 1.15,
  "model": "seal",
  "mark": [
   -4.2,
   -5.15,
   1.54
  ]
 },
 {
  "id": "map",
  "room": "maproom",
  "spot": "map1",
  "label": "המפה העתיקה",
  "x": 14.37,
  "y": -7.35,
  "z": 2.08,
  "w": 0.26,
  "d": 3.54,
  "h": 2.2,
  "reach": 1.25,
  "model": null,
  "mark": [
   14.2,
   -7.35,
   2.08
  ]
 },
 {
  "id": "map",
  "room": "maproom",
  "spot": "map2",
  "label": "מצפן הפליז",
  "x": 4.3,
  "y": -5.65,
  "z": 1.04,
  "w": 0.78,
  "d": 0.78,
  "h": 1.65,
  "reach": 1.15,
  "model": "compass",
  "mark": [
   4.3,
   -5.65,
   1.54
  ]
 },
 {
  "id": "map",
  "room": "maproom",
  "spot": "map3",
  "label": "יומן המסעות",
  "x": 6.7,
  "y": -9.78,
  "z": 1.04,
  "w": 0.78,
  "d": 0.78,
  "h": 1.65,
  "reach": 1.15,
  "model": "book",
  "mark": [
   6.7,
   -9.78,
   1.54
  ]
 },
 {
  "id": "words",
  "room": "study",
  "spot": "words1",
  "label": "המכתב על שולחן הכתיבה",
  "x": -9.22,
  "y": -0.55,
  "z": 1.02,
  "w": 0.57,
  "d": 0.44,
  "h": 0.22,
  "reach": 1.25,
  "model": null,
  "mark": [
   -9.22,
   -0.55,
   1.19
  ]
 },
 {
  "id": "words",
  "room": "study",
  "spot": "words2",
  "label": "קולמוס הסופר",
  "x": -4.4,
  "y": -2.55,
  "z": 1.04,
  "w": 0.78,
  "d": 0.78,
  "h": 1.65,
  "reach": 1.15,
  "model": "quill",
  "mark": [
   -4.4,
   -2.55,
   1.54
  ]
 },
 {
  "id": "words",
  "room": "study",
  "spot": "words3",
  "label": "לוח האותיות",
  "x": -12.9,
  "y": 2.35,
  "z": 1.04,
  "w": 0.78,
  "d": 0.78,
  "h": 1.65,
  "reach": 1.15,
  "model": "tablet",
  "mark": [
   -12.9,
   2.35,
   1.54
  ]
 },
 {
  "id": "letter",
  "room": "upperstudy",
  "spot": "letter1",
  "label": "המכתב החתום על השולחן",
  "x": -10.02,
  "y": 22,
  "z": 4.205,
  "w": 0.4,
  "d": 0.58,
  "h": 0.24,
  "reach": 1.25,
  "model": null,
  "mark": [
   -10.02,
   22,
   4.4
  ]
 },
 {
  "id": "letter",
  "room": "upperstudy",
  "spot": "letter2",
  "label": "גליל הצופן",
  "x": -6.1,
  "y": 24.25,
  "z": 4.24,
  "w": 0.78,
  "d": 0.78,
  "h": 1.65,
  "reach": 1.15,
  "model": "scroll",
  "mark": [
   -6.1,
   24.25,
   4.74
  ]
 },
 {
  "id": "letter",
  "room": "upperstudy",
  "spot": "letter3",
  "label": "קופסת החותמות",
  "x": -7.3,
  "y": 19.5,
  "z": 4.24,
  "w": 0.78,
  "d": 0.78,
  "h": 1.65,
  "reach": 1.15,
  "model": "seal",
  "mark": [
   -7.3,
   19.5,
   4.74
  ]
 },
 {
  "id": "culture",
  "room": "salon",
  "spot": "culture1",
  "label": "ספר האורחים על השולחן",
  "x": 8.9,
  "y": 21.9,
  "z": 3.94,
  "w": 1.65,
  "d": 2.1,
  "h": 0.8,
  "reach": 1.25,
  "model": null,
  "mark": [
   8.96,
   21.95,
   4.2
  ]
 },
 {
  "id": "culture",
  "room": "salon",
  "spot": "culture2",
  "label": "גביע המסורת",
  "x": 6.4,
  "y": 24.3,
  "z": 4.24,
  "w": 0.78,
  "d": 0.78,
  "h": 1.65,
  "reach": 1.15,
  "model": "vase",
  "mark": [
   6.4,
   24.3,
   4.74
  ]
 },
 {
  "id": "culture",
  "room": "salon",
  "spot": "culture3",
  "label": "שעון הדורות",
  "x": 10.3,
  "y": 19.6,
  "z": 4.24,
  "w": 0.78,
  "d": 0.78,
  "h": 1.65,
  "reach": 1.15,
  "model": "clock",
  "mark": [
   10.3,
   19.6,
   4.74
  ]
 },
 {
  "id": "stars",
  "room": "observatory",
  "spot": "stars1",
  "label": "טלסקופ הפליז",
  "x": -10.25,
  "y": 36.8,
  "z": 8.13,
  "w": 1.85,
  "d": 1.6,
  "h": 1.92,
  "reach": 1.25,
  "model": null,
  "mark": [
   -10.25,
   36.8,
   8.78
  ]
 },
 {
  "id": "stars",
  "room": "observatory",
  "spot": "stars2",
  "label": "כדור השמיים",
  "x": -6.4,
  "y": 39.3,
  "z": 7.44,
  "w": 0.78,
  "d": 0.78,
  "h": 1.65,
  "reach": 1.15,
  "model": "orb",
  "mark": [
   -6.4,
   39.3,
   7.94
  ]
 },
 {
  "id": "stars",
  "room": "observatory",
  "spot": "stars3",
  "label": "לוח גרמי השמיים",
  "x": -7.6,
  "y": 34.0,
  "z": 7.44,
  "w": 0.78,
  "d": 0.78,
  "h": 1.65,
  "reach": 1.15,
  "model": "tablet",
  "mark": [
   -7.6,
   34.0,
   7.94
  ]
 },
 {
  "id": "relic",
  "room": "relicroom",
  "spot": "relic1",
  "label": "האמפורה על כן האבן",
  "x": 10.1,
  "y": 36.8,
  "z": 7.9,
  "w": 1.35,
  "d": 1.35,
  "h": 1.95,
  "reach": 1.25,
  "model": null,
  "mark": [
   10.1,
   36.8,
   8.48
  ]
 },
 {
  "id": "relic",
  "room": "relicroom",
  "spot": "relic2",
  "label": "גביע החרס",
  "x": 6.4,
  "y": 39.3,
  "z": 7.44,
  "w": 0.78,
  "d": 0.78,
  "h": 1.65,
  "reach": 1.15,
  "model": "vase",
  "mark": [
   6.4,
   39.3,
   7.94
  ]
 },
 {
  "id": "relic",
  "room": "relicroom",
  "spot": "relic3",
  "label": "לוח הכתובת",
  "x": 7.6,
  "y": 34.0,
  "z": 7.44,
  "w": 0.78,
  "d": 0.78,
  "h": 1.65,
  "reach": 1.15,
  "model": "tablet",
  "mark": [
   7.6,
   34.0,
   7.94
  ]
 },
 {
  "id": "mechanism",
  "room": "workshop",
  "spot": "mechanism1",
  "label": "מנגנון גלגלי השיניים",
  "x": 0,
  "y": 46.05,
  "z": 7.86,
  "w": 1.55,
  "d": 0.8,
  "h": 1.08,
  "reach": 1.25,
  "model": null,
  "mark": [
   0,
   46.02,
   8.48
  ]
 },
 {
  "id": "mechanism",
  "room": "workshop",
  "spot": "mechanism2",
  "label": "שעון הממציא",
  "x": -2.65,
  "y": 42.15,
  "z": 7.44,
  "w": 0.78,
  "d": 0.78,
  "h": 1.65,
  "reach": 1.15,
  "model": "clock",
  "mark": [
   -2.65,
   42.15,
   7.94
  ]
 },
 {
  "id": "mechanism",
  "room": "workshop",
  "spot": "mechanism3",
  "label": "מצפן הסדנה",
  "x": 2.65,
  "y": 44.2,
  "z": 7.44,
  "w": 0.78,
  "d": 0.78,
  "h": 1.65,
  "reach": 1.15,
  "model": "compass",
  "mark": [
   2.65,
   44.2,
   7.94
  ]
 },
 {
  "id": "shelf",
  "room": "library",
  "spot": "shelf4",
  "label": "ספר על שולחן הכתיבה",
  "x": -10.16,
  "y": -7.75,
  "z": 1.03,
  "w": 0.5,
  "d": 0.36,
  "h": 0.25,
  "reach": 1.35,
  "model": null,
  "mark": [
   -10.16,
   -7.75,
   1.19
  ]
 },
 {
  "id": "shelf",
  "room": "library",
  "spot": "shelf5",
  "label": "גלובוס דקורטיבי",
  "x": -6.65,
  "y": -4.26,
  "z": 1.19,
  "w": 0.48,
  "d": 0.5,
  "h": 0.5,
  "reach": 1.35,
  "model": null,
  "mark": [
   -6.65,
   -4.26,
   1.51
  ]
 },
 {
  "id": "shelf",
  "room": "library",
  "spot": "shelf6",
  "label": "הכורסה ליד האח",
  "x": -12.56,
  "y": -5.7,
  "z": 0.84,
  "w": 1.1,
  "d": 1.15,
  "h": 0.95,
  "reach": 1.35,
  "model": null,
  "mark": [
   -12.56,
   -5.7,
   1.43
  ]
 },
 {
  "id": "map",
  "room": "maproom",
  "spot": "map4",
  "label": "אטלס פתוח",
  "x": 9.46,
  "y": -7.6,
  "z": 1.03,
  "w": 0.9,
  "d": 0.6,
  "h": 0.25,
  "reach": 1.45,
  "model": null,
  "mark": [
   9.46,
   -7.6,
   1.19
  ]
 },
 {
  "id": "map",
  "room": "maproom",
  "spot": "map5",
  "label": "הגלובוס",
  "x": 13.15,
  "y": -5.2,
  "z": 1.44,
  "w": 0.88,
  "d": 0.88,
  "h": 0.85,
  "reach": 1.35,
  "model": null,
  "mark": [
   13.15,
   -5.2,
   1.98
  ]
 },
 {
  "id": "map",
  "room": "maproom",
  "spot": "map6",
  "label": "אדן החלון",
  "x": 10.3,
  "y": -10.64,
  "z": 1.0,
  "w": 1.8,
  "d": 0.25,
  "h": 0.35,
  "reach": 1.35,
  "model": null,
  "mark": [
   10.3,
   -10.37,
   1.12
  ]
 },
 {
  "id": "words",
  "room": "study",
  "spot": "words4",
  "label": "מגירת מסמכים",
  "x": -14.12,
  "y": -2.47,
  "z": 1.27,
  "w": 0.25,
  "d": 1.3,
  "h": 0.7,
  "reach": 1.35,
  "model": null,
  "mark": [
   -13.95,
   -2.47,
   1.32
  ]
 },
 {
  "id": "words",
  "room": "study",
  "spot": "words5",
  "label": "צרור המכתבים על המזנון",
  "x": -6.28,
  "y": 3.0,
  "z": 1.48,
  "w": 0.65,
  "d": 0.45,
  "h": 0.2,
  "reach": 1.35,
  "model": null,
  "mark": [
   -6.28,
   2.9,
   1.66
  ]
 },
 {
  "id": "words",
  "room": "study",
  "spot": "words6",
  "label": "מכתב ממוסגר",
  "x": -9.6,
  "y": 3.25,
  "z": 2.2,
  "w": 0.68,
  "d": 0.2,
  "h": 0.85,
  "reach": 1.35,
  "model": null,
  "mark": [
   -9.6,
   3.09,
   2.2
  ]
 },
 {
  "id": "letter",
  "room": "upperstudy",
  "spot": "letter4",
  "label": "ארון המגירות הדרומי",
  "x": -12.04,
  "y": 20.1,
  "z": 4.5,
  "w": 0.22,
  "d": 1.5,
  "h": 1.8,
  "reach": 1.35,
  "model": null,
  "mark": [
   -11.86,
   20.1,
   4.5
  ]
 },
 {
  "id": "letter",
  "room": "upperstudy",
  "spot": "letter5",
  "label": "ארון המגירות הצפוני",
  "x": -12.04,
  "y": 23.8,
  "z": 4.5,
  "w": 0.22,
  "d": 1.5,
  "h": 1.8,
  "reach": 1.35,
  "model": null,
  "mark": [
   -11.86,
   23.8,
   4.5
  ]
 },
 {
  "id": "letter",
  "room": "upperstudy",
  "spot": "letter6",
  "label": "מסגרת החלון",
  "x": -10.75,
  "y": 25.46,
  "z": 4.28,
  "w": 1.2,
  "d": 0.25,
  "h": 0.3,
  "reach": 1.35,
  "model": null,
  "mark": [
   -10.75,
   25.24,
   4.45
  ]
 },
 {
  "id": "culture",
  "room": "salon",
  "spot": "culture4",
  "label": "כרית הספה",
  "x": 11.75,
  "y": 22.7,
  "z": 3.76,
  "w": 1.0,
  "d": 0.91,
  "h": 0.4,
  "reach": 1.45,
  "model": null,
  "mark": [
   11.52,
   22.7,
   4.02
  ]
 },
 {
  "id": "culture",
  "room": "salon",
  "spot": "culture5",
  "label": "אדן החלון המזרחי",
  "x": 10.75,
  "y": 25.46,
  "z": 4.28,
  "w": 1.3,
  "d": 0.25,
  "h": 0.3,
  "reach": 1.35,
  "model": null,
  "mark": [
   10.75,
   25.24,
   4.45
  ]
 },
 {
  "id": "culture",
  "room": "salon",
  "spot": "culture6",
  "label": "אדן החלון המערבי",
  "x": 7.0,
  "y": 25.46,
  "z": 4.28,
  "w": 1.3,
  "d": 0.25,
  "h": 0.3,
  "reach": 1.35,
  "model": null,
  "mark": [
   7.0,
   25.24,
   4.45
  ]
 },
 {
  "id": "stars",
  "room": "observatory",
  "spot": "stars4",
  "label": "דגם מערכת השמש",
  "x": -11.65,
  "y": 34.08,
  "z": 8.01,
  "w": 0.9,
  "d": 0.64,
  "h": 0.9,
  "reach": 1.45,
  "model": null,
  "mark": [
   -11.65,
   34.08,
   8.5
  ]
 },
 {
  "id": "stars",
  "room": "observatory",
  "spot": "stars5",
  "label": "מפת השמיים",
  "x": -12.6,
  "y": 36.8,
  "z": 8.55,
  "w": 0.27,
  "d": 1.55,
  "h": 1.2,
  "reach": 1.45,
  "model": null,
  "mark": [
   -12.4,
   36.8,
   8.55
  ]
 },
 {
  "id": "stars",
  "room": "observatory",
  "spot": "stars6",
  "label": "מסגרת החלון הצפוני",
  "x": -10.57,
  "y": 40.38,
  "z": 7.44,
  "w": 1.35,
  "d": 0.25,
  "h": 0.35,
  "reach": 1.35,
  "model": null,
  "mark": [
   -10.57,
   40.16,
   7.58
  ]
 },
 {
  "id": "relic",
  "room": "relicroom",
  "spot": "relic4",
  "label": "כלי חרס בתצוגה הדרומית",
  "x": 12.22,
  "y": 34.42,
  "z": 7.9,
  "w": 0.65,
  "d": 1.8,
  "h": 0.95,
  "reach": 1.45,
  "model": null,
  "mark": [
   11.98,
   34.42,
   8.25
  ]
 },
 {
  "id": "relic",
  "room": "relicroom",
  "spot": "relic5",
  "label": "כלי חרס בתצוגה הצפונית",
  "x": 12.22,
  "y": 39.15,
  "z": 7.9,
  "w": 0.65,
  "d": 1.8,
  "h": 0.95,
  "reach": 1.45,
  "model": null,
  "mark": [
   11.98,
   39.15,
   8.32
  ]
 },
 {
  "id": "relic",
  "room": "relicroom",
  "spot": "relic6",
  "label": "מסגרת החלון",
  "x": 6.870000000000001,
  "y": 40.38,
  "z": 7.44,
  "w": 1.35,
  "d": 0.25,
  "h": 0.35,
  "reach": 1.35,
  "model": null,
  "mark": [
   6.87,
   40.16,
   7.58
  ]
 },
 {
  "id": "mechanism",
  "room": "workshop",
  "spot": "mechanism4",
  "label": "ארון כלי העבודה המערבי",
  "x": -3.35,
  "y": 44.8,
  "z": 7.7,
  "w": 0.25,
  "d": 1.7,
  "h": 1.7,
  "reach": 1.35,
  "model": null,
  "mark": [
   -3.14,
   44.8,
   7.7
  ]
 },
 {
  "id": "mechanism",
  "room": "workshop",
  "spot": "mechanism5",
  "label": "ארון כלי העבודה המזרחי",
  "x": 3.35,
  "y": 45.5,
  "z": 7.7,
  "w": 0.25,
  "d": 1.3,
  "h": 1.7,
  "reach": 1.35,
  "model": null,
  "mark": [
   3.14,
   45.5,
   7.7
  ]
 },
 {
  "id": "mechanism",
  "room": "workshop",
  "spot": "mechanism6",
  "label": "מסגרת חלון הסדנה",
  "x": -2.35,
  "y": 48.06,
  "z": 7.44,
  "w": 1.35,
  "d": 0.25,
  "h": 0.35,
  "reach": 1.35,
  "model": null,
  "mark": [
   -2.35,
   47.86,
   7.58
  ]
 }
]
;
const CSS = `
.manor .m-hint-plan{position:relative;margin:12px 16px;height:clamp(150px,24vw,240px);border:2px solid #988665;border-radius:8px;background:repeating-linear-gradient(90deg,#ba9a6e22 0 1px,transparent 1px 28px),repeating-linear-gradient(0deg,#ba9a6e22 0 1px,transparent 1px 28px),#36372c}.manor .m-clue-dot{position:absolute;transform:translate(-50%,-50%);height:34px;width:34px;min-height:34px;border-radius:50%;background:#4a3d1b;color:#ffdc6b;border:2px solid #ffdc6b;box-shadow:0 0 12px #ffd65a99;cursor:pointer;padding:0;font-size:15px;line-height:1}
.manor .m-spot.guided,.manor .m-tabs button.guided{background:#ffd878;color:#221a08;border-color:#fff7b2;box-shadow:0 0 0 6px #f8d36b55}.manor .m-rescue{color:#f4d57f}

.manor{--m-bg:#191916;--m-panel:#25231f;--m-line:#454034;--m-ink:#f6f0dc;--m-muted:#c9beaa;--m-accent:#e6c778;--m-green:#6dc598;color:var(--m-ink);background:var(--m-bg);border:1px solid var(--m-line);border-radius:22px;overflow:hidden;box-shadow:0 16px 40px #0005;}
.manor *{box-sizing:border-box}.manor .m-head{padding:17px 20px 13px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;background:linear-gradient(130deg,#252a23,#2e281f)}
.manor .m-eyebrow{color:var(--m-accent);font-weight:700;font-size:.94rem;margin:0}.manor h1{font-size:clamp(1.6rem,4.5vw,2.5rem);line-height:1.16;margin:2px 0 0;color:#fff1d5}
.manor .m-sub{font-size:.94rem;color:var(--m-muted);margin:4px 0 0}.manor .m-progress{display:grid;gap:6px;min-width:150px}.manor .m-progress label{color:var(--m-muted);font-weight:600;font-size:.92rem}
.manor progress{width:100%;height:10px;appearance:none;border:0;border-radius:999px;overflow:hidden;background:#4a463b}.manor progress::-webkit-progress-bar{background:#4a463b}.manor progress::-webkit-progress-value{background:var(--m-accent)}.manor progress::-moz-progress-bar{background:var(--m-accent)}
.manor .m-scene{position:relative;width:100%;aspect-ratio:8/5;overflow:hidden;background:#342f28;direction:ltr}
.manor .m-scene img{width:100%;height:100%;display:block;object-fit:contain}
.manor .m-scene:after{content:'';position:absolute;inset:0;pointer-events:none;box-shadow:inset 0 -32px 50px #0004}
.manor .m-spot{position:absolute;z-index:1;transform:translate(-50%,-50%);width:44px;height:44px;min-height:44px;border-radius:50%;padding:0;display:grid;place-items:center;background:#171911dc;color:#fff5d5;border:2px solid #f2d584;box-shadow:0 0 0 5px #f9d78827,0 5px 14px #0009;font-weight:800;line-height:1;transition:background .15s,box-shadow .15s;cursor:pointer}
.manor .m-spot:hover,.manor .m-spot.active{background:#e7c77b;color:#2a2218;box-shadow:0 0 0 7px #ffe09a55,0 5px 14px #0009}
.manor .m-spot.done{background:#1e6044;border-color:#a6efb9;color:#fff;box-shadow:0 0 0 5px #a6efb955}
.manor .m-spot span{position:absolute;top:calc(100% + 7px);right:50%;transform:translateX(50%);white-space:nowrap;background:#161711e8;color:#fff6da;border:1px solid #e2c77e66;border-radius:6px;padding:4px 8px;font-weight:650;font-size:.78rem;direction:rtl;pointer-events:none}
.manor button:focus-visible,.manor input:focus-visible{outline:3px solid #fff2bb;outline-offset:3px}
.manor .m-lower{display:grid;grid-template-columns:minmax(0,1fr) minmax(220px,290px);gap:14px;padding:15px}
.manor .m-puzzle,.manor .m-journal{min-width:0;border:1px solid var(--m-line);border-radius:15px;background:var(--m-panel);padding:16px}
.manor .m-lower h2{font-size:1.25rem;font-weight:700;color:#fff1d7;margin:0 0 7px}.manor .m-lower p{margin:6px 0 12px}.manor .m-journal h2{font-size:1.1rem}
.manor .m-tabs{display:flex;flex-wrap:wrap;gap:7px;padding:11px 14px 0}.manor .m-tabs button{flex:1 1 115px;min-height:42px;border:1px solid var(--m-line);background:#302c23;color:var(--m-ink);font-size:.93rem;padding:8px 7px}
.manor .m-tabs button.active{background:var(--m-accent);color:#292315;border-color:var(--m-accent)}.manor .m-tabs button.done:not(.active){color:var(--m-green);border-color:#477c5f}
.manor .m-choice{display:grid;gap:9px;grid-template-columns:repeat(2,minmax(0,1fr));margin-top:12px}
.manor .m-choice button,.manor button.m-secondary{background:#3a362c;color:var(--m-ink);border:1px solid #6c6048;min-height:46px;font-weight:650;white-space:normal}
.manor .m-choice button:hover:not(:disabled),.manor button.m-secondary:hover:not(:disabled){background:#504633}
.manor .m-actions{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:13px}
.manor button.m-primary{background:var(--m-accent);color:#282115;border:1px solid #e6c778;min-height:46px}
.manor button:disabled{cursor:not-allowed;opacity:.52}
.manor .m-paper{background:#e8d2a0;color:#392519;border:1px solid #b29053;border-radius:8px;padding:16px 19px;font-weight:600;line-height:1.8;margin:10px 0;box-shadow:inset 0 0 22px #886c3a33}
.manor .m-paper div{white-space:pre-wrap}
.manor .m-order{display:flex;flex-wrap:wrap;gap:7px;border:1px dashed #8a794d;border-radius:10px;padding:8px;align-items:center;min-height:53px;margin-top:10px}
.manor .m-order span{background:#bfa46a;color:#292115;border-radius:6px;padding:6px 10px;font-weight:800}.manor .m-order span.empty{background:none;color:var(--m-muted);font-weight:500}
.manor .m-feedback{border-radius:8px;padding:9px 11px;background:#363125;color:#f4e4b7;min-height:38px;margin-top:10px;line-height:1.5}
.manor .m-feedback.bad{color:#ffb8a4;background:#4b2d25}.manor .m-feedback.good{color:#bbf4ca;background:#254e39}
.manor .m-tokens{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:12px}
.manor .m-token{text-align:center;border:1px solid #65583d;border-radius:10px;background:#1d1c18;padding:7px 4px;color:var(--m-muted);font-size:.83rem}
.manor .m-token strong{display:block;font-variant-numeric:tabular-nums;font-size:1.8rem;color:var(--m-accent);line-height:1.15;margin-bottom:3px}
.manor .m-token.found{border-color:#9ac8a2;background:#243c2e}.manor .m-token.found strong{color:#a8e4ba}
.manor .m-note{font-size:.92rem;color:var(--m-muted);margin:12px 0 0}.manor .m-pin{font-size:1.4rem!important;letter-spacing:.4em;direction:ltr;text-align:center;width:min(220px,100%);max-width:100%;background:#161612!important;color:#f9d991!important;border:1px solid #958356!important;padding:8px;min-height:44px}
.manor .m-celebrate{border:1px solid #e6c778;border-radius:14px;background:linear-gradient(130deg,#334c36,#302b1e);padding:20px;color:#fff1d5}
.manor .m-celebrate h2{color:#f5d784;font-size:1.55rem}
@media(max-width:700px){.manor{border-radius:12px}.manor .m-head{padding:12px}.manor .m-progress{min-width:110px}.manor .m-lower{grid-template-columns:1fr;padding:10px}.manor .m-puzzle,.manor .m-journal{padding:12px}.manor .m-spot{width:38px;height:38px;min-height:38px}.manor .m-spot span{display:none}.manor .m-tabs{padding:9px 10px 0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}.manor .m-tabs button{min-width:0}.manor .m-choice{gap:7px}.manor .m-choice button{padding:8px 6px}.manor .m-head{gap:7px}.manor .m-sub{font-size:.85rem}}
.manor .m-mission{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:12px;align-items:center;padding:15px 20px;background:#342f24;border-top:1px solid #554b38;border-bottom:1px solid #554b38}
.manor .m-mission h2{font-size:clamp(1.15rem,3vw,1.5rem);margin:4px 0;color:#ffe5a3;line-height:1.35}
.manor .m-mission p{margin:0;color:#e4d9c1;font-size:.93rem;line-height:1.5}
.manor .m-status{font-size:.85rem;font-weight:800;color:#e6c778}.manor .m-status.arrived{color:#a5e5b8}
.manor .m-location{padding:10px 16px;display:flex;gap:6px;align-items:center;justify-content:space-between;background:#302a21;font-size:.94rem}
.manor .m-location strong{color:#fff4dc}.manor .m-location span{color:#c8baa0}
.manor .m-spot.locked{border-color:#b7ab96;color:#c6bba6;background:#1b1b1ab9;box-shadow:0 0 0 4px #b7ab9622}
.manor .m-tabs button.exit{border-color:#a38a58;background:#30291f}.manor .m-tabs button.locked{opacity:.75}
.manor .m-roomcopy{font-size:.98rem;color:#e5d7bf;line-height:1.65}
.manor .m-scene{isolation:isolate}.manor .m-scene img{user-select:none}
.manor .m-spot span{font-size:clamp(.7rem,1.5vw,.84rem)}
@media(max-width:700px){.manor .m-mission{padding:12px;grid-template-columns:1fr;gap:4px}.manor .m-location{padding:8px 12px}.manor .m-location span{font-size:.77rem}}
`;
function installCSS(){
  if(document.getElementById('manor-style'))return;
  document.head.append(h('style',{id:'manor-style'},CSS));
}
export default function createManor(root,api){
  installCSS();
  let state=null,selected=null,order=[],pin='',pending=false,localError='',notice='',clockOffset=0,lastAuto=0;
  const jump=id=>{
    selected=id;order=[];pin='';localError='';notice='';draw();
    root.querySelector('.m-puzzle')?.scrollIntoView({behavior:'smooth',block:'nearest'});
  };
  async function send(action){
    if(pending||!state||state.data.over)return;
    pending=true;localError='';notice='';draw();
    try{
      await api.act(action);
      if(action.type==='answer'){order=[];if(state.data.layout>=6&&state.data.mission?.id===action.id&&state.data.mission?.questionId!==action.questionId){selected=null;notice=state.data.layout>=7?'נכון! נשארו '+state.data.roomClues?.remaining+' רמזים בחדר.':'נכון! חפשו את '+state.data.mission.spotLabel;}}
      if(action.type==='rescue_reward'||action.type==='rescue_skip')selected=null;
      if(action.type==='unlock')pin='';
    }catch(e){localError=e?.message||'הפעולה לא נשמרה. נסו שוב.';}
    finally{pending=false;draw();}
  }
  function clickSpot(o){
    if(pending||state.data.over)return;
    if(o.locked){notice='הדלת נעולה. חדר זה עדיין אינו חלק מהמסע.';selected=null;draw();return;}
    if(o.to){send({type:'move',to:o.to});return;}
    if(o.spot){const m=state.data.mission;if(state.data.layout>=7?!(state.data.clueSpots||[]).includes(o.spot):o.spot!==m?.spot){notice=state.data.layout>=7?'הרמז אינו פעיל':'חפשו את '+(m?.spotLabel||'החפץ הנכון');selected=null;draw();return;}jump(o.id);send({type:'inspect',id:o.id,spot:o.spot,questionId:m.questionId,x:o.wx,y:o.wy});return;}
    jump(o.id);
  }
  function exit(d){const scene=SCENES[d.location];if(scene.returnTo||d.location==='hall2')send({type:'move',to:scene.returnTo||'hall1'});}
  function taskPanel(d){
    const scene=SCENES[d.location];
    const back=()=>h('button',{class:'m-primary',disabled:pending,onclick:()=>exit(d)},'יציאה למסדרון');
    if(d.over)return h('div',{class:'m-celebrate',role:'status'},h('h2',{},'🏆 פתחתם את תיבת הסודות!'),h('p',{},'חקרתם את הווילה, פתרתם את כל שאלות החדרים ואספתם את הקוד. מצאתם את המפתח הראשון לווילה.'));
    if(!selected){
      if(d.location.startsWith('hall')||['stairs','landing','stairs2','landing2'].includes(d.location))return h('div',{},h('h2',{},d.locationName),h('p',{class:'m-roomcopy'},scene.desc),h('p',{},'בחרו דלת בתמונה כדי לגלות מה נמצא מאחוריה. חפשו את החדר המבוקש. אם תתעכבו, שאלת דרך תוכל לעזור לכם.'));
      return h('div',{},h('h2',{},d.locationName),h('p',{class:'m-roomcopy'},scene.desc),
        d.mission.arrived?h('p',{class:'m-status arrived'},'מצאתם את החדר הנכון! חפשו את הסימונים הצהובים ולחצו על אחד מהם.'):h('p',{},'המשימה הנוכחית מחכה בחדר אחר. חזרו למסדרון והמשיכו לחפש.'),
        h('div',{class:'m-actions'},back()));
    }
    if(selected==='rescue'){
      const r=d.rescue,m=d.mission;
      const action=(type,extra={})=>send({type,mission:m.id,...extra});
      if(r?.phase==='reward')return h('div',{},h('h2',{},'הרווחתם קפיצת דרך!'),h('p',{},'בחרו אם להגיע ליד הכניסה או לקבל הכוונה.'),h('div',{class:'m-actions'},h('button',{class:'m-primary',disabled:pending,onclick:()=>action('rescue_reward',{reward:'jump'})},'קפיצת הדרך'),h('button',{class:'m-secondary',disabled:pending,onclick:()=>action('rescue_reward',{reward:'guide'})},'חצי הכוונה')));
      if(r?.phase==='question')return h('div',{},h('h2',{},'שאלת הדרך'),h('p',{},r.question),h('div',{class:'m-choice'},r.options.map(opt=>h('button',{disabled:pending,onclick:()=>action('rescue_answer',{token:r.token,answer:opt})},opt))),h('div',{class:'m-actions'},h('button',{class:'m-secondary',disabled:pending,onclick:()=>action('rescue_skip')},'אמשיך לחפש בעצמי')));
      return h('div',{},h('h2',{},'שאלת הדרך'),h('p',{},pending?'מכינים שאלה…':d.feedback?.id==='rescue'?d.feedback.text:'אפשר להמשיך לחפש.'),!pending?h('button',{class:'m-primary',onclick:()=>{selected=null;draw();}},'המשך המסע'):null);
    }
    if(selected==='chest'){
      if(d.location!=='library'||d.mission.id!=='chest')return h('div',{},h('h2',{},'תיבת הסודות'),h('p',{},'התיבה נעולה. זכרו היכן היא נמצאת — יהיה עליכם לחזור אליה לאחר פתרון כל שאלות החדרים.'),back());
      const form=h('form',{class:'m-actions',onsubmit:e=>{e.preventDefault();if(pin.length===ids(d).length)send({type:'unlock',code:pin});}});
      const inp=h('input',{class:'m-pin',type:'text',inputmode:'numeric',maxlength:ids(d).length,autocomplete:'off',pattern:'[0-9]{'+ids(d).length+'}',value:pin,'aria-label':'קוד התיבה',placeholder:'_'.repeat(ids(d).length)});
      const btn=h('button',{class:'m-primary',type:'submit',disabled:pending||pin.length!==ids(d).length},'פתחו את התיבה');
      inp.addEventListener('input',()=>{pin=inp.value.replace(/[^0-9]/g,'').slice(0,ids(d).length);inp.value=pin;btn.disabled=pending||pin.length!==ids(d).length;});
      form.append(inp,btn);
      return h('div',{},h('h2',{},'תיבת הסודות'),h('p',{},'הקלידו את הספרות לפי הסדר ביומן: '+ids(d).map(id=>labels[id]).join(' ← ')+'.'),form);
    }
    const t=d.tasks[selected];if(!t)return h('p',{},'בחרו חפץ בחדר.');
    if(t.solved)return h('div',{},h('h2',{},t.title+' ✓'),h('div',{class:'m-celebrate'},h('p',{},'נמצאה ספרה!'),h('h2',{},t.digit)),h('p',{class:'m-note'},'הספרה שמורה ביומן של כל חברי הקבוצה. המשימה החדשה מופיעה בראש המסך.'),h('div',{class:'m-actions'},back()));
    if(!d.mission.arrived||d.mission.id!==selected||!t.question||!t.options)return h('div',{},h('h2',{},t.title),h('p',{},'החפץ הזה עדיין לא חושף חידה. השלימו את המשימה הנוכחית.'),back());
    const which=selected;
    const hint=h('button',{class:'m-secondary',disabled:pending,onclick:()=>send({type:'hint',id:which,questionId:t.questionId})},'קבלת רמז');
    if(t.kind==='choice')return h('div',{},h('h2',{},t.title+(t.total>1?' · שאלה '+(t.completed+1)+' מתוך '+t.total:'')),h('p',{},t.question),
      t.poem?h('div',{class:'m-paper'},t.poem.map(line=>h('div',{},line))):null,
      h('div',{class:'m-choice'},t.options.map(opt=>h('button',{disabled:pending,onclick:()=>send({type:'answer',id:which,questionId:t.questionId,answer:[opt]})},opt))),
      h('div',{class:'m-actions'},hint));
    return h('div',{},h('h2',{},t.title+(t.total>1?' · שאלה '+(t.completed+1)+' מתוך '+t.total:'')),h('p',{},t.question),
      h('div',{class:'m-order','aria-label':'הסדר שבחרתם','aria-live':'polite'},order.length?order.map((x,i)=>h('span',{},(i+1)+'. '+x)):h('span',{class:'empty'},'בחרו את הפריט הראשון')),
      h('div',{class:'m-choice'},t.options.map(opt=>h('button',{disabled:pending||order.includes(opt),onclick:()=>{order.push(opt);draw();}},opt))),
      h('div',{class:'m-actions'},h('button',{class:'m-primary',disabled:pending||order.length!==t.options.length,onclick:()=>send({type:'answer',id:which,questionId:t.questionId,answer:order.slice()})},'בדיקת הסדר'),h('button',{class:'m-secondary',disabled:pending||!order.length,onclick:()=>{order.pop();draw();}},'ביטול בחירה אחרונה'),hint));
  }
  function draw(){
    if(!state?.data)return;
    const d=state.data,scene=SCENES[d.location]||SCENES.hall1,mission=d.mission,feedback=d.feedback?.id===selected?d.feedback:null;
    const done=o=>o.id==='chest'?d.over:!!d.tasks[o.id]?.solved;
    const pictureSpots=scene.spots.filter(o=>(!o.to||d.exits.includes(o.to))&&!(d.layout>=6&&o.id&&o.id!=='chest'));
    const stationSpots=d.layout>=6?STATIONS.filter(t=>t.room===d.location&&(d.layout>=7?(d.clueSpots||[]).includes(t.spot):!['4','5','6'].includes(t.spot.slice(-1)))).map(t=>({id:t.id,spot:t.spot,label:d.layout>=7?'רמז':t.label,wx:t.x,wy:t.y,icon:'✦'})):[];
    if(d.layout>=12&&d.location==='hall2'){
      const door=pictureSpots.find(o=>o.locked&&o.x===38.87);
      if(door)pictureSpots[pictureSpots.indexOf(door)]={...door,to:'garden',locked:false,icon:'↖',label:'מעבר פנימי'};
    }
    if(d.layout>=12)for(const to of d.exits)if(!pictureSpots.some(p=>p.to===to)&&to!==scene.returnTo&&!(to==='hall1'&&d.location==='hall2'))pictureSpots.push({to,label:'מעבר פנימי',x:d.location==='landing'?32:82,y:32,icon:'↗'});
    const spotList=[...pictureSpots,...(d.layout>=7?[]:stationSpots)];
    const roomSpots=STATIONS.filter(t=>t.room===d.location);
    const roomBounds=roomSpots.length?{x0:Math.min(...roomSpots.map(t=>t.x))-.6,x1:Math.max(...roomSpots.map(t=>t.x))+.6,y0:Math.min(...roomSpots.map(t=>t.y))-.6,y1:Math.max(...roomSpots.map(t=>t.y))+.6}:null;
    const hintPlan=d.layout>=7&&stationSpots.length&&roomBounds?h('div',{class:'m-hint-plan','aria-label':'תרשים החדר עם הרמזים הזמינים'},stationSpots.map((o,i)=>h('button',{type:'button',class:'m-clue-dot',disabled:pending||d.over,style:'left:'+(100*(o.wx-roomBounds.x0)/(roomBounds.x1-roomBounds.x0))+'%;top:'+(100*(roomBounds.y1-o.wy)/(roomBounds.y1-roomBounds.y0))+'%','aria-label':'רמז '+(i+1),onclick:()=>clickSpot(o)},'●'))):null;
    const countText=d.roomClues?(d.roomClues.remaining===0?'כל הרמזים בחדר נפתרו':d.roomClues.remaining===1?'נותר רמז אחד בחדר':'נותרו '+d.roomClues.remaining+' רמזים בחדר')+(!d.roomClues.active&&d.roomClues.remaining?' · טרם נפתחו':''):'';
    const buttons=pictureSpots.map(o=>h('button',{type:'button',disabled:pending||d.over,class:'m-spot'+(selected===o.id&&o.id?' active':'')+(done(o)?' done':'')+(o.locked?' locked':'')+(d.rescue?.guiding&&o.to===d.rescue.guideNext?' guided':''),style:`left:${o.x}%;top:${o.y}%`,'aria-label':o.label+(done(o)?', נפתר':''),onclick:()=>clickSpot(o)},done(o)?'✓':o.icon,h('span',{},o.label)));
    const image=h('div',{class:'m-scene'},h('img',{src:'/manor/'+(d.layout>=5&&d.location==='landing'?'landing-v6.webp':scene.image)+'?v=6',width:1120,height:700,alt:d.locationName+': '+scene.desc,decoding:'async',draggable:'false'}),buttons);
    const nav=h('div',{class:'m-tabs',role:'group','aria-label':'פעולות במיקום הנוכחי'},
      ...spotList.map(o=>h('button',{type:'button',disabled:pending||d.over,class:(selected===o.id&&o.id?'active ':'')+(done(o)?'done ':'')+(o.locked?'locked':'')+(d.rescue?.guiding&&o.to===d.rescue.guideNext?' guided':''),onclick:()=>clickSpot(o)},(done(o)?'✓ ':o.icon+' ')+o.label)),
      scene.returnTo||d.location==='hall2'?h('button',{class:'exit'+(d.rescue?.guiding&&d.rescue.guideNext===(scene.returnTo||'hall1')?' guided':''),disabled:pending||d.over,onclick:()=>exit(d)},scene.returnTo?'↩ חזרה דרך הפתח':'↓ חזרה למבואה'):null,
      d.layout>=6&&d.layout<12&&scene.returnTo&&(d.layout>=7?d.roomClues:stationSpots.length)?h('button',{disabled:pending||d.over,onclick:()=>exit(d)},'↪ יציאה נוספת'):null);
    const journal=h('aside',{class:'m-journal'},h('h2',{},'יומן המסע'),h('p',{class:'m-note'},'הספרות שאספתם יחד:'),h('div',{class:'m-tokens'},ids(d).map(id=>h('div',{class:'m-token'+(d.tasks[id].solved?' found':'')},h('strong',{},d.tasks[id].digit??'—'),labels[id]))),h('p',{class:'m-note'},`חדרים שגיליתם: ${d.discovered} מתוך ${d.discoveredTotal||5}`),h('p',{class:'m-note'},`חוקרים בשולחן: ${state.players.length}`),h('p',{class:'m-note'},state.players.map(p=>p.name).join(' · ')));
    const puzzle=h('section',{class:'m-puzzle',tabindex:'-1','aria-label':'פעולה או חידה בחדר'},taskPanel(d),
      (feedback||localError||notice)&&!d.over?h('div',{class:'m-feedback '+(localError||feedback?.ok===false?'bad':feedback?.ok===true?'good':''),role:'status'},localError||notice||feedback.text):null,
      pending?h('p',{class:'m-note',role:'status'},'מעדכנים את המסע…'):null);
    const main=h('div',{class:'manor'},h('div',{class:'m-head'},h('div',{},h('p',{class:'m-eyebrow'},'הווילה של מנאטינג'),h('h1',{},'מסע הסודות')),h('div',{class:'m-progress'},h('label',{},`${d.questionsAnswered??d.solved}/${d.questionsTotal??3} שאלות · ${d.solved}/${ids(d).length} ספרות`),h('progress',{max:d.questionsTotal??3,value:d.questionsAnswered??d.solved,'aria-label':'רמזים שנפתרו'}))),
      mission?h('div',{class:'m-mission','aria-live':'polite'},h('div',{},h('p',{class:'m-status'+(mission.arrived?' arrived':'')},mission.id==='chest'?'פתיחת התיבה':mission.arrived?'✓ הגעתם לחדר הנכון':`שלב ${d.solved+1} מתוך ${ids(d).length}`),h('h2',{},mission.title),h('p',{},d.layout>=7&&mission.arrived&&mission.id!=='chest'?countText:mission.clue),d.rescue?.guiding?h('p',{class:'m-rescue'},'עקבו אחרי המעבר המוזהב'):null)):null,
      h('div',{class:'m-location'},h('strong',{},'אתם נמצאים: '+d.locationName),h('span',{},`${d.discovered}/${d.discoveredTotal||5} חדרים · רמה: ${d.difficultyName||'בינוני'}`)),image,d.layout>=7&&countText?h('p',{class:'m-note',style:'padding:0 15px;margin:8px 0;color:#ffe08d'},countText):d.layout===6&&stationSpots.length?h('p',{class:'m-note',style:'padding:0 15px;margin:8px 0'},'גרסת תמונות: בחרו בחפץ המתאים מבין שלוש תחנות החידה.'):null,hintPlan,nav,h('div',{class:'m-lower'},puzzle,journal));
    root.replaceChildren(main);
  }
  const timer=setInterval(()=>{
    if(!root.isConnected){clearInterval(timer);return;}
    const d=state?.data,r=d?.rescue;if(!r||d.over||d.mission?.arrived||selected||pending||document.hidden)return;
    if(r.phase==='question'||r.phase==='reward'){jump('rescue');return;}
    if(r.phase==='waiting'&&Date.now()+clockOffset>=r.nextAt&&performance.now()-lastAuto>3000){lastAuto=performance.now();jump('rescue');send({type:'rescue_open',mission:d.mission.id});}
  },900);
  return {update:v=>{
    const prev=state?.data;if(selected&&prev?.tasks[selected]?.questionId!==v.data?.tasks[selected]?.questionId){order=[];localError='';}
    if(v.data.layout>=6&&selected&&prev?.mission?.questionId!==v.data?.mission?.questionId&&prev?.mission?.id===selected&&!v.data.tasks[selected]?.solved)selected=null;
    if(prev?.location!==v.data?.location){selected=null;order=[];pin='';localError='';notice='';}
    if(prev?.mission?.id!==v.data?.mission?.id&&selected!==prev?.mission?.id){order=[];pin='';}
    if(prev?.mission?.id!==v.data?.mission?.id&&selected==='rescue')selected=null;
    state=v;if(Number.isFinite(v.now))clockOffset=v.now-Date.now();draw();
  }};
}

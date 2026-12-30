// All coordinates match the Blender metric floor plan (X right/east, Y north).
export const DOORS=[
 {id:'library',x:-2.5,y:-7.35,sign:-1,active:true,hall:'hall1'},
 {id:'maproom',x:2.5,y:-7.35,sign:1,active:true,hall:'hall1'},
 {id:'study',x:-2.5,y:0,sign:-1,active:true,hall:'hall2'},
 {id:'future1',x:2.5,y:0,sign:1,active:false,hall:'hall2'},

 {id:'future3',x:2.5,y:7.35,sign:1,active:false,hall:'hall2'}];
// Open portals are clickable geometry, not a room menu. The stairs join the two floors.
export const PASSAGES=[...[{"id": "study-scripts", "to": "scripts", "x": -12, "y": 3.55, "z": 1.22, "w": 1.65, "d": 0.36, "h": 2.44, "axis": "y", "sign": 1, "floor": 0, "entry": {"x": -12, "y": 4.55}, "exit": {"x": -12, "y": 2.55}, "from": "study"}, {"id": "hall2-garden", "to": "garden", "x": -2.67, "y": 7.35, "z": 1.22, "w": 0.36, "d": 1.65, "h": 2.44, "axis": "x", "sign": -1, "floor": 0, "entry": {"x": -3.67, "y": 7.35}, "exit": {"x": -1.67, "y": 7.35}, "from": "hall2"}, {"id": "garden-scripts", "to": "scripts", "x": -8.7, "y": 6.6, "z": 1.22, "w": 0.36, "d": 1.65, "h": 2.44, "axis": "x", "sign": -1, "floor": 0, "entry": {"x": -9.7, "y": 6.6}, "exit": {"x": -7.699999999999999, "y": 6.6}, "from": "garden"}, {"id": "upperstudy-music", "to": "music", "x": -9, "y": 25.76, "z": 4.42, "w": 1.65, "d": 0.36, "h": 2.44, "axis": "y", "sign": 1, "floor": 3.2, "entry": {"x": -9, "y": 26.76}, "exit": {"x": -9, "y": 24.76}, "from": "upperstudy"}, {"id": "landing-timehall", "to": "timehall", "x": -2.65, "y": 25.76, "z": 4.42, "w": 1.65, "d": 0.36, "h": 2.44, "axis": "y", "sign": 1, "floor": 3.2, "entry": {"x": -2.65, "y": 26.76}, "exit": {"x": -2.65, "y": 24.76}, "from": "landing"}, {"id": "timehall-music", "to": "music", "x": -7.4, "y": 28.810000000000002, "z": 4.42, "w": 0.36, "d": 1.65, "h": 2.44, "axis": "x", "sign": -1, "floor": 3.2, "entry": {"x": -8.4, "y": 28.810000000000002}, "exit": {"x": -6.4, "y": 28.810000000000002}, "from": "timehall"}],
 {"id":"library-south","to":"library","x":-2.66,"y":-9.63,"z":1.19,"w":0.34,"d":1.55,"h":2.38,"axis":"x","sign":-1,"floor":0,"from":"hall1","entry":{"x":-3.64,"y":-9.63},"exit":{"x":-1.6800000000000002,"y":-9.63}},
 {"id":"maproom-south","to":"maproom","x":2.66,"y":-9.63,"z":1.19,"w":0.34,"d":1.55,"h":2.38,"axis":"x","sign":1,"floor":0,"from":"hall1","entry":{"x":3.64,"y":-9.63},"exit":{"x":1.6800000000000002,"y":-9.63}},
 {"id":"study-north","to":"study","x":-2.66,"y":2.08,"z":1.19,"w":0.34,"d":1.55,"h":2.38,"axis":"x","sign":-1,"floor":0,"from":"hall2","entry":{"x":-3.64,"y":2.08},"exit":{"x":-1.6800000000000002,"y":2.08}},
 {"id":"upperstudy-south","to":"upperstudy","x":-4.55,"y":19.8,"z":4.390000000000001,"w":0.34,"d":1.55,"h":2.38,"axis":"x","sign":-1,"floor":3.2,"from":"landing","entry":{"x":-5.3,"y":19.8},"exit":{"x":-3.6999999999999997,"y":19.8}},
 {"id":"salon-south","to":"salon","x":4.55,"y":19.8,"z":4.390000000000001,"w":0.34,"d":1.55,"h":2.38,"axis":"x","sign":1,"floor":3.2,"from":"landing","entry":{"x":5.3,"y":19.8},"exit":{"x":3.6999999999999997,"y":19.8}},
 {"id":"observatory-south","to":"observatory","x":-4.55,"y":34.42,"z":7.59,"w":0.34,"d":1.55,"h":2.38,"axis":"x","sign":-1,"floor":6.4,"from":"landing2","entry":{"x":-5.3,"y":34.42},"exit":{"x":-3.6999999999999997,"y":34.42}},
 {"id":"relicroom-south","to":"relicroom","x":4.55,"y":34.42,"z":7.59,"w":0.34,"d":1.55,"h":2.38,"axis":"x","sign":1,"floor":6.4,"from":"landing2","entry":{"x":5.3,"y":34.42},"exit":{"x":3.6999999999999997,"y":34.42}},
 {"id":"workshop-east","to":"workshop","x":2.78,"y":40.64,"z":7.59,"w":1.55,"d":0.34,"h":2.38,"axis":"y","sign":1,"floor":6.4,"from":"landing2","entry":{"x":2.78,"y":41.49},"exit":{"x":2.78,"y":39.79}},
 {id:'stairs2',from:'landing',to:'stairs2',x:0,y:25.76,z:4.55,w:2.15,d:.18,h:2.7,entry:{x:0,y:26.45},exit:{x:0,y:24.80}},
 {id:'landing2',from:'stairs2',to:'landing2',x:0,y:32.96,z:7.75,w:2.65,d:.18,h:2.6,entry:{x:0,y:33.8},exit:{x:0,y:32.4}},
 {id:'observatory',from:'landing2',to:'observatory',x:-4.55,y:36.8,z:7.55,w:.20,d:1.85,h:2.3,entry:{x:-5.25,y:36.8},exit:{x:-3.6,y:36.8}},
 {id:'relicroom',from:'landing2',to:'relicroom',x:4.55,y:36.8,z:7.55,w:.20,d:1.85,h:2.3,entry:{x:5.25,y:36.8},exit:{x:3.6,y:36.8}},
 {id:'workshop',from:'landing2',to:'workshop',x:0,y:40.64,z:7.55,w:1.85,d:.20,h:2.3,entry:{x:0,y:41.35},exit:{x:0,y:39.65}},

 {id:'stairs',from:'hall2',to:'stairs',x:0,y:10.84,z:1.35,w:2.0,d:.18,h:2.7,entry:{x:0,y:12.05},exit:{x:0,y:9.8}},
 {id:'landing',from:'stairs',to:'landing',x:0,y:18.4,z:4.5,w:2.65,d:.18,h:2.6,entry:{x:0,y:19.2},exit:{x:0,y:17.7}},
 {id:'upperstudy',from:'landing',to:'upperstudy',x:-4.55,y:22,z:4.35,w:.20,d:1.7,h:2.3,entry:{x:-5.25,y:22},exit:{x:-3.6,y:22}},
 {id:'salon',from:'landing',to:'salon',x:4.55,y:22,z:4.35,w:.20,d:1.7,h:2.3,entry:{x:5.25,y:22},exit:{x:3.6,y:22}}];
export const TARGETS=[...[{"id": "scripts", "room": "scripts", "spot": "scripts1", "label": "רמז", "x": -13.96, "y": 4.87, "z": 1, "w": 0.57, "d": 0.57, "h": 1.3, "reach": 1.12, "model": "display", "mark": [-13.959999999999999, 4.87, 1.48]}, {"id": "scripts", "room": "scripts", "spot": "scripts2", "label": "רמז", "x": -9.57, "y": 4.87, "z": 1, "w": 0.57, "d": 0.57, "h": 1.3, "reach": 1.12, "model": "display", "mark": [-9.569999999999999, 4.87, 1.48]}, {"id": "scripts", "room": "scripts", "spot": "scripts3", "label": "רמז", "x": -13.83, "y": 9.44, "z": 1, "w": 0.57, "d": 0.57, "h": 1.3, "reach": 1.12, "model": "display", "mark": [-13.83, 9.440000000000001, 1.48]}, {"id": "scripts", "room": "scripts", "spot": "scripts4", "label": "רמז", "x": -9.57, "y": 9.44, "z": 1, "w": 0.57, "d": 0.57, "h": 1.3, "reach": 1.12, "model": "display", "mark": [-9.569999999999999, 9.440000000000001, 1.48]}, {"id": "garden", "room": "garden", "spot": "garden1", "label": "רמז", "x": -7.83, "y": 4.87, "z": 1, "w": 0.57, "d": 0.57, "h": 1.3, "reach": 1.12, "model": "display", "mark": [-7.829999999999999, 4.87, 1.48]}, {"id": "garden", "room": "garden", "spot": "garden2", "label": "רמז", "x": -3.54, "y": 4.87, "z": 1, "w": 0.57, "d": 0.57, "h": 1.3, "reach": 1.12, "model": "display", "mark": [-3.54, 4.87, 1.48]}, {"id": "garden", "room": "garden", "spot": "garden3", "label": "רמז", "x": -7.83, "y": 9.44, "z": 1, "w": 0.57, "d": 0.57, "h": 1.3, "reach": 1.12, "model": "display", "mark": [-7.829999999999999, 9.440000000000001, 1.48]}, {"id": "garden", "room": "garden", "spot": "garden4", "label": "רמז", "x": -3.54, "y": 9.44, "z": 1, "w": 0.57, "d": 0.57, "h": 1.3, "reach": 1.12, "model": "display", "mark": [-3.54, 9.440000000000001, 1.48]}, {"id": "music", "room": "music", "spot": "music1", "label": "רמז", "x": -12.13, "y": 27.08, "z": 4.2, "w": 0.57, "d": 0.57, "h": 1.3, "reach": 1.12, "model": "display", "mark": [-12.13, 27.080000000000002, 4.68]}, {"id": "music", "room": "music", "spot": "music2", "label": "רמז", "x": -7.99, "y": 27.08, "z": 4.2, "w": 0.57, "d": 0.57, "h": 1.3, "reach": 1.12, "model": "display", "mark": [-7.99, 27.080000000000002, 4.68]}, {"id": "music", "room": "music", "spot": "music3", "label": "רמז", "x": -12.13, "y": 31.34, "z": 4.2, "w": 0.57, "d": 0.57, "h": 1.3, "reach": 1.12, "model": "display", "mark": [-12.13, 31.340000000000003, 4.68]}, {"id": "music", "room": "music", "spot": "music4", "label": "רמז", "x": -8.27, "y": 31.34, "z": 4.2, "w": 0.57, "d": 0.57, "h": 1.3, "reach": 1.12, "model": "display", "mark": [-8.27, 31.340000000000003, 4.68]}, {"id": "timehall", "room": "timehall", "spot": "timehall1", "label": "רמז", "x": -6.53, "y": 27.08, "z": 4.2, "w": 0.57, "d": 0.57, "h": 1.3, "reach": 1.12, "model": "display", "mark": [-6.53, 27.080000000000002, 4.68]}, {"id": "timehall", "room": "timehall", "spot": "timehall2", "label": "רמז", "x": -4.005, "y": 27.08, "z": 4.2, "w": 0.57, "d": 0.57, "h": 1.3, "reach": 1.12, "model": "display", "mark": [-4.005000000000001, 27.080000000000002, 4.68]}, {"id": "timehall", "room": "timehall", "spot": "timehall3", "label": "רמז", "x": -6.53, "y": 31.34, "z": 4.2, "w": 0.57, "d": 0.57, "h": 1.3, "reach": 1.12, "model": "display", "mark": [-6.53, 31.340000000000003, 4.68]}, {"id": "timehall", "room": "timehall", "spot": "timehall4", "label": "רמז", "x": -2.52, "y": 31.34, "z": 4.2, "w": 0.57, "d": 0.57, "h": 1.3, "reach": 1.12, "model": "display", "mark": [-2.52, 31.340000000000003, 4.68]}],
 {"id":"shelf","room":"library","spot":"shelf1","label":"הספרים על המדף","x":-13.95,"y":-7.8,"z":1.9,"w":0.58,"d":1.35,"h":1.55,"reach":1.25,"model":null,"mark":[-13.63,-7.8,2.0]},
 {"id":"shelf","room":"library","spot":"shelf2","label":"ספר הקלף הפתוח","x":-10.9,"y":-9.9,"z":1.04,"w":0.78,"d":0.78,"h":1.65,"reach":1.15,"model":"book","mark":[-10.9,-9.9,1.54]},
 {"id":"shelf","room":"library","spot":"shelf3","label":"חותם הנחושת","x":-4.2,"y":-5.15,"z":1.04,"w":0.78,"d":0.78,"h":1.65,"reach":1.15,"model":"seal","mark":[-4.2,-5.15,1.54]},
 {"id":"map","room":"maproom","spot":"map1","label":"המפה העתיקה","x":14.37,"y":-7.35,"z":2.08,"w":0.26,"d":3.54,"h":2.2,"reach":1.25,"model":null,"mark":[14.2,-7.35,2.08]},
 {"id":"map","room":"maproom","spot":"map2","label":"מצפן הפליז","x":4.3,"y":-5.65,"z":1.04,"w":0.78,"d":0.78,"h":1.65,"reach":1.15,"model":"compass","mark":[4.3,-5.65,1.54]},
 {"id":"map","room":"maproom","spot":"map3","label":"יומן המסעות","x":6.7,"y":-9.78,"z":1.04,"w":0.78,"d":0.78,"h":1.65,"reach":1.15,"model":"book","mark":[6.7,-9.78,1.54]},
 {"id":"words","room":"study","spot":"words1","label":"המכתב על שולחן הכתיבה","x":-9.22,"y":-0.55,"z":1.02,"w":0.57,"d":0.44,"h":0.22,"reach":1.25,"model":null,"mark":[-9.22,-0.55,1.19]},
 {"id":"words","room":"study","spot":"words2","label":"קולמוס הסופר","x":-4.4,"y":-2.55,"z":1.04,"w":0.78,"d":0.78,"h":1.65,"reach":1.15,"model":"quill","mark":[-4.4,-2.55,1.54]},
 {"id":"words","room":"study","spot":"words3","label":"לוח האותיות","x":-12.9,"y":2.35,"z":1.04,"w":0.78,"d":0.78,"h":1.65,"reach":1.15,"model":"tablet","mark":[-12.9,2.35,1.54]},
 {"id":"letter","room":"upperstudy","spot":"letter1","label":"המכתב החתום על השולחן","x":-10.02,"y":22,"z":4.205,"w":0.4,"d":0.58,"h":0.24,"reach":1.25,"model":null,"mark":[-10.02,22,4.4]},
 {"id":"letter","room":"upperstudy","spot":"letter2","label":"גליל הצופן","x":-6.1,"y":24.25,"z":4.24,"w":0.78,"d":0.78,"h":1.65,"reach":1.15,"model":"scroll","mark":[-6.1,24.25,4.74]},
 {"id":"letter","room":"upperstudy","spot":"letter3","label":"קופסת החותמות","x":-7.3,"y":19.5,"z":4.24,"w":0.78,"d":0.78,"h":1.65,"reach":1.15,"model":"seal","mark":[-7.3,19.5,4.74]},
 {"id":"culture","room":"salon","spot":"culture1","label":"ספר האורחים על השולחן","x":8.9,"y":21.9,"z":3.94,"w":1.65,"d":2.1,"h":0.8,"reach":1.25,"model":null,"mark":[8.96,21.95,4.2]},
 {"id":"culture","room":"salon","spot":"culture2","label":"גביע המסורת","x":6.4,"y":24.3,"z":4.24,"w":0.78,"d":0.78,"h":1.65,"reach":1.15,"model":"vase","mark":[6.4,24.3,4.74]},
 {"id":"culture","room":"salon","spot":"culture3","label":"שעון הדורות","x":10.3,"y":19.6,"z":4.24,"w":0.78,"d":0.78,"h":1.65,"reach":1.15,"model":"clock","mark":[10.3,19.6,4.74]},
 {"id":"stars","room":"observatory","spot":"stars1","label":"טלסקופ הפליז","x":-10.25,"y":36.8,"z":8.13,"w":1.85,"d":1.6,"h":1.92,"reach":1.25,"model":null,"mark":[-10.25,36.8,8.78]},
 {"id":"stars","room":"observatory","spot":"stars2","label":"כדור השמיים","x":-6.4,"y":39.3,"z":7.44,"w":0.78,"d":0.78,"h":1.65,"reach":1.15,"model":"orb","mark":[-6.4,39.3,7.94]},
 {"id":"stars","room":"observatory","spot":"stars3","label":"לוח גרמי השמיים","x":-7.6,"y":34.0,"z":7.44,"w":0.78,"d":0.78,"h":1.65,"reach":1.15,"model":"tablet","mark":[-7.6,34.0,7.94]},
 {"id":"relic","room":"relicroom","spot":"relic1","label":"האמפורה על כן האבן","x":10.1,"y":36.8,"z":7.9,"w":1.35,"d":1.35,"h":1.95,"reach":1.25,"model":null,"mark":[10.1,36.8,8.48]},
 {"id":"relic","room":"relicroom","spot":"relic2","label":"גביע החרס","x":6.4,"y":39.3,"z":7.44,"w":0.78,"d":0.78,"h":1.65,"reach":1.15,"model":"vase","mark":[6.4,39.3,7.94]},
 {"id":"relic","room":"relicroom","spot":"relic3","label":"לוח הכתובת","x":7.6,"y":34.0,"z":7.44,"w":0.78,"d":0.78,"h":1.65,"reach":1.15,"model":"tablet","mark":[7.6,34.0,7.94]},
 {"id":"mechanism","room":"workshop","spot":"mechanism1","label":"מנגנון גלגלי השיניים","x":0,"y":46.05,"z":7.86,"w":1.55,"d":0.8,"h":1.08,"reach":1.25,"model":null,"mark":[0,46.02,8.48]},
 {"id":"mechanism","room":"workshop","spot":"mechanism2","label":"שעון הממציא","x":-2.65,"y":42.15,"z":7.44,"w":0.78,"d":0.78,"h":1.65,"reach":1.15,"model":"clock","mark":[-2.65,42.15,7.94]},
 {"id":"mechanism","room":"workshop","spot":"mechanism3","label":"מצפן הסדנה","x":2.65,"y":44.2,"z":7.44,"w":0.78,"d":0.78,"h":1.65,"reach":1.15,"model":"compass","mark":[2.65,44.2,7.94]},
 {"id":"shelf","room":"library","spot":"shelf4","label":"ספר על שולחן הכתיבה","x":-10.16,"y":-7.75,"z":1.03,"w":0.5,"d":0.36,"h":0.25,"reach":1.35,"model":null,"mark":[-10.16,-7.75,1.19]},
 {"id":"shelf","room":"library","spot":"shelf5","label":"גלובוס דקורטיבי","x":-6.65,"y":-4.26,"z":1.19,"w":0.48,"d":0.5,"h":0.5,"reach":1.35,"model":null,"mark":[-6.65,-4.26,1.51]},
 {"id":"shelf","room":"library","spot":"shelf6","label":"הכורסה ליד האח","x":-12.56,"y":-5.7,"z":0.84,"w":1.1,"d":1.15,"h":0.95,"reach":1.35,"model":null,"mark":[-12.56,-5.7,1.43]},
 {"id":"map","room":"maproom","spot":"map4","label":"אטלס פתוח","x":9.46,"y":-7.6,"z":1.03,"w":0.9,"d":0.6,"h":0.25,"reach":1.45,"model":null,"mark":[9.46,-7.6,1.19]},
 {"id":"map","room":"maproom","spot":"map5","label":"הגלובוס","x":13.15,"y":-5.2,"z":1.44,"w":0.88,"d":0.88,"h":0.85,"reach":1.35,"model":null,"mark":[13.15,-5.2,1.98]},
 {"id":"map","room":"maproom","spot":"map6","label":"אדן החלון","x":10.3,"y":-10.64,"z":1.0,"w":1.8,"d":0.25,"h":0.35,"reach":1.35,"model":null,"mark":[10.3,-10.37,1.12]},
 {"id":"words","room":"study","spot":"words4","label":"מגירת מסמכים","x":-14.12,"y":-2.47,"z":1.27,"w":0.25,"d":1.3,"h":0.7,"reach":1.35,"model":null,"mark":[-13.95,-2.47,1.32]},
 {"id":"words","room":"study","spot":"words5","label":"צרור המכתבים על המזנון","x":-6.28,"y":3.0,"z":1.48,"w":0.65,"d":0.45,"h":0.2,"reach":1.35,"model":null,"mark":[-6.28,2.9,1.66]},
 {"id":"words","room":"study","spot":"words6","label":"מכתב ממוסגר","x":-9.6,"y":3.25,"z":2.2,"w":0.68,"d":0.2,"h":0.85,"reach":1.35,"model":null,"mark":[-9.6,3.09,2.2]},
 {"id":"letter","room":"upperstudy","spot":"letter4","label":"ארון המגירות הדרומי","x":-12.04,"y":20.1,"z":4.5,"w":0.22,"d":1.5,"h":1.8,"reach":1.35,"model":null,"mark":[-11.86,20.1,4.5]},
 {"id":"letter","room":"upperstudy","spot":"letter5","label":"ארון המגירות הצפוני","x":-12.04,"y":23.8,"z":4.5,"w":0.22,"d":1.5,"h":1.8,"reach":1.35,"model":null,"mark":[-11.86,23.8,4.5]},
 {"id":"letter","room":"upperstudy","spot":"letter6","label":"מסגרת החלון","x":-10.75,"y":25.46,"z":4.28,"w":1.2,"d":0.25,"h":0.3,"reach":1.35,"model":null,"mark":[-10.75,25.24,4.45]},
 {"id":"culture","room":"salon","spot":"culture4","label":"כרית הספה","x":11.75,"y":22.7,"z":3.76,"w":1.0,"d":0.91,"h":0.4,"reach":1.45,"model":null,"mark":[11.52,22.7,4.02]},
 {"id":"culture","room":"salon","spot":"culture5","label":"אדן החלון המזרחי","x":10.75,"y":25.46,"z":4.28,"w":1.3,"d":0.25,"h":0.3,"reach":1.35,"model":null,"mark":[10.75,25.24,4.45]},
 {"id":"culture","room":"salon","spot":"culture6","label":"אדן החלון המערבי","x":7.0,"y":25.46,"z":4.28,"w":1.3,"d":0.25,"h":0.3,"reach":1.35,"model":null,"mark":[7.0,25.24,4.45]},
 {"id":"stars","room":"observatory","spot":"stars4","label":"דגם מערכת השמש","x":-11.65,"y":34.08,"z":8.01,"w":0.9,"d":0.64,"h":0.9,"reach":1.45,"model":null,"mark":[-11.65,34.08,8.5]},
 {"id":"stars","room":"observatory","spot":"stars5","label":"מפת השמיים","x":-12.6,"y":36.8,"z":8.55,"w":0.27,"d":1.55,"h":1.2,"reach":1.45,"model":null,"mark":[-12.4,36.8,8.55]},
 {"id":"stars","room":"observatory","spot":"stars6","label":"מסגרת החלון הצפוני","x":-10.57,"y":40.38,"z":7.44,"w":1.35,"d":0.25,"h":0.35,"reach":1.35,"model":null,"mark":[-10.57,40.16,7.58]},
 {"id":"relic","room":"relicroom","spot":"relic4","label":"כלי חרס בתצוגה הדרומית","x":12.22,"y":34.42,"z":7.9,"w":0.65,"d":1.8,"h":0.95,"reach":1.45,"model":null,"mark":[11.98,34.42,8.25]},
 {"id":"relic","room":"relicroom","spot":"relic5","label":"כלי חרס בתצוגה הצפונית","x":12.22,"y":39.15,"z":7.9,"w":0.65,"d":1.8,"h":0.95,"reach":1.45,"model":null,"mark":[11.98,39.15,8.32]},
 {"id":"relic","room":"relicroom","spot":"relic6","label":"מסגרת החלון","x":6.870000000000001,"y":40.38,"z":7.44,"w":1.35,"d":0.25,"h":0.35,"reach":1.35,"model":null,"mark":[6.87,40.16,7.58]},
 {"id":"mechanism","room":"workshop","spot":"mechanism4","label":"ארון כלי העבודה המערבי","x":-3.35,"y":44.8,"z":7.7,"w":0.25,"d":1.7,"h":1.7,"reach":1.35,"model":null,"mark":[-3.14,44.8,7.7]},
 {"id":"mechanism","room":"workshop","spot":"mechanism5","label":"ארון כלי העבודה המזרחי","x":3.35,"y":45.5,"z":7.7,"w":0.25,"d":1.3,"h":1.7,"reach":1.35,"model":null,"mark":[3.14,45.5,7.7]},
 {"id":"mechanism","room":"workshop","spot":"mechanism6","label":"מסגרת חלון הסדנה","x":-2.35,"y":48.06,"z":7.44,"w":1.35,"d":0.25,"h":0.35,"reach":1.35,"model":null,"mark":[-2.35,47.86,7.58]},
{id:'chest',room:'library',x:-5.75,y:-5.12,z:.44,w:1.49,d:.93,h:1,label:'תיבת הסודות',reach:2.05}
];
export const SPAWN={...{"scripts": {"x": -11.7, "y": 5.65, "yaw": 0}, "garden": {"x": -5.685, "y": 5.65, "yaw": 0}, "music": {"x": -10.2, "y": 27.860000000000003, "yaw": 0}, "timehall": {"x": -4.525, "y": 27.860000000000003, "yaw": 0}},stairs2:{x:0,y:26.4,yaw:0},landing2:{x:0,y:34.1,yaw:0},observatory:{x:-5.35,y:36.8,yaw:Math.PI/2},relicroom:{x:5.35,y:36.8,yaw:-Math.PI/2},workshop:{x:0,y:41.45,yaw:0},hall1:{x:0,y:-10.3,yaw:0},hall2:{x:0,y:-2.7,yaw:0},library:{x:-3.25,y:-7.35,yaw:Math.PI/2},maproom:{x:3.25,y:-7.35,yaw:-Math.PI/2},study:{x:-3.25,y:0,yaw:Math.PI/2},stairs:{x:0,y:12.1,yaw:0},landing:{x:0,y:21,yaw:0},upperstudy:{x:-5.3,y:22,yaw:Math.PI/2},salon:{x:5.3,y:22,yaw:-Math.PI/2}};
export const JUMP_NEAR={...{"scripts": {"x": -12, "y": 2.55, "yaw": 0}, "garden": {"x": -1.67, "y": 7.35, "yaw": 1.57}, "music": {"x": -9, "y": 24.76, "yaw": 0}, "timehall": {"x": -2.65, "y": 24.76, "yaw": 0}},observatory:{x:-3.35,y:36.8,yaw:Math.PI/2},relicroom:{x:3.35,y:36.8,yaw:-Math.PI/2},workshop:{x:0,y:39.5,yaw:0},maproom:{x:1.65,y:-7.35,yaw:-Math.PI/2},library:{x:-1.65,y:-7.35,yaw:Math.PI/2},study:{x:-1.65,y:0,yaw:Math.PI/2},upperstudy:{x:-3.25,y:22,yaw:Math.PI/2},salon:{x:3.25,y:22,yaw:-Math.PI/2}};
export function floorHeight(x,y){if(y>=25.76&&y<32.96&&x< -1.5)return 3.2;return y>=32.96?6.4:y>25.76?3.2+(y-25.76)*3.2/7.2:y>=18.4?3.20:y<=11.20?0:(y-11.20)*3.20/7.20;}
const inside=(x,y,a,b,c,d)=>x>=a&&x<=b&&y>=c&&y<=d;
const wings=[["scripts", -14.7, -8.7, 3.55, 10.8, 0], ["garden", -8.7, -2.67, 3.55, 10.8, 0], ["music", -13, -7.4, 25.76, 32.7, 3.2], ["timehall", -7.4, -1.65, 25.76, 32.7, 3.2]];
const obs=[...[[-13.18, -10.219999999999999, 9.4, 10.8], [-7.164999999999999, -4.205, 9.4, 10.8], [-11.68, -8.719999999999999, 31.300000000000004, 32.7], [-6.005000000000001, -3.0450000000000004, 31.300000000000004, 32.7]],
 ...TARGETS.filter(t=>t.model).map(t=>[t.x-.45,t.x+.45,t.y-.45,t.y+.45]),
 // Third-floor furniture, plinths, gallery planters, and instrument cabinets.
 [-11.39,-9.2,35.7,37.9],[-12.50,-9.95,33.44,34.75],
 [9.27,10.93,35.97,37.63],[11.65,12.7,32.95,35.62],[11.65,12.7,37.8,40.5],
 [-4.02,-3.18,39.45,40.4],[3.18,4.02,39.45,40.4],
 [-1.65,1.65,45.05,47.06],[-4.18,-3.16,43.39,46.21],[3.16,4.18,43.39,46.21],

 // Library shelf, desk, reading chair, fireside armchair, console, chest.
 [-14.7,-13.55,-10.72,-3.98],[-10.82,-8.18,-8.59,-6.89],[-10.18,-8.83,-7.0,-6.03],
 [-13.16,-12.03,-6.36,-4.90],[-7.65,-5.67,-4.75,-3.98],[-6.72,-4.78,-5.83,-4.42],[-12.2,-9.3,-4.86,-3.99],
 // Cartography table, chair, globe and cabinets.
 [7.74,10.87,-8.48,-6.57],[8.78,9.82,-6.91,-5.81],[12.45,13.83,-5.83,-4.52],
 [3.85,13.70,-4.83,-3.98],
 // Archive desk, chair, library cabinets, sideboard.
 [-11.27,-8.33,-1.30,.43],[-10.32,-9.28,.05,1.38],[-14.7,-13.84,-3.3,3.20],[-7.62,-4.91,2.43,3.25],
 // Upper archive writing desk and filing cabinets; salon seating and coffee table.
 [-11.95,-9.65,20.66,23.34],[-12.76,-11.94,18.93,21.27],[-12.76,-11.94,22.63,24.97],
 [-4.18,-3.47,24.77,25.30],[3.47,4.18,24.77,25.30],[10.98,12.65,19.78,23.72],[8.07,9.69,20.82,22.99]
];
export function zoneAt(x,y){
 for(const [id,l,r,s,n] of wings)if(x>=l&&x<r&&y>=s&&y<=n)return id;
 if(y>=40.64)return 'workshop';
 if(y>=32.96)return x<-4.55?'observatory':x>4.55?'relicroom':'landing2';
 if(y>=25.76)return 'stairs2';

 if(y>=18.4)return x<-4.55?'upperstudy':x>4.55?'salon':'landing';
 if(y>10.75)return 'stairs';
 if(x>2.67)return 'maproom';
 if(x< -2.67)return y< -3.55?'library':'study';
 return y< -3.25?'hall1':'hall2';
}
export function walkable(x,y){
 if(!Number.isFinite(x)||!Number.isFinite(y))return false;
 let ok=wings.some(([,l,r,s,n])=>inside(x,y,l+.33,r-.33,s+.33,n-.33))||inside(x,y,-1.05,1.05,25.23,26.15)||
   inside(x,y,-1.25,1.25,25.98,33.25)||
   inside(x,y,-4.18,4.18,33.19,40.20)||
   inside(x,y,-12.56,-4.86,33.35,40.20)||
   inside(x,y,4.86,12.56,33.35,40.20)||
   (Math.abs(y-36.8)<=.69&&Math.abs(x)>=4.10&&Math.abs(x)<=4.95)||
   inside(x,y,-.75,.75,40.1,41.0)||
   inside(x,y,-4.18,4.18,40.95,47.91)||
   inside(x,y,-2.23,2.23,-10.63,10.6)||
   inside(x,y,-14.38,-3.12,-10.48,-4.22)||
   inside(x,y,3.12,14.38,-10.48,-4.22)||
   inside(x,y,-14.38,-3.12,-3.12,3.12)||
   inside(x,y,-.91,.91,10.55,11.44)||
   inside(x,y,-1.25,1.25,11.32,18.65)||
   inside(x,y,-4.18,4.18,18.65,25.30)||
   inside(x,y,-12.56,-4.86,18.91,25.30)||
   inside(x,y,4.86,12.56,18.91,25.30)||
   (Math.abs(y-22)<=.61&&Math.abs(x)>=4.10&&Math.abs(x)<=4.95);
 if(!ok)ok=PASSAGES.some(d=>d.axis==='x'&&Math.abs(y-d.y)<=.51&&Math.abs(x-d.x)<(d.z<2?.90:.64)||d.axis==='y'&&Math.abs(x-d.x)<=.51&&Math.abs(y-d.y)<.67);
 if(!ok)ok=DOORS.some(d=>d.active&&Math.abs(y-d.y)<=.345&&inside(d.sign*x,y,2.18,3.19,-11,11));
 if(!ok)return false;
 return !obs.some(([a,b,c,d])=>inside(x,y,a,b,c,d));
}
export function slide(x,y,dx,dy){
 const nx=x+dx,ny=y+dy;
 if(walkable(nx,ny))return {x:nx,y:ny};
 if(walkable(nx,y))return {x:nx,y};
 if(walkable(x,ny))return {x,y:ny};
 return {x,y};
}
export function clearLine(a,b){
 const len=Math.hypot(b.x-a.x,b.y-a.y),steps=Math.ceil(len/.075);
 for(let i=1;i<=steps;i++){const t=i/steps;if(!walkable(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t))return false;}
 return true;
}
const STEP=.25,MINX=-14.5,MINY=-10.75,W=117,H=238;
const coord=(ix,iy)=>({x:MINX+ix*STEP,y:MINY+iy*STEP});
const cell=(ix,iy)=>iy*W+ix;
function nearGrid(p){
 let best=null,dist=Infinity,bx=Math.round((p.x-MINX)/STEP),by=Math.round((p.y-MINY)/STEP);
 for(let ix=bx-2;ix<=bx+2;ix++)for(let iy=by-2;iy<=by+2;iy++){
  if(ix<0||ix>=W||iy<0||iy>=H)continue;
  const q=coord(ix,iy),d=Math.hypot(q.x-p.x,q.y-p.y);
  if(d<dist&&walkable(q.x,q.y)&&clearLine(p,q)){best={ix,iy};dist=d;}
 }
 return best;
}
export function nearestWalkable(x,y,max=.9){
 let best=null,r=Infinity;
 if(walkable(x,y))return {x,y};
 for(let dx=-max;dx<=max;dx+=.15)for(let dy=-max;dy<=max;dy+=.15){
  const d=Math.hypot(dx,dy);
  if(d<r&&walkable(x+dx,y+dy)){best={x:x+dx,y:y+dy};r=d;}
 }return best;
}
// A*, with grid diagonal corner checks and visibility smoothing. No path can cross a wall.
export function route(start,end){
 if(!walkable(start.x,start.y)||!walkable(end.x,end.y))return [];
 if(clearLine(start,end))return [end];
 const a=nearGrid(start),b=nearGrid(end);if(!a||!b)return [];
 const ai=cell(a.ix,a.iy),bi=cell(b.ix,b.iy);
 const prev=new Int32Array(W*H).fill(-1),g=new Float32Array(W*H).fill(Infinity),closed=new Uint8Array(W*H);
 const heap=[];
 function push(id,f){let i=heap.length;heap.push({id,f});while(i>0){let p=(i-1)>>1;if(heap[p].f<=f)break;heap[i]=heap[p];i=p;}heap[i]={id,f};}
 function pop(){const r=heap[0],v=heap.pop();if(heap.length){let i=0;while(i*2+1<heap.length){let j=i*2+1;if(j+1<heap.length&&heap[j+1].f<heap[j].f)j++;if(heap[j].f>=v.f)break;heap[i]=heap[j];i=j;}heap[i]=v;}return r.id;}
 g[ai]=0;push(ai,0);
 while(heap.length){
  const id=pop();if(closed[id])continue;closed[id]=1;if(id===bi)break;
  const ix=id%W,iy=(id/W)|0;
  for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){
   if(!dx&&!dy)continue;const nx=ix+dx,ny=iy+dy;if(nx<0||nx>=W||ny<0||ny>=H)continue;
   const nid=cell(nx,ny),q=coord(nx,ny),p=coord(ix,iy);
   if(closed[nid]||!walkable(q.x,q.y)||!clearLine(p,q))continue;
   const cost=g[id]+Math.hypot(dx,dy);
   if(cost>=g[nid])continue;g[nid]=cost;prev[nid]=id;push(nid,cost+Math.hypot(nx-b.ix,ny-b.iy));
  }
 }
 if(ai!==bi&&prev[bi]<0)return [];
 const path=[end];let i=bi;while(i!==ai){path.push(coord(i%W,(i/W)|0));i=prev[i];if(i<0)return [];}
 path.push(coord(a.ix,a.iy));path.reverse();
 const simple=[];let p=start;
 while(path.length){let last=0;for(let j=1;j<path.length;j++){if(clearLine(p,path[j]))last=j;else break;}p=path[last];simple.push(p);path.splice(0,last+1);}
 return simple;
}
export function targetApproach(p,t){
 let best=null,len=Infinity;
 for(let a=0;a<Math.PI*2;a+=Math.PI/12){
  for(const r of [1.0,1.15,1.25,1.35,1.45,1.65,1.95].filter(r=>r<=t.reach)){
   const q={x:t.x+Math.cos(a)*r,y:t.y+Math.sin(a)*r};
   if(!walkable(q.x,q.y)||zoneAt(q.x,q.y)!==t.room)continue;
   const d=Math.hypot(q.x-p.x,q.y-p.y);
   if(d<len&&route(p,q).length){best=q;len=d;}
  }
 }
 return best;
}

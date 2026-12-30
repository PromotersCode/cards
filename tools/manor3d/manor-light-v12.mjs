import * as T from 'three';
// All coordinates use the same Blender metre system. Light is composited over
// the original baked AO/diffuse instead of throwing away the detailed bake.
// Window projection approximates mullion shadows; local lamp pools and warm
// highlights are calculated in world space and clipped to the current room.
const V=(x,y,z)=>new T.Vector3(x,z,-y);
const profile={...{"scripts": {"box": [-14.7, 3.55, -8.7, 10.8], "floor": 0, "windows": [-13.399999999999999, -10.0], "wall": 10.65, "dir": -1, "lamps": [[-11.7, 6.949999999999999, 2.8], [-11.7, 9.4, 1.9]]}, "garden": {"box": [-8.7, 3.55, -2.67, 10.8], "floor": 0, "windows": [-7.385, -3.9849999999999994], "wall": 10.65, "dir": -1, "lamps": [[-5.685, 6.949999999999999, 2.8], [-5.685, 9.4, 1.9]]}, "music": {"box": [-13, 25.76, -7.4, 32.7], "floor": 3.2, "windows": [-11.899999999999999, -8.5], "wall": 32.550000000000004, "dir": -1, "lamps": [[-10.2, 29.16, 6.0], [-10.2, 31.300000000000004, 5.1]]}, "timehall": {"box": [-7.4, 25.76, -1.65, 32.7], "floor": 3.2, "windows": [-6.2250000000000005, -2.825], "wall": 32.550000000000004, "dir": -1, "lamps": [[-4.525, 29.16, 6.0], [-4.525, 31.300000000000004, 5.1]]}},
 library:{box:[-14.7,-11.1,-2.67,-3.55],windows:[-12.3,-7.3],wall:-10.75,dir:1,floor:0,lamps:[[-10.22,-7.33,1.42,'lib-lamp'],[-8.37,-4.27,2.54],[-9,-7.3,2.94]]},
 maproom:{box:[2.67,-11.1,14.7,-3.55],windows:[5.3,10.3],wall:-10.75,dir:1,floor:0,lamps:[[9.75,-7.04,1.41,'map-lamp'],[8.8,-4.3,2.49],[11.8,-4.3,2.49]]},
 study:{box:[-14.7,-3.55,-2.67,3.55],windows:[-12.3,-7.3],wall:-3.52,dir:1,floor:0,lamps:[[-10.49,.04,1.41,'study-lamp'],[-8.5,1.8,2.8]]},
 upperstudy:{box:[-12.85,18.4,-4.55,25.76],windows:[-10.75,-7],wall:25.48,dir:-1,floor:3.2,lamps:[[-10.77,22.83,4.74,'archive-lamp'],[-8.8,22,6.1]]},
 salon:{box:[4.55,18.4,12.85,25.76],windows:[7,10.75],wall:25.48,dir:-1,floor:3.2,lamps:[[8.8,22,6.15],[11.6,20.2,5.5]]},
 observatory:{box:[-12.85,32.96,-4.55,40.64],windows:[-10.57,-6.87],wall:40.45,dir:-1,floor:6.4,lamps:[[-8.6,36.8,9.49]]},
 relicroom:{box:[4.55,32.96,12.85,40.64],windows:[6.87,10.57],wall:40.45,dir:-1,floor:6.4,lamps:[[8.6,36.8,9.49]]},
 workshop:{box:[-4.55,40.64,4.55,48.25],windows:[-2.35,2.35],wall:48.06,dir:-1,floor:6.4,lamps:[[0,44,9.49]]},
 hall1:{box:[-2.53,-11.3,2.53,-3.25],floor:0,lamps:[[0,-7.1,3.15],[0,-2.15,3.15]]},
 hall2:{box:[-2.53,-3.25,2.53,11.1],floor:0,lamps:[[0,-.2,3.15],[0,5.4,3.15],[0,9.4,3.15]]},
 landing:{box:[-4.55,18.4,4.55,25.76],floor:3.2,lamps:[[0,22.2,6.2]]},
 landing2:{box:[-4.55,32.96,4.55,40.64],floor:6.4,lamps:[[0,36.8,9.45]]},
 stairs:{box:[-2.8,10.75,2.8,18.4],floor:0,lamps:[[0,15.1,6.25]]},
 stairs2:{box:[-2.8,25.76,2.8,32.96],floor:3.2,lamps:[[0,29.2,9.45]]}
};
export class VillaLight {
 constructor(scene){
  this.scene=scene;this.evening=0;this.goal=0;this.sources=[0,0,0];this.current=null;
  this.u={mAmbient:{value:new T.Vector3(1.04,1.025,1)},mRoom:{value:new T.Vector4()},mWindow:{value:new T.Vector4()},mFloor:{value:0},mDay:{value:1},mLights:{value:Array.from({length:3},()=>new T.Vector4())},mTime:{value:0}};
  // Subtle suspended dust within the sunlight, drawn only in the current room.
  const geometry=new T.BufferGeometry(),positions=new Float32Array(120*3),seeds=new Float32Array(120);
  let seed=947;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  for(let i=0;i<120;i++){positions[i*3]=rand();positions[i*3+1]=rand();positions[i*3+2]=rand();seeds[i]=rand();}
  geometry.setAttribute('position',new T.BufferAttribute(positions,3));geometry.setAttribute('seed',new T.BufferAttribute(seeds,1));
  this.dust=new T.Points(geometry,new T.ShaderMaterial({transparent:true,depthWrite:false,depthTest:true,uniforms:{window:{value:new T.Vector4()},floorLevel:{value:0},time:{value:0},amount:{value:0}},vertexShader:`
   attribute float seed;uniform vec4 window;uniform float floorLevel;uniform float time;uniform float amount;varying float alpha;
   void main(){float d=0.5+position.z*4.3;float x=mix(window.x,window.y,step(.5,position.x))+(fract(position.x*2.)-.5)*1.8+d*.33;
   float y=floorLevel+clamp(1.1+position.y*1.8-d*.32,.18,2.9)+sin(time*.31+seed*25.)*.085;
   vec3 p=vec3(x+sin(time*.25+seed*31.)*.11,y,-(window.z+window.w*d));
   vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(7./max(.5,-mv.z),1.0,2.8);
   alpha=amount*(.15+.12*sin(seed*17.+time*.8))*smoothstep(0.2,1.0,d)*(1.-smoothstep(3.,5.,d));}
   `,fragmentShader:`varying float alpha;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(1.,.89,.64,max(0.,alpha)*(1.-smoothstep(.1,1.,r)));}`}));
  this.dust.frustumCulled=false;this.dust.visible=false;scene.add(this.dust);
  this.daySky=new T.Color('#a4b9c1');this.nightSky=new T.Color('#4c607a');
 }
 attach(material,kind){
  const u=this.u;const gloss=kind==='metal'?.32:kind.startsWith('wood')?.052:kind==='stone'?.026:.012;
  material.onBeforeCompile=s=>{
   Object.assign(s.uniforms,u);s.uniforms.mGloss={value:gloss};
   s.vertexShader='varying vec3 mWPos; varying vec3 mNorm;\n'+s.vertexShader;
   s.vertexShader=s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nmWPos=(modelMatrix*vec4(transformed,1.0)).xyz; mNorm=normalize(mat3(modelMatrix)*normal);');
   s.fragmentShader=`
varying vec3 mWPos; varying vec3 mNorm;
uniform vec3 mAmbient; uniform vec4 mRoom; uniform vec4 mWindow; uniform float mFloor; uniform float mDay; uniform vec4 mLights[3]; uniform float mGloss; uniform float mTime;
`+s.fragmentShader;
   s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
vec3 mn=normalize(mNorm);
vec2 mp=vec2(mWPos.x,-mWPos.z);
float mask=step(mRoom.x,mp.x)*step(mRoom.y,mp.y)*step(mp.x,mRoom.z)*step(mp.y,mRoom.w);
vec3 lit=mAmbient;
float depth=(mp.y-mWindow.z)*mWindow.w;
float sunRay=0.0;
if(mWindow.w!=0.0 && mask>0.0 && depth>=0.0){
 float proj=mWPos.x-depth*.33;
 float windowDist=min(abs(proj-mWindow.x),abs(proj-mWindow.y));
 float pane=1.0-smoothstep(.85,1.09,windowDist);
 float mullion=.40+.60*smoothstep(.028,.09,windowDist);
 float heightProj=mWPos.y-mFloor+depth*.47;
 float windowHeight=smoothstep(.72,1.05,heightProj)*(1.0-smoothstep(2.9,3.18,heightProj));
 float transom=.52+.48*smoothstep(.035,.12,abs(heightProj-2.08));
 vec3 sunDir=normalize(vec3(-.33,.47,mWindow.w));
 float facing=.30+.70*max(0.0,dot(mn,sunDir));
 sunRay=pane*mullion*transom*windowHeight*facing*exp(-depth*.18)*mDay;
 lit+=vec3(.89,.64,.32)*sunRay;
}
vec3 spec=vec3(0.0);
vec3 viewDir=normalize(cameraPosition-mWPos);
for(int i=0;i<3;i++){
 vec3 delta=mLights[i].xyz-mWPos;float d=length(delta);
 vec3 ldir=delta/max(d,.01);
 float falloff=mLights[i].w*(1.0-smoothstep(.0,4.5,d))/(1.0+d*d*.43)*mask;
 float facing=.24+.76*max(0.0,dot(mn,ldir));
 lit+=vec3(.95,.67,.36)*falloff*facing;
 float shine=pow(max(0.0,dot(mn,normalize(ldir+viewDir))),kindDummy)*mGloss*falloff;
 spec+=vec3(1.0,.78,.40)*shine;
}
outgoingLight=outgoingLight*lit+spec;
#include <opaque_fragment>
`.replace('kindDummy','22.0'));
  };
  material.customProgramCacheKey=()=> 'villa-light-v9-'+kind;
  return material;
 }
 setEvening(enabled){this.goal=enabled?1:0;}
 tick(room,objects,dt,now){
  const p=profile[room]||profile.hall1,u=this.u;
  this.evening+=(this.goal-this.evening)*(1-Math.exp(-dt*2.5));
  const e=this.evening;
  u.mAmbient.value.set(1.12-.59*e,1.09-.50*e,1.04-.27*e);
  u.mRoom.value.set(...p.box);u.mFloor.value=p.floor;u.mWindow.value.set(p.windows?.[0]||0,p.windows?.[1]||0,p.wall||0,p.dir||0);u.mDay.value=1-.91*e;u.mTime.value=now/1000;this.dust.visible=!!p.windows;this.dust.material.uniforms.window.value.copy(u.mWindow.value);this.dust.material.uniforms.floorLevel.value=p.floor;this.dust.material.uniforms.time.value=now/1000;this.dust.material.uniforms.amount.value=1-e;
  for(let n=0;n<3;n++){
   const l=p.lamps[n];let goal=0;
   if(l){const object=l[3]?objects.find(o=>o.id===l[3]):null;goal=(object?.active===false?0:1)*(.45+.63*e);}
   this.sources[n]+=(goal-this.sources[n])*Math.min(1,dt*5);
   if(l)u.mLights.value[n].set(l[0],l[2],-l[1],this.sources[n]);else u.mLights.value[n].set(0,0,0,0);
  }
  // Lamp shade itself becomes luminous, using original shade geometry.
  for(const o of objects)if(o.kind==='lamp'){
   for(const part of o.parts)for(const mesh of part.meshes){
    if(!mesh.userData.shadeMaterial){
     const base=mesh.material;const clone=new T.MeshBasicMaterial({map:base.map,vertexColors:base.vertexColors,color:0xffffff});mesh.material=clone;mesh.userData.shadeMaterial=clone;
    }
    const target=o.active?1.22+.35*e:.44;
    const col=mesh.userData.shadeMaterial.color;const a=col.r+(target-col.r)*Math.min(1,dt*6);col.setRGB(a,a*(o.active?.94:1),a*(o.active?.80:1));
   }
  }
  this.scene.background.copy(this.daySky).lerp(this.nightSky,e);
 }
}

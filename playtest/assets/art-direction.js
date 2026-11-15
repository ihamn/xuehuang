import * as THREE from 'three';
const waterTime={value:0};
const artNight={value:0},artDusk={value:0};
export function setIllustratedTime(night,dusk){artNight.value=THREE.MathUtils.clamp(night,0,1);artDusk.value=THREE.MathUtils.clamp(dusk,0,1);}
export function updateIllustratedWater(seconds){waterTime.value=seconds;}

function surfacePattern(material,water=false){
 material.onBeforeCompile=shader=>{
  shader.uniforms.artTime=waterTime;
  shader.uniforms.artNight=artNight;
  shader.vertexShader='varying vec3 artWorld;\n'+shader.vertexShader;
  shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nartWorld=(modelMatrix*vec4(position,1.)).xyz;');
  shader.fragmentShader='varying vec3 artWorld;uniform float artTime;uniform float artNight;\n'+shader.fragmentShader;
  const pattern=water?`
   float ripple=sin(artWorld.x*.15+artWorld.z*.61+artTime*.7)*sin(artWorld.x*.047-artWorld.z*.23+artTime*.35);
   float shimmer=smoothstep(.38,.92,ripple);
   diffuseColor.rgb*=.88+shimmer*.25;
   float artGlow=pow(max(0.,sin(artWorld.z*.035+sin(artWorld.x*.028+artTime*.3)*.18)),24.)*(.25+shimmer*.75);
  `:`
   vec3 face=abs(normalize(cross(dFdx(artWorld),dFdy(artWorld))));
   float across=mix(artWorld.x,artWorld.z,step(face.z,face.x));
   float row=abs(fract(artWorld.y/4.8)-.5);
   float col=abs(fract(across/5.5)-.5);
   float frame=max(smoothstep(.38,.49,row),smoothstep(.43,.49,col));
   float reflection=.5+.5*sin(across*.031+artWorld.y*.009);
   diffuseColor.rgb*=mix(.72+reflection*.24,1.15,frame);
   float occupied=step(.70,fract(sin(dot(floor(vec2(across/5.5,artWorld.y/4.8)),vec2(127.1,311.7)))*43758.5453));
   float windowShape=(1.-smoothstep(.24,.36,row))*(1.-smoothstep(.25,.36,col));
   float artGlow=windowShape*occupied*step(.65,artWorld.y);
  `;
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+pattern);
  shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=artGlow*artNight*'+(water?'vec3(.16,.23,.34);':'mix(vec3(.32,.16,.06),vec3(.07,.16,.28),step(.5,sin(artWorld.x*.019+artWorld.z*.027)));'));
 };
 material.customProgramCacheKey=()=>water?'illustrated-water-v013':'illustrated-facade-v013';
}

export function finishToonMaterial(m){
 if(!m.isMeshStandardMaterial||m.transparent||m.userData.illustratedToon)return;
 m.userData.illustratedToon=true;
 const previous=m.onBeforeCompile,previousKey=m.customProgramCacheKey();
 m.onBeforeCompile=shader=>{
  previous.call(m,shader);
  // Remap direct diffuse gently. Metals retain most of their continuous response.
  shader.fragmentShader=shader.fragmentShader.replace('#include <lights_physical_pars_fragment>',THREE.ShaderChunk.lights_physical_pars_fragment.replace('vec3 irradiance = dotNL * directLight.color;','float artRamp=mix(dotNL,smoothstep(.12,.58,dotNL),mix(.6,.15,material.metalness));\nvec3 irradiance=artRamp*directLight.color;'));
  shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_end>','#include <lights_fragment_end>\nreflectedLight.indirectDiffuse*=vec3(.86,.93,1.);');
 };
 m.customProgramCacheKey=()=>previousKey+'-soft-ramp-v013';m.needsUpdate=true;
}

function nightEmission(m,color,amount){
 const previous=m.onBeforeCompile,key=m.customProgramCacheKey();
 const c=new THREE.Color(color);
 m.onBeforeCompile=shader=>{
  previous.call(m,shader);shader.uniforms.artNight=artNight;
  if(!shader.fragmentShader.includes('uniform float artNight;'))shader.fragmentShader='uniform float artNight;\n'+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>\ntotalEmissiveRadiance+=artNight*vec3(${c.r},${c.g},${c.b})*${amount.toFixed(2)};`);
 };
 m.customProgramCacheKey=()=>key+'-night-'+color;
}

// A material pass over the authored geometry; keep maps, glass and moving parts.
export function finishIllustratedMaterials(object, brushed){
 const seen=new Set();
 object.traverse(o=>{
  if(!o.isMesh)return;
  const materials=(Array.isArray(o.material)?o.material:[o.material]).filter(Boolean);
  o.receiveShadow=true;o.castShadow=materials.every(m=>!m.transparent);
  for(const m of materials){
   if(seen.has(m))continue;seen.add(m);
   const n=m.name||'';
   if(n==='Brushed stainless steel'){
    m.color.set('#91a7af');m.roughness=.46;m.metalness=.78;m.envMapIntensity=.65;
    if(brushed){m.bumpMap=brushed;m.bumpScale=.00012;}
   }else if(n==='Oxide red enamel'){m.color.set('#c95550');m.roughness=.48;m.metalness=.12;}
   else if(/warm plaster|interior plaster/.test(n)){m.color.set('#e4dfcf');m.roughness=.9;}
   else if(n==='Warm porcelain'){m.color.set('#eee8d7');m.roughness=.62;}
   else if(n==='v005 light stone'){m.color.set('#c9d0cc');m.roughness=.82;}
   else if(/oak/.test(n)){m.color.set('#a38969');m.roughness=.78;}
   else if(n==='Walk pale limestone'||n==='v002 pale sandstone'){m.color.set('#d7cbb1');m.roughness=.86;}
   else if(n==='Walk cornice stone'){m.color.set('#eee3c9');m.roughness=.85;}
   else if(n.startsWith('v002 upper window')){m.color.set('#729aaf');m.roughness=.42;m.metalness=.12;m.envMapIntensity=.35;}
   else if(n==='Walk city limestone with window bands'){m.color.set('#6796ad');m.roughness=.65;m.metalness=.1;surfacePattern(m);}
   else if(n==='v003 curtainwall pale blue glass'){m.color.set('#80b7d0');m.roughness=.4;m.metalness=.32;m.envMapIntensity=.5;}
   else if(n==='v003 Jin Mao warm silver'){m.color.set('#b7c9ce');m.roughness=.44;m.metalness=.4;}
   else if(n==='v004 warm concrete tower columns'){m.color.set('#e7dfcc');m.roughness=.68;}
   else if(n==='v004 muted rose glazed panels'){m.color.set('#b28ab9');m.roughness=.42;m.metalness=.25;}
   else if(n==='v004 observation glazing band'){m.color.set('#648faa');m.roughness=.42;m.metalness=.25;}
   else if(n==='Walk Huangpu night water'){m.color.set('#308c9f');m.roughness=.38;m.metalness=.25;m.envMapIntensity=.6;surfacePattern(m,true);}
   else if(n==='Walk stone paving'){m.color.set('#c0c8c6');m.roughness=.88;}
   else if(n==='v003 promenade dark metal'||n==='Walk dark bronze'){m.color.set('#3c5864');m.roughness=.6;}
   if(n.startsWith('v002 upper window'))nightEmission(m,'#ffd39a',.45);
   if(n==='v004 muted rose glazed panels')nightEmission(m,'#d989e5',1.25);
   if(n==='v004 observation glazing band')nightEmission(m,'#80c4ff',.7);
   if(n==='v003 curtainwall pale blue glass')nightEmission(m,'#529bd0',.12);
   finishToonMaterial(m);m.needsUpdate=true;
  }
 });
 return object;
}

export function createIllustratedSky(){
 const material=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{artNight,artDusk},
  vertexShader:`varying vec3 direction;void main(){direction=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 direction;uniform float artNight;uniform float artDusk;
   float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
   float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.)),f.x),f.y);}
   void main(){vec3 d=normalize(direction);float h=max(d.y,0.);
    vec3 sky=mix(vec3(.42,.70,.80),vec3(.035,.26,.52),pow(h,.58));
    vec2 p=d.xz/max(.16,d.y)*1.5;
    float n=noise(p)*.6+noise(p*2.1)*.28+noise(p*4.3)*.12;
    float cloud=smoothstep(.60,.78,n)*smoothstep(.03,.22,d.y)*(1.-smoothstep(.65,.95,d.y));
    sky=mix(sky,vec3(.95,.96,.89),cloud*.85);
    vec3 dusk=mix(vec3(.72,.32,.22),vec3(.12,.17,.36),pow(h,.4));
    dusk=mix(dusk,vec3(.94,.61,.43),cloud*.65);
    sky=mix(sky,dusk,artDusk);
    vec3 night=mix(vec3(.025,.05,.12),vec3(.003,.008,.035),pow(h,.55));
    night=mix(night,vec3(.065,.085,.16),cloud*.7);
    vec2 starUV=vec2(atan(d.z,d.x),asin(d.y))*180.;
    float star=pow(max(0.,1.-length(fract(starUV)-.5)*2.),10.)*step(.993,hash(floor(starUV)))*smoothstep(.1,.4,d.y)*(1.-cloud);
    float moonDistance=length(d-normalize(vec3(.8,.38,.4)));
    float moon=1.-smoothstep(.018,.021,moonDistance);
    night+=star*vec3(.5,.65,.9)+moon*vec3(.85,.89,.73)+vec3(.035,.045,.08)*exp(-moonDistance*16.);
    sky=mix(sky,night,artNight);
    gl_FragColor=vec4(sky,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`});
 const sky=new THREE.Mesh(new THREE.SphereGeometry(6500,32,16),material);
 sky.name='Illustrated daylight sky';sky.renderOrder=-10;sky.frustumCulled=false;
 return sky;
}

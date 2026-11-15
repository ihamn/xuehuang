import * as THREE from 'three';
import {setIllustratedTime} from './art-direction.js';

export const LIGHTING_PRESETS=[
 {name:'晴昼',night:0,dusk:0,fog:'#b3dbe2',density:.00018,sky:'#c3e0f4',ground:'#888d93',ambient:1.15,key:'#ffefd5',power:1.65,environment:.45,exposure:.94},
 {name:'日暮',night:.16,dusk:1,fog:'#b09cae',density:.00022,sky:'#c5b8de',ground:'#857884',ambient:.85,key:'#ffb97f',power:1.05,environment:.3,exposure:.94},
 {name:'夜晚',night:1,dusk:0,fog:'#172744',density:.00022,sky:'#7598d3',ground:'#444e70',ambient:.48,key:'#a9c8ff',power:.22,environment:.12,exposure:1.02}
];

export class LightingCycle{
 constructor({scene,renderer,hemisphere,sun}){
  Object.assign(this,{scene,renderer,hemisphere,sun});this.index=0;
  this.current={...LIGHTING_PRESETS[0]};this.target=LIGHTING_PRESETS[0];
  this.streetLights=[];
  for(let i=0;i<6;i++){const light=new THREE.PointLight(0xffcb88,0,17,2);scene.add(light);this.streetLights.push(light);}
 }
 next(){this.index=(this.index+1)%LIGHTING_PRESETS.length;this.target=LIGHTING_PRESETS[this.index];return this.target.name;}
 update(dt,player){
  const t=1-Math.exp(-Math.min(dt,.1)*3.2),a=this.current,b=this.target;
  for(const k of ['night','dusk','density','ambient','power','environment','exposure'])a[k]=THREE.MathUtils.lerp(a[k],b[k],t);
  this.colors??={fog:new THREE.Color(a.fog),sky:new THREE.Color(a.sky),ground:new THREE.Color(a.ground),key:new THREE.Color(a.key)};
  for(const k of ['fog','sky','ground','key'])this.colors[k].lerp(new THREE.Color(b[k]),t);
  this.scene.fog.color.copy(this.colors.fog);this.scene.fog.density=a.density;
  this.hemisphere.color.copy(this.colors.sky);this.hemisphere.groundColor.copy(this.colors.ground);this.hemisphere.intensity=a.ambient;
  this.sun.color.copy(this.colors.key);this.sun.intensity=a.power;
  this.renderer.toneMappingExposure=a.exposure;this.scene.environmentIntensity=a.environment;
  setIllustratedTime(a.night,a.dusk);
  const centre=Math.max(-6,Math.min(222,Math.round((player.x+30)/24)*24-30));
  this.streetLights.forEach((l,i)=>{l.position.set(centre+(Math.floor(i/2)-1)*24,4.05,i%2?24:4);l.intensity=a.night*70;});
 }
}

import * as THREE from 'three';

// Two distinct flames: a directed gas jet, then fire rising from the product.
// GPU ribbons share geometry and animate without allocating particles per frame.
export class RoastingFire {
  constructor(parent){
    this.root=new THREE.Group();parent.add(this.root);this.root.visible=false;
    this.jet=this.makeFlame('jet',.045,.21);this.burn=this.makeFlame('burn',.13,.22);
    this.light=new THREE.PointLight(0xff9e42,0,.9,2);this.root.add(this.light);
    this.sparkGeometry=new THREE.BufferGeometry();this.sparkPositions=new Float32Array(24*3);this.sparkGeometry.setAttribute('position',new THREE.BufferAttribute(this.sparkPositions,3));
    this.sparks=new THREE.Points(this.sparkGeometry,new THREE.PointsMaterial({color:0xffb45a,size:.004,transparent:true,opacity:.75,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));this.root.add(this.sparks);
  }
  makeFlame(kind,width,height){
    const group=new THREE.Group();this.root.add(group);
    const material=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:kind==='jet'?THREE.NormalBlending:THREE.AdditiveBlending,toneMapped:false,
      uniforms:{time:{value:0},strength:{value:0},blue:{value:kind==='jet'?1:0}},
      vertexShader:`varying vec2 vUv;uniform float time;void main(){vUv=uv;vec3 p=position;p.x+=sin(uv.y*9.-time*11.)*.055*uv.y*uv.y;p.z+=sin(uv.y*7.+time*8.)*.025*uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
      fragmentShader:`varying vec2 vUv;uniform float time;uniform float strength;uniform float blue;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
      void main(){float y=vUv.y;float n=noise(vec2(vUv.x*7.,y*11.-time*7.))*.65+noise(vec2(vUv.x*17.+time,y*23.-time*13.))*.35;
      float center=.5+sin(y*8.-time*9.)*.055*y;float radius=(.35*(1.-pow(y,.7))+.014)*( .72+.5*n);
      radius=mix(radius,.19*(1.-y*.45),blue);float edge=abs(vUv.x-center)/radius;float a=(1.-smoothstep(.45,1.,edge))*smoothstep(0.,.08,y)*(1.-smoothstep(.75,1.,y));
      a*=smoothstep(.12,.55,n+(1.-y)*.55)*strength;
      vec3 orange=mix(vec3(1.,.14,.018),vec3(1.,.69,.17),max(0.,1.-edge*1.8)*(1.-y));
      vec3 gas=mix(vec3(.02,.18,1.),vec3(.16,.68,1.),max(0.,1.-edge*1.6));
      vec3 c=mix(orange,gas,blue);c=mix(c,vec3(.75,.87,1.),blue*pow(max(0.,1.-edge*2.),3.)*(1.-y));
      gl_FragColor=vec4(c,a*mix(.70,.95,blue));}`});
    const geometry=new THREE.PlaneGeometry(1,1,1,18);geometry.translate(0,.5,0);
    for(let i=0;i<3;i++){const mesh=new THREE.Mesh(geometry,material);mesh.rotation.y=i*Math.PI/3;mesh.renderOrder=65;group.add(mesh);}
    if(kind==='burn'){for(const sign of [-1,1]){const tongue=new THREE.Mesh(geometry,material);tongue.position.x=sign*.15;tongue.scale.set(.65,.68,1);tongue.rotation.z=sign*.17;tongue.renderOrder=65;group.add(tongue);}}
    group.scale.set(width,height,width);return {group,material};
  }
  update(now,{mouth,nozzle,intensity,jet=1,burn=1,overlay=false}){
    this.root.visible=intensity>.001;
    const direction=mouth.clone().sub(nozzle),length=direction.length();
    this.jet.group.position.copy(nozzle);this.jet.group.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),direction.normalize());this.jet.group.scale.y=length*1.05;
    this.burn.group.position.copy(mouth);this.burn.group.scale.y=(.20+.025*Math.sin(now*.017))*(.25+.75*burn);
    for(const [flame,strength] of [[this.jet,jet*intensity],[this.burn,intensity*burn]]){flame.material.uniforms.time.value=now/1000;flame.material.uniforms.strength.value=strength;flame.material.depthTest=!overlay;}
    this.light.position.copy(mouth);this.light.intensity=intensity*(1.5+.25*Math.sin(now*.029));
    for(let i=0;i<24;i++){const age=(now*.00045+i*.137)%1;this.sparkPositions[i*3]=mouth.x+Math.sin(i*2.4+age*4)*.027*age;this.sparkPositions[i*3+1]=mouth.y+age*.3;this.sparkPositions[i*3+2]=mouth.z+Math.cos(i*4.7)*.025*age;}
    this.sparkGeometry.attributes.position.needsUpdate=true;this.sparks.material.opacity=.65*intensity;this.sparks.material.depthTest=!overlay;
  }
  hide(){this.root.visible=false;this.light.intensity=0;}
}

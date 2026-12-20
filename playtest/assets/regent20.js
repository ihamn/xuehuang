import * as T from 'three'

// V20 vertex colours contain local occlusion. Use a soft portrait key and
// view-dependent highlights to keep the small face legible in all three skies.
export function portraitLight(root){
 const paints=new Map()
 root.traverse(o=>{
  if(!o.isMesh)return
  const old=o.material,name=old.name
  if(paints.has(old)){o.material=paints.get(old);return}
  const kind=({Silver:1,Ash:1,Porcelain:2,Royal:3,Cobalt:3,Cornflower:4,Ice:4,
   Topaz:4,Glacier:4,Platinum:4,DeepFacet:4,Powder:5,Liner:6,PearlEye:7})[name]||0
  const m=new T.MeshBasicMaterial({color:old.color,side:T.DoubleSide,vertexColors:!!o.geometry.attributes.color,toneMapped:false})
  m.name=name
  if(kind){
   m.customProgramCacheKey=()=> 'regent20-'+kind
   m.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 nEye;varying vec3 vEye;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      nEye=normalMatrix*normal;
      vEye=-(modelViewMatrix*vec4(position,1.)).xyz;`)
    shader.fragmentShader='varying vec3 nEye;varying vec3 vEye;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 N=normalize(nEye),V=normalize(vEye);
      if(dot(N,V)<0.) N=-N;
      vec3 L=normalize(vec3(-.36,.68,.68));
      float d=dot(N,L),rim=pow(1.-clamp(dot(N,V),0.,1.),3.2);
      float h=max(dot(N,normalize(L+V)),0.);
      float edge=rim*smoothstep(-.45,.9,N.y+.6*abs(N.x));
      vec3 base=diffuseColor.rgb;
      vec3 soft=mix(vec3(.46,.49,.65),vec3(1.06,1.04,1.06),smoothstep(-.62,1.,d));
      const int kind=${kind};
      if(kind==1)outgoingLight=base*soft+vec3(.12*pow(h,28.)+.75*edge);
      if(kind==2)outgoingLight=base*mix(vec3(.47,.47,.57),vec3(1.07,1.05,1.),smoothstep(-.59,.81,d))+.027*pow(h,20.)+.34*edge;
      if(kind==3)outgoingLight=base*soft+.085*pow(h,24.)+.18*edge;
      if(kind==4)outgoingLight=base*(.53+.74*max(0.,d))+.46*pow(h,36.)+.55*edge;
      if(kind==5)outgoingLight=base*soft+.11*pow(h,15.)+.65*edge;
      if(kind==6)outgoingLight=base*(.35+.93*smoothstep(-.46,.85,d))+.025*pow(h,12.);
      if(kind==7)outgoingLight=base*vec3(.83,.8,.89);
      #include <opaque_fragment>`)
   }
  }
  paints.set(old,m);o.material=m
 })
}

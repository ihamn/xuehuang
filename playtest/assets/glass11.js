import * as T from 'three'

// Radii in metres, sampled from a smooth meridian shared by the glass and its contents.
export function profile(points){
 return new T.CatmullRomCurve3(points.map(([x,y])=>new T.Vector3(x,y,0))).getPoints(90)
  .map(p=>new T.Vector2(p.x,p.y))
}
export function glassware(parent,outline,tint=0xbde4f6){
 const geo=new T.LatheGeometry(outline,72)
 const shell=new T.MeshPhysicalMaterial({color:tint,transparent:true,opacity:.14,side:T.DoubleSide,depthWrite:false,roughness:.115,metalness:.18})
 shell.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    float edge=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);
    float strip=smoothstep(.966,.998,dot(normal,normalize(vec3(-.64,.1,.75))));
    float line=smoothstep(.989,.999,dot(normal,normalize(vec3(.75,.14,.66))));
    float shine=.69*strip+.46*line+.58*edge;
    outgoingLight=mix(outgoingLight,vec3(1.55,1.85,2.),shine);
    diffuseColor.a+=shine;
    #include <opaque_fragment>`)
 }
 const body=new T.Mesh(geo,shell);parent.add(body)
 return body
}

// Slice the fixed interior by a gravity-aligned plane. The cap joins the two
// intersections of each horizontal ring with the plane when the bottle tilts.
export function liquid(parent,outline,low,high,top){
 const geom=new T.LatheGeometry(outline,64)
 const skin=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false,opacity:.69})
 const walls=new T.Mesh(geom,skin);parent.add(walls)
 const colors=new Float32Array(geom.attributes.position.count*3)
 geom.setAttribute('color',new T.BufferAttribute(colors,3))
 const capGeo=new T.BufferGeometry(),buf=new Float32Array(6*260)
 capGeo.setAttribute('position',new T.BufferAttribute(buf,3))
 const indices=[]
 for(let i=0;i<518;i+=2)indices.push(i,i+1,i+2,i+2,i+1,i+3)
 capGeo.setIndex(indices)
 const cap=new T.Mesh(capGeo,new T.MeshBasicMaterial({color:top,side:T.DoubleSide,transparent:true,depthWrite:false,opacity:.62}));parent.add(cap);cap.frustumCulled=false
 const c1=new T.Color(low),c2=new T.Color(high),col=new T.Color(),last=outline.length-1
 const bottom=outline[0].y
 const ring=(y)=>{
  let i=1
  while(i<last&&outline[i].y<y)i++
  const a=outline[i-1],b=outline[i]
  return T.MathUtils.lerp(a.x,b.x,T.MathUtils.clamp((y-a.y)/(b.y-a.y),0,1))
 }
 const plane=new T.Vector4()
 skin.onBeforeCompile=shader=>{
  shader.uniforms.cut={value:plane}
  shader.vertexShader='varying vec3 eyeRay; varying vec2 localXY;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n localXY=position.xy;eyeRay=normalMatrix*normal;')
  shader.fragmentShader='varying vec3 eyeRay; uniform vec4 cut; varying vec2 localXY;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\n if(cut.w>.5 && dot(localXY,cut.xy)>cut.z)discard;').replace('#include <opaque_fragment>',`
   vec3 n=normalize(eyeRay);
   float f=abs(n.z);
   float rim=pow(1.-f,2.);
   diffuseColor.a=(gl_FrontFacing?.36:.18)+.37*f;
   outgoingLight*=vec3(1.05,.85,.72)+rim*vec3(.25,.6,.38);
   outgoingLight+=vec3(1.,.68,.24)*(.19*rim+.16*smoothstep(.95,1.,dot(n,normalize(vec3(-.55,.04,.83)))));
   #include <opaque_fragment>`)

 }
 // The surface and glass meet at the same radius. Ripples fade at the wall.
 const wave=new T.Vector4()
 cap.material.onBeforeCompile=shader=>{
  shader.uniforms.wave={value:wave}
  shader.vertexShader='varying vec2 surfacePos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n surfacePos=position.xz;')
  shader.fragmentShader='varying vec2 surfacePos; uniform vec4 wave;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   if(wave.x>0.){
    vec2 p=surfacePos/wave.x;
    float r=length(p);
    float a=wave.z;
    float phase=16.*r-wave.y*19.+.42*sin(p.x*5.+wave.y*12.)+.21*cos(p.y*7.);
    float ripple=sin(phase)*.5+.5;
    float crest=pow(ripple,5.)*(1.-smoothstep(.18,.94,r))*a;
    float edge=smoothstep(.88,.98,r);
    float dent=(1.-smoothstep(.06,.25,r))*a;
    outgoingLight*=.84+.13*p.y-.37*dent-.25*edge;
    outgoingLight+=vec3(1.,.79,.44)*(.23*crest+.58*edge*max(0.,p.y-.5*p.x));
   }
   #include <opaque_fragment>`)
 }
 let previous=''
 return function update(height,angle=0,time=0,impact=0){
  const radius=ring(height)
  wave.set(Math.abs(angle)<.001?radius:0,time,impact,0)
  const key=height+','+angle+','+(impact?time:'still')
  if(previous===key)return
  previous=key
  const s=Math.sin(angle),c=Math.cos(angle)
  const pos=geom.attributes.position, rim=ring(height)
  for(let j=0;j<=64;j++){
   const a=j*Math.PI/32,dx=Math.sin(a),dz=Math.cos(a)
   for(let i=0;i<=last;i++){
    const {x:r,y}=outline[i],x=dx*r,z=dz*r,d=x*s+y*c
    const index=j*(last+1)+i
    // Project dry vertices onto the plane only for upright vessels.
    if(Math.abs(s)<.001&&y>height){
     const radius=rim
     pos.setXYZ(index,radius*dx,height,radius*dz)
    }else pos.setXYZ(index,x,y,z)
    const f=T.MathUtils.clamp((d-bottom)/Math.max(.015,height-bottom),0,1)
    col.copy(c1).lerp(c2,.13+.73*f+.12*dz).multiplyScalar(.73+.32*dz+.1*Math.cos(a*5))
    col.toArray(colors,index*3)
   }
  }
  pos.needsUpdate=true;geom.attributes.color.needsUpdate=true
  const tilted=Math.abs(s)>=.001
  plane.set(s,c,height,tilted?1:0)
  let count=0
  for(let i=0;i<260;i++){
   const k=i/259
   let y,x,z
   if(tilted){
    y=T.MathUtils.lerp(bottom,outline[last].y,k)
    x=(height-c*y)/s
    const r=ring(y)
    if(Math.abs(x)>r)continue
    z=Math.sqrt(Math.max(0,r*r-x*x))
   }else{
    const r=radius
    x=r*Math.cos(k*Math.PI);z=r*Math.sin(k*Math.PI);y=height
   }
   buf.set([x,y,z,x,y,-z],count*6);count++
  }
  capGeo.setDrawRange(0,Math.max(0,count-1)*6);capGeo.attributes.position.needsUpdate=true
 }

}

// Integrate circular segments, then solve for the horizontal fluid level.
export function levelAt(outline,angle,volume){
 const s=Math.abs(Math.sin(angle)),c=Math.cos(angle)
 let lo=Infinity,hi=-Infinity
 for(const {x:r,y} of outline){lo=Math.min(lo,y*c-r*s);hi=Math.max(hi,y*c+r*s)}
 for(let n=0;n<17;n++){
  const h=(lo+hi)/2
  let sum=0
  for(let i=1;i<outline.length;i++){
   const a=outline[i-1],b=outline[i],r=(a.x+b.x)/2
   const f=(h-c*(a.y+b.y)/2)/Math.max(1e-9,r*s)
   const sector=f<=-1?0:f>=1?Math.PI:Math.acos(-f)+f*Math.sqrt(1-f*f)
   sum+=sector*r*r*(b.y-a.y)
  }
  if(sum<volume)lo=h
  else hi=h
 }
 return (lo+hi)/2
}
export function capacity(outline,h){
 let v=0
 for(let i=1;i<outline.length;i++){
  const a=outline[i-1],b=outline[i]
  v+=Math.PI*((a.x+b.x)/2)**2*Math.max(0,Math.min(h,b.y)-a.y)
 }
 return v
}

// Flow slows in the shoulder and neck. The area floor limits the speed of the final rise.
export function fillCurve(outline,from,to,throttle=0){
 const points=[{h:from,v:0}]
 let total=0
 for(let i=1;i<outline.length;i++){
  const a=outline[i-1],b=outline[i]
  const lo=Math.max(from,a.y),hi=Math.min(to,b.y)
  if(hi<=lo)continue
  const r=(a.x+b.x)/2
  total+=(throttle+r*r)*(hi-lo)
  points.push({h:hi,v:total})
 }
 return fraction=>{
  if(fraction<=0)return from
  if(fraction>=1)return to
  const v=total*fraction
  let i=1
  while(i<points.length-1&&points[i].v<v)i++
  const a=points[i-1],b=points[i]
  return T.MathUtils.lerp(a.h,b.h,(v-a.v)/(b.v-a.v))
 }
}

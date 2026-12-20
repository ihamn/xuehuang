import * as T from 'three'

// Original ornament is authored in 0.46 mm units, Y up in glTF.
export function styleRegent(root){
 const unit=.00046
 const bell=x=>Math.exp(-x*x)
 const colors={Mantle:0x254ca6,Ribbon:0x376dcc,Ermine:0xdbeaff,Moon:0x929ec6,Silk:0xc6d5ef}
 root.traverse(o=>{
  if(!o.isMesh)return
  const g=o.geometry,m=o.material,k=m.name,p=g.attributes.position
  if(colors[k])m.color.setHex(colors[k])
  g.computeBoundingBox()
  const center=g.boundingBox.getCenter(new T.Vector3()).divideScalar(unit)
  const head=center.y>610||k==='Portrait'
  if(k==='Portrait'){m.emissiveMap=m.map;m.emissive.setScalar(.06)}
  for(let i=0;i<p.count;i++){
   let x=p.getX(i)/unit,y=p.getY(i)/unit,z=p.getZ(i)/unit
   if(head){
    if(k==='Portrait'){
     // Broaden the lower cheek line, tuck the chin, flatten the eye plane.
     const q=Math.max(0,Math.min(1,(731-y)/172))
     const f=Math.max(0,Math.min(1,(z-32)/164))
     x*=1+.072*bell((y-642)/58)
     z+=f*(1-f)*73+q*f*22
     y+=12*q**3+9*bell((y-680)/55)
    }
    if(k==='Moon'&&Math.abs(center.x)<5){z=z*.85-18;if(y<730)y=730+(y-730)*.81}
    if(k==='Ear')x*=.94
    x*=1.07
    y=730+(y-730)*.96
   }else if(k==='Ermine'){
    x*=.97;z*=.99;y=560+(y-555)*.96
   }else if(center.y>380&&Math.abs(center.x)<135&&center.z>245){
    z*=1.01
   }
   p.setXYZ(i,x*unit,y*unit,z*unit)
  }
  p.needsUpdate=true;g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere()
 })
 // Tapered curls with an elliptical section and a painted highlight.
 for(const sign of [-1,1]){
  const path=new T.CatmullRomCurve3([[159,773,106],[174,704,113],[164,632,146],[182,576,185],[153,531,219],[169,501,247],[144,461,261]].map(([x,y,z])=>new T.Vector3(sign*x*.94,y,z).multiplyScalar(unit)))
  const v=[],ids=[],colors=[]
  for(let i=0;i<=48;i++){
   const t=i/48,c=path.getPoint(t),a=path.getTangent(t)
   const side=new T.Vector3(0,0,1).cross(a).normalize(),front=a.clone().cross(side)
   const r=unit*(19+4*Math.sin(t*15))*(1-t**4)
   for(let j=0;j<16;j++){
    const h=j*Math.PI/8
    v.push(...c.clone().addScaledVector(side,r*Math.cos(h)).addScaledVector(front,r*.74*Math.sin(h)).toArray())
    const color=new T.Color(j===3?0xe2edff:0xb3c0e1)
    colors.push(...color.toArray())
    const l=i*16+j,n=i*16+(j+1)%16
    if(i<48)ids.push(l,n,l+16,n,n+16,l+16)
   }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(ids);g.computeVertexNormals()
  root.add(new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.84,side:T.DoubleSide})))
 }
}

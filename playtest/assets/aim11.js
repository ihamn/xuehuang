import {pickupZ} from './aisle11.js'
// Three.js YXZ camera, forward is local -Z. Keep a generous cone for tall machines.
const radians=Math.PI/180
export const defaultSpeed=2.25
export function speedValue(value){
 const n=Number(value)
 return n>=.75&&n<=4?n:defaultSpeed
}
export function aim(camera,x,front){
 const {position:p,rotation:r}=camera
 const dx=x-p.x,dz=(front ? pickupZ : -1.89)-p.z
 const yaw=Math.atan2(dx,-dz)+r.y
 const turn=Math.atan2(Math.sin(yaw),Math.cos(yaw))
 const tilt=Math.atan2((front?1.2:1.35)-p.y,Math.hypot(dx,dz))-r.x
 if(Math.abs(turn)>42*radians)return turn>0?'向右转':'向左转'
 if(Math.abs(tilt)>34*radians)return tilt>0?'抬头':'低头'
 return ''
}

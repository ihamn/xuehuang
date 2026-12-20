// World metres, positive Z points from the back bar toward the customer area.
export const frontShift=1.1
export const pickupZ=.66+frontShift
export const aisle={back:-1.09,front:-.52+frontShift,left:-4.75,right:4.55}
export const employeeZ=front=>front ? frontShift-.76 : -.82
export function distanceToStation(position,x,front){
 return Math.hypot(x-position.x,employeeZ(front)-position.z)
}
export function inReach(position,x,id){
 return distanceToStation(position,x,id===8)<=(id===8||id===14 ? .57 : .53)
}
// Bounds of the island and its overhead pendant in the source GLB, before batching.
export function onIsland(center){
 return Math.abs(center.x)<4.1&&center.z>-.45&&center.z<1.3&&center.y>.02
}

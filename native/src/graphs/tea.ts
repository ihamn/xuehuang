import {g} from 'genshin-ts/runtime/core';
import type {EntityValue, Vec3Value} from 'genshin-ts/runtime/value';
import {MovementMode, FixedMotionParameterType} from 'genshin-ts/definitions/enum';
import {TeaCommand} from '../resources/signals.js';
import {gstsServerTeaPlacement, gstsServerTeaValve, gstsServerTeaFill, gstsServerTeaStop,gstsServerTeaCanReturn} from '../tea-rules.js';

function gstsServerTeaMove(target:EntityValue, position:Vec3Value, rotation:Vec3Value):void {
  gsts.f.stopAndDeleteBasicMotionDevice(target,'xh_pose',false);
  gsts.f.activateFixedPointMotionDevice(target,'xh_pose',MovementMode.UniformLinearMotion,
    1,position,rotation,false,FixedMotionParameterType.FixedTime,.09);
}

// GUIDs bind placed entities, not GIA assets/templates. Zero bindings keep this inert.
g.server({id:1073741825,name:'TeaStation',variables:{
  place:0,fill:0,valve:false,ready:false,initialized:false,
  stationGuid:guid(0),cupGuid:guid(0),liquidGuid:guid(0),streamGuid:guid(0),leverGuid:guid(0)
}})
 .on('whenEntityIsCreated',(_evt,f)=>{
   if(!f.get('initialized')){
     f.set('initialized',true);
     f.set('place',0);f.set('fill',0);f.set('valve',false);f.set('ready',false);
     f.startTimer(self,'xh_tea_tick',true,[.1]);f.startTimer(self,'xh_tea_fill',true,[.2]);
     f.printString('XH tea v003: bind station/cup/liquid/stream/lever GUIDs before use');
   }
 })
 .onSignal(TeaCommand,(evt,f)=>{
   if(f.get('ready')){
     const character=f.getAllCharacterEntitiesOfSpecifiedPlayer(player(1))[0];
     const characterPose=f.getEntityLocationAndRotation(character);
     const station=f.queryEntityByGuid(f.get('stationGuid'));
     const stationPose=f.getEntityLocationAndRotation(entity(station));
     const projected=f.create3dVector(characterPose.location.x,stationPose.location.y,characterPose.location.z);
     const distance=f.distanceBetweenTwoCoordinatePoints(projected,stationPose.location);
     if(distance<=1.45){
       const command=float(evt.params.command);
       if(command===3&&gstsServerTeaCanReturn(f.get('place'),f.get('fill'),f.get('valve'))){f.set('place',0);}
       f.set('place',gstsServerTeaPlacement(f.get('place'),command,f.get('valve')));
       f.set('valve',gstsServerTeaValve(f.get('place'),command,f.get('valve'),f.get('fill')));
     }
   }
 })
 .on('whenTimerIsTriggered',(evt,f)=>{
   if(evt.timerName==='xh_tea_tick'){
     const bound=!f.equal(f.get('stationGuid'),guid(0))&&!f.equal(f.get('cupGuid'),guid(0))&&!f.equal(f.get('liquidGuid'),guid(0))&&!f.equal(f.get('streamGuid'),guid(0))&&!f.equal(f.get('leverGuid'),guid(0));
     if(bound){
       const station=f.queryEntityByGuid(f.get('stationGuid'));
       const cup=f.queryEntityByGuid(f.get('cupGuid'));
       const liquid=f.queryEntityByGuid(f.get('liquidGuid'));
       const stream=f.queryEntityByGuid(f.get('streamGuid'));
       const lever=f.queryEntityByGuid(f.get('leverGuid'));
       const characters=f.getAllCharacterEntitiesOfSpecifiedPlayer(player(1));
       const present=f.queryIfEntityIsOnTheField(station)&&f.queryIfEntityIsOnTheField(cup)&&f.queryIfEntityIsOnTheField(liquid)&&f.queryIfEntityIsOnTheField(stream)&&f.queryIfEntityIsOnTheField(lever)&&characters.length>0;
       f.set('ready',present);
       if(present){
         const anchor=f.getEntityLocationAndRotation(entity(station));
         const character=characters[0];
         const characterPose=f.getEntityLocationAndRotation(character);
         const projected=f.create3dVector(characterPose.location.x,anchor.location.y,characterPose.location.z);
         const distance=f.distanceBetweenTwoCoordinatePoints(projected,anchor.location);
         if(distance>1.65){f.set('valve',false);}
         let cupBase=f._3dVectorAddition(anchor.location,f._3dVectorRotation(anchor.rotate,vec3([.096,-.665,.30])));
         const chuteForward=f._3dVectorRotation(anchor.rotate,vec3([0,0,1]));
         const chuteUp=f._3dVectorRotation(anchor.rotate,vec3([.55919290,.82903757,0]));
         let cupRotation=f.directionVectorToRotation(chuteForward,chuteUp);
         if(f.get('place')===1){
           cupBase=f._3dVectorAddition(characterPose.location,f._3dVectorRotation(characterPose.rotate,vec3([.18,1.35,.65])));
           cupRotation=characterPose.rotate;
         }
         else if(f.get('place')===2){
           cupBase=f._3dVectorAddition(anchor.location,f._3dVectorRotation(anchor.rotate,vec3([.315,-.959,0])));
           cupRotation=anchor.rotate;
         }
         gstsServerTeaMove(cup,cupBase,cupRotation);
         const surfaceOffset=f.create3dVector(0,.015+f.get('fill')*.007,0);
         const surface=f._3dVectorAddition(cupBase,f._3dVectorRotation(cupRotation,surfaceOffset));
         gstsServerTeaMove(liquid,surface,cupRotation);
         f.activateDisableModelDisplay(liquid,f.get('fill')>0);
         f.activateDisableModelDisplay(stream,f.get('valve'));
         const streamPos=f._3dVectorAddition(anchor.location,f._3dVectorRotation(anchor.rotate,vec3([.315,-.491,0])));
         gstsServerTeaMove(stream,streamPos,anchor.rotate);
         const leverPos=f._3dVectorAddition(anchor.location,f._3dVectorRotation(anchor.rotate,vec3([.244,-.077,0])));
         let leverRot=anchor.rotate;
         if(f.get('valve')){
           const forward=f._3dVectorRotation(anchor.rotate,vec3([0,0,1]));
           const up=f._3dVectorRotation(anchor.rotate,vec3([.46947156,.88294759,0]));
           leverRot=f.directionVectorToRotation(forward,up);
         }
         gstsServerTeaMove(lever,leverPos,leverRot);
         let label='从斜槽取一个空杯 · F 取杯';
         if(f.get('place')===1){label='手持杯 · F 放到绿茶嘴下 · R 放回空杯';}
         else if(f.get('place')===2){label='杯子在台面 · E 开关茶阀 · F 取回';}
         if(f.get('valve')){label='正在接绿茶 · E 关阀 · 接茶时不能取杯';}
         if(f.get('fill')>=16){
           label='绿茶已接好 · 已自动停水 · F 取杯';
           if(f.get('place')===1){label='绿茶已接好 · 手持杯';}
         }
         if(distance>1.45){label='靠近绿茶桶操作';}
         f.setCustomVariable(stage,'XH_TeaStatus',str(label),false);
       }
       else{
         f.set('valve',false);
         if(f.queryIfEntityIsOnTheField(stream)){f.activateDisableModelDisplay(stream,false);}
       }
     }
     else{f.set('ready',false);f.set('valve',false);}
   }
   else if(evt.timerName==='xh_tea_fill'){
     if(f.get('ready')){
       f.set('fill',gstsServerTeaFill(f.get('place'),f.get('valve'),f.get('fill')));
       f.set('valve',gstsServerTeaStop(f.get('valve'),f.get('fill')));
     }
   }
 });

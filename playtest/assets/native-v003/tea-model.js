import {gstsServerTeaPlacement,gstsServerTeaValve,gstsServerTeaFill,gstsServerTeaStop,gstsServerTeaCanReturn,TEA} from './tea-rules.js';

// Interaction study only: no order, score, inventory or recipe state is changed.
export class TeaModel {
  constructor(saved){
    this.reset();
    if(saved&&[0,1,2].includes(saved.place)&&Number.isInteger(saved.fill)&&saved.fill>=0&&saved.fill<=16&&!(saved.place===0&&saved.fill>0)){
      this.place=saved.place;this.fill=saved.fill;this.message='已保留杯子位置与茶量，茶阀保持关闭';
    }
  }
  reset(){this.place=0;this.fill=0;this.valve=false;this.elapsed=0;this.distance=0;this.message='从斜槽取一个空杯，再放到茶嘴下';}
  snapshot(){return {place:this.place,fill:this.fill};}
  command(command,distance=this.distance){
    this.distance=distance;
    if(distance>TEA.reach){this.message='靠近绿茶桶再操作';return false;}
    if(command===3){
      if(!gstsServerTeaCanReturn(this.place,this.fill,this.valve)){this.message='只能把手中的空杯放回杯槽';return false;}
      this.place=0;this.message='空杯已放回斜槽';return true;
    }
    if(command===1&&this.valve){this.message='先关茶阀，再取杯';return false;}
    if(command===2&&this.place!==2){this.message='先把杯子放到茶嘴下';return false;}
    if(command===2&&this.fill>=TEA.steps){this.message='杯子已接好，请取回';return false;}
    const before=this.place;
    this.place=gstsServerTeaPlacement(this.place,command,this.valve);
    this.valve=gstsServerTeaValve(this.place,command,this.valve,this.fill);
    if(before!==this.place)this.message=this.place===1?'已取杯':'杯子已放稳，可以开阀';
    else this.message=this.valve?'开始接绿茶':'茶阀已关闭';
    return true;
  }
  advance(dt,distance=this.distance){
    if(!Number.isFinite(dt)||dt<0)return;
    this.distance=distance;
    if(distance>1.65&&this.valve){this.valve=false;this.message='离开工位，茶阀已关闭';}
    this.elapsed+=dt;
    while(this.elapsed+1e-9>=TEA.tickSeconds){
      this.elapsed-=TEA.tickSeconds;
      this.fill=gstsServerTeaFill(this.place,this.valve,this.fill);
      const wasOpen=this.valve;this.valve=gstsServerTeaStop(this.valve,this.fill);
      if(wasOpen&&!this.valve)this.message='绿茶接好了，已自动停水';
    }
  }
}

// Shared by the compiled server graph and the browser interaction study.
// Device parameters only; no recipe, price or order progression is defined here.
export const TEA = {steps:16, tickSeconds:.2, reach:1.45, commandMove:1, commandValve:2};

export function gstsServerTeaPlacement(place:number, command:number, valve:boolean):number {
  let next=place;
  if(command===1 && !valve){
    if(place===0){next=1;}
    else if(place===1){next=2;}
    else if(place===2){next=1;}
  }
  return next;
}

export function gstsServerTeaValve(place:number, command:number, valve:boolean, fill:number):boolean {
  let next=valve;
  if(command===2 && place===2 && fill<16){next=!valve;}
  return next;
}

export function gstsServerTeaFill(place:number, valve:boolean, fill:number):number {
  let next=fill;
  if(place===2 && valve && fill<16){next=fill+1;}
  return next;
}

export function gstsServerTeaStop(valve:boolean, fill:number):boolean {
  return valve && fill<16;
}

export function gstsServerTeaCanReturn(place:number,fill:number,valve:boolean):boolean {
  return place===1 && fill===0 && !valve;
}

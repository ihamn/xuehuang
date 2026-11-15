// native/src/tea-rules.ts
var TEA = { steps: 16, tickSeconds: 0.2, reach: 1.45, commandMove: 1, commandValve: 2 };
function gstsServerTeaPlacement(place, command, valve) {
  let next = place;
  if (command === 1 && !valve) {
    if (place === 0) {
      next = 1;
    } else if (place === 1) {
      next = 2;
    } else if (place === 2) {
      next = 1;
    }
  }
  return next;
}
function gstsServerTeaValve(place, command, valve, fill) {
  let next = valve;
  if (command === 2 && place === 2 && fill < 16) {
    next = !valve;
  }
  return next;
}
function gstsServerTeaFill(place, valve, fill) {
  let next = fill;
  if (place === 2 && valve && fill < 16) {
    next = fill + 1;
  }
  return next;
}
function gstsServerTeaStop(valve, fill) {
  return valve && fill < 16;
}
function gstsServerTeaCanReturn(place, fill, valve) {
  return place === 1 && fill === 0 && !valve;
}
export {
  TEA,
  gstsServerTeaCanReturn,
  gstsServerTeaFill,
  gstsServerTeaPlacement,
  gstsServerTeaStop,
  gstsServerTeaValve
};

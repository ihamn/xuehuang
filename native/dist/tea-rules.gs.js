const TEA = { steps: 16, tickSeconds: 0.2, reach: 1.45, commandMove: 1, commandValve: 2 };
function gstsServerTeaPlacement(place, command, valve) {
  const gsts = globalThis.gsts;
  const next = gsts.f.initLocalVariable("float");
  gsts.f.setLocalVariable(next.localVariable, place);
  gsts.f.doubleBranch(gsts.f.logicalAndOperation(gsts.f.equal(command, 1), gsts.f.logicalNotOperation(valve)), () => {
    gsts.f.doubleBranch(gsts.f.equal(place, 0), () => {
      gsts.f.setLocalVariable(next.localVariable, 1);
    }, () => {
      gsts.f.doubleBranch(gsts.f.equal(place, 1), () => {
        gsts.f.setLocalVariable(next.localVariable, 2);
      }, () => {
        gsts.f.doubleBranch(gsts.f.equal(place, 2), () => {
          gsts.f.setLocalVariable(next.localVariable, 1);
        }, () => {
        });
      });
    });
  }, () => {
  });
  return next.value;
}
function gstsServerTeaValve(place, command, valve, fill) {
  const gsts = globalThis.gsts;
  const next = gsts.f.initLocalVariable("bool");
  gsts.f.setLocalVariable(next.localVariable, valve);
  gsts.f.doubleBranch(gsts.f.logicalAndOperation(gsts.f.logicalAndOperation(gsts.f.equal(command, 2), gsts.f.equal(place, 2)), gsts.f.lessThan(fill, 16)), () => {
    gsts.f.setLocalVariable(next.localVariable, gsts.f.logicalNotOperation(valve));
  }, () => {
  });
  return next.value;
}
function gstsServerTeaFill(place, valve, fill) {
  const gsts = globalThis.gsts;
  const next = gsts.f.initLocalVariable("float");
  gsts.f.setLocalVariable(next.localVariable, fill);
  gsts.f.doubleBranch(gsts.f.logicalAndOperation(gsts.f.logicalAndOperation(gsts.f.equal(place, 2), valve), gsts.f.lessThan(fill, 16)), () => {
    gsts.f.setLocalVariable(next.localVariable, gsts.f.addition(fill, 1));
  }, () => {
  });
  return next.value;
}
function gstsServerTeaStop(valve, fill) {
  const gsts = globalThis.gsts;
  return gsts.f.logicalAndOperation(valve, gsts.f.lessThan(fill, 16));
}
function gstsServerTeaCanReturn(place, fill, valve) {
  const gsts = globalThis.gsts;
  return gsts.f.logicalAndOperation(gsts.f.logicalAndOperation(gsts.f.equal(place, 1), gsts.f.equal(fill, 0)), gsts.f.logicalNotOperation(valve));
}
export {
  TEA,
  gstsServerTeaCanReturn,
  gstsServerTeaFill,
  gstsServerTeaPlacement,
  gstsServerTeaStop,
  gstsServerTeaValve
};
//# sourceMappingURL=tea-rules.gs.js.map

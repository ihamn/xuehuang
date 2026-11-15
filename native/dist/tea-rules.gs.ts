// Shared by the compiled server graph and the browser interaction study.
// Device parameters only; no recipe, price or order progression is defined here.
export const TEA = { steps: 16, tickSeconds: .2, reach: 1.45, commandMove: 1, commandValve: 2 };
export function gstsServerTeaPlacement(place: number, command: number, valve: boolean): number {
    const gsts = globalThis.gsts;
    const next = gsts.f.initLocalVariable("float");
    gsts.f.setLocalVariable(next.localVariable, place);
    gsts.f.doubleBranch(gsts.f.logicalAndOperation(gsts.f.equal(command, 1), gsts.f.logicalNotOperation(valve)), () => {
        gsts.f.doubleBranch(gsts.f.equal(place, 0), () => { gsts.f.setLocalVariable(next.localVariable, 1); }, () => {
            gsts.f.doubleBranch(gsts.f.equal(place, 1), () => { gsts.f.setLocalVariable(next.localVariable, 2); }, () => {
                gsts.f.doubleBranch(gsts.f.equal(place, 2), () => { gsts.f.setLocalVariable(next.localVariable, 1); }, () => {
                });
            });
        });
    }, () => {
    });
    return next.value;
}
export function gstsServerTeaValve(place: number, command: number, valve: boolean, fill: number): boolean {
    const gsts = globalThis.gsts;
    const next = gsts.f.initLocalVariable("bool");
    gsts.f.setLocalVariable(next.localVariable, valve);
    gsts.f.doubleBranch(gsts.f.logicalAndOperation(gsts.f.logicalAndOperation(gsts.f.equal(command, 2), gsts.f.equal(place, 2)), gsts.f.lessThan(fill, 16)), () => { gsts.f.setLocalVariable(next.localVariable, gsts.f.logicalNotOperation(valve)); }, () => {
    });
    return next.value;
}
export function gstsServerTeaFill(place: number, valve: boolean, fill: number): number {
    const gsts = globalThis.gsts;
    const next = gsts.f.initLocalVariable("float");
    gsts.f.setLocalVariable(next.localVariable, fill);
    gsts.f.doubleBranch(gsts.f.logicalAndOperation(gsts.f.logicalAndOperation(gsts.f.equal(place, 2), valve), gsts.f.lessThan(fill, 16)), () => { gsts.f.setLocalVariable(next.localVariable, gsts.f.addition(fill, 1)); }, () => {
    });
    return next.value;
}
export function gstsServerTeaStop(valve: boolean, fill: number): boolean {
    const gsts = globalThis.gsts;
    return gsts.f.logicalAndOperation(valve, gsts.f.lessThan(fill, 16));
}
export function gstsServerTeaCanReturn(place: number, fill: number, valve: boolean): boolean {
    const gsts = globalThis.gsts;
    return gsts.f.logicalAndOperation(gsts.f.logicalAndOperation(gsts.f.equal(place, 1), gsts.f.equal(fill, 0)), gsts.f.logicalNotOperation(valve));
}

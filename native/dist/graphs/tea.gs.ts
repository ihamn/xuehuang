// @gsts:entry
import { g } from 'genshin-ts/runtime/core';
import type { EntityValue, Vec3Value } from 'genshin-ts/runtime/value';
import { MovementMode, FixedMotionParameterType } from 'genshin-ts/definitions/enum';
import { TeaCommand } from "../resources/signals.gs.js";
import { gstsServerTeaPlacement, gstsServerTeaValve, gstsServerTeaFill, gstsServerTeaStop, gstsServerTeaCanReturn } from "../tea-rules.gs.js";
function gstsServerTeaMove(target: EntityValue, position: Vec3Value, rotation: Vec3Value): void {
    const gsts = globalThis.gsts;
    gsts.f.stopAndDeleteBasicMotionDevice(target, 'xh_pose', false);
    gsts.f.activateFixedPointMotionDevice(target, 'xh_pose', MovementMode.UniformLinearMotion, 1, position, rotation, false, FixedMotionParameterType.FixedTime, .09);
}
// GUIDs bind placed entities, not GIA assets/templates. Zero bindings keep this inert.
g.server({ id: 1073741825, name: 'TeaStation', variables: {
        place: 0, fill: 0, valve: false, ready: false, initialized: false,
        stationGuid: guid(0), cupGuid: guid(0), liquidGuid: guid(0), streamGuid: guid(0), leverGuid: guid(0)
    } })
    .on('whenEntityIsCreated', (_evt, f) => {
    const gsts = globalThis.gsts;
    gsts.f.doubleBranch(gsts.f.logicalNotOperation(f.get('initialized')), () => {
        f.set('initialized', true);
        f.set('place', 0);
        f.set('fill', 0);
        f.set('valve', false);
        f.set('ready', false);
        f.startTimer(self, 'xh_tea_tick', true, gsts.f.assemblyList([.1]));
        f.startTimer(self, 'xh_tea_fill', true, gsts.f.assemblyList([.2]));
        f.printString('XH tea v003: bind station/cup/liquid/stream/lever GUIDs before use');
    }, () => {
    });
})
    .onSignal(TeaCommand, (evt, f) => {
    const gsts = globalThis.gsts;
    gsts.f.doubleBranch(f.get('ready'), () => {
        const character = gsts.f.getCorrespondingValueFromList(f.getAllCharacterEntitiesOfSpecifiedPlayer(player(1)), 0);
        const characterPose = f.getEntityLocationAndRotation(character);
        const station = f.queryEntityByGuid(f.get('stationGuid'));
        const stationPose = f.getEntityLocationAndRotation(entity(station));
        const projected = f.create3dVector(characterPose.location.x, stationPose.location.y, characterPose.location.z);
        const distance = f.distanceBetweenTwoCoordinatePoints(projected, stationPose.location);
        gsts.f.doubleBranch(gsts.f.lessThanOrEqualTo(distance, 1.45), () => {
            const command = gsts.f.initLocalVariable("float");
            gsts.f.setLocalVariable(command.localVariable, float(evt.params.command));
            gsts.f.doubleBranch(gsts.f.logicalAndOperation(gsts.f.equal(command.value, 3), gstsServerTeaCanReturn(f.get('place'), f.get('fill'), f.get('valve'))), () => { f.set('place', 0); }, () => {
            });
            f.set('place', gstsServerTeaPlacement(f.get('place'), command.value, f.get('valve')));
            f.set('valve', gstsServerTeaValve(f.get('place'), command.value, f.get('valve'), f.get('fill')));
        }, () => {
        });
    }, () => {
    });
})
    .on('whenTimerIsTriggered', (evt, f) => {
    const gsts = globalThis.gsts;
    gsts.f.doubleBranch(gsts.f.equal(evt.timerName, 'xh_tea_tick'), () => {
        const bound = gsts.f.logicalAndOperation(gsts.f.logicalAndOperation(gsts.f.logicalAndOperation(gsts.f.logicalAndOperation(gsts.f.logicalNotOperation(f.equal(f.get('stationGuid'), guid(0))), gsts.f.logicalNotOperation(f.equal(f.get('cupGuid'), guid(0)))), gsts.f.logicalNotOperation(f.equal(f.get('liquidGuid'), guid(0)))), gsts.f.logicalNotOperation(f.equal(f.get('streamGuid'), guid(0)))), gsts.f.logicalNotOperation(f.equal(f.get('leverGuid'), guid(0))));
        gsts.f.doubleBranch(bound, () => {
            const station = gsts.f.initLocalVariable("entity");
            gsts.f.setLocalVariable(station.localVariable, f.queryEntityByGuid(f.get('stationGuid')));
            const cup = gsts.f.initLocalVariable("entity");
            gsts.f.setLocalVariable(cup.localVariable, f.queryEntityByGuid(f.get('cupGuid')));
            const liquid = gsts.f.initLocalVariable("entity");
            gsts.f.setLocalVariable(liquid.localVariable, f.queryEntityByGuid(f.get('liquidGuid')));
            const stream = gsts.f.initLocalVariable("entity");
            gsts.f.setLocalVariable(stream.localVariable, f.queryEntityByGuid(f.get('streamGuid')));
            const lever = gsts.f.initLocalVariable("entity");
            gsts.f.setLocalVariable(lever.localVariable, f.queryEntityByGuid(f.get('leverGuid')));
            const characters = f.getAllCharacterEntitiesOfSpecifiedPlayer(player(1));
            const present = gsts.f.initLocalVariable("bool");
            gsts.f.setLocalVariable(present.localVariable, gsts.f.logicalAndOperation(gsts.f.logicalAndOperation(gsts.f.logicalAndOperation(gsts.f.logicalAndOperation(gsts.f.logicalAndOperation(f.queryIfEntityIsOnTheField(station.value), f.queryIfEntityIsOnTheField(cup.value)), f.queryIfEntityIsOnTheField(liquid.value)), f.queryIfEntityIsOnTheField(stream.value)), f.queryIfEntityIsOnTheField(lever.value)), gsts.f.greaterThan(gsts.f.getListLength(characters), 0)));
            f.set('ready', present.value);
            gsts.f.doubleBranch(present.value, () => {
                const anchor = f.getEntityLocationAndRotation(entity(station.value));
                const character = gsts.f.getCorrespondingValueFromList(characters, 0);
                const characterPose = f.getEntityLocationAndRotation(character);
                const projected = f.create3dVector(characterPose.location.x, anchor.location.y, characterPose.location.z);
                const distance = gsts.f.initLocalVariable("float");
                gsts.f.setLocalVariable(distance.localVariable, f.distanceBetweenTwoCoordinatePoints(projected, anchor.location));
                gsts.f.doubleBranch(gsts.f.greaterThan(distance.value, 1.65), () => { f.set('valve', false); }, () => {
                });
                const cupBase = gsts.f.initLocalVariable("vec3");
                gsts.f.setLocalVariable(cupBase.localVariable, f._3dVectorAddition(anchor.location, f._3dVectorRotation(anchor.rotate, vec3([.096, -.665, .30]))));
                const chuteForward = f._3dVectorRotation(anchor.rotate, vec3([0, 0, 1]));
                const chuteUp = f._3dVectorRotation(anchor.rotate, vec3([.55919290, .82903757, 0]));
                const cupRotation = gsts.f.initLocalVariable("vec3");
                gsts.f.setLocalVariable(cupRotation.localVariable, f.directionVectorToRotation(chuteForward, chuteUp));
                gsts.f.doubleBranch(gsts.f.equal(f.get('place'), 1), () => {
                    gsts.f.setLocalVariable(cupBase.localVariable, f._3dVectorAddition(characterPose.location, f._3dVectorRotation(characterPose.rotate, vec3([.18, 1.35, .65]))));
                    gsts.f.setLocalVariable(cupRotation.localVariable, characterPose.rotate);
                }, () => {
                    gsts.f.doubleBranch(gsts.f.equal(f.get('place'), 2), () => {
                        gsts.f.setLocalVariable(cupBase.localVariable, f._3dVectorAddition(anchor.location, f._3dVectorRotation(anchor.rotate, vec3([.315, -.959, 0]))));
                        gsts.f.setLocalVariable(cupRotation.localVariable, anchor.rotate);
                    }, () => {
                    });
                });
                gstsServerTeaMove(cup.value, cupBase.value, cupRotation.value);
                const surfaceOffset = f.create3dVector(0, gsts.f.addition(.015, gsts.f.multiplication(f.get('fill'), .007)), 0);
                const surface = f._3dVectorAddition(cupBase.value, f._3dVectorRotation(cupRotation.value, surfaceOffset));
                gstsServerTeaMove(liquid.value, surface, cupRotation.value);
                f.activateDisableModelDisplay(liquid.value, gsts.f.greaterThan(f.get('fill'), 0));
                f.activateDisableModelDisplay(stream.value, f.get('valve'));
                const streamPos = f._3dVectorAddition(anchor.location, f._3dVectorRotation(anchor.rotate, vec3([.315, -.491, 0])));
                gstsServerTeaMove(stream.value, streamPos, anchor.rotate);
                const leverPos = f._3dVectorAddition(anchor.location, f._3dVectorRotation(anchor.rotate, vec3([.244, -.077, 0])));
                const leverRot = gsts.f.initLocalVariable("vec3");
                gsts.f.setLocalVariable(leverRot.localVariable, anchor.rotate);
                gsts.f.doubleBranch(f.get('valve'), () => {
                    const forward = f._3dVectorRotation(anchor.rotate, vec3([0, 0, 1]));
                    const up = f._3dVectorRotation(anchor.rotate, vec3([.46947156, .88294759, 0]));
                    gsts.f.setLocalVariable(leverRot.localVariable, f.directionVectorToRotation(forward, up));
                }, () => {
                });
                gstsServerTeaMove(lever.value, leverPos, leverRot.value);
                const label = gsts.f.initLocalVariable("str");
                gsts.f.setLocalVariable(label.localVariable, '从斜槽取一个空杯 · F 取杯');
                gsts.f.doubleBranch(gsts.f.equal(f.get('place'), 1), () => { gsts.f.setLocalVariable(label.localVariable, '手持杯 · F 放到绿茶嘴下 · R 放回空杯'); }, () => {
                    gsts.f.doubleBranch(gsts.f.equal(f.get('place'), 2), () => { gsts.f.setLocalVariable(label.localVariable, '杯子在台面 · E 开关茶阀 · F 取回'); }, () => {
                    });
                });
                gsts.f.doubleBranch(f.get('valve'), () => { gsts.f.setLocalVariable(label.localVariable, '正在接绿茶 · E 关阀 · 接茶时不能取杯'); }, () => {
                });
                gsts.f.doubleBranch(gsts.f.greaterThanOrEqualTo(f.get('fill'), 16), () => {
                    gsts.f.setLocalVariable(label.localVariable, '绿茶已接好 · 已自动停水 · F 取杯');
                    gsts.f.doubleBranch(gsts.f.equal(f.get('place'), 1), () => { gsts.f.setLocalVariable(label.localVariable, '绿茶已接好 · 手持杯'); }, () => {
                    });
                }, () => {
                });
                gsts.f.doubleBranch(gsts.f.greaterThan(distance.value, 1.45), () => { gsts.f.setLocalVariable(label.localVariable, '靠近绿茶桶操作'); }, () => {
                });
                f.setCustomVariable(stage, 'XH_TeaStatus', str(label.value), false);
            }, () => {
                f.set('valve', false);
                gsts.f.doubleBranch(f.queryIfEntityIsOnTheField(stream.value), () => { f.activateDisableModelDisplay(stream.value, false); }, () => {
                });
            });
        }, () => { f.set('ready', false); f.set('valve', false); });
    }, () => {
        gsts.f.doubleBranch(gsts.f.equal(evt.timerName, 'xh_tea_fill'), () => {
            gsts.f.doubleBranch(f.get('ready'), () => {
                f.set('fill', gstsServerTeaFill(f.get('place'), f.get('valve'), f.get('fill')));
                f.set('valve', gstsServerTeaStop(f.get('valve'), f.get('fill')));
            }, () => {
            });
        }, () => {
        });
    });
});

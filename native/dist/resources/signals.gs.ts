import { defineSignal } from 'genshin-ts/runtime/core';
// Must also exist in the editor signal manager; declaring this is not registration.
export const TeaCommand = defineSignal('XH_TeaCommand', [['command', 'int']]);

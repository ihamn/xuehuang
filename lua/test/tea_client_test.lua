local listeners, sent, status = {}, {}, {name = 'TeaStatus'}
local serverText = ''
local root = {name = 'TeaRoot'}
function root:GetChildren() return {status} end
function root:AddKeyEventListener(event, callback) listeners[event] = callback end
function root:RemoveKeyEventListener(event, callback) if listeners[event] == callback then listeners[event] = nil end end
script = {object = root, EnableUpdate = function() end}
Enum = {KeyEventType = {
  KeyboardInteractKeyDown = 'FD', KeyboardInteractKeyUp = 'FU',
  KeyboardCharacterSkill1KeyDown = 'ED', KeyboardCharacterSkill1KeyUp = 'EU',
  KeyboardCharacterSkill3KeyDown = 'RD', KeyboardCharacterSkill3KeyUp = 'RU',
}, CustomVariableEntityType = {Level = 'Level'}}
game = {
 ServerSignal = function(name)
  assert(name == 'XH_TeaCommand')
  local value
  return {AddInt = function(_, v) value = v end, SendSignal = function() sent[#sent + 1] = value end}
 end,
 GetGlobalCustomVariableValue = function(entityType, name)
  assert(entityType == 'Level' and name == 'XH_TeaStatus'); return serverText
 end,
}
local bridge = require('tea_station')
bridge.OnInit();bridge.OnStart();bridge.OnUpdate(.2)
assert(status.text ~= nil)
listeners.FD();listeners.FD();listeners.FD();assert(#sent == 1 and sent[1] == 1)
listeners.FU();listeners.FD();assert(#sent == 2 and sent[2] == 1)
listeners.ED();listeners.ED();assert(#sent == 3 and sent[3] == 2)
listeners.RD();listeners.RD();assert(#sent == 4 and sent[4] == 3)
serverText = 'SERVER_AUTHORITATIVE';bridge.OnUpdate(.2);assert(status.text == serverText)
bridge.OnDestroy();assert(listeners.FD == nil and listeners.ED == nil and listeners.FU == nil and listeners.EU == nil and listeners.RD == nil and listeners.RU == nil)
print('TEA_CLIENT_PASS: edge-triggered commands, server-only status, listener cleanup')

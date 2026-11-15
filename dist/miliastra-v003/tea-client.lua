-- @entry
-- Thin native input/status bridge. Server graph owns cup, valve and fill state.
local root, statusText
local attached = false
local held, bindings = {}, {}
local clock, lastPoll = 0, -1
local warnedSignal = false
local cachedText

local function findStatus(control, depth)
  if not control or depth > 6 then return nil end
  if control.name == 'TeaStatus' then return control end
  local ok, kids = pcall(function() return control:GetChildren() end)
  if ok and type(kids) == 'table' then
    for _, child in ipairs(kids) do
      local found = findStatus(child, depth + 1)
      if found then return found end
    end
  end
end

local function sendCommand(command)
  local ok = pcall(function()
    local signal = game.ServerSignal('XH_TeaCommand')
    signal:AddInt(command)
    signal:SendSignal()
  end)
  if not ok and not warnedSignal then
    warnedSignal = true
    print('[XH_TEA] Signal unavailable: register XH_TeaCommand(command:int)')
  end
end

local function bind(downName, upName, command)
  local key = Enum.KeyEventType
  local down, up = key[downName], key[upName]
  if down == nil or up == nil then return end
  local onDown = function()
    if not held[command] then held[command] = true; sendCommand(command) end
    return true
  end
  local onUp = function() held[command] = false; return true end
  root:AddKeyEventListener(down, onDown)
  root:AddKeyEventListener(up, onUp)
  bindings[#bindings + 1] = {event = down, callback = onDown}
  bindings[#bindings + 1] = {event = up, callback = onUp}
end

local function attach()
  if attached then return end
  root = script and script.object
  if not root then return end
  bind('KeyboardInteractKeyDown', 'KeyboardInteractKeyUp', 1)
  bind('KeyboardCharacterSkill1KeyDown', 'KeyboardCharacterSkill1KeyUp', 2)
  bind('KeyboardCharacterSkill3KeyDown', 'KeyboardCharacterSkill3KeyUp', 3)
  attached = true
  print('[XH_TEA] chute input bridge attached; F=move cup, E=valve, R=return empty')
end

function OnInit() script:EnableUpdate(true) end
function OnStart() attach() end
function OnUpdate(dt)
  clock = clock + (tonumber(dt) or 0)
  attach()
  if not root or clock - lastPoll < 0.1 then return end
  lastPoll = clock
  statusText = statusText or findStatus(root, 0)
  if not statusText then return end
  local ok, value = pcall(game.GetGlobalCustomVariableValue, Enum.CustomVariableEntityType.Level, 'XH_TeaStatus')
  local text = '\231\173\137\229\190\133\231\187\191\232\140\182\229\183\165\228\189\141\232\191\158\230\142\165 \194\183 F \229\143\150\230\148\190\230\157\175 \194\183 E \229\188\128\229\133\179\232\140\182\233\152\128'
  if ok and type(value) == 'string' and value ~= '' then text = value end
  if cachedText ~= text then
    local wrote = pcall(function() statusText.text = text end)
    if wrote then cachedText = text end
  end
end
function OnDestroy()
  if root then
    for _, binding in ipairs(bindings) do
      pcall(function() root:RemoveKeyEventListener(binding.event, binding.callback) end)
    end
  end
  attached = false; bindings = {}; held = {}; root = nil; statusText = nil; cachedText = nil
end
return {OnInit = OnInit, OnStart = OnStart, OnUpdate = OnUpdate, OnDestroy = OnDestroy}

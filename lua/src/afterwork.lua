-- Optional after-work lifecycle. All persistent data belongs to G.s.
-- The renderer owns asynchronous assets; request tokens reject stale callbacks.
local A = {}

function A.enable(s)
  s.afterwork = { phase = 'business', request = 0, assets = 'work' }
end

function A.sync(s)
  local a = s.afterwork
  if a and a.phase == 'business' and s.settledDay == s.day then
    a.phase = 'settlement'
  end
end

function A.act(s, action, token)
  local a = s and s.afterwork
  if not a then return { ok = false, why = '下班场景未启用' } end
  A.sync(s)
  if action == 'rest' and a.phase == 'settlement' then
    a.phase = 'shop'
  elseif action == 'exit' and a.phase == 'shop' then
    a.request = a.request + 1
    a.phase = 'loading'
    a.assets = 'loading'
  elseif action == 'loaded' and a.phase == 'loading' and token == a.request then
    a.phase = 'outdoors'
    a.assets = 'full'
  elseif (action == 'cancel' or action == 'failed') and a.phase == 'loading' then
    if token and token ~= a.request then return { ok = false, why = '已取消的加载回调' } end
    a.request = a.request + 1
    a.phase = 'shop'
    a.assets = 'work'
  elseif action == 'return' and a.phase == 'outdoors' then
    a.request = a.request + 1
    a.phase = 'shop'
    a.assets = 'work'
  else
    return { ok = false, why = '现在不能这样做' }
  end
  return { ok = true, request = a.request }
end

function A.canOpen(s)
  local a = s.afterwork
  return s.settling and not s.ended and s.settledDay == s.day
    and (not a or a.phase == 'shop' or a.phase == 'settlement')
end

return A

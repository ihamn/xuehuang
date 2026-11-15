import fs from 'node:fs';
import path from 'node:path';
import fengari from 'fengari';
const {lua, lauxlib, lualib, to_luastring, to_jsstring} = fengari;
const sourceRoot = path.resolve(import.meta.dirname, '../lua/src');

// Direct Lua interpreter; no simulator UI code, copied recipes, or JS economy.
export function createGame() {
  const L = lauxlib.luaL_newstate();
  lualib.luaL_openlibs(L);
  function run(code) {
    if (lauxlib.luaL_dostring(L, to_luastring(code)) !== lua.LUA_OK) {
      const error = to_jsstring(lua.lua_tostring(L, -1)); lua.lua_settop(L, 0); throw Error(error);
    }
    const result = lua.lua_gettop(L) ? read(-1) : undefined;
    lua.lua_settop(L, 0); return result;
  }
  function read(index, depth = 0) {
    if (depth > 16) throw Error('Lua snapshot exceeded maximum depth');
    const type = lua.lua_type(L, index);
    if (type === lua.LUA_TNIL) return null;
    if (type === lua.LUA_TBOOLEAN) return lua.lua_toboolean(L, index);
    if (type === lua.LUA_TNUMBER) return lua.lua_tonumber(L, index);
    if (type === lua.LUA_TSTRING) return to_jsstring(lua.lua_tostring(L, index));
    if (type === lua.LUA_TTABLE) {
      const at = lua.lua_absindex(L, index), out = {}; let count = 0, max = 0, array = true;
      lua.lua_pushnil(L);
      while (lua.lua_next(L, at)) {
        const key = read(-2, depth + 1); out[key] = read(-1, depth + 1); count++;
        if (!Number.isInteger(key) || key < 1) array = false; else max = Math.max(max, key);
        lua.lua_pop(L, 1);
      }
      return array && count === max ? Array.from({length: max}, (_, i) => out[i + 1]) : out;
    }
    throw Error('Unsupported Lua snapshot type: ' + type);
  }
  // UTF-8 files load directly. Only filenames under our source directory are read.
  const modules = fs.readdirSync(sourceRoot).filter(x => x.endsWith('.lua'));
  for (const file of modules) {
    run(`package.preload[${quote(file.slice(0, -4))}] = function(...)\n${fs.readFileSync(path.join(sourceRoot, file), 'utf8')}\nend`);
  }
  run(`G = require('game'); S = require('state'); print = function() end`);
  function snapshot() {
    return run(`local s = G.s
      if not s then return { started = false } end
      local slips = {}
      for _, sl in ipairs(s.slips) do
        local n = S.nextStep(sl.cup)
        local nextVis=nil;for i,x in ipairs(sl.cup.steps)do if not x.ok then nextVis=sl.cup.rec.steps[i].vis;break end end
        local steps = {}; for i, x in ipairs(sl.cup.steps) do
          steps[#steps+1] = { t=x.t, ok=x.ok, st=x.st, vis=sl.cup.rec.steps[i].vis, taps=x.taps, done=x.done }
        end
        slips[#slips+1] = { id=sl.id, orderId=sl.o.id, cupIndex=sl.cup.i, name=sl.cup.rec.name, recipe=sl.cup.rec.id,
          station=sl.st,slotReady=sl.cup.slotReady,started=sl.cup.startedAt~=nil,
          ready=sl.ready, waitLeft=sl.cup.waitLeft, next=n and {st=n.st,t=n.t,kind=n.kind,taps=n.taps,done=n.done,noSlot=n.noSlot,vis=nextVis}, steps=steps }
      end
      local orders = {}; for _, o in ipairs(s.orders) do
        orders[#orders+1] = { id=o.id,name=o.name,makeup=o.makeup,pat=o.pat,patMax=o.patMax,made=o.made,need=o.need }
      end
      return { started=true,practice=s.practice,practiceComplete=s.practice and s.served>=1 or false,day=s.day,days=s.mode.days,dayLeft=s.dayLeft,totalLeft=s.totalLeft,
        phase=s.phase,settling=s.settling,ended=s.ended,afterwork=s.afterwork,
        served=s.served,money=s.money,rentPaid=s.rentPaid,rentDebt=s.rentDebt,
        score=s.score,mistakes=s.mistakes,orders=orders,slips=slips,
        today=s.today,dayStats=s.dayStats,result=s.result }`);
  }
  return {
    reset() {run('G.s = nil');return snapshot();},
    start(mode = 'fast') { if (!['quick','fast','slow'].includes(mode)) throw Error('Invalid mode'); run(`G.newGame(${quote(mode)}); G.enableAfterwork();G.s.recipeWait=true`); return snapshot(); },
    practice(recipe='dryice') {
      if(!['dryice','instcoffee','qilin','bromine','newton','peach'].includes(recipe))throw Error('Invalid recipe');
      run(`G.newGame('fast');G.enableAfterwork();G.s.recipeWait=true;G.s.practice=${quote(recipe)}
        local O,R,K=require('order'),require('recipes'),require('kitchen')
        local index=1;for i,r in ipairs(R.list) do if r.id==${quote(recipe)} then index=i end end
        local calls=0;O.setRng(function() calls=calls+1;if calls==2 then return (index-.5)/#R.list end;return .01 end)
        O.spawn(G.s);K.refreshSlots(G.s);O.setRng(function()return math.random()end)`);
      return snapshot();
    },
    tick(dt) { if (!Number.isFinite(dt) || dt < 0 || dt > 1) throw Error('Invalid dt'); run(`if G.s then if G.s.practice then require('kitchen').tickMachines(G.s,${dt}) else G.tick(${dt}) end end`); return snapshot(); },
    action(action, token, slipId) {
      if (['shake','fire','chem','brew','pack'].includes(action)) {
        if(slipId!==undefined&&(!Number.isSafeInteger(slipId)||slipId<1))throw Error('Invalid slip');
        return run(`if G.s and G.s.practice and G.s.served>=1 then return {ok=false,why='这杯已经完成了'} end
          local id=${slipId??'nil'}
          if id then
            local found=nil;for _,sl in ipairs(G.s and G.s.slips or {})do if sl.id==id then found=sl end end
            if not found then return {ok=false,why='这杯已经不在制作队列里了'} end
            local n=S.nextStep(found.cup)
            if not found.ready and found.cup.startedAt==nil and not found.cup.slotReady and not (n and n.noSlot) then return {ok=false,why='这杯正在等待后厨名额'} end
            if not ((${quote(action)}=='pack' and found.ready) or (not found.ready and n and n.st==${quote(action)})) then
              return {ok=false,why='这杯下一步不在这个工位'}
            end
          end
          return G.act(${quote(action)}, 'press', id, {route=true})`);
      }
      if (action === 'open') return {ok: run('return G.nextDay()')};
      if (!['rest','exit','loaded','cancel','failed','return'].includes(action)) throw Error('Invalid action');
      if (token !== undefined && (!Number.isSafeInteger(token) || token < 0)) throw Error('Invalid token');
      return run(`return G.afterworkAct(${quote(action)}, ${token ?? 'nil'})`);
    },
    snapshot,
    // Only unit tests import run; HTTP never accepts or exposes Lua source.
    run,
    close() { lua.lua_close(L); }
  };
}
function quote(s) { return '"' + s.replace(/\\/g,'\\\\').replace(/"/g,'\\"').replace(/\n/g,'\\n').replace(/\r/g,'\\r') + '"'; }

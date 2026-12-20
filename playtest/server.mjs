import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {createGame} from './lua-bridge.mjs';
const root = import.meta.dirname;
const game = createGame();
const port = Number(process.env.XUEHUANG_PLAYTEST_PORT || 4178);
const types = {'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.png':'image/png'};
const sessions = new Set();
// One local playtest session, and business advances only while the view ticks.
const server = http.createServer(async (req,res) => {
  try {
    const url = new URL(req.url, `http://127.0.0.1:${port}`);
    if (req.headers.origin && req.headers.origin !== `http://127.0.0.1:${port}` && req.headers.origin !== `http://localhost:${port}`) {
      res.writeHead(403).end(); return;
    }
    res.setHeader('Cache-Control','no-store');
    if (url.pathname.startsWith('/api/')) {
      if (req.method === 'GET' && url.pathname === '/api/state') return json(res, {state:game.snapshot()});
      if (req.method !== 'POST' || !req.headers['content-type']?.startsWith('application/json')) { res.writeHead(405).end(); return; }
      let body=''; for await (const part of req) { body+=part; if(body.length>4096) throw Error('Request too large'); }
      const data=JSON.parse(body || '{}');
      let result;
      if (url.pathname === '/api/start') { game.start(data.mode); result={ok:true}; }
      else if (url.pathname === '/api/practice') {game.practice(data.recipe);result={ok:true};}
      else if (url.pathname === '/api/reset') {game.reset();result={ok:true};}
      else if(url.pathname === '/api/tick') { game.tick(data.dt); result={ok:true}; }
      else if(url.pathname === '/api/action') result=game.action(data.action,data.token,data.slipId);
      else {res.writeHead(404).end();return;}
      return json(res,{result,state:game.snapshot()});
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') {res.writeHead(405).end();return;}
    const name = url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname);
    const allowed = name.startsWith('/vendor/') ? path.resolve(root,'node_modules/three',name.slice(8)) : path.resolve(root, '.'+name);
    const allowedRoot = name.startsWith('/vendor/') ? path.resolve(root,'node_modules/three') : root;
    if (!allowed.startsWith(allowedRoot+path.sep) || (!name.startsWith('/vendor/') && !['/index.html','/app.js','/kitchen-world.js','/kitchen-visuals.js','/streamer.js','/style.css','/depth.css','/credits.txt'].includes(name) && !name.startsWith('/assets/'))) {
      res.writeHead(404).end();return;
    }
    const stat=await fs.promises.stat(allowed);
    if (!stat.isFile()) {res.writeHead(404).end();return;}
    res.writeHead(200, {'Content-Type':types[path.extname(allowed)] || 'text/plain; charset=utf-8','Content-Length':stat.size});
    if(req.method==='HEAD') res.end(); else fs.createReadStream(allowed).pipe(res);
  } catch(error) { if(!res.headersSent) json(res,{error:error.message},400); else res.destroy(); }
});
function json(res, value, status=200) {res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'}).end(JSON.stringify(value));}
server.on('connection',socket=>{sessions.add(socket);socket.on('close',()=>sessions.delete(socket));});
server.listen(port,'127.0.0.1',()=>console.log(`雪皇下班小样 http://127.0.0.1:${port}`));
process.on('SIGINT',()=>{server.close();for(const s of sessions)s.destroy();game.close();});

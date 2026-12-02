'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const net = require('net');
const crypto = require('crypto');
const host = process.env.WEBTOP_HOST || '127.0.0.1';
const targetPort = Number(process.env.WEBTOP_PORT || 3000);
const port = Number(process.env.PORT || 8080);
const root = path.join(__dirname, 'public');
const types = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.png':'image/png','.svg':'image/svg+xml'};
const sessions = new Map();
const attempts = new Map();
const MAX_AGE = 12 * 60 * 60 * 1000;
function session(req) {
  const match = /(?:^|;\s*)cloud_session=([a-f0-9]{64})(?:;|$)/.exec(req.headers.cookie || '');
  if (!match) return null;
  const value = sessions.get(match[1]);
  if (!value || value.expires < Date.now()) { sessions.delete(match[1]); return null; }
  return value;
}
function sendJSON(res, code, data, headers = {}) { res.writeHead(code, {'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store',...headers}); res.end(JSON.stringify(data)); }
function status(res) {
  const req = http.get({hostname:host, port:targetPort, path:'/desktop/', timeout:3000}, upstream => {
    upstream.resume(); sendJSON(res,200,{reachable: upstream.statusCode >= 200 && upstream.statusCode < 500, statusCode:upstream.statusCode});
  });
  req.on('timeout', () => req.destroy());
  req.on('error', () => { if (!res.headersSent) sendJSON(res,200,{reachable:false}); });
}
function requestBackend(auth, cb) {
  const req=http.get({hostname:host,port:targetPort,path:'/desktop/',headers:auth?{authorization:auth}:{},timeout:5000}, response => { response.resume(); cb(null,response.statusCode); });
  req.on('timeout',()=>req.destroy()); req.on('error',err=>cb(err));
}
function login(req,res) {
  if (req.method !== 'POST' || !(req.headers['content-type'] || '').toLowerCase().startsWith('application/json')) return sendJSON(res,400,{error:'无效请求'});
  const ip=req.socket.remoteAddress || 'unknown', now=Date.now();
  const attempt=attempts.get(ip) || {count:0,expires:now+60000};
  if(attempt.expires<now){attempt.count=0;attempt.expires=now+60000;}
  attempt.count++; attempts.set(ip,attempt);
  if(attempt.count>10)return sendJSON(res,429,{error:'尝试次数过多，请稍后再试。'});
  let body=''; req.on('data',chunk=>{body+=chunk;if(body.length>4096)req.destroy();});
  req.on('end',()=>{
    let data; try{data=JSON.parse(body);}catch{return sendJSON(res,400,{error:'无效请求'});}
    if(typeof data.username!=='string'||typeof data.password!=='string'||!data.username||!data.password||data.username.includes(':')||data.username.length>200||data.password.length>500)return sendJSON(res,400,{error:'请输入用户名和密码。'});
    const auth='Basic '+Buffer.from(data.username+':'+data.password).toString('base64');
    // Never allow an unauthenticated backend to turn this login into a bypass.
    requestBackend(null,(err,code)=>{
      if(err) return sendJSON(res,503,{error:'云桌面服务暂时不可用。'});
      if(code!==401)return sendJSON(res,503,{error:'桌面服务未启用密码保护，请检查 Webtop 配置。'});
      requestBackend(auth,(err2,code2)=>{
        if(err2)return sendJSON(res,503,{error:'云桌面服务暂时不可用。'});
        if(code2!==200)return sendJSON(res,401,{error:'用户名或密码不正确，请重试。'});
        attempts.delete(ip);
        const id=crypto.randomBytes(32).toString('hex');
        sessions.set(id,{auth,expires:Date.now()+MAX_AGE});
        // Embedded previews are cross-site. CHIPS allows the session cookie to be
        // stored in modern iOS/Safari and Chromium without third-party cookies.
        const secure=(req.headers['x-forwarded-proto'] || '').split(',')[0].trim()==='https' || (req.headers.origin || '').startsWith('https://');
        const cookiePolicy=secure ? 'SameSite=None; Secure; Partitioned' : 'SameSite=Strict';
        // Also return a capability URL for browsers that block cookies in previews.
        sendJSON(res,200,{ok:true,desktopPath:`/session/${id}/desktop/`},{'Set-Cookie':`cloud_session=${id}; Path=/; HttpOnly; ${cookiePolicy}; Max-Age=${MAX_AGE/1000}`});
      });
    });
  });
}
function proxy(req,res,loginSession,upstreamPath,sessionPrefix) {
  const headers = {...req.headers, authorization:loginSession.auth, host: `${host}:${targetPort}`, 'x-forwarded-host': req.headers.host || '', 'x-forwarded-proto': req.headers['x-forwarded-proto'] || 'http'};
  // Do not forward the capability URL as a Referer to the desktop service.
  delete headers.referer;
  const upstream = http.request({hostname:host, port:targetPort, path:upstreamPath || req.url, method:req.method, headers}, response => {
    if(response.statusCode===401){response.resume();res.writeHead(302,{Location:'/login.html','Cache-Control':'no-store'});return res.end();}
    const outHeaders={...response.headers,'referrer-policy':'no-referrer','cache-control':'no-store'};
    if(sessionPrefix && outHeaders.location){try{const loc=new URL(outHeaders.location,`http://${host}:${targetPort}`);if(loc.pathname.startsWith('/desktop/'))outHeaders.location=sessionPrefix+loc.pathname+loc.search;}catch{}}
    res.writeHead(response.statusCode, outHeaders); response.pipe(res);
  });
  upstream.on('error', () => { if(!res.headersSent) res.writeHead(502, {'Content-Type':'text/plain; charset=utf-8'}); res.end('云桌面服务未启动，请参考部署指南。'); });
  req.pipe(upstream);
}
const server = http.createServer((req,res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/api/status') return status(res);
  if (url.pathname === '/api/session') return sendJSON(res,200,{authenticated:!!session(req)});
  if (url.pathname === '/api/login') return login(req,res);
  if (url.pathname === '/desktop') {res.writeHead(302,{Location:'/desktop/'}); return res.end();}
  const capability = /^\/session\/([a-f0-9]{64})(\/desktop\/.*)$/.exec(url.pathname);
  if (capability) {
    const active=sessions.get(capability[1]);
    if(!active || active.expires < Date.now()){sessions.delete(capability[1]);res.writeHead(302,{Location:'/login.html','Cache-Control':'no-store','Referrer-Policy':'no-referrer'});return res.end();}
    return proxy(req,res,active,capability[2]+url.search,`/session/${capability[1]}`);
  }
  if (url.pathname.startsWith('/desktop/')) {
    const active=session(req); if(!active){res.writeHead(302,{Location:'/login.html','Cache-Control':'no-store'});return res.end();}
    return proxy(req,res,active);
  }
  const pathname = url.pathname === '/' ? '/index.html' : url.pathname;
  const file = path.resolve(root, '.' + pathname);
  if (!file.startsWith(root + path.sep)) {res.writeHead(403);return res.end();}
  fs.readFile(file, (err,data) => {if(err){res.writeHead(404);return res.end('Not found');}res.writeHead(200, {'Content-Type':types[path.extname(file)] || 'application/octet-stream','X-Content-Type-Options':'nosniff','Cache-Control':'no-store'});res.end(data);});
});
server.on('upgrade', (req, socket, head) => {
  const url=new URL(req.url,'http://localhost');
  const capability=/^\/session\/([a-f0-9]{64})(\/desktop\/.*)$/.exec(url.pathname);
  const active=capability ? sessions.get(capability[1]) : session(req);
  const upstreamPath=capability ? capability[2]+url.search : req.url;
  if (!upstreamPath.startsWith('/desktop/') || !active || active.expires < Date.now()) {socket.end('HTTP/1.1 401 Unauthorized\r\nConnection: close\r\n\r\n');return;}
  // Browsers send an Origin on WebSocket handshakes; reject cross-origin attempts.
  if(req.headers.origin){try{const origin=new URL(req.headers.origin);const forwarded=(req.headers['x-forwarded-host']||req.headers.host||'').split(',')[0].trim();if(origin.host!==forwarded){socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');return;}}catch{socket.destroy();return;}}
  const upstream = net.connect(targetPort,host,() => {
    let headers = `${req.method} ${upstreamPath} HTTP/${req.httpVersion}\r\n`;
    for (let i=0;i<req.rawHeaders.length;i+=2) {
      const key=req.rawHeaders[i], value=req.rawHeaders[i+1];
      if(['authorization','x-forwarded-host','x-forwarded-proto','referer'].includes(key.toLowerCase()))continue;
      headers += `${key}: ${key.toLowerCase()==='host' ? `${host}:${targetPort}` : value}\r\n`;
    }
    headers += `Authorization: ${active.auth}\r\nX-Forwarded-Host: ${req.headers.host || ''}\r\nX-Forwarded-Proto: ${req.headers['x-forwarded-proto'] || 'http'}\r\n\r\n`;
    upstream.write(headers); if(head.length) upstream.write(head); socket.pipe(upstream).pipe(socket);
  });
  upstream.on('error',()=>socket.destroy()); socket.on('error',()=>upstream.destroy());
});
server.listen(port, '0.0.0.0', () => console.log(`Cloud desktop dashboard listening on ${port}, backend ${host}:${targetPort}`));

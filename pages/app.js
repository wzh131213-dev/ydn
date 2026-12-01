const $=s=>document.querySelector(s), key='cloud-desktop-server-url';
let server='';
try { server=localStorage.getItem(key)||''; } catch {}
const dialog=$('#guideDialog'), badge=$('#statusBadge'), statusText=$('#statusText');
function refresh(){
  badge.className='badge '+(server?'checking':'offline');
  badge.innerHTML=server?'<i></i> 已配置，未检测':'<i></i> 未配置';
  statusText.textContent=server?'已配置，未检测':'需要配置服务器';
  $('#guideMessage').textContent=server?'已保存服务器地址。GitHub Pages 无法确认服务器状态；点击连接后在服务器登录。':'GitHub Pages 只提供网页。请先在支持 Docker 的服务器上部署桌面，再配置 HTTPS 地址。';
}
function configure(){ $('#serverUrl').value=server; $('#urlError').textContent=''; dialog.showModal(); }
function connect(){ if(!server){configure();return;} window.open(server,'_blank','noopener,noreferrer'); }
$('#serverForm').addEventListener('submit',e=>{
 e.preventDefault();let u;try{u=new URL($('#serverUrl').value.trim());}catch{$('#urlError').textContent='请输入有效的 HTTPS 地址。';return;}
 if(u.protocol!=='https:' || u.username || u.password || u.search || u.hash){$('#urlError').textContent='请输入不含账号、密码、查询参数或片段的 HTTPS 地址。';return;}
 server=u.href;try{localStorage.setItem(key,server);}catch{$('#urlError').textContent='浏览器不允许保存地址；请检查存储权限。';server='';return;}
 refresh();dialog.close();
});
$('#clearServer').addEventListener('click',()=>{server='';try{localStorage.removeItem(key);}catch{} refresh();dialog.close();});
$('#connect').addEventListener('click',connect);$('#heroConnect').addEventListener('click',connect);$('#guideBtn').addEventListener('click',configure);
$('#refresh').addEventListener('click',refresh);$('#refreshTop').addEventListener('click',refresh);
$('#closeDialog').addEventListener('click',()=>dialog.close());dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
$('#date').textContent=new Intl.DateTimeFormat('zh-CN',{year:'numeric',month:'long',day:'numeric',weekday:'long'}).format(new Date());refresh();

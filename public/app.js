const $ = s => document.querySelector(s);
let reachable = false;
const badge = $('#statusBadge'), statusText = $('#statusText');
async function check() {
  badge.className='badge checking'; badge.innerHTML='<i></i> 检查中'; statusText.textContent='正在检查…';
  try {const response=await fetch('/api/status', {cache:'no-store'}); const data=await response.json(); reachable=!!data.reachable;}
  catch {reachable=false;}
  badge.className='badge '+(reachable?'online':'offline'); badge.innerHTML=reachable?'<i></i> 服务可访问':'<i></i> 未连接';
  statusText.textContent=reachable?'服务可访问':'等待服务启动';
  $('#guideMessage').textContent=reachable?'服务已响应，点击「进入桌面」连接桌面并按提示登录。':'服务未就绪，请在 Cloud Shell 中运行 ./cloud-shell-start.sh 后刷新。';
}
function connect(){ if(reachable) window.location.href='/desktop/'; else $('#guideDialog').showModal(); }
$('#connect').addEventListener('click',connect); $('#heroConnect').addEventListener('click',connect);
$('#refresh').addEventListener('click',check); $('#refreshTop').addEventListener('click',check);
$('#guideBtn').addEventListener('click',()=>$('#guideDialog').showModal());
$('#closeDialog').addEventListener('click',()=>$('#guideDialog').close()); $('#gotIt').addEventListener('click',()=>$('#guideDialog').close());
$('#guideDialog').addEventListener('click',e=>{if(e.target === $('#guideDialog')) $('#guideDialog').close();});
$('#date').textContent=new Intl.DateTimeFormat('zh-CN',{year:'numeric',month:'long',day:'numeric',weekday:'long'}).format(new Date());
check();

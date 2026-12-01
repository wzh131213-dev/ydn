const form=document.querySelector('#form'), error=document.querySelector('#error');
form.addEventListener('submit',async e=>{
  e.preventDefault(); error.textContent=''; const button=form.querySelector('button');button.disabled=true;button.textContent='正在登录…';
  try{const res=await fetch('/api/login',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:document.querySelector('#username').value,password:document.querySelector('#password').value})}); const data=await res.json(); if(!res.ok)throw new Error(data.error||'登录失败'); if(!data.desktopPath)throw new Error('无法建立会话，请刷新页面后重试。'); location.replace(data.desktopPath);}
  catch(err){error.textContent=err.message||'网络异常，请重试。';button.disabled=false;button.textContent='登录并进入桌面 →';}
});

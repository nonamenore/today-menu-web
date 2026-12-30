'use strict';
// All preferences remain in this browser, and only app shell resources are cached.
(function(){
 const standalone=window.matchMedia('(display-mode: standalone)').matches||window.navigator.standalone===true;
 const ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 let status='准备离线缓存…';
 const help=ios&&!standalone?'Safari「分享」→ 添加到主屏幕；首次从主屏幕启动请联网。':'网页版本 · 收藏与历史保存在本机';
 function decorate(){
  const page=document.querySelector('main');if(!page||page.querySelector('.pwa-state'))return;
  const d=document.createElement('div');d.className='pwa-state';d.textContent=status+' · '+help;page.append(d);
 }
 function update(t){status=t;document.querySelector('.pwa-state')?.remove();decorate()}
 const mo=new MutationObserver(decorate);mo.observe(document.querySelector('main'),{childList:true});decorate();
 if(!('serviceWorker' in navigator)){update('当前浏览器不支持离线缓存');return}
 navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'}).then(reg=>{
  if(reg.installing)reg.installing.addEventListener('statechange',()=>{if(reg.installing?.state==='redundant'&&!reg.active)update('离线缓存未就绪，请联网刷新')});
  return navigator.serviceWorker.ready;
 }).then(async()=>{
  const prefix='today-menu-shell-'+new URL('./',location.href).pathname+'-';
  const keys=await caches.keys(),matching=keys.filter(x=>x.startsWith(prefix));let complete=false;
  for(const key of matching){const c=await caches.open(key);if((await c.keys()).length===12){complete=true;break}}
  update(complete?'已缓存 · 可离线使用':'离线缓存未就绪，请联网刷新');
 }).catch(()=>update('离线缓存未就绪，请联网刷新'));
})();

/* Versioned offline app shell. Only this application's known, static assets are cached. */
const prefix='today-menu-shell-'+new URL(self.registration.scope).pathname+'-',version=prefix+'2026.12.30.2';
const paths=['./','./index.html','./app.css','./bowl.svg','./app.js','./engine.js','./dishes.js','./pwa.js','./manifest.webmanifest','./icon-180.png','./icon-192.png','./icon-512.png'];
const assets=paths.map(p=>new URL(p,self.registration.scope).href);
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(version);
 try {
  const rs=await Promise.all(assets.map(async(url)=>{
   const r=await fetch(new Request(url,{cache:'reload',credentials:'same-origin',redirect:'error'}));
   if(!r.ok||r.redirected||new URL(r.url).origin!==self.location.origin)throw Error('App asset unavailable: '+url);
   if((url.endsWith('/')||url.endsWith('/index.html'))&&!((await r.clone().text()).includes('THE DAILY TABLE')||(await r.clone().text()).includes('bowl.svg')||(await r.clone().text()).includes('dishes.js')))throw Error('App shell missing');
   if(!url.endsWith('/')&&!url.endsWith('/index.html')&&(r.headers.get('content-type')||'').includes('text/html'))throw Error('Wrong asset type');
   return [url,r];
  }));
  await Promise.all(rs.map(([u,r])=>c.put(u,r)));await self.skipWaiting();
 }catch(e){await caches.delete(version);throw e}
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 await Promise.all((await caches.keys()).filter(k=>k.startsWith(prefix)&&k!==version).map(k=>caches.delete(k)));await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||new URL(e.request.url).origin!==self.location.origin)return;
 const url=new URL(e.request.url);url.search='';url.hash='';
 const key=e.request.mode==='navigate'&&[new URL('./',self.registration.scope).href,new URL('./index.html',self.registration.scope).href].includes(url.href)?new URL('./',self.registration.scope).href:url.href;
 if(!assets.includes(key))return;
 e.respondWith((async()=>{const c=await caches.open(version);return (await c.match(key))||fetch(e.request)})());
});

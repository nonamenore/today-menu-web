const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const dist=path.resolve(__dirname,'..'),origin='https://offline-test.example/today-menu-web/';
function worker({badPath='',old=[]}={}){
 const handlers={},storage=new Map(old.map(k=>[k,new Map()]));let offline=false,claims=0;
 class R{
  constructor(url){this.url=url;this.ok=true;this.redirected=false;let ext=path.extname(url);this.file=url===origin?'index.html':url.slice(origin.length);this.headers={get:()=>url.includes(badPath)&&badPath?'text/html':!ext||ext==='.html'?'text/html':ext==='.png'?'image/png':ext==='.js'?'application/javascript':'application/octet-stream'};}
  text(){return Promise.resolve(fs.readFileSync(path.join(dist,this.file),'utf8'))}clone(){return this}
 }
 const ctx={URL,Request,fetch:async req=>{if(offline)throw Error('offline');return new R(req.url)},self:{location:new URL(origin),registration:{scope:origin},clients:{claim:async()=>{claims++}},skipWaiting:async()=>{},addEventListener:(key,fn)=>{handlers[key]=fn}},caches:{open:async key=>{if(!storage.has(key))storage.set(key,new Map());const map=storage.get(key);return {put:async(k,v)=>map.set(k,v),match:async k=>map.get(k)}},keys:async()=>Array.from(storage.keys()),delete:async k=>storage.delete(k)}};
 vm.createContext(ctx);vm.runInContext(fs.readFileSync(path.join(dist,'sw.js'),'utf8'),ctx);
 const lifecycle=async name=>{let task;handlers[name]({waitUntil:p=>task=p});await task}
 const fetch=async(url,mode='cors')=>{let task;handlers.fetch({request:{url,method:'GET',mode},respondWith:p=>task=p});return task};
 return {lifecycle,fetch,storage,offline:()=>{offline=true},claims:()=>claims};
}
test('install all twelve app-shell resources, then reload and serve them offline',async()=>{const w=worker();await w.lifecycle('install');await w.lifecycle('activate');w.offline();assert.equal(w.claims(),1);let c=Array.from(w.storage.values())[0];assert.equal(c.size,12);for(const url of c.keys()){const r=await w.fetch(url,url===origin?'navigate':'cors');assert.ok(r.ok);if(url===origin)assert.match(await r.text(),/dishes.js/)}assert.equal(await w.fetch('https://unrelated.example/'),undefined)});
test('wrong MIME login page does not become offline JavaScript; failed install removed',async()=>{const w=worker({badPath:'/dishes.js'});await assert.rejects(w.lifecycle('install'),/Wrong asset type/);assert.equal(w.storage.size,0)});
test('activation cleans only previous versions of same app cache',async()=>{const w=worker({old:['today-menu-shell-/today-menu-web/-older','today-menu-shell-/another-app/-older','unrelated-site']});await w.lifecycle('install');await w.lifecycle('activate');assert.ok(w.storage.has('unrelated-site'));assert.ok(w.storage.has('today-menu-shell-/another-app/-older'));assert.ok(!w.storage.has('today-menu-shell-/today-menu-web/-older'))});
test('manifest and apple touch icons valid dimensions',()=>{const m=JSON.parse(fs.readFileSync(path.join(dist,'manifest.webmanifest'),'utf8'));assert.equal(m.display,'standalone');assert.equal(m.start_url,'./');for(const n of [180,192,512]){const png=fs.readFileSync(path.join(dist,'icon-'+n+'.png'));assert.equal(png.readUInt32BE(16),n);assert.equal(png.readUInt32BE(20),n)}assert.match(fs.readFileSync(path.join(dist,'index.html'),'utf8'),/apple-touch-icon[^>]*icon-180\.png/);});

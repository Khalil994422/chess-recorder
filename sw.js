/* Keeps a copy of the app on the phone so that it opens without a connection.
Online: the newest version is fetched first. Offline, or on a very slow line: the saved copy opens. */
const CACHE='cr-app',HOME=new URL('./',self.location).href,WAIT=3000;
async function fresh(){
const r=await fetch(HOME,{cache:'no-cache'});if(!r.ok)throw new Error('http '+r.status);
/* a redirected answer may not be used to open a page, so keep a plain copy */
const p=new Response(await r.blob(),{headers:{'content-type':'text/html; charset=utf-8'}});
await (await caches.open(CACHE)).put(HOME,p.clone());return p;
}
const saved=async()=>(await caches.open(CACHE)).match(HOME);
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(fresh())});
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
const q=e.request;if(q.method!=='GET'||q.mode!=='navigate')return;
const u=new URL(q.url);u.search=u.hash='';if(u.href!==HOME&&u.href!==HOME+'index.html')return;
const net=fresh();e.waitUntil(net.catch(()=>{}));
e.respondWith((async()=>{
const old=await saved();if(!old)return net;
return Promise.race([net.catch(()=>old),new Promise(ok=>setTimeout(ok,WAIT,old))]);
})());
});

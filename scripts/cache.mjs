import { readdir, writeFile, readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
const assets = (await readdir("dist/assets")).map((f) => "/assets/" + f);
const files = [
  "/",
  "/index.html",
  "/device.html",
  "/backstage-seats.webp",
  "/mark.svg",
  ...assets,
];
const hash = createHash("sha256");
for (const path of files.slice(1)) hash.update(await readFile("dist" + path));
const version = "openseat-" + hash.digest("hex").slice(0, 12);
await writeFile(
  "dist/sw.js",
  `
const name=${JSON.stringify(version)},files=${JSON.stringify(files)};
self.addEventListener('install',e=>e.waitUntil((async()=>{const c=await caches.open(name);await c.addAll(files);if(!['localhost','127.0.0.1'].includes(location.hostname))await c.add('/__/firebase/init.json');self.skipWaiting()})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('openseat-')&&k!==name)await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
if(e.request.mode==='navigate'){e.respondWith(fetch(e.request).catch(()=>caches.match(u.pathname==='/device.html'?'/device.html':'/index.html')));return;}
if(files.includes(u.pathname)||u.pathname==='/__/firebase/init.json')e.respondWith(caches.open(name).then(async c=>(await c.match(u.pathname))||fetch(e.request)));
});
`,
);

const CACHE = "japanese-walking-v8";
const AUDIO = ["cue-slow","cue-fast","cue-finish","beat-075","beat-1","beat-125","beat-175","beat-2","beat-225"].map(n => "./audio/" + n + ".wav?v=4");
const VOICES = [...Array.from({length: 10}, (_, i) => "voice-" + i), "voice-finish"].map(n => "./audio/" + n + ".mp3?v=4");
const ASSETS = ["./","./index.html","./styles.css?v=4","./app.js?v=8",
  "./manifest.webmanifest","./icon-192.png","./icon-512.png","./icon-1024.png", ...AUDIO, ...VOICES];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith("japanese-walking-") && key !== CACHE)
    .map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
async function withRange(response, range) {
  const match = /^bytes=(\d*)-(\d*)$/.exec(range);
  const bytes = await response.arrayBuffer();
  const length = bytes.byteLength;
  if (!match || (!match[1] && !match[2])) return new Response(null,{status:416,headers:{"Content-Range":"bytes */"+length}});
  let start = match[1] ? Number(match[1]) : Math.max(0,length-Number(match[2]));
  let end = match[1] && match[2] ? Math.min(Number(match[2]),length-1) : length-1;
  if (start >= length || end < start || start < 0) return new Response(null,{status:416,headers:{"Content-Range":"bytes */"+length}});
  return new Response(bytes.slice(start,end+1),{status:206,headers:{"Content-Type":response.headers.get("Content-Type")||"audio/wav","Content-Range":"bytes "+start+"-"+end+"/"+length,"Content-Length":String(end-start+1),"Accept-Ranges":"bytes"}});
}
self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (!url.href.startsWith(self.registration.scope)) return;
  event.respondWith(caches.open(CACHE).then(async cache => {
    if (event.request.mode === "navigate") {
      try {
        const response = await fetch(event.request);
        if (response.ok) await cache.put("./index.html",response.clone());
        return response;
      } catch { return await cache.match("./index.html") || Response.error(); }
    }
    const cached = await cache.match(event.request);
    const range = event.request.headers.get("Range");
    if (cached) return range ? withRange(cached,range) : cached;
    return fetch(event.request);
  }));
});

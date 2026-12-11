// Serves the Vietnamese language data from a bundled file, then starts the Tesseract worker.
importScripts('lang/vie-data.js');
const realFetch = self.fetch.bind(self);
self.fetch = (u, o) => {
  if (String(u).endsWith('/vie.traineddata.gz')) {
    const b = atob(self.VIE_GZ_B64), a = new Uint8Array(b.length);
    for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i);
    return Promise.resolve(new Response(a, {status: 200}));
  }
  return realFetch(u, o);
};
importScripts('worker.min.js');

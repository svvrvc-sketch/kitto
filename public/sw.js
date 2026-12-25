// Never cache authenticated HTML, API calls or messages.
self.addEventListener('fetch', (event) => {
  if (
    event.request.mode !== 'navigate' ||
    event.request.method !== 'GET' ||
    new URL(event.request.url).origin !== self.location.origin
  )
    return;
  event.respondWith(
    fetch(event.request).catch(
      () =>
        new Response(
          '<!doctype html><html lang="uz"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Kitto</title><body style="font:16px system-ui;background:#f6f2e9;color:#24573f;padding:10%"><h1>Kitto</h1><p>Internetga ulanib, qayta urinib ko‘ring.</p><a href="">Qayta urinish</a></body></html>',
          {
            headers: {
              'Content-Type': 'text/html;charset=utf-8',
              'Cache-Control': 'no-store',
            },
          },
        ),
    ),
  );
});

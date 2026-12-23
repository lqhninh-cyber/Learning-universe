/* Learning Universe — Offline Lecture-Hall Service Worker (Local-First PWA) */
const CACHE_NAME = 'lu-academic-os-v3';
const CORE_SHELL_URLS = ['/manifest.webmanifest', '/favicon.svg', '/logo-laxanh.png'];

function isHtmlResponse(response) {
  if (!response) return false;
  const contentType = response.headers.get('content-type') || '';
  return contentType.toLowerCase().includes('text/html');
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(CORE_SHELL_URLS))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.map((key) => {
            if (key.startsWith('lu-academic-os-') && key !== CACHE_NAME) {
              return caches.delete(key);
            }
            return Promise.resolve(false);
          }),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  // Chỉ xử lý tài nguyên cùng nguồn gốc (tuyệt đối không lưu đệm các API xác thực Supabase bên ngoài)
  if (url.origin !== self.location.origin) return;
  // Không bao giờ chặn hay lưu đệm chính tệp Service Worker
  if (url.pathname === '/sw.js') return;

  // 1. Điều hướng trang SPA (HTML): Luôn ưu tiên mạng tươi (no-cache), chỉ fallback vỏ HTML khi mất mạng
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request, { cache: 'no-cache' })
        .then((networkRes) => {
          if (networkRes && networkRes.ok && isHtmlResponse(networkRes)) {
            const copy = networkRes.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put('/', copy));
          }
          return networkRes;
        })
        .catch(() =>
          caches
            .match(request)
            .then((matched) => matched || caches.match('/') || caches.match('/index.html')),
        ),
    );
    return;
  }

  // 2. Chunk bất biến đã băm nội dung (/assets/*): Chỉ dùng cache hoặc mạng khi KHÔNG phải text/html
  // (Ngăn tuyệt đối lỗi nhiễm độc cache khi deploy bản mới và chunk cũ bị rewrite sang index.html)
  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(
      caches.open(CACHE_NAME).then((cache) =>
        cache.match(request).then((cachedResponse) => {
          if (cachedResponse && !isHtmlResponse(cachedResponse)) {
            return cachedResponse;
          }
          return fetch(request).then((networkResponse) => {
            if (
              networkResponse &&
              networkResponse.status === 200 &&
              !isHtmlResponse(networkResponse)
            ) {
              cache.put(request, networkResponse.clone());
            }
            return networkResponse;
          });
        }),
      ),
    );
    return;
  }

  // 3. Tài nguyên tĩnh khác (biểu tượng, font, hình minh họa): Stale-While-Revalidate có kiểm tra MIME
  const isStaticAsset = /\.(?:js|mjs|css|woff2?|ttf|svg|png|jpe?g|webp|webmanifest)$/i.test(
    url.pathname,
  );
  if (!isStaticAsset) return;

  event.respondWith(
    caches.open(CACHE_NAME).then((cache) =>
      cache.match(request).then((cachedResponse) => {
        const validCached =
          cachedResponse && !isHtmlResponse(cachedResponse) ? cachedResponse : null;
        const networkPromise = fetch(request)
          .then((networkResponse) => {
            if (
              networkResponse &&
              networkResponse.status === 200 &&
              !isHtmlResponse(networkResponse)
            ) {
              cache.put(request, networkResponse.clone());
            }
            return networkResponse;
          })
          .catch(() => validCached || Response.error());

        return validCached || networkPromise;
      }),
    ),
  );
});

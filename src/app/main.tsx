import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import 'katex/dist/katex.min.css';
import { App } from '@/app/App';
import { verifySupabaseConnection } from '@/services/supabase/client';
import { registerAcademicServiceWorker } from '@/shared/hooks/usePwaStatus';
import '@/styles/index.css';

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('Không tìm thấy phần tử #root trong index.html');
}

const CHUNK_RELOAD_GUARD_KEY = 'lu_chunk_reload_at';
const CHUNK_RELOAD_COOLDOWN_MS = 30_000;

function installChunkPreloadRecovery(): void {
  if (typeof window === 'undefined') return;

  window.addEventListener('vite:preloadError', (event) => {
    try {
      const now = Date.now();
      const prev = Number(window.sessionStorage.getItem(CHUNK_RELOAD_GUARD_KEY) ?? '0');
      if (Number.isFinite(prev) && now - prev < CHUNK_RELOAD_COOLDOWN_MS) {
        return;
      }
      window.sessionStorage.setItem(CHUNK_RELOAD_GUARD_KEY, String(now));
      event.preventDefault();
      window.location.reload();
    } catch {
      // Nếu trình duyệt chặn sessionStorage, để ErrorBoundary xử lý hiển thị nút tải lại thủ công
    }
  });
}

installChunkPreloadRecovery();
void verifySupabaseConnection();
registerAcademicServiceWorker();

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

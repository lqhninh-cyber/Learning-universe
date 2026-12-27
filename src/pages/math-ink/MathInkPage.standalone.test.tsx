import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LayoutProvider, useLayout } from '@/context/LayoutContext';
import { isStandalonePwa } from '@/shared/lib/pwa';
import { MathInkPage } from './MathInkPage';

function ZenStateProbe() {
  const { isInkZenMode } = useLayout();
  return <span data-testid="ink-zen-mode-probe">{String(isInkZenMode)}</span>;
}

describe('isStandalonePwa & MathInkPage — Nhận diện iOS Safari Standalone và khóa tràn popover 390px', () => {
  const originalMatchMedia = window.matchMedia;
  const originalStandaloneDesc = Object.getOwnPropertyDescriptor(window.navigator, 'standalone');

  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    window.matchMedia = originalMatchMedia;
    if (originalStandaloneDesc) {
      Object.defineProperty(window.navigator, 'standalone', originalStandaloneDesc);
    } else {
      delete (window.navigator as Navigator & { standalone?: boolean }).standalone;
    }
    window.localStorage.clear();
  });

  it('isStandalonePwa nhận diện đúng cả matchMedia(display-mode: standalone) lẫn navigator.standalone === true của iOS Safari', () => {
    window.matchMedia = vi.fn().mockReturnValue({
      matches: false,
      media: '(display-mode: standalone)',
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    });
    Object.defineProperty(window.navigator, 'standalone', {
      configurable: true,
      value: false,
    });
    expect(isStandalonePwa()).toBe(false);

    // 1. Chuẩn W3C/Android/Windows PWA
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: query === '(display-mode: standalone)',
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));
    expect(isStandalonePwa()).toBe(true);

    // 2. iOS Safari Add to Home Screen (matchMedia = false nhưng navigator.standalone = true)
    window.matchMedia = vi.fn().mockReturnValue({
      matches: false,
      media: '(display-mode: standalone)',
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    });
    Object.defineProperty(window.navigator, 'standalone', {
      configurable: true,
      value: true,
    });
    expect(isStandalonePwa()).toBe(true);
  });

  it('MathInkPage tự kích hoạt Zen Mode khi mở từ iOS Safari standalone và giới hạn bề rộng popover cho 390px', async () => {
    window.matchMedia = vi.fn().mockReturnValue({
      matches: false,
      media: '(display-mode: standalone)',
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    });
    Object.defineProperty(window.navigator, 'standalone', {
      configurable: true,
      value: true,
    });

    render(
      <MemoryRouter initialEntries={['/bang-viet']}>
        <LayoutProvider>
          <ZenStateProbe />
          <MathInkPage />
        </LayoutProvider>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('ink-zen-mode-probe')).toHaveTextContent('true');
    });

    // Kiểm tra popover thu phóng (w-[268px]) có khóa max-w-[calc(100vw-1.5rem)] chống tràn 390px
    fireEvent.click(screen.getByTestId('ink-zoom-menu-btn'));
    const zoomPopover = screen.getByTestId('ink-zoom-popover');
    expect(zoomPopover.className).toContain('max-w-[calc(100vw-1.5rem)]');
  });
});

import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { LayoutProvider, useLayout } from './LayoutContext';

function RailProbe() {
  const { isRailCollapsed, toggleRail, setRailCollapsed } = useLayout();
  return (
    <div>
      <span data-testid="rail-collapsed-state">{String(isRailCollapsed)}</span>
      <button type="button" data-testid="toggle-rail-btn" onClick={toggleRail}>
        Toggle Rail
      </button>
      <button type="button" data-testid="expand-rail-btn" onClick={() => setRailCollapsed(false)}>
        Expand Rail
      </button>
    </div>
  );
}

function setViewportWidth(width: number): void {
  Object.defineProperty(window, 'innerWidth', {
    configurable: true,
    writable: true,
    value: width,
  });
}

describe('LayoutContext — Ưu tiên trạng thái Rail theo breakpoint Tablet (768px) & Desktop (1280px)', () => {
  const originalInnerWidth = window.innerWidth;

  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    setViewportWidth(originalInnerWidth);
    window.localStorage.clear();
  });

  it('ở tablet (768px), mặc định thu gọn Rail kể cả khi localStorage đang lưu lu_rail_collapsed = "false" từ desktop', () => {
    window.localStorage.setItem('lu_rail_collapsed', 'false');
    setViewportWidth(768);

    render(
      <LayoutProvider>
        <RailProbe />
      </LayoutProvider>,
    );

    expect(screen.getByTestId('rail-collapsed-state')).toHaveTextContent('true');

    // Người dùng vẫn chủ động mở/đóng Rail trong phiên tablet mà không ghi đè tùy chọn desktop
    fireEvent.click(screen.getByTestId('toggle-rail-btn'));
    expect(screen.getByTestId('rail-collapsed-state')).toHaveTextContent('false');
    expect(window.localStorage.getItem('lu_rail_collapsed')).toBe('false');

    fireEvent.click(screen.getByTestId('toggle-rail-btn'));
    expect(screen.getByTestId('rail-collapsed-state')).toHaveTextContent('true');
    expect(window.localStorage.getItem('lu_rail_collapsed')).toBe('false');
  });

  it('ở desktop (1280px), tôn trọng lu_rail_collapsed, lưu khi đổi và tự thu gọn khi resize về tablet (768px)', () => {
    window.localStorage.setItem('lu_rail_collapsed', 'false');
    setViewportWidth(1280);

    render(
      <LayoutProvider>
        <RailProbe />
      </LayoutProvider>,
    );

    expect(screen.getByTestId('rail-collapsed-state')).toHaveTextContent('false');

    // Resize từ desktop 1280px xuống tablet 768px -> tự thu gọn, không xóa tùy chọn desktop
    act(() => {
      setViewportWidth(768);
      window.dispatchEvent(new Event('resize'));
    });
    expect(screen.getByTestId('rail-collapsed-state')).toHaveTextContent('true');
    expect(window.localStorage.getItem('lu_rail_collapsed')).toBe('false');

    // Mở rộng lại về desktop 1280px -> khôi phục trạng thái mở từ localStorage
    act(() => {
      setViewportWidth(1280);
      window.dispatchEvent(new Event('resize'));
    });
    expect(screen.getByTestId('rail-collapsed-state')).toHaveTextContent('false');

    // Trên desktop, thao tác toggle vẫn lưu lu_rail_collapsed xuống localStorage như cũ
    fireEvent.click(screen.getByTestId('toggle-rail-btn'));
    expect(screen.getByTestId('rail-collapsed-state')).toHaveTextContent('true');
    expect(window.localStorage.getItem('lu_rail_collapsed')).toBe('true');
  });
});

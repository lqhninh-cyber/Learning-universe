type StandaloneNavigator = Navigator & {
  readonly standalone?: boolean;
};

/**
 * Kiểm tra ứng dụng có đang chạy ở chế độ Standalone PWA hay không
 * (hỗ trợ cả chuẩn `display-mode: standalone` lẫn `navigator.standalone` trên iOS/iPadOS Safari).
 */
export function isStandalonePwa(
  targetWindow: Window | undefined = typeof window !== 'undefined' ? window : undefined,
): boolean {
  if (!targetWindow) {
    return false;
  }

  try {
    if (targetWindow.matchMedia?.('(display-mode: standalone)')?.matches === true) {
      return true;
    }
  } catch {
    // Bỏ qua nếu môi trường không hỗ trợ matchMedia
  }

  return (targetWindow.navigator as StandaloneNavigator | undefined)?.standalone === true;
}

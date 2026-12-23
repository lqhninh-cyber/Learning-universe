import { fireEvent, render, screen } from '@testing-library/react';
import { type FC, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppErrorBoundary } from '@/app/AppErrorBoundary';

const BoomComponent: FC<{ readonly shouldThrow: boolean; readonly message?: string }> = ({
  shouldThrow,
  message = 'Lỗi giả lập runtime',
}) => {
  if (shouldThrow) {
    throw new Error(message);
  }
  return <div data-testid="healthy-child">Nội dung hoạt động bình thường</div>;
};

describe('AppErrorBoundary', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    errorSpy.mockRestore();
  });

  it('bắt lỗi runtime của cây con và hiển thị màn hình khôi phục thay vì trắng trang', () => {
    render(
      <AppErrorBoundary>
        <BoomComponent shouldThrow />
      </AppErrorBoundary>,
    );

    expect(screen.getByTestId('app-error-boundary-fallback')).toBeInTheDocument();
    expect(screen.getByText(/Không thể hiển thị trang hiện tại/i)).toBeInTheDocument();
    expect(screen.getByText(/Lỗi giả lập runtime/i)).toBeInTheDocument();
    expect(screen.getByTestId('error-boundary-reload-btn')).toBeInTheDocument();
    expect(screen.getByTestId('error-boundary-home-btn')).toBeInTheDocument();
  });

  it('nhận diện lỗi tải chunk/MIME sau khi deploy phiên bản mới để hiển thị thông báo phù hợp', () => {
    render(
      <AppErrorBoundary>
        <BoomComponent
          shouldThrow
          message="Failed to fetch dynamically imported module: https://example.vercel.app/assets/chunk-old.js"
        />
      </AppErrorBoundary>,
    );

    expect(screen.getByText(/Ứng dụng vừa được cập nhật phiên bản mới/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Tải lại phiên bản mới/i })).toBeInTheDocument();
  });

  it('cho phép đặt lại trạng thái lỗi để hiển thị lại nội dung khi sự cố đã khắc phục', () => {
    const Wrapper: FC = () => {
      const [broken, setBroken] = useState(true);
      return (
        <>
          <button type="button" onClick={() => setBroken(false)}>
            Sửa lỗi
          </button>
          <AppErrorBoundary>
            <BoomComponent shouldThrow={broken} />
          </AppErrorBoundary>
        </>
      );
    };

    render(<Wrapper />);
    expect(screen.getByTestId('app-error-boundary-fallback')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Sửa lỗi' }));
    fireEvent.click(screen.getByTestId('error-boundary-reload-btn'));

    expect(screen.getByTestId('healthy-child')).toBeInTheDocument();
  });
});

import { useEffect, useRef, useState } from 'react';

export interface UseExamCountdownOptions {
  readonly durationSeconds: number;
  readonly isRunning: boolean;
  /** Khóa phiên thi (mỗi lần phát đề mới tăng `sessionNonce` để đặt lại đồng hồ). */
  readonly sessionNonce: number;
  /** Số giây còn lại khi bắt đầu phiên (khôi phục phiên đang làm dở). Mặc định = `durationSeconds`. */
  readonly startSeconds?: number;
  readonly onExpire: () => void;
}

export interface ExamCountdownState {
  readonly remainingSeconds: number;
  readonly elapsedSeconds: number;
}

export function formatExamClock(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(clamped / 60);
  const seconds = clamped % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

/**
 * Đồng hồ đếm ngược chống trôi giờ (anti-drift) dùng mốc thời gian tuyệt đối (`Date.now()`)
 * kết hợp vòng lặp `requestAnimationFrame` và sự kiện `visibilitychange`.
 * Chỉ kích hoạt React re-render đúng mỗi khi số giây nguyên thay đổi (tối đa 1 lần/giây).
 * Khi tạm dừng (`isRunning = false`) rồi chạy lại trong cùng phiên, đồng hồ tiếp tục từ giờ còn lại.
 */
export function useExamCountdown({
  durationSeconds,
  isRunning,
  sessionNonce,
  startSeconds,
  onExpire,
}: UseExamCountdownOptions): ExamCountdownState {
  const initialSeconds = startSeconds ?? durationSeconds;
  const [remainingSeconds, setRemainingSeconds] = useState<number>(initialSeconds);

  const deadlineMsRef = useRef<number>(0);
  const lastReportedRef = useRef<number>(initialSeconds);
  const startSecondsRef = useRef<number>(initialSeconds);
  const expiredForSessionRef = useRef<number>(-1);
  const sessionStartedRef = useRef<number>(-1);
  const onExpireRef = useRef(onExpire);

  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  useEffect(() => {
    startSecondsRef.current = initialSeconds;
  }, [initialSeconds]);

  // Đặt lại đồng hồ khi đổi đề mới (sessionNonce) hoặc đổi thời lượng chuẩn
  const [prevSessionKey, setPrevSessionKey] = useState(`${sessionNonce}:${durationSeconds}`);
  const currentSessionKey = `${sessionNonce}:${durationSeconds}`;
  if (currentSessionKey !== prevSessionKey) {
    setPrevSessionKey(currentSessionKey);
    setRemainingSeconds(initialSeconds);
  }

  useEffect(() => {
    if (!isRunning) {
      return;
    }

    // Đầu phiên mới (hoặc chưa chạy lần nào) lấy giờ khởi điểm; nếu chỉ tạm dừng rồi chạy lại thì
    // tiếp tục từ giờ còn lại đã báo cáo gần nhất.
    if (sessionStartedRef.current !== sessionNonce) {
      sessionStartedRef.current = sessionNonce;
      lastReportedRef.current = startSecondsRef.current;
    }

    deadlineMsRef.current = Date.now() + lastReportedRef.current * 1000;
    let rafId = 0;

    const syncClock = () => {
      const remainingMs = Math.max(0, deadlineMsRef.current - Date.now());
      const nextSeconds = Math.ceil(remainingMs / 1000);

      if (nextSeconds !== lastReportedRef.current) {
        lastReportedRef.current = nextSeconds;
        setRemainingSeconds(nextSeconds);
      }

      if (remainingMs <= 0) {
        if (expiredForSessionRef.current !== sessionNonce) {
          expiredForSessionRef.current = sessionNonce;
          onExpireRef.current();
        }
        return;
      }

      rafId = window.requestAnimationFrame(syncClock);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        if (rafId !== 0) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
        syncClock();
      }
    };

    rafId = window.requestAnimationFrame(syncClock);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
      }
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [durationSeconds, isRunning, sessionNonce]);

  return {
    remainingSeconds,
    elapsedSeconds: Math.max(0, durationSeconds - remainingSeconds),
  };
}

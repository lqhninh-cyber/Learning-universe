import {
  ArrowRight,
  BookOpen,
  Cloud,
  CloudAlert,
  CloudOff,
  Download,
  HardDrive,
  LogIn,
  LogOut,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
  Upload,
  User,
  UserCircle2,
  Users,
} from 'lucide-react';
import { type ChangeEvent, type FC, useRef, useState } from 'react';
import { Link } from 'react-router';
import { FONT_SIZE_LABELS, type ReadingFontSize } from '@/context/ReadingSettingsContext';
import type { CloudSyncStatus, UserProfile } from '@/features/auth';
import { ROUTES } from '@/shared/config/routes';
import { cn } from '@/shared/lib/cn';
import {
  applyBackupSnapshot,
  downloadBackupSnapshot,
  parseAndValidateBackup,
  type BackupRestoreMode,
} from '@/utils/backupSnapshot';
import { estimateLocalStorageUsage } from '@/utils/safeStorage';

export interface HeaderAccountMenuProps {
  readonly isOpen: boolean;
  readonly onToggle: () => void;
  readonly onClose: () => void;
  readonly isDark: boolean;
  readonly isSepia: boolean;
  readonly isAdmin: boolean;
  readonly isUserLoggedIn: boolean;
  readonly user?: UserProfile | null;
  readonly cloudSyncStatus?: CloudSyncStatus;
  readonly isExtendedSyncReady?: boolean;
  readonly lastSyncedAt?: string | null;
  readonly lastSyncError?: string | null;
  readonly onSyncNow?: () => Promise<void>;
  readonly completedCount: number;
  readonly bookmarkCount?: number;
  readonly noteCount?: number;
  readonly fontSize: ReadingFontSize;
  readonly onSelectFontSize: (size: ReadingFontSize) => void;
  readonly onOpenAuthModal: () => void;
  readonly onSignOut: () => Promise<void>;
  readonly placement?: 'header' | 'rail';
  readonly collapsed?: boolean;
}

function getInitials(name: string | null | undefined, email: string | null | undefined): string {
  const source = name?.trim() || email?.split('@')[0] || 'HV';
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0]?.[0] ?? ''}${parts[parts.length - 1]?.[0] ?? ''}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

function formatSyncTime(iso: string | null | undefined): string | null {
  if (!iso) return null;
  try {
    return new Intl.DateTimeFormat('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return null;
  }
}

function getSyncMeta(
  status: CloudSyncStatus,
  lastSyncedAt: string | null | undefined,
  isExtendedSyncReady: boolean,
): {
  readonly label: string;
  readonly shortLabel: string;
  readonly dotClass: string;
  readonly textClass: string;
} {
  if (status === 'syncing') {
    return {
      label: 'Đang đồng bộ đám mây...',
      shortLabel: 'Đang đồng bộ',
      dotClass: 'bg-amber-500 animate-pulse',
      textClass: 'text-amber-700 dark:text-amber-300',
    };
  }
  if (status === 'offline') {
    return {
      label: 'Ngoại tuyến · Sẽ đồng bộ khi có mạng',
      shortLabel: 'Ngoại tuyến',
      dotClass: 'bg-stone-400',
      textClass: 'text-[var(--text-muted)]',
    };
  }
  if (status === 'error') {
    return {
      label: 'Lỗi đồng bộ · Nhấn để thử lại',
      shortLabel: 'Lỗi đồng bộ',
      dotClass: 'bg-red-500',
      textClass: 'text-red-600 dark:text-red-400',
    };
  }
  const timeStr = formatSyncTime(lastSyncedAt);
  if (!isExtendedSyncReady) {
    return {
      label: timeStr ? `Đồng bộ cơ bản · ${timeStr}` : 'Đang bật đồng bộ cơ bản',
      shortLabel: 'Đã đồng bộ',
      dotClass: 'bg-emerald-500',
      textClass: 'text-emerald-700 dark:text-emerald-400',
    };
  }
  return {
    label: timeStr ? `Đã đồng bộ đám mây · ${timeStr}` : 'Đã bật đồng bộ đám mây',
    shortLabel: 'Đã đồng bộ',
    dotClass: 'bg-emerald-500',
    textClass: 'text-emerald-700 dark:text-emerald-400',
  };
}

export const HeaderAccountMenu: FC<HeaderAccountMenuProps> = ({
  isOpen,
  onToggle,
  onClose,
  isDark,
  isSepia,
  isAdmin,
  isUserLoggedIn,
  user = null,
  cloudSyncStatus = 'idle',
  isExtendedSyncReady = true,
  lastSyncedAt = null,
  lastSyncError = null,
  onSyncNow,
  completedCount,
  bookmarkCount = 0,
  noteCount = 0,
  fontSize,
  onSelectFontSize,
  onOpenAuthModal,
  onSignOut,
  placement = 'header',
  collapsed = false,
}) => {
  const fontOptions: ReadonlyArray<{ readonly id: ReadingFontSize; readonly label: string }> = [
    { id: 'sm', label: 'A−' },
    { id: 'base', label: 'A' },
    { id: 'lg', label: 'A+' },
  ];
  const isRail = placement === 'rail';

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [restoreMode, setRestoreMode] = useState<BackupRestoreMode>('merge');
  const [backupNotice, setBackupNotice] = useState<{
    readonly tone: 'success' | 'error';
    readonly text: string;
  } | null>(null);
  const [, setUsageRefreshTick] = useState(0);

  const storageUsage = isOpen ? estimateLocalStorageUsage() : null;
  const displayName = user?.fullName?.trim() || user?.email?.split('@')[0] || 'Học viên';
  const initials = getInitials(user?.fullName, user?.email);
  const syncMeta = getSyncMeta(cloudSyncStatus, lastSyncedAt, isExtendedSyncReady);

  const handleExportBackup = () => {
    downloadBackupSnapshot();
    setBackupNotice({
      tone: 'success',
      text: 'Đã tải về tệp sao lưu JSON tiến độ & bài tập.',
    });
  };

  const handleImportFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const raw = typeof reader.result === 'string' ? reader.result : '';
      const result = parseAndValidateBackup(raw);
      if (!result.ok) {
        setBackupNotice({ tone: 'error', text: result.error });
        return;
      }
      const summary = applyBackupSnapshot(result.data, restoreMode);
      setUsageRefreshTick((t) => t + 1);
      setBackupNotice({
        tone: 'success',
        text: `Đã khôi phục (${restoreMode === 'merge' ? 'gộp' : 'thay thế'}): ${summary.completedCount} bài · ${summary.exerciseCount} bài tập.`,
      });
    };
    reader.onerror = () => {
      setBackupNotice({ tone: 'error', text: 'Không thể đọc tệp sao lưu đã chọn.' });
    };
    reader.readAsText(file);
  };

  const renderAvatar = (size: 'sm' | 'md') => {
    const dim = size === 'md' ? 'h-9 w-9 text-xs' : 'h-6 w-6 text-[10px]';
    return (
      <span className="relative inline-flex shrink-0">
        {user?.avatarUrl ? (
          <img
            src={user.avatarUrl}
            alt={displayName}
            referrerPolicy="no-referrer"
            className={cn(dim, 'rounded-full object-cover ring-1 ring-[var(--border-hairline)]')}
          />
        ) : (
          <span
            className={cn(
              dim,
              'inline-flex items-center justify-center rounded-full bg-[var(--accent-os)] font-semibold text-white',
            )}
          >
            {initials}
          </span>
        )}
        <span
          aria-hidden="true"
          className={cn(
            'absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-[var(--bg-shell)]',
            syncMeta.dotClass,
          )}
        />
      </span>
    );
  };

  return (
    <div className={cn('relative', isRail ? 'w-full' : 'hidden md:block')}>
      <button
        type="button"
        data-testid="account-menu-trigger"
        onClick={onToggle}
        aria-expanded={isOpen}
        aria-label="Tài khoản và cài đặt giao diện"
        title={isUserLoggedIn ? `${displayName} · ${syncMeta.label}` : 'Tài khoản & Đồng bộ'}
        className={cn(
          'cursor-pointer focus-visible:ring-2 focus-visible:ring-[var(--accent-os)] focus-visible:outline-none',
          isRail ? 'lu-rail-util' : 'transition-all duration-200 active:scale-[0.98]',
          isRail
            ? collapsed
              ? 'mx-auto flex h-9 w-9 items-center justify-center rounded-lg border border-transparent text-[var(--text-secondary)] hover:border-[var(--border-hairline)] hover:bg-[var(--bg-workspace)] hover:text-[var(--text-main)]'
              : 'flex min-h-[42px] w-full items-center justify-between gap-2 rounded-lg border border-transparent px-2 py-1.5 text-left text-[13px] font-medium text-[var(--text-secondary)] hover:border-[var(--border-hairline)] hover:bg-[var(--bg-workspace)] hover:text-[var(--text-main)]'
            : cn(
                'flex h-10 w-10 items-center justify-center rounded-full border',
                isDark
                  ? 'border-[#4E9B58]/25 bg-[#182E24] text-[#F7F4EB] hover:border-[#4E9B58]/50 hover:bg-[#1E3B2E]'
                  : 'border-[#1B3D2F]/14 bg-[var(--bg-page)] text-[#142B21] hover:border-[#1B3D2F]/30 hover:bg-white dark:border-[#4E9B58]/25 dark:bg-[#182E24] dark:text-[#F7F4EB]',
              ),
        )}
      >
        {isRail && !collapsed ? (
          isUserLoggedIn ? (
            <>
              <span className="flex min-w-0 items-center gap-2.5">
                {renderAvatar('sm')}
                <span className="min-w-0">
                  <span
                    data-testid="rail-account-name"
                    className="block truncate text-xs font-semibold text-[var(--text-main)]"
                  >
                    {displayName}
                  </span>
                  <span
                    data-testid="rail-sync-status"
                    className={cn('block truncate text-[10px] font-medium', syncMeta.textClass)}
                  >
                    {syncMeta.shortLabel}
                  </span>
                </span>
              </span>
              {completedCount > 0 && (
                <span className="shrink-0 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--text-secondary)] tabular-nums">
                  {completedCount}
                </span>
              )}
            </>
          ) : (
            <>
              <span className="flex min-w-0 items-center gap-2.5">
                <User
                  className="lu-rail-util-icon h-4 w-4 shrink-0 text-[var(--text-muted)]"
                  aria-hidden="true"
                />
                <span className="min-w-0">
                  <span className="block truncate text-xs font-semibold text-[var(--text-main)]">
                    Tài khoản
                  </span>
                  <span className="block truncate text-[10px] text-[var(--text-muted)]">
                    Chế độ Khách
                  </span>
                </span>
              </span>
              <span className="shrink-0 rounded-md bg-[var(--accent-os)]/12 px-1.5 py-0.5 text-[10px] font-semibold text-[var(--accent-os)]">
                Đồng bộ
              </span>
            </>
          )
        ) : isUserLoggedIn ? (
          renderAvatar('sm')
        ) : (
          <User className={cn('h-4 w-4', isRail && 'lu-rail-util-icon')} aria-hidden="true" />
        )}
      </button>

      {isOpen && (
        <div
          role="menu"
          aria-label="Menu tài khoản và giao diện"
          className={cn(
            'absolute z-50 w-76 rounded-2xl p-4 shadow-2xl backdrop-blur-xl',
            isRail ? 'bottom-0 left-full ml-3' : 'top-full right-0 mt-3',
            isRail
              ? 'border border-[var(--border-hairline)] bg-[var(--bg-workspace)] text-[var(--text-main)]'
              : isDark
                ? 'border border-[#4E9B58]/25 bg-[#11221A]/96 text-[#F7F4EB]'
                : isSepia
                  ? 'border border-[#1B3D2F]/16 bg-[#FBF7EC]/98 text-[#231F18]'
                  : 'border border-[#1B3D2F]/14 bg-[#FCFDFC]/96 text-[#142B21] dark:border-[#4E9B58]/25 dark:bg-[#11221A]/96 dark:text-[#F7F4EB]',
          )}
        >
          {/* Mục 1: Danh tính tài khoản & Trạng thái đồng bộ đám mây */}
          <div className="space-y-2.5 border-b border-[var(--border-hairline)] pb-3">
            {isUserLoggedIn ? (
              <>
                <div className="flex items-center gap-2.5">
                  {renderAvatar('md')}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <p className="truncate text-xs font-bold text-[var(--text-main)]">
                        {displayName}
                      </p>
                      <span className="py-0.2 shrink-0 rounded-full border border-[var(--accent-os)]/30 bg-[var(--accent-os)]/10 px-1.5 text-[9.5px] font-semibold text-[var(--accent-os)]">
                        {isAdmin ? 'Quản trị' : 'Học viên'}
                      </span>
                    </div>
                    {user?.email && (
                      <p className="truncate text-[11px] text-[var(--text-muted)]">{user.email}</p>
                    )}
                  </div>
                </div>

                {/* Dải trạng thái đồng bộ đám mây (nhấn toàn thanh để đồng bộ lại ngay) */}
                <div data-testid="account-menu-sync-bar" className="space-y-1">
                  <button
                    type="button"
                    data-testid="account-menu-sync-btn"
                    disabled={!onSyncNow || cloudSyncStatus === 'syncing'}
                    onClick={() => {
                      if (onSyncNow) void onSyncNow();
                    }}
                    title={lastSyncError ?? 'Nhấn để đồng bộ dữ liệu ngay'}
                    aria-label="Đồng bộ dữ liệu ngay"
                    className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-left transition-colors hover:border-[var(--accent-os)]/45 disabled:cursor-default disabled:opacity-75"
                  >
                    <span
                      className={cn(
                        'inline-flex min-w-0 items-center gap-1.5 text-[11px] font-medium',
                        syncMeta.textClass,
                      )}
                    >
                      {cloudSyncStatus === 'offline' ? (
                        <CloudOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      ) : cloudSyncStatus === 'error' ? (
                        <CloudAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      ) : (
                        <Cloud className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      )}
                      <span className="truncate">{syncMeta.label}</span>
                    </span>
                    {onSyncNow && (
                      <RefreshCw
                        className={cn(
                          'h-3 w-3 shrink-0 text-[var(--text-muted)]',
                          cloudSyncStatus === 'syncing' && 'animate-spin',
                        )}
                        aria-hidden="true"
                      />
                    )}
                  </button>
                  {cloudSyncStatus === 'error' && lastSyncError && (
                    <p className="px-1 text-[10.5px] leading-snug text-red-600 dark:text-red-400">
                      {lastSyncError}
                    </p>
                  )}
                </div>

                {/* Đường dẫn nhanh tới Trang Hồ sơ Học viên (/ho-so) */}
                <Link
                  to={ROUTES.profile}
                  onClick={onClose}
                  data-testid="account-menu-profile-link"
                  className="group flex items-center justify-between gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-shell)] px-3 py-2 text-xs transition-colors hover:border-[var(--accent-os)]/50 hover:bg-[var(--bg-surface)]"
                >
                  <span className="min-w-0">
                    <span className="flex items-center gap-1.5 font-semibold text-[var(--text-main)] group-hover:text-[var(--accent-os)]">
                      <UserCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>Hồ sơ học tập</span>
                    </span>
                    <span className="mt-0.5 block font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
                      {completedCount} bài xong · {bookmarkCount} đã lưu · {noteCount} ghi chú
                    </span>
                  </span>
                  <ArrowRight
                    className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--accent-os)]"
                    aria-hidden="true"
                  />
                </Link>
              </>
            ) : (
              <>
                <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-main)]">
                  <Sparkles className="h-3.5 w-3.5 text-[var(--accent-os)]" aria-hidden="true" />
                  <span>Không gian Học viên đồng bộ</span>
                </div>
                <p className="text-[11.5px] leading-relaxed text-[var(--text-secondary)]">
                  Đăng nhập Google để tự động gộp dữ liệu học trên máy này, đồng bộ tiến độ, Sổ tay
                  câu sai & ghi chú xuyên thiết bị.
                </p>
                <div className="flex items-center gap-2 pt-0.5">
                  <button
                    type="button"
                    data-testid="account-menu-login-btn"
                    onClick={() => {
                      onClose();
                      onOpenAuthModal();
                    }}
                    className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[var(--accent-os)] px-3 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-95"
                  >
                    <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Đăng nhập đồng bộ</span>
                  </button>
                  <Link
                    to={ROUTES.profile}
                    onClick={onClose}
                    data-testid="account-menu-profile-link"
                    title="Xem chi tiết quyền lợi tài khoản"
                    className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-2 text-[11px] font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--accent-os)]/40 hover:text-[var(--text-main)]"
                  >
                    <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Hồ sơ</span>
                  </Link>
                </div>
              </>
            )}
          </div>

          {/* Mục 2: Cài đặt giao diện (Cỡ chữ đọc bài) */}
          <div className="space-y-2 border-b border-[var(--border-hairline)] py-3">
            <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-main)]">
              <span className="inline-flex items-center gap-2">
                <SlidersHorizontal
                  className="h-3.5 w-3.5 text-[var(--accent-os)]"
                  aria-hidden="true"
                />
                <span>Cỡ chữ bài đọc</span>
              </span>
              <span className="font-mono text-[11px] font-medium text-[var(--accent-heritage)]">
                {FONT_SIZE_LABELS[fontSize]}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1">
              {fontOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onSelectFontSize(opt.id)}
                  className={cn(
                    'cursor-pointer rounded-lg py-1 text-xs font-semibold transition-colors',
                    fontSize === opt.id
                      ? 'bg-[var(--accent-os)] text-white'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-main)]',
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Mục 2b: Dung lượng bộ nhớ cục bộ & Sao lưu / Khôi phục JSON */}
          {storageUsage && (
            <div
              data-testid="profile-storage-backup-section"
              className="space-y-2.5 border-b border-[var(--border-hairline)] py-3"
            >
              <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-main)]">
                <span className="inline-flex items-center gap-1.5">
                  <HardDrive className="h-3.5 w-3.5 text-[var(--accent-os)]" aria-hidden="true" />
                  <span>Bộ nhớ cục bộ</span>
                </span>
                <span
                  data-testid="profile-storage-usage-text"
                  className={cn(
                    'font-mono text-[10.5px] font-semibold tabular-nums',
                    storageUsage.percentUsed >= 85
                      ? 'text-red-600 dark:text-red-400'
                      : storageUsage.percentUsed >= 65
                        ? 'text-[#9E763B] dark:text-[#D4AF6A]'
                        : 'text-[var(--text-muted)]',
                  )}
                >
                  {Math.round(storageUsage.totalKB)} / {storageUsage.quotaKB} KB
                </span>
              </div>

              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-surface)]">
                <div
                  className={cn(
                    'h-full rounded-full transition-all duration-300',
                    storageUsage.percentUsed >= 85
                      ? 'bg-red-500'
                      : storageUsage.percentUsed >= 65
                        ? 'bg-[#9E763B]'
                        : 'bg-[var(--accent-os)]',
                  )}
                  style={{ width: `${Math.max(2, Math.min(100, storageUsage.percentUsed))}%` }}
                />
              </div>

              <p className="font-mono text-[10px] leading-snug text-[var(--text-muted)] tabular-nums">
                Tiến độ {Math.round(storageUsage.progressKB + storageUsage.workspaceKB)} KB · Vở
                viết {Math.round(storageUsage.mathInkKB)} KB
              </p>

              <div className="space-y-1.5 pt-0.5">
                <button
                  type="button"
                  data-testid="backup-export-btn"
                  onClick={handleExportBackup}
                  className="flex w-full cursor-pointer items-center justify-between rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-[11.5px] font-medium text-[var(--text-main)] transition-colors hover:border-[var(--accent-os)]/50 hover:text-[var(--accent-os)]"
                >
                  <span>Xuất bản sao lưu (.json)</span>
                  <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                </button>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    data-testid="backup-import-btn"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex flex-1 cursor-pointer items-center justify-between rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-[11.5px] font-medium text-[var(--text-main)] transition-colors hover:border-[var(--accent-os)]/50 hover:text-[var(--accent-os)]"
                  >
                    <span>Khôi phục từ tệp (.json)</span>
                    <Upload className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    data-testid="backup-restore-mode-toggle"
                    onClick={() =>
                      setRestoreMode((prev) => (prev === 'merge' ? 'replace' : 'merge'))
                    }
                    title={
                      restoreMode === 'merge'
                        ? 'Chế độ Gộp: giữ tiến độ cũ và bổ sung từ tệp'
                        : 'Chế độ Thay thế: ghi đè toàn bộ bằng tệp sao lưu'
                    }
                    className="shrink-0 cursor-pointer rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-workspace)] px-2 py-1.5 font-mono text-[10px] font-semibold text-[var(--text-secondary)] hover:border-[var(--accent-os)]/40 hover:text-[var(--text-main)]"
                  >
                    {restoreMode === 'merge' ? 'Gộp' : 'Thay thế'}
                  </button>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  data-testid="backup-import-input"
                  onChange={handleImportFileChange}
                  className="hidden"
                  aria-label="Chọn tệp sao lưu JSON để khôi phục"
                />

                {backupNotice && (
                  <p
                    role="status"
                    data-testid="backup-status-notice"
                    className={cn(
                      'rounded-lg border px-2.5 py-1.5 text-[11px] leading-snug',
                      backupNotice.tone === 'error'
                        ? 'border-red-300 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300'
                        : 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300',
                    )}
                  >
                    {backupNotice.text}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Liên kết Quản trị viên (nếu có quyền Admin) */}
          {isAdmin && (
            <div className="border-b border-[var(--border-hairline)] py-2">
              <Link
                to={ROUTES.adminUsers}
                onClick={onClose}
                className="flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-medium text-[var(--text-main)] transition-colors hover:bg-[var(--bg-surface)]"
              >
                <Users className="h-3.5 w-3.5 text-[var(--text-muted)]" aria-hidden="true" />
                <span>Quản lý học viên</span>
              </Link>
            </div>
          )}

          {/* Mục 3: Đăng xuất (khi đã đăng nhập) */}
          {isUserLoggedIn && (
            <div className="pt-2.5">
              <button
                type="button"
                onClick={() => void onSignOut()}
                className="flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-xs font-medium text-[var(--text-main)] transition-colors hover:bg-[var(--bg-surface)]"
              >
                <span>Đăng xuất</span>
                <LogOut className="h-3.5 w-3.5 text-[var(--text-muted)]" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

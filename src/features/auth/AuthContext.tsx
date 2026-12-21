import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useLearningStore } from '@/features/learning';
import { selectActiveInkBucket, useInkNotebookStore } from '@/features/math-ink';
import {
  selectActiveWorkspaceBucket,
  useWorkspaceStore,
  type GuestMigrationSummary,
} from '@/features/workspace';
import {
  ACCOUNT_SYNC_DIRTY_EVENT,
  applyCloudReadingSettings,
  fetchAccountSyncSnapshot,
  mergeAndSaveAllQuizStates,
  pushAccountSyncSnapshot,
  QUIZ_STATE_CHANGED_EVENT,
  readAllLocalQuizStates,
  readLocalReadingSettingsSnapshot,
  sanitizeInkBucketForCloud,
  updateOwnProfileFullName,
  type CloudAccountSyncPayload,
} from '@/services/supabase/account-sync';
import { isSupabaseConfigured, supabase } from '@/services/supabase/client';
import {
  fetchUserLearningData,
  pushLocalLearningBundleToSupabase,
} from '@/services/supabase/learning-sync';
import { fetchUserWorkspaceData } from '@/services/supabase/workspace-sync';
import { AuthContext } from './auth-context-def';
import { DEMO_APPROVED_STUDENT } from './mock-users';
import type { AuthContextValue, CloudSyncStatus, UserProfile, UserRole, UserStatus } from './types';

const AUTH_STORAGE_KEY = 'learning_universe_current_user_v1';
const SYNC_DEBOUNCE_MS = 1200;

function loadStoredUser(): UserProfile | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as UserProfile;
    }
  } catch {
    // Bỏ qua lỗi
  }
  return null;
}

function saveStoredUser(user: UserProfile | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (user) {
      window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
    } else {
      window.localStorage.removeItem(AUTH_STORAGE_KEY);
    }
  } catch {
    // Bỏ qua lỗi
  }
}

function buildCurrentAccountSyncPayload(): CloudAccountSyncPayload {
  const learning = useLearningStore.getState();
  const workspaceBucket = selectActiveWorkspaceBucket(useWorkspaceStore.getState());
  const inkBucket = selectActiveInkBucket(useInkNotebookStore.getState());
  return {
    exerciseStatus: learning.exerciseStatus,
    examProblemStatus: learning.examProblemStatus,
    glossaryMastery: learning.glossaryMastery,
    lastVisitedBySubject: learning.lastVisitedBySubject,
    lastVisitedGlobal: learning.lastVisitedGlobal,
    quizStates: readAllLocalQuizStates(),
    readingSettings: readLocalReadingSettingsSnapshot(learning.glossaryAnnotationsEnabled),
    dashboardLayout: workspaceBucket.dashboardLayout,
    reviewedLessons: workspaceBucket.reviewedLessons ?? {},
    inkWorkspace: sanitizeInkBucketForCloud(inkBucket),
  };
}

function isBrowserOffline(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}

export function AuthProvider({ children }: { readonly children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(loadStoredUser);
  const [isLoading, setIsLoading] = useState<boolean>(() =>
    Boolean(supabase && isSupabaseConfigured && import.meta.env.MODE !== 'test'),
  );
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [isPendingNoticeOpen, setIsPendingNoticeOpen] = useState<boolean>(false);
  const [cloudSyncStatus, setCloudSyncStatus] = useState<CloudSyncStatus>(() =>
    isBrowserOffline() ? 'offline' : 'idle',
  );
  const [isExtendedSyncReady, setIsExtendedSyncReady] = useState<boolean>(true);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [lastSyncError, setLastSyncError] = useState<string | null>(null);
  const [lastGuestMergeSummary, setLastGuestMergeSummary] = useState<GuestMigrationSummary | null>(
    null,
  );

  const debounceTimerRef = useRef<number | null>(null);
  const activeSyncUserIdRef = useRef<string | null>(null);
  const isApplyingCloudInkRef = useRef<boolean>(false);

  const isAdmin = Boolean(user && user.role === 'admin');
  const isApprovedStudent = Boolean(user && (user.role === 'admin' || user.status === 'approved'));
  const isPending = Boolean(user && user.role !== 'admin' && user.status === 'pending');
  const isRejected = Boolean(user && user.role !== 'admin' && user.status === 'rejected');

  const pushExtendedSnapshotForUser = useCallback(async (userId: string, forceRetry = false) => {
    if (isBrowserOffline()) {
      setCloudSyncStatus('offline');
      return;
    }

    setCloudSyncStatus('syncing');
    setLastSyncError(null);
    const payload = buildCurrentAccountSyncPayload();
    const res = await pushAccountSyncSnapshot(userId, payload, { forceRetry });

    if (activeSyncUserIdRef.current !== userId) return;
    if (res.ok) {
      setCloudSyncStatus('synced');
      setIsExtendedSyncReady(!res.schemaUpgradeRequired);
      setLastSyncedAt(res.syncedAt ?? new Date().toISOString());
      setLastSyncError(null);
    } else {
      setCloudSyncStatus('error');
      setLastSyncError(res.error ?? 'Không thể đồng bộ dữ liệu lên đám mây.');
    }
  }, []);

  const syncNow = useCallback(async () => {
    if (!user || !isApprovedStudent) return;
    if (debounceTimerRef.current !== null && typeof window !== 'undefined') {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }

    if (isBrowserOffline()) {
      setCloudSyncStatus('offline');
      return;
    }

    const userId = user.id;
    setCloudSyncStatus('syncing');
    setLastSyncError(null);

    const [cloudLearning, cloudWorkspace, cloudExtended] = await Promise.all([
      fetchUserLearningData(userId),
      fetchUserWorkspaceData(userId),
      fetchAccountSyncSnapshot(userId, { forceRetry: true }),
    ]);

    if (activeSyncUserIdRef.current !== userId) return;

    if (cloudLearning) {
      useLearningStore.getState().mergeCloudLearningData(cloudLearning);
    }
    if (cloudWorkspace) {
      useWorkspaceStore.getState().mergeCloudWorkspaceData(userId, cloudWorkspace);
    }
    if (cloudExtended) {
      useLearningStore.getState().mergeExtendedLearningData({
        exerciseStatus: cloudExtended.exerciseStatus,
        examProblemStatus: cloudExtended.examProblemStatus,
        glossaryMastery: cloudExtended.glossaryMastery,
        lastVisitedBySubject: cloudExtended.lastVisitedBySubject,
        lastVisitedGlobal: cloudExtended.lastVisitedGlobal,
        glossaryAnnotationsEnabled: cloudExtended.readingSettings.glossaryAnnotationsEnabled,
      });
      useWorkspaceStore.getState().mergeExtendedWorkspaceData(userId, {
        dashboardLayout: cloudExtended.dashboardLayout,
        reviewedLessons: cloudExtended.reviewedLessons,
      });
      if (cloudExtended.inkWorkspace) {
        isApplyingCloudInkRef.current = true;
        useInkNotebookStore.getState().mergeCloudInkBucket(userId, cloudExtended.inkWorkspace);
        isApplyingCloudInkRef.current = false;
      }
      mergeAndSaveAllQuizStates(cloudExtended.quizStates);
      applyCloudReadingSettings(cloudExtended.readingSettings);
    }

    const learningState = useLearningStore.getState();
    await pushLocalLearningBundleToSupabase(userId, {
      completedLessons: learningState.completedLessons,
      bookmarkedLessons: learningState.bookmarkedLessons,
      lessonNotes: learningState.lessonNotes,
    });

    await pushExtendedSnapshotForUser(userId, true);
  }, [isApprovedStudent, pushExtendedSnapshotForUser, user]);

  // Đồng bộ toàn diện với learningStore, workspaceStore, quiz & cài đặt khi đổi tài khoản
  useEffect(() => {
    let cancelled = false;

    if (user && (user.role === 'admin' || user.status === 'approved')) {
      const userId = user.id;
      activeSyncUserIdRef.current = userId;

      // 1. Tự động gộp dữ liệu học & Vở Bảng viết ở chế độ Khách vào tài khoản vừa đăng nhập
      const workspaceMigration = useWorkspaceStore.getState().migrateGuestBucketToAccount(userId);
      const migratedInkCount = useInkNotebookStore.getState().migrateGuestInkToAccount(userId);
      const migration: GuestMigrationSummary = {
        ...workspaceMigration,
        inkNotebooksCount: migratedInkCount,
        totalCount: workspaceMigration.totalCount + migratedInkCount,
      };

      // 2. Kích hoạt không gian dữ liệu riêng cho tài khoản
      useLearningStore
        .getState()
        .enableLearnerMode(user.fullName || user.email || undefined, userId);
      useWorkspaceStore.getState().setActiveAccount(userId);
      useInkNotebookStore.getState().setActiveAccount(userId);

      // 3. Đợi Supabase hoàn tất khởi tạo phiên rồi mới kéo & đẩy dữ liệu đám mây (tránh lỗi JWT chưa sẵn sàng)
      if (isLoading) {
        saveStoredUser(user);
        return () => {
          cancelled = true;
        };
      }

      const hydrateAndSync = async () => {
        await Promise.resolve();
        if (cancelled || activeSyncUserIdRef.current !== userId) return;

        if (migration.totalCount > 0) {
          setLastGuestMergeSummary(migration);
        }

        if (isBrowserOffline()) {
          setCloudSyncStatus('offline');
          return;
        }
        setCloudSyncStatus('syncing');
        setLastSyncError(null);

        const [cloudLearning, cloudWorkspace, cloudExtended] = await Promise.all([
          fetchUserLearningData(userId),
          fetchUserWorkspaceData(userId),
          fetchAccountSyncSnapshot(userId),
        ]);

        if (cancelled || activeSyncUserIdRef.current !== userId) return;

        if (cloudLearning) {
          useLearningStore.getState().mergeCloudLearningData(cloudLearning);
        }
        if (cloudWorkspace) {
          useWorkspaceStore.getState().mergeCloudWorkspaceData(userId, cloudWorkspace);
        }
        if (cloudExtended) {
          useLearningStore.getState().mergeExtendedLearningData({
            exerciseStatus: cloudExtended.exerciseStatus,
            examProblemStatus: cloudExtended.examProblemStatus,
            glossaryMastery: cloudExtended.glossaryMastery,
            lastVisitedBySubject: cloudExtended.lastVisitedBySubject,
            lastVisitedGlobal: cloudExtended.lastVisitedGlobal,
            glossaryAnnotationsEnabled: cloudExtended.readingSettings.glossaryAnnotationsEnabled,
          });
          useWorkspaceStore.getState().mergeExtendedWorkspaceData(userId, {
            dashboardLayout: cloudExtended.dashboardLayout,
            reviewedLessons: cloudExtended.reviewedLessons,
          });
          if (cloudExtended.inkWorkspace) {
            isApplyingCloudInkRef.current = true;
            useInkNotebookStore.getState().mergeCloudInkBucket(userId, cloudExtended.inkWorkspace);
            isApplyingCloudInkRef.current = false;
          }
          mergeAndSaveAllQuizStates(cloudExtended.quizStates);
          applyCloudReadingSettings(cloudExtended.readingSettings);
        }

        const learningNow = useLearningStore.getState();
        await pushLocalLearningBundleToSupabase(userId, {
          completedLessons: learningNow.completedLessons,
          bookmarkedLessons: learningNow.bookmarkedLessons,
          lessonNotes: learningNow.lessonNotes,
        });

        const res = await pushAccountSyncSnapshot(userId, buildCurrentAccountSyncPayload());
        if (cancelled || activeSyncUserIdRef.current !== userId) return;

        if (res.ok) {
          setCloudSyncStatus('synced');
          setIsExtendedSyncReady(!res.schemaUpgradeRequired);
          setLastSyncedAt(res.syncedAt ?? new Date().toISOString());
          setLastSyncError(null);
        } else {
          setCloudSyncStatus('error');
          setLastSyncError(res.error ?? 'Không thể đồng bộ dữ liệu lên đám mây.');
        }
      };

      void hydrateAndSync();
    } else {
      activeSyncUserIdRef.current = null;
      useLearningStore.getState().signOutLearnerMode();
      useWorkspaceStore.getState().setActiveAccount(null);
      useInkNotebookStore.getState().setActiveAccount(null);
      void Promise.resolve().then(() => {
        if (!cancelled) {
          setCloudSyncStatus(isBrowserOffline() ? 'offline' : 'idle');
          setIsExtendedSyncReady(true);
          setLastSyncError(null);
        }
      });
    }

    saveStoredUser(user);

    return () => {
      cancelled = true;
    };
  }, [isLoading, user]);

  // Lắng nghe thay đổi từ bài tập, trắc nghiệm GDH/PLĐC, cài đặt đọc & mạng online/offline để đồng bộ tự động
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleOffline = () => {
      setCloudSyncStatus('offline');
    };

    const handleOnline = () => {
      if (user && isApprovedStudent) {
        void syncNow();
      } else {
        setCloudSyncStatus('idle');
      }
    };

    const scheduleSync = () => {
      if (!user || !isApprovedStudent) return;
      if (isBrowserOffline()) {
        setCloudSyncStatus('offline');
        return;
      }
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
      }
      debounceTimerRef.current = window.setTimeout(() => {
        debounceTimerRef.current = null;
        void pushExtendedSnapshotForUser(user.id);
      }, SYNC_DEBOUNCE_MS);
    };

    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);
    window.addEventListener(ACCOUNT_SYNC_DIRTY_EVENT, scheduleSync);
    window.addEventListener(QUIZ_STATE_CHANGED_EVENT, scheduleSync);
    window.addEventListener('lu_reading_theme_change', scheduleSync);
    window.addEventListener('lu_reading_font_size_change', scheduleSync);

    const unsubscribeInk = useInkNotebookStore.subscribe((next, prev) => {
      if (!user || !isApprovedStudent || isApplyingCloudInkRef.current) return;
      if (next.activeAccountKey === user.id && next.buckets[user.id] !== prev.buckets[user.id]) {
        scheduleSync();
      }
    });

    return () => {
      unsubscribeInk();
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener(ACCOUNT_SYNC_DIRTY_EVENT, scheduleSync);
      window.removeEventListener(QUIZ_STATE_CHANGED_EVENT, scheduleSync);
      window.removeEventListener('lu_reading_theme_change', scheduleSync);
      window.removeEventListener('lu_reading_font_size_change', scheduleSync);
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
    };
  }, [isApprovedStudent, pushExtendedSnapshotForUser, syncNow, user]);

  // Khởi tạo Supabase Auth Listener (nếu đã cấu hình)
  useEffect(() => {
    let isMounted = true;

    if (!supabase || !isSupabaseConfigured || import.meta.env.MODE === 'test') {
      return;
    }

    async function loadProfileFromSupabase(
      userId: string,
      userEmail: string | null,
    ): Promise<UserProfile | null> {
      if (!supabase) return null;
      try {
        const { data: profile, error } = await supabase
          .from('profiles')
          .select('role, status, full_name, avatar_url, created_at, updated_at')
          .eq('id', userId)
          .single();

        if (error) {
          console.warn('[Learning Universe] Lỗi truy vấn profile từ Supabase:', error.message);
          return null;
        }

        if (profile) {
          const role: UserRole = profile.role === 'admin' ? 'admin' : 'student';
          // Kích hoạt tức thì cho tài khoản mới; chỉ giữ 'rejected' nếu bị quản trị viên khóa
          const status: UserStatus =
            role === 'admin' ? 'approved' : profile.status === 'rejected' ? 'rejected' : 'approved';

          return {
            id: userId,
            email: userEmail,
            fullName: profile.full_name,
            avatarUrl: profile.avatar_url,
            role,
            status,
            createdAt:
              typeof profile.created_at === 'string'
                ? profile.created_at
                : new Date().toISOString(),
            updatedAt:
              typeof profile.updated_at === 'string'
                ? profile.updated_at
                : new Date().toISOString(),
          };
        }
      } catch (err) {
        console.warn('[Learning Universe] Ngoại lệ khi lấy profile Supabase:', err);
      }
      return null;
    }

    const syncUserSession = async (sessionUser: {
      id: string;
      email?: string | null;
      user_metadata?: Record<string, unknown>;
      app_metadata?: Record<string, unknown>;
      created_at?: string;
    }) => {
      const profile = await loadProfileFromSupabase(sessionUser.id, sessionUser.email ?? null);
      if (!isMounted) return;

      if (profile) {
        setUser({
          ...profile,
          email: sessionUser.email ?? profile.email,
          fullName:
            profile.fullName ||
            (sessionUser.user_metadata?.full_name as string) ||
            (sessionUser.user_metadata?.name as string) ||
            sessionUser.email?.split('@')[0] ||
            'Học viên',
          avatarUrl: profile.avatarUrl || (sessionUser.user_metadata?.avatar_url as string) || null,
        });
      } else {
        setUser((prev) => {
          const metaRole =
            (sessionUser.app_metadata?.role as string) ||
            (sessionUser.user_metadata?.role as string);
          const metaStatus =
            (sessionUser.app_metadata?.status as string) ||
            (sessionUser.user_metadata?.status as string);
          const isAdminRole = metaRole === 'admin';

          return {
            id: sessionUser.id,
            email: sessionUser.email ?? null,
            fullName:
              (sessionUser.user_metadata?.full_name as string) ||
              (sessionUser.user_metadata?.name as string) ||
              sessionUser.email?.split('@')[0] ||
              prev?.fullName ||
              'Học viên',
            avatarUrl: (sessionUser.user_metadata?.avatar_url as string) || prev?.avatarUrl || null,
            role: isAdminRole ? 'admin' : 'student',
            status: isAdminRole ? 'approved' : metaStatus === 'rejected' ? 'rejected' : 'approved',
            createdAt: sessionUser.created_at ?? new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
        });
      }
    };

    supabase.auth
      .getSession()
      .then(async ({ data: { session } }) => {
        if (!isMounted) return;
        if (session?.user) {
          await syncUserSession(session.user);
        } else {
          // Nếu phiên Supabase thật đã hết hạn hoặc bị thu hồi, xóa bản cache cũ để tránh gọi API không có JWT
          setUser(null);
        }
      })
      .catch((err) => {
        console.warn('[Learning Universe] Lỗi getSession:', err);
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (!isMounted) return;
      if (session?.user) {
        await syncUserSession(session.user);
      } else {
        if (isMounted) setUser(null);
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const openAuthModal = useCallback(() => setIsAuthModalOpen(true), []);
  const closeAuthModal = useCallback(() => setIsAuthModalOpen(false), []);
  const openPendingNotice = useCallback(() => setIsPendingNoticeOpen(true), []);
  const closePendingNotice = useCallback(() => setIsPendingNoticeOpen(false), []);
  const clearGuestMergeNotice = useCallback(() => setLastGuestMergeSummary(null), []);

  const signInWithGoogle = useCallback(async () => {
    if (supabase && isSupabaseConfigured && import.meta.env.MODE !== 'test') {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: typeof window !== 'undefined' ? window.location.origin : undefined,
        },
      });
      if (error) {
        throw error;
      }
    } else {
      // Môi trường kiểm thử hoặc chưa cấu hình Supabase: kích hoạt ngay tài khoản Học viên mẫu
      setUser(DEMO_APPROVED_STUDENT);
      setIsAuthModalOpen(false);
    }
  }, []);

  const signOut = useCallback(async () => {
    if (supabase && isSupabaseConfigured && import.meta.env.MODE !== 'test') {
      try {
        await supabase.auth.signOut();
      } catch (err) {
        console.warn('[Learning Universe] Lỗi khi đăng xuất Supabase:', err);
      }
    }
    setUser(null);
    setLastGuestMergeSummary(null);
    setLastSyncedAt(null);
    setLastSyncError(null);
    setIsAuthModalOpen(false);
    setIsPendingNoticeOpen(false);
  }, []);

  const updateProfileName = useCallback(
    async (fullName: string) => {
      const trimmed = fullName.trim();
      if (!trimmed) {
        return { ok: false, error: 'Họ và tên không được để trống.' };
      }
      if (!user) {
        return { ok: false, error: 'Vui lòng đăng nhập trước khi cập nhật hồ sơ.' };
      }

      const res = await updateOwnProfileFullName(user.id, trimmed);
      if (!res.ok) {
        return res;
      }

      const now = new Date().toISOString();
      setUser((prev) =>
        prev
          ? {
              ...prev,
              fullName: trimmed,
              updatedAt: now,
            }
          : prev,
      );
      useLearningStore.getState().enableLearnerMode(trimmed, user.id);
      return { ok: true };
    },
    [user],
  );

  const setMockUser = useCallback((profile: UserProfile | null) => {
    setUser(profile);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isLoading,
      isAuthenticated: Boolean(user),
      isApprovedStudent,
      isAdmin,
      isPending,
      isRejected,
      isMockMode: !isSupabaseConfigured,
      isAuthModalOpen,
      isPendingNoticeOpen,
      cloudSyncStatus,
      isExtendedSyncReady,
      lastSyncedAt,
      lastSyncError,
      lastGuestMergeSummary,
      openAuthModal,
      closeAuthModal,
      openPendingNotice,
      closePendingNotice,
      signInWithGoogle,
      signOut,
      syncNow,
      updateProfileName,
      clearGuestMergeNotice,
      setMockUser,
    }),
    [
      user,
      isLoading,
      isApprovedStudent,
      isAdmin,
      isPending,
      isRejected,
      isAuthModalOpen,
      isPendingNoticeOpen,
      cloudSyncStatus,
      isExtendedSyncReady,
      lastSyncedAt,
      lastSyncError,
      lastGuestMergeSummary,
      openAuthModal,
      closeAuthModal,
      openPendingNotice,
      closePendingNotice,
      signInWithGoogle,
      signOut,
      syncNow,
      updateProfileName,
      clearGuestMergeNotice,
      setMockUser,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

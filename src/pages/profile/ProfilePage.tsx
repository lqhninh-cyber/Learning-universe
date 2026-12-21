import {
  AlertCircle,
  ArrowRight,
  Award,
  Bookmark,
  BookOpen,
  Check,
  CheckCircle2,
  ClipboardList,
  Cloud,
  CloudAlert,
  CloudOff,
  Download,
  Edit3,
  FileEdit,
  FileText,
  GraduationCap,
  Lock,
  LogIn,
  LogOut,
  PenTool,
  Pin,
  PlayCircle,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import { type FC, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { getLessonById, getSubjects, getSubjectStats } from '@/content-runtime/manifest';
import {
  buildNotesMarkdownExport,
  buildStudyTranscriptMarkdown,
  computeAcademicAchievements,
  downloadMarkdownFile,
} from '@/features/account';
import { useAuth } from '@/features/auth';
import {
  createCourseQuizStore,
  QUIZ_COURSE_CONFIGS,
  type GdhQuizPersistedState,
  type QuizCourseId,
} from '@/features/gdh-quiz';
import { useLearningStore } from '@/features/learning';
import { getAllGlossaryEntries } from '@/features/math-glossary';
import { selectActiveInkBucket, useInkNotebookStore } from '@/features/math-ink';
import {
  computeStudyActivityMetrics,
  selectActiveWorkspaceBucket,
  useWorkspaceStore,
} from '@/features/workspace';
import {
  ACCOUNT_SYNC_MIGRATION_SQL,
  QUIZ_CLOUD_MERGED_EVENT,
} from '@/services/supabase/account-sync';
import { ROUTES } from '@/shared/config/routes';
import { cn } from '@/shared/lib/cn';
import { matchesVietnameseQuery } from '@/shared/lib/vietnamese';
import { Button } from '@/shared/ui';

type ProfileTabId = 'overview' | 'bookmarks' | 'notes' | 'quizzes' | 'perks';

function getInitials(name: string | null | undefined, email: string | null | undefined): string {
  const source = name?.trim() || email?.split('@')[0] || 'HV';
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0]?.[0] ?? ''}${parts[parts.length - 1]?.[0] ?? ''}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

function formatDateTimeVi(iso: string | null | undefined): string {
  if (!iso) return 'Chưa có';
  try {
    return new Intl.DateTimeFormat('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function formatDateVi(iso: string | null | undefined): string {
  if (!iso) return '';
  try {
    return new Intl.DateTimeFormat('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function formatDurationMinSec(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}p ${String(secs).padStart(2, '0')}s`;
}

function loadQuizStatesSnapshot(): Record<QuizCourseId, GdhQuizPersistedState> {
  return {
    gdh: createCourseQuizStore(QUIZ_COURSE_CONFIGS.gdh).loadState(),
    pldc: createCourseQuizStore(QUIZ_COURSE_CONFIGS.pldc).loadState(),
  };
}

const COMPARISON_ROWS = [
  {
    feature: 'Đọc 100% bài giảng, định lý, chứng minh & ví dụ (Quyết định D1)',
    guest: 'Đầy đủ',
    member: 'Đầy đủ',
  },
  {
    feature: 'Lưu tiến độ bài học, bài yêu thích & Sổ ghi chú (kèm xuất Markdown .md)',
    guest: 'Chưa mở khóa',
    member: 'Đồng bộ đám mây + Xuất .md',
  },
  {
    feature: 'Đánh dấu Ngân hàng Đề thi tự luận & Tủ Thuật ngữ (Ghim / Đã thuộc)',
    guest: 'Chưa mở khóa',
    member: 'Đồng bộ xuyên thiết bị',
  },
  {
    feature: 'Vở Bảng viết Math Ink (nét vẽ, hình 3D, đồ thị, bảng biến thiên)',
    guest: 'Chỉ lưu tạm trên máy này',
    member: 'Đồng bộ đám mây & tự gộp',
  },
  {
    feature: 'Trắc nghiệm GDH & PLĐC (Sổ tay câu sai, lịch sử thi thử) & Cài đặt đọc',
    guest: 'Chỉ lưu tạm trên máy này',
    member: 'Tự động theo tài khoản',
  },
  {
    feature: 'Hệ thống 8 Huy hiệu Học thuật, Cấp bậc Học giả & Xuất Học bạ tiến độ',
    guest: 'Chưa mở khóa',
    member: 'Mở khóa tức thì',
  },
] as const;

export const ProfilePage: FC = () => {
  const navigate = useNavigate();
  const {
    user,
    isAuthenticated,
    isAdmin,
    cloudSyncStatus,
    isExtendedSyncReady,
    lastSyncedAt,
    lastSyncError,
    lastGuestMergeSummary,
    openAuthModal,
    signOut,
    syncNow,
    updateProfileName,
    clearGuestMergeNotice,
  } = useAuth();

  const completedLessons = useLearningStore((state) => state.completedLessons);
  const bookmarkedLessons = useLearningStore((state) => state.bookmarkedLessons);
  const lessonNotes = useLearningStore((state) => state.lessonNotes);
  const exerciseStatus = useLearningStore((state) => state.exerciseStatus);
  const examProblemStatus = useLearningStore((state) => state.examProblemStatus);
  const glossaryMastery = useLearningStore((state) => state.glossaryMastery);
  const lastVisitedBySubject = useLearningStore((state) => state.lastVisitedBySubject);
  const toggleLessonBookmark = useLearningStore((state) => state.toggleLessonBookmark);
  const saveLessonNote = useLearningStore((state) => state.saveLessonNote);
  const setGlossaryTermStatus = useLearningStore((state) => state.setGlossaryTermStatus);
  const signOutLearnerMode = useLearningStore((state) => state.signOutLearnerMode);

  const workspaceBucket = useWorkspaceStore(selectActiveWorkspaceBucket);
  const inkBucket = useInkNotebookStore(selectActiveInkBucket);
  const selectNotebook = useInkNotebookStore((state) => state.selectNotebook);

  const [activeTab, setActiveTab] = useState<ProfileTabId>('overview');
  const [quizStates, setQuizStates] = useState<Record<QuizCourseId, GdhQuizPersistedState>>(() =>
    loadQuizStatesSnapshot(),
  );
  const [noteQuery, setNoteQuery] = useState('');
  const [editingNoteLessonId, setEditingNoteLessonId] = useState<string | null>(null);
  const [editingNoteDraft, setEditingNoteDraft] = useState('');

  // Soạn ghi chú mới trực tiếp trong Sổ ghi chú
  const [isComposingNote, setIsComposingNote] = useState(false);
  const [newNoteLessonId, setNewNoteLessonId] = useState('');
  const [newNoteBody, setNewNoteBody] = useState('');

  // Thông báo xuất tệp Markdown / Học bạ & sao chép SQL migration cho Admin
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const [sqlCopied, setSqlCopied] = useState(false);

  // Inline edit họ và tên
  const [isEditingName, setIsEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState('');
  const [nameSaving, setNameSaving] = useState(false);
  const [nameFeedback, setNameFeedback] = useState<{
    readonly tone: 'success' | 'error';
    readonly text: string;
  } | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const refreshQuiz = () => setQuizStates(loadQuizStatesSnapshot());
    window.addEventListener(QUIZ_CLOUD_MERGED_EVENT, refreshQuiz);
    window.addEventListener('lu_quiz_state_changed', refreshQuiz);
    return () => {
      window.removeEventListener(QUIZ_CLOUD_MERGED_EVENT, refreshQuiz);
      window.removeEventListener('lu_quiz_state_changed', refreshQuiz);
    };
  }, []);

  const subjects = useMemo(() => getSubjects(), []);
  const allGlossaryEntries = useMemo(() => getAllGlossaryEntries(), []);
  const glossaryById = useMemo(
    () => new Map(allGlossaryEntries.map((entry) => [entry.id, entry])),
    [allGlossaryEntries],
  );

  const allLessonOptions = useMemo(() => {
    return subjects.flatMap((subject) =>
      subject.chapters.flatMap((ch) =>
        ch.lessons.map((lesson) => ({
          id: lesson.id,
          subjectTitle: subject.title,
          label: `Bài ${ch.number}.${lesson.number}: ${lesson.title}`,
        })),
      ),
    );
  }, [subjects]);

  const subjectSummaries = useMemo(() => {
    return subjects.map((subject) => {
      const stats = getSubjectStats(subject);
      let completedInSubject = 0;
      for (const ch of subject.chapters) {
        for (const lesson of ch.lessons) {
          if (completedLessons[lesson.id]) {
            completedInSubject += 1;
          }
        }
      }
      const percent =
        stats.lessonCount > 0 ? Math.round((completedInSubject / stats.lessonCount) * 100) : 0;
      const lastVisit = lastVisitedBySubject[subject.id];
      const lastLessonLoc = lastVisit ? getLessonById(lastVisit.lessonId) : undefined;
      return {
        subject,
        totalLessons: stats.lessonCount,
        completedCount: completedInSubject,
        percent,
        lastLessonLoc,
      };
    });
  }, [completedLessons, lastVisitedBySubject, subjects]);

  const totalCurriculumLessons = useMemo(
    () => subjectSummaries.reduce((sum, item) => sum + item.totalLessons, 0),
    [subjectSummaries],
  );
  const totalCompletedLessons = Object.keys(completedLessons).length;
  const overallPercent =
    totalCurriculumLessons > 0
      ? Math.round((totalCompletedLessons / totalCurriculumLessons) * 100)
      : 0;

  const exerciseCounts = useMemo(() => {
    let done = 0;
    let review = 0;
    for (const status of Object.values(exerciseStatus)) {
      if (status === 'done') done += 1;
      else if (status === 'review') review += 1;
    }
    return { done, review, totalTracked: done + review };
  }, [exerciseStatus]);

  const examProblemCounts = useMemo(() => {
    let done = 0;
    let review = 0;
    for (const status of Object.values(examProblemStatus)) {
      if (status === 'done') done += 1;
      else if (status === 'review') review += 1;
    }
    return { done, review, totalTracked: done + review };
  }, [examProblemStatus]);

  const glossarySummary = useMemo(() => {
    const pinned: string[] = [];
    const mastered: string[] = [];
    for (const [termId, status] of Object.entries(glossaryMastery)) {
      if (status === 'pinned') pinned.push(termId);
      else if (status === 'mastered') mastered.push(termId);
    }
    return { pinned, mastered };
  }, [glossaryMastery]);

  const bookmarkItems = useMemo(() => {
    return Object.entries(bookmarkedLessons)
      .map(([lessonId, createdAt]) => ({
        lessonId,
        createdAt,
        location: getLessonById(lessonId),
      }))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [bookmarkedLessons]);

  const allNoteItems = useMemo(() => {
    return Object.entries(lessonNotes)
      .filter(([, entry]) => entry.body.trim().length > 0)
      .map(([lessonId, entry]) => ({
        lessonId,
        body: entry.body,
        updatedAt: entry.updatedAt,
        location: getLessonById(lessonId),
      }))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [lessonNotes]);

  const noteItems = useMemo(() => {
    if (!noteQuery.trim()) return allNoteItems;
    return allNoteItems.filter(
      (item) =>
        matchesVietnameseQuery(item.body, noteQuery) ||
        matchesVietnameseQuery(item.location?.lesson.title ?? item.lessonId, noteQuery) ||
        matchesVietnameseQuery(item.location?.subject.title ?? '', noteQuery),
    );
  }, [allNoteItems, noteQuery]);

  const totalQuizPracticed =
    Object.keys(quizStates.gdh.practiceAnswers).length +
    Object.keys(quizStates.pldc.practiceAnswers).length;
  const totalQuizExams =
    quizStates.gdh.mockExamHistory.length + quizStates.pldc.mockExamHistory.length;
  const totalWrongBook =
    quizStates.gdh.wrongQuestionIds.length + quizStates.pldc.wrongQuestionIds.length;

  const gdhBestScore =
    quizStates.gdh.mockExamHistory.length > 0
      ? quizStates.gdh.mockExamHistory.reduce((best, entry) => Math.max(best, entry.scoreOn10), 0)
      : null;
  const pldcBestScore =
    quizStates.pldc.mockExamHistory.length > 0
      ? quizStates.pldc.mockExamHistory.reduce((best, entry) => Math.max(best, entry.scoreOn10), 0)
      : null;
  const bestMockExamScore = Math.max(gdhBestScore ?? 0, pldcBestScore ?? 0);

  const activityMetrics = useMemo(
    () =>
      computeStudyActivityMetrics({
        completedLessons,
        tasks: workspaceBucket.tasks,
        pomodoroLogs: workspaceBucket.pomodoroLogs,
      }),
    [completedLessons, workspaceBucket.pomodoroLogs, workspaceBucket.tasks],
  );

  const achievements = useMemo(
    () =>
      computeAcademicAchievements({
        completedLessonsCount: totalCompletedLessons,
        exercisesDoneCount: exerciseCounts.done,
        examProblemsDoneCount: examProblemCounts.done,
        bestMockExamScore,
        notesCount: allNoteItems.length,
        masteredGlossaryCount: glossarySummary.mastered.length,
        currentStreakDays: activityMetrics.currentStreak,
        pomodoroCount: workspaceBucket.pomodoroLogs.length,
        inkNotebooksCount: inkBucket.notebooks.length,
      }),
    [
      activityMetrics.currentStreak,
      allNoteItems.length,
      bestMockExamScore,
      examProblemCounts.done,
      exerciseCounts.done,
      glossarySummary.mastered.length,
      inkBucket.notebooks.length,
      totalCompletedLessons,
      workspaceBucket.pomodoroLogs.length,
    ],
  );

  const customGuestInkCount = useMemo(
    () => inkBucket.notebooks.filter((nb) => nb.id !== 'nb-default-math').length,
    [inkBucket.notebooks],
  );

  const localGuestPreviewCount =
    workspaceBucket.tasks.length +
    workspaceBucket.milestones.length +
    exerciseCounts.totalTracked +
    totalQuizPracticed +
    totalQuizExams +
    customGuestInkCount;

  const handleStartEditName = () => {
    setNameDraft(user?.fullName ?? '');
    setNameFeedback(null);
    setIsEditingName(true);
  };

  const handleSaveName = async () => {
    setNameSaving(true);
    setNameFeedback(null);
    const res = await updateProfileName(nameDraft);
    setNameSaving(false);
    if (res.ok) {
      setIsEditingName(false);
      setNameFeedback({ tone: 'success', text: 'Đã cập nhật họ và tên hiển thị.' });
    } else {
      setNameFeedback({ tone: 'error', text: res.error ?? 'Không thể cập nhật tên.' });
    }
  };

  const handleSaveNoteEdit = (lessonId: string) => {
    saveLessonNote(lessonId, editingNoteDraft);
    setEditingNoteLessonId(null);
    setEditingNoteDraft('');
  };

  const handleCreateNewNote = () => {
    const targetLessonId = newNoteLessonId || allLessonOptions[0]?.id || '';
    if (!targetLessonId || !newNoteBody.trim()) return;
    saveLessonNote(targetLessonId, newNoteBody.trim());
    setNewNoteBody('');
    setIsComposingNote(false);
  };

  const handleExportNotesMd = () => {
    const displayName = user?.fullName?.trim() || user?.email?.split('@')[0] || 'Học viên';
    const md = buildNotesMarkdownExport({
      learnerName: displayName,
      notes: allNoteItems.map((item) => ({
        subjectTitle: item.location?.subject.title ?? 'Học phần khác',
        chapterLabel: item.location
          ? `Chương ${item.location.chapter.number} · Bài ${item.location.chapter.number}.${item.location.lesson.number}`
          : item.lessonId,
        lessonTitle: item.location?.lesson.title ?? item.lessonId,
        updatedAt: item.updatedAt,
        body: item.body,
      })),
    });
    const stamp = new Date().toISOString().slice(0, 10);
    downloadMarkdownFile(`learning-universe-so-ghi-chu-${stamp}.md`, md);
    setExportNotice(`Đã tải xuống Sổ Ghi chú (${allNoteItems.length} bài) dạng Markdown (.md).`);
  };

  const handleExportTranscriptMd = () => {
    const displayName = user?.fullName?.trim() || user?.email?.split('@')[0] || 'Học viên';
    const md = buildStudyTranscriptMarkdown({
      learnerName: displayName,
      email: user?.email ?? null,
      overallCompleted: totalCompletedLessons,
      overallTotal: totalCurriculumLessons,
      exercisesDone: exerciseCounts.done,
      examProblemsDone: examProblemCounts.done,
      masteredGlossaryCount: glossarySummary.mastered.length,
      pinnedGlossaryCount: glossarySummary.pinned.length,
      gdhBestScore,
      pldcBestScore,
      streakDays: activityMetrics.currentStreak,
      pomodoroCount: workspaceBucket.pomodoroLogs.length,
      subjects: subjectSummaries.map((s) => ({
        title: s.subject.title,
        completedCount: s.completedCount,
        totalLessons: s.totalLessons,
        percent: s.percent,
      })),
      achievements,
    });
    const stamp = new Date().toISOString().slice(0, 10);
    downloadMarkdownFile(`learning-universe-hoc-ba-tien-do-${stamp}.md`, md);
    setExportNotice('Đã tải xuống Học bạ Tiến độ Cá nhân (.md).');
  };

  const handleOpenInkNotebook = (notebookId: string) => {
    selectNotebook(notebookId);
    void navigate(ROUTES.mathInk);
  };

  const handleSignOut = async () => {
    signOutLearnerMode();
    await signOut();
  };

  // ============================================================================
  // CHẾ ĐỘ KHÁCH (CHƯA ĐĂNG NHẬP): GIỚI THIỆU QUYỀN LỢI & DỮ LIỆU SẼ ĐƯỢC GỘP
  // ============================================================================
  if (!isAuthenticated || !user) {
    return (
      <section
        data-testid="profile-guest-view"
        className="mx-auto max-w-4xl space-y-6 py-4 sm:py-6"
      >
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 shadow-xs sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-2xl space-y-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent-os)]/30 bg-[var(--accent-os)]/10 px-3 py-1 text-xs font-semibold text-[var(--accent-os)]">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Không gian Học viên đồng bộ đám mây
              </span>
              <h1 className="font-serif text-2xl font-bold tracking-tight text-[var(--text-main)] sm:text-3xl">
                Hồ sơ Học tập Cá nhân
              </h1>
              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                Bạn vẫn luôn đọc miễn phí 100% bài giảng và định lý theo{' '}
                <strong className="font-semibold text-[var(--text-main)]">Quyết định D1</strong>.
                Đăng nhập bằng tài khoản Google để kích hoạt tức thì đồng bộ đám mây xuyên thiết bị,
                theo dõi Ngân hàng Đề thi, Tủ Thuật ngữ, Vở Bảng viết Math Ink và xuất Sổ ghi chú
                Markdown.
              </p>
            </div>
            <Button
              variant="subject"
              size="md"
              data-testid="profile-guest-login-btn"
              onClick={openAuthModal}
              className="gap-2"
            >
              <LogIn className="h-4 w-4" aria-hidden="true" />
              <span>Đăng nhập với Google</span>
            </Button>
          </div>

          {localGuestPreviewCount > 0 && (
            <div
              data-testid="profile-guest-local-preview"
              className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--accent-os)]/30 bg-[var(--bg-workspace)] px-4 py-3 text-xs"
            >
              <div className="flex items-start gap-2.5">
                <Cloud
                  className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-os)]"
                  aria-hidden="true"
                />
                <div className="space-y-0.5">
                  <p className="font-semibold text-[var(--text-main)]">
                    Phát hiện dữ liệu học trên trình duyệt này sẽ được tự động gộp khi đăng nhập
                  </p>
                  <p className="text-[var(--text-secondary)]">
                    {exerciseCounts.totalTracked} bài tập tự luận · {totalQuizPracticed} câu trắc
                    nghiệm · {totalQuizExams} lượt thi thử · {workspaceBucket.tasks.length} nhiệm vụ
                    · {workspaceBucket.milestones.length} mốc thi
                    {customGuestInkCount > 0 ? ` · ${customGuestInkCount} vở Bảng viết` : ''}.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={openAuthModal}
                className="cursor-pointer font-semibold text-[var(--accent-os)] hover:underline"
              >
                Gộp &amp; đồng bộ ngay →
              </button>
            </div>
          )}
        </div>

        {/* Bảng đối chiếu quyền lợi Chế độ Khách vs Tài khoản Học viên */}
        <div className="overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
          <div className="border-b border-[var(--border-hairline)] px-5 py-4">
            <h2 className="font-serif text-lg font-bold text-[var(--text-main)]">
              So sánh Chế độ Khách &amp; Tài khoản Học viên
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-shell)] text-[11px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                  <th className="px-5 py-3">Tính năng học tập</th>
                  <th className="px-4 py-3">Chế độ Khách</th>
                  <th className="px-4 py-3 text-[var(--accent-os)]">Tài khoản Học viên</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {COMPARISON_ROWS.map((row) => (
                  <tr key={row.feature} className="hover:bg-[var(--bg-workspace)]/60">
                    <td className="px-5 py-3.5 font-medium text-[var(--text-main)]">
                      {row.feature}
                    </td>
                    <td className="px-4 py-3.5 text-[var(--text-muted)]">{row.guest}</td>
                    <td className="px-4 py-3.5 font-semibold text-[var(--accent-os)]">
                      <span className="inline-flex items-center gap-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{row.member}</span>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    );
  }

  // ============================================================================
  // ĐÃ ĐĂNG NHẬP: TRANG HỒ SƠ HỌC VIÊN & TRUNG TÂM ĐỒNG BỘ + ĐẶC QUYỀN
  // ============================================================================
  const displayName = user.fullName?.trim() || user.email?.split('@')[0] || 'Học viên';
  const initials = getInitials(user.fullName, user.email);

  const tabs: ReadonlyArray<{
    readonly id: ProfileTabId;
    readonly label: string;
    readonly count: number;
    readonly Icon: typeof BookOpen;
  }> = [
    { id: 'overview', label: 'Tiến độ học phần', count: subjects.length, Icon: BookOpen },
    { id: 'bookmarks', label: 'Bài đã lưu', count: bookmarkItems.length, Icon: Bookmark },
    { id: 'notes', label: 'Sổ ghi chú', count: allNoteItems.length, Icon: FileEdit },
    { id: 'quizzes', label: 'Trắc nghiệm & Thi thử', count: totalQuizExams, Icon: Trophy },
    {
      id: 'perks',
      label: 'Huy hiệu & Tủ ôn tập',
      count: achievements.unlockedCount,
      Icon: Award,
    },
  ];

  return (
    <section
      data-testid="profile-authenticated-view"
      className="mx-auto max-w-5xl space-y-6 py-4 sm:py-6"
    >
      {/* Dải xác nhận vừa gộp dữ liệu từ chế độ Khách */}
      {lastGuestMergeSummary && lastGuestMergeSummary.totalCount > 0 && (
        <div
          role="status"
          data-testid="guest-merge-banner"
          className="flex items-center justify-between gap-3 rounded-xl border border-emerald-300/70 bg-emerald-50/80 px-4 py-3 text-xs text-emerald-900 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-200"
        >
          <span className="flex items-center gap-2 font-medium">
            <CheckCircle2
              className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400"
              aria-hidden="true"
            />
            <span>
              Đã tự động gộp <strong>{lastGuestMergeSummary.totalCount}</strong> mục từ phiên Khách
              ({lastGuestMergeSummary.tasksCount} nhiệm vụ, {lastGuestMergeSummary.milestonesCount}{' '}
              mốc thi, {lastGuestMergeSummary.pomodoroCount} phiên Pomodoro
              {lastGuestMergeSummary.inkNotebooksCount
                ? `, ${lastGuestMergeSummary.inkNotebooksCount} vở Bảng viết`
                : ''}
              ) vào tài khoản của bạn.
            </span>
          </span>
          <button
            type="button"
            onClick={clearGuestMergeNotice}
            aria-label="Đóng thông báo gộp dữ liệu"
            className="cursor-pointer rounded-md p-1 hover:bg-emerald-200/50 dark:hover:bg-emerald-900/50"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Thông báo xuất Markdown / Học bạ */}
      {exportNotice && (
        <div
          role="status"
          data-testid="profile-export-notice"
          className="flex items-center justify-between gap-3 rounded-xl border border-[var(--accent-os)]/35 bg-[var(--bg-surface)] px-4 py-2.5 text-xs text-[var(--text-main)]"
        >
          <span className="flex items-center gap-2 font-medium">
            <Download className="h-3.5 w-3.5 text-[var(--accent-os)]" aria-hidden="true" />
            <span>{exportNotice}</span>
          </span>
          <button
            type="button"
            onClick={() => setExportNotice(null)}
            aria-label="Đóng thông báo xuất tệp"
            className="cursor-pointer rounded p-1 text-[var(--text-muted)] hover:text-[var(--text-main)]"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* HEADER HỒ SƠ & THẺ TRẠNG THÁI ĐỒNG BỘ ĐÁM MÂY */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Thẻ danh tính, danh hiệu, sửa tên & xuất dữ liệu */}
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-xs lg:col-span-2">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-4">
              {user.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={displayName}
                  referrerPolicy="no-referrer"
                  className="h-14 w-14 shrink-0 rounded-2xl object-cover ring-2 ring-[var(--border-hairline)]"
                />
              ) : (
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent-os)] font-serif text-lg font-bold text-white shadow-xs">
                  {initials}
                </div>
              )}

              <div className="min-w-0 space-y-1">
                {isEditingName ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={nameDraft}
                      onChange={(e) => setNameDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') void handleSaveName();
                        if (e.key === 'Escape') setIsEditingName(false);
                      }}
                      aria-label="Họ và tên hiển thị"
                      data-testid="profile-name-input"
                      placeholder="Nhập họ và tên..."
                      className="h-9 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-workspace)] px-3 text-sm font-medium text-[var(--text-main)] focus:ring-2 focus:ring-[var(--accent-os)] focus:outline-none"
                    />
                    <Button
                      variant="subject"
                      size="sm"
                      disabled={nameSaving}
                      data-testid="profile-name-save-btn"
                      onClick={() => void handleSaveName()}
                      className="gap-1"
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{nameSaving ? 'Đang lưu...' : 'Lưu'}</span>
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => setIsEditingName(false)}>
                      Hủy
                    </Button>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    <h1
                      data-testid="profile-display-name"
                      className="font-serif text-xl font-bold tracking-tight text-[var(--text-main)] sm:text-2xl"
                    >
                      {displayName}
                    </h1>
                    <button
                      type="button"
                      data-testid="profile-edit-name-btn"
                      onClick={handleStartEditName}
                      aria-label="Chỉnh sửa họ và tên"
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-workspace)] px-2 py-1 text-[11px] font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--accent-os)]/50 hover:text-[var(--accent-os)]"
                    >
                      <Edit3 className="h-3 w-3" aria-hidden="true" />
                      <span>Đổi tên</span>
                    </button>
                  </div>
                )}

                {user.email && (
                  <p className="truncate text-xs text-[var(--text-secondary)]">{user.email}</p>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="inline-flex items-center gap-1 rounded-full border border-[var(--accent-os)]/30 bg-[var(--accent-os)]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[var(--accent-os)]">
                    <GraduationCap className="h-3 w-3" aria-hidden="true" />
                    <span>{isAdmin ? 'Quản trị & Biên tập' : 'Học viên chính thức'}</span>
                  </span>
                  <span
                    data-testid="profile-scholar-rank"
                    className="inline-flex items-center gap-1 rounded-full border border-[var(--accent-heritage)]/35 bg-[var(--accent-heritage)]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[var(--accent-heritage)]"
                  >
                    <Award className="h-3 w-3" aria-hidden="true" />
                    <span>
                      {achievements.rank.title} · {achievements.unlockedCount}/
                      {achievements.totalCount}
                    </span>
                  </span>
                  {user.createdAt && (
                    <span className="text-[11px] text-[var(--text-muted)]">
                      Từ {formatDateVi(user.createdAt)}
                    </span>
                  )}
                </div>

                {nameFeedback && (
                  <p
                    role="status"
                    className={cn(
                      'pt-1 text-xs font-medium',
                      nameFeedback.tone === 'error'
                        ? 'text-red-600 dark:text-red-400'
                        : 'text-emerald-700 dark:text-emerald-400',
                    )}
                  >
                    {nameFeedback.text}
                  </p>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 self-start rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-red-300 hover:text-red-600 dark:hover:border-red-800 dark:hover:text-red-400"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Đăng xuất</span>
            </button>
          </div>

          {/* Thanh đặc quyền xuất tài liệu học thuật cá nhân */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-3">
            <span className="text-[11.5px] text-[var(--text-muted)]">
              Đặc quyền xuất dữ liệu ôn thi chuẩn Markdown + LaTeX:
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                data-testid="profile-export-notes-md"
                onClick={handleExportNotesMd}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-workspace)] px-2.5 py-1.5 text-[11.5px] font-semibold text-[var(--text-main)] transition-colors hover:border-[var(--accent-os)]/50 hover:text-[var(--accent-os)] active:scale-[0.98]"
              >
                <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Xuất Sổ ghi chú (.md)</span>
              </button>
              <button
                type="button"
                data-testid="profile-export-transcript-md"
                onClick={handleExportTranscriptMd}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--accent-os)]/35 bg-[var(--accent-os)]/10 px-2.5 py-1.5 text-[11.5px] font-semibold text-[var(--accent-os)] transition-colors hover:bg-[var(--accent-os)] hover:text-white active:scale-[0.98]"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Xuất Học bạ (.md)</span>
              </button>
            </div>
          </div>
        </div>

        {/* Thẻ trạng thái đồng bộ đám mây */}
        <div
          data-testid="profile-sync-card"
          className="flex flex-col justify-between rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-xs"
        >
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-main)]">
                {cloudSyncStatus === 'offline' ? (
                  <CloudOff className="h-4 w-4 text-[var(--text-muted)]" aria-hidden="true" />
                ) : cloudSyncStatus === 'error' ? (
                  <CloudAlert className="h-4 w-4 text-red-500" aria-hidden="true" />
                ) : (
                  <Cloud className="h-4 w-4 text-[var(--accent-os)]" aria-hidden="true" />
                )}
                <span>Đồng bộ Đám mây</span>
              </span>
              <span
                data-testid="profile-sync-badge"
                className={cn(
                  'rounded-full px-2 py-0.5 text-[10.5px] font-semibold',
                  cloudSyncStatus === 'syncing'
                    ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                    : cloudSyncStatus === 'offline'
                      ? 'bg-[var(--bg-shell)] text-[var(--text-muted)]'
                      : cloudSyncStatus === 'error'
                        ? 'bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300'
                        : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
                )}
              >
                {cloudSyncStatus === 'syncing'
                  ? 'Đang đồng bộ'
                  : cloudSyncStatus === 'offline'
                    ? 'Ngoại tuyến'
                    : cloudSyncStatus === 'error'
                      ? 'Cần thử lại'
                      : 'Hoạt động'}
              </span>
            </div>

            <p className="text-[11.5px] leading-relaxed text-[var(--text-secondary)]">
              Tự động đồng bộ: bài học, bài tập, đề thi tự luận, bài lưu, ghi chú, Tủ Thuật ngữ,
              trắc nghiệm GDH/PLĐC, Vở Bảng viết Math Ink &amp; cài đặt.
            </p>

            {!isExtendedSyncReady && (
              <div
                data-testid="profile-schema-upgrade-hint"
                className="space-y-2 rounded-xl border border-amber-300/60 bg-amber-50/70 p-2.5 text-[11px] leading-snug text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/35 dark:text-amber-200"
              >
                <p>
                  Tiến độ bài học, bài lưu &amp; ghi chú đã đồng bộ. Để kích hoạt đồng bộ mở rộng
                  (Trắc nghiệm, Đề thi, Tủ Thuật ngữ, Vở Math Ink), cần chạy SQL migration tạo bảng{' '}
                  <code className="font-mono font-semibold">user_account_sync</code> trên Supabase.
                </p>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
                        void navigator.clipboard.writeText(ACCOUNT_SYNC_MIGRATION_SQL);
                        setSqlCopied(true);
                        window.setTimeout(() => setSqlCopied(false), 2500);
                      }
                    }}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-amber-400/70 bg-white/80 px-2.5 py-1 text-[10.5px] font-semibold text-amber-900 hover:bg-white dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-200"
                  >
                    <span>
                      {sqlCopied ? 'Đã sao chép SQL migration!' : 'Sao chép SQL migration (Admin)'}
                    </span>
                  </button>
                )}
              </div>
            )}

            {lastSyncError && (
              <p className="flex items-center gap-1 text-[11px] text-red-600 dark:text-red-400">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{lastSyncError}</span>
              </p>
            )}
          </div>

          <div className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-3">
            <span className="font-mono text-[10.5px] text-[var(--text-muted)]">
              {lastSyncedAt ? `Lúc ${formatDateTimeVi(lastSyncedAt)}` : 'Sẵn sàng đồng bộ'}
            </span>
            <button
              type="button"
              data-testid="profile-sync-now-btn"
              disabled={cloudSyncStatus === 'syncing'}
              onClick={() => void syncNow()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-workspace)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text-main)] transition-colors hover:border-[var(--accent-os)]/50 hover:text-[var(--accent-os)] disabled:opacity-50"
            >
              <RefreshCw
                className={cn('h-3 w-3', cloudSyncStatus === 'syncing' && 'animate-spin')}
                aria-hidden="true"
              />
              <span>Đồng bộ ngay</span>
            </button>
          </div>
        </div>
      </div>

      {/* 4 THẺ CHỈ SỐ TỔNG QUAN */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Tiến độ bài học</span>
            <BookOpen className="h-4 w-4 text-[var(--accent-os)]" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-[var(--text-main)] tabular-nums">
            {totalCompletedLessons}
            <span className="text-sm font-normal text-[var(--text-muted)]">
              /{totalCurriculumLessons}
            </span>
          </p>
          <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
            Hoàn thành {overallPercent}% toàn chương trình
          </p>
        </div>

        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Bài tập &amp; Đề tự luận</span>
            <ClipboardList className="h-4 w-4 text-[var(--accent-heritage)]" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-[var(--text-main)] tabular-nums">
            {exerciseCounts.done + examProblemCounts.done}
          </p>
          <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
            {exerciseCounts.done} bài tập · {examProblemCounts.done} câu đề thi đã giải
          </p>
        </div>

        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Lưu · Ghi chú · Thuật ngữ</span>
            <Bookmark className="h-4 w-4 text-[var(--accent-os)]" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-[var(--text-main)] tabular-nums">
            {bookmarkItems.length}
            <span className="mx-1 text-sm font-normal text-[var(--text-muted)]">·</span>
            {allNoteItems.length}
            <span className="mx-1 text-sm font-normal text-[var(--text-muted)]">·</span>
            {glossarySummary.mastered.length}
          </p>
          <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
            {glossarySummary.pinned.length} thuật ngữ đang ghim ôn lại
          </p>
        </div>

        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Trắc nghiệm &amp; Vở viết</span>
            <Trophy className="h-4 w-4 text-[var(--accent-heritage)]" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-[var(--text-main)] tabular-nums">
            {totalQuizExams}
            <span className="mx-1 text-sm font-normal text-[var(--text-muted)]">·</span>
            {inkBucket.notebooks.length}
          </p>
          <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
            {totalWrongBook} câu sổ tay sai · {inkBucket.notebooks.length} vở Math Ink
          </p>
        </div>
      </div>

      {/* THANH CHUYỂN TAB */}
      <div
        role="tablist"
        aria-label="Phân mục Hồ sơ học tập"
        className="flex flex-wrap gap-2 border-b border-[var(--border-hairline)] pb-3"
      >
        {tabs.map(({ id, label, count, Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              data-testid={`profile-tab-${id}`}
              onClick={() => setActiveTab(id)}
              className={cn(
                'inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all duration-150 active:scale-[0.98]',
                active
                  ? 'border-[var(--accent-os)] bg-[var(--accent-os)] text-white shadow-xs'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-main)]',
              )}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{label}</span>
              <span
                className={cn(
                  'py-0.2 rounded-full px-1.5 font-mono text-[10px] tabular-nums',
                  active
                    ? 'bg-white/20 text-white'
                    : 'bg-[var(--bg-workspace)] text-[var(--text-muted)]',
                )}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: TIẾN ĐỘ HỌC PHẦN */}
      {activeTab === 'overview' && (
        <div data-testid="profile-panel-overview" className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {subjectSummaries.map(
            ({ subject, totalLessons, completedCount, percent, lastLessonLoc }) => (
              <div
                key={subject.id}
                className="flex flex-col justify-between rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 transition-colors hover:border-[var(--accent-os)]/40"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="font-serif text-base font-bold text-[var(--text-main)]">
                        {subject.title}
                      </h2>
                      <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                        Hoàn thành {completedCount}/{totalLessons} bài học
                      </p>
                    </div>
                    <span className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-workspace)] px-2 py-0.5 font-mono text-xs font-bold text-[var(--accent-os)] tabular-nums">
                      {percent}%
                    </span>
                  </div>

                  <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[var(--bg-workspace)]">
                    <div
                      className="h-full rounded-full bg-[var(--accent-os)] transition-all duration-300"
                      style={{ width: `${Math.min(100, percent)}%` }}
                    />
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-3">
                  {lastLessonLoc ? (
                    <Link
                      to={ROUTES.lesson(
                        lastLessonLoc.subject.slug,
                        lastLessonLoc.chapter.slug,
                        lastLessonLoc.lesson.slug,
                      )}
                      className="inline-flex min-w-0 items-center gap-1.5 text-xs font-semibold text-[var(--accent-os)] hover:underline"
                    >
                      <PlayCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">Học tiếp: {lastLessonLoc.lesson.title}</span>
                    </Link>
                  ) : (
                    <span className="text-xs text-[var(--text-muted)]">Chưa mở bài gần đây</span>
                  )}
                  <Link
                    to={ROUTES.subjectOverview(subject.slug)}
                    className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-main)]"
                  >
                    <span>Mở môn</span>
                    <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            ),
          )}
        </div>
      )}

      {/* TAB 2: BÀI ĐÃ LƯU (BOOKMARKS) */}
      {activeTab === 'bookmarks' && (
        <div data-testid="profile-panel-bookmarks" className="space-y-3">
          {bookmarkItems.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 text-center">
              <Bookmark className="mx-auto h-8 w-8 text-[var(--text-muted)]" aria-hidden="true" />
              <h3 className="mt-3 font-serif text-base font-bold text-[var(--text-main)]">
                Chưa có bài học nào được lưu
              </h3>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Nhấn nút &ldquo;Lưu bài&rdquo; ở đầu mỗi bài giảng để gom các định lý trọng tâm vào
                đây.
              </p>
              <Link
                to={ROUTES.learningSpace}
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-os)] px-4 py-2 text-xs font-semibold text-white hover:opacity-95"
              >
                <span>Khám phá Không gian học tập</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          ) : (
            bookmarkItems.map(({ lessonId, createdAt, location }) => (
              <div
                key={lessonId}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-3.5 transition-colors hover:border-[var(--accent-os)]/40"
              >
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-muted)]">
                    <span>{location?.subject.title ?? 'Học phần'}</span>
                    {location && (
                      <>
                        <span>·</span>
                        <span>
                          Chương {location.chapter.number} · Bài {location.chapter.number}.
                          {location.lesson.number}
                        </span>
                      </>
                    )}
                    <span>·</span>
                    <span>Lưu ngày {formatDateVi(createdAt)}</span>
                  </div>
                  {location ? (
                    <Link
                      to={ROUTES.lesson(
                        location.subject.slug,
                        location.chapter.slug,
                        location.lesson.slug,
                      )}
                      className="block truncate text-sm font-semibold text-[var(--text-main)] hover:text-[var(--accent-os)]"
                    >
                      {location.lesson.title}
                    </Link>
                  ) : (
                    <p className="truncate text-sm font-semibold text-[var(--text-main)]">
                      {lessonId}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {location && (
                    <Link
                      to={ROUTES.lesson(
                        location.subject.slug,
                        location.chapter.slug,
                        location.lesson.slug,
                      )}
                      className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-workspace)] px-3 py-1.5 text-xs font-semibold text-[var(--text-main)] hover:border-[var(--accent-os)]/50 hover:text-[var(--accent-os)]"
                    >
                      Mở bài
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => toggleLessonBookmark(lessonId)}
                    aria-label={`Bỏ lưu ${location?.lesson.title ?? lessonId}`}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-hairline)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-muted)] hover:border-red-300 hover:text-red-600 dark:hover:border-red-800 dark:hover:text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Bỏ lưu</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 3: SỔ GHI CHÚ CÁ NHÂN (CÓ TẠO MỚI + SỬA + XUẤT MARKDOWN) */}
      {activeTab === 'notes' && (
        <div data-testid="profile-panel-notes" className="space-y-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative min-w-[220px] flex-1">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={noteQuery}
                onChange={(e) => setNoteQuery(e.target.value)}
                placeholder="Tìm nhanh trong sổ ghi chú theo nội dung hoặc tên bài học..."
                className="h-10 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] pr-4 pl-10 text-xs text-[var(--text-main)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-os)] focus:ring-2 focus:ring-[var(--accent-os)]/25 focus:outline-none"
              />
            </div>

            <Button
              variant="subject"
              size="sm"
              data-testid="profile-new-note-btn"
              onClick={() => {
                setNewNoteLessonId(allLessonOptions[0]?.id ?? '');
                setIsComposingNote((prev) => !prev);
              }}
              className="h-10 gap-1.5"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Viết ghi chú mới</span>
            </Button>
          </div>

          {isComposingNote && (
            <div
              data-testid="profile-new-note-form"
              className="space-y-3 rounded-2xl border border-[var(--accent-os)]/40 bg-[var(--bg-surface)] p-4 shadow-xs"
            >
              <div className="space-y-1">
                <label
                  htmlFor="profile-new-note-lesson"
                  className="text-xs font-semibold text-[var(--text-main)]"
                >
                  Chọn bài học gắn ghi chú
                </label>
                <select
                  id="profile-new-note-lesson"
                  value={newNoteLessonId}
                  onChange={(e) => setNewNoteLessonId(e.target.value)}
                  className="h-9 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)] px-3 text-xs text-[var(--text-main)] focus:border-[var(--accent-os)] focus:outline-none"
                >
                  {allLessonOptions.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      [{opt.subjectTitle}] {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <textarea
                rows={4}
                data-testid="profile-new-note-textarea"
                value={newNoteBody}
                onChange={(e) => setNewNoteBody(e.target.value)}
                placeholder="Ghi chú ý tưởng chứng minh, phản ví dụ hoặc mẹo giải nhanh (hỗ trợ giữ nguyên cú pháp LaTeX khi xuất .md)..."
                className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)] p-3 text-xs leading-relaxed text-[var(--text-main)] focus:border-[var(--accent-os)] focus:outline-none"
              />

              <div className="flex justify-end gap-2">
                <Button variant="outline" size="sm" onClick={() => setIsComposingNote(false)}>
                  Hủy
                </Button>
                <Button
                  variant="subject"
                  size="sm"
                  data-testid="profile-new-note-submit"
                  disabled={!newNoteBody.trim()}
                  onClick={handleCreateNewNote}
                >
                  Lưu vào Sổ ghi chú
                </Button>
              </div>
            </div>
          )}

          {noteItems.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 text-center">
              <FileEdit className="mx-auto h-8 w-8 text-[var(--text-muted)]" aria-hidden="true" />
              <h3 className="mt-3 font-serif text-base font-bold text-[var(--text-main)]">
                {noteQuery.trim() ? 'Không tìm thấy ghi chú khớp từ khóa' : 'Sổ ghi chú đang trống'}
              </h3>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Nhấn &ldquo;Viết ghi chú mới&rdquo; ở trên để lưu nhanh ý tưởng chứng minh và đồng
                bộ lên đám mây.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {noteItems.map(({ lessonId, body, updatedAt, location }) => {
                const isEditing = editingNoteLessonId === lessonId;
                return (
                  <article
                    key={lessonId}
                    className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-[11px] font-medium text-[var(--text-muted)]">
                          {location?.subject.title ?? 'Bài học'} · Cập nhật{' '}
                          {formatDateTimeVi(updatedAt)}
                        </p>
                        {location ? (
                          <Link
                            to={ROUTES.lesson(
                              location.subject.slug,
                              location.chapter.slug,
                              location.lesson.slug,
                            )}
                            className="mt-0.5 block text-sm font-semibold text-[var(--text-main)] hover:text-[var(--accent-os)]"
                          >
                            {location.lesson.title}
                          </Link>
                        ) : (
                          <p className="mt-0.5 text-sm font-semibold text-[var(--text-main)]">
                            {lessonId}
                          </p>
                        )}
                      </div>
                      {!isEditing && (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingNoteLessonId(lessonId);
                              setEditingNoteDraft(body);
                            }}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-workspace)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--accent-os)]"
                          >
                            <Edit3 className="h-3 w-3" aria-hidden="true" />
                            <span>Sửa</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => saveLessonNote(lessonId, '')}
                            aria-label={`Xóa ghi chú bài ${location?.lesson.title ?? lessonId}`}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-hairline)] px-2.5 py-1 text-xs font-medium text-[var(--text-muted)] hover:border-red-300 hover:text-red-600 dark:hover:border-red-800 dark:hover:text-red-400"
                          >
                            <Trash2 className="h-3 w-3" aria-hidden="true" />
                            <span>Xóa</span>
                          </button>
                        </div>
                      )}
                    </div>

                    {isEditing ? (
                      <div className="mt-3 space-y-2">
                        <textarea
                          rows={4}
                          value={editingNoteDraft}
                          onChange={(e) => setEditingNoteDraft(e.target.value)}
                          className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-workspace)] p-3 text-xs leading-relaxed text-[var(--text-main)] focus:ring-2 focus:ring-[var(--accent-os)] focus:outline-none"
                        />
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setEditingNoteLessonId(null)}
                          >
                            Hủy
                          </Button>
                          <Button
                            variant="subject"
                            size="sm"
                            onClick={() => handleSaveNoteEdit(lessonId)}
                          >
                            Lưu ghi chú
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <p className="mt-2.5 rounded-xl bg-[var(--bg-workspace)] p-3 text-xs leading-relaxed whitespace-pre-wrap text-[var(--text-secondary)]">
                        {body}
                      </p>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: TRẮC NGHIỆM & THI THỬ (GDH + PLĐC) */}
      {activeTab === 'quizzes' && (
        <div data-testid="profile-panel-quizzes" className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {(['gdh', 'pldc'] as const).map((courseId) => {
            const cfg = QUIZ_COURSE_CONFIGS[courseId];
            const state = quizStates[courseId];
            const practicedList = Object.values(state.practiceAnswers);
            const practicedCount = practicedList.length;
            const correctCount = practicedList.filter((a) => a.isCorrect).length;
            const accuracy =
              practicedCount > 0 ? Math.round((correctCount / practicedCount) * 100) : 0;
            const bestScore = state.mockExamHistory.reduce(
              (best, entry) => Math.max(best, entry.scoreOn10),
              0,
            );
            const targetRoute = courseId === 'gdh' ? ROUTES.gdhQuiz : ROUTES.pldcQuiz;

            return (
              <div
                key={courseId}
                className="flex flex-col justify-between rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="font-mono text-[10.5px] font-semibold tracking-wider text-[var(--accent-heritage)] uppercase">
                        {cfg.courseCode}
                      </span>
                      <h2 className="mt-0.5 font-serif text-lg font-bold text-[var(--text-main)]">
                        {cfg.title}
                      </h2>
                    </div>
                    <Link
                      to={targetRoute}
                      className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[var(--accent-os)] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-95"
                    >
                      <span>Vào luyện thi</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)] p-2.5">
                      <p className="text-[10.5px] text-[var(--text-muted)]">Đã luyện</p>
                      <p className="mt-0.5 font-mono text-sm font-bold text-[var(--text-main)] tabular-nums">
                        {practicedCount}/{cfg.bankSummary.totalQuestions}
                      </p>
                      <p className="text-[10px] text-[var(--text-secondary)]">Đúng {accuracy}%</p>
                    </div>
                    <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)] p-2.5">
                      <p className="text-[10.5px] text-[var(--text-muted)]">Sổ tay sai</p>
                      <p className="mt-0.5 font-mono text-sm font-bold text-amber-700 tabular-nums dark:text-amber-300">
                        {state.wrongQuestionIds.length}
                      </p>
                      <p className="text-[10px] text-[var(--text-secondary)]">Câu cần gỡ</p>
                    </div>
                    <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)] p-2.5">
                      <p className="text-[10.5px] text-[var(--text-muted)]">Điểm cao nhất</p>
                      <p className="mt-0.5 font-mono text-sm font-bold text-[var(--accent-os)] tabular-nums">
                        {state.mockExamHistory.length > 0 ? bestScore.toFixed(2) : '—'}
                      </p>
                      <p className="text-[10px] text-[var(--text-secondary)]">
                        {state.mockExamHistory.length} lượt thi
                      </p>
                    </div>
                  </div>

                  {/* Lịch sử thi thử gần nhất */}
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-[var(--text-main)]">
                      Lịch sử thi thử gần đây
                    </p>
                    {state.mockExamHistory.length === 0 ? (
                      <p className="rounded-xl border border-dashed border-[var(--border-hairline)] p-3 text-xs text-[var(--text-muted)]">
                        Chưa có bài nộp thi thử nào. Kết quả thi thử của bạn sẽ được tự động đồng bộ
                        tại đây.
                      </p>
                    ) : (
                      <ul className="space-y-1.5">
                        {state.mockExamHistory.slice(0, 5).map((entry) => (
                          <li
                            key={entry.id}
                            className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)] px-3 py-2 text-xs"
                          >
                            <div className="min-w-0">
                              <span className="font-mono font-bold text-[var(--accent-os)] tabular-nums">
                                {entry.scoreOn10.toFixed(2)} đ
                              </span>
                              <span className="mx-1.5 text-[var(--text-muted)]">·</span>
                              <span className="text-[var(--text-secondary)]">
                                {entry.correctCount}/{entry.totalQuestions} câu đúng
                              </span>
                            </div>
                            <span className="shrink-0 font-mono text-[10.5px] text-[var(--text-muted)] tabular-nums">
                              {formatDurationMinSec(entry.durationSecondsUsed)} ·{' '}
                              {formatDateVi(entry.completedAt)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 5: HUY HIỆU HỌC THUẬT, VỞ BẢNG VIẾT & TỦ THUẬT NGỮ */}
      {activeTab === 'perks' && (
        <div data-testid="profile-panel-perks" className="space-y-6">
          {/* 1. Lưới 8 Huy hiệu Học thuật */}
          <div className="space-y-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-serif text-lg font-bold text-[var(--text-main)]">
                  Huy hiệu Học thuật ({achievements.unlockedCount}/{achievements.totalCount})
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">{achievements.rank.subtitle}</p>
              </div>
              <span className="rounded-full border border-[var(--accent-heritage)]/35 bg-[var(--accent-heritage)]/10 px-3 py-1 text-xs font-semibold text-[var(--accent-heritage)]">
                Cấp {achievements.rank.level}: {achievements.rank.title}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {achievements.badges.map((badge) => (
                <div
                  key={badge.id}
                  data-testid={`achievement-badge-${badge.id}`}
                  data-unlocked={badge.unlocked ? 'true' : 'false'}
                  className={cn(
                    'flex flex-col justify-between rounded-xl border p-3.5 transition-colors',
                    badge.unlocked
                      ? 'border-[var(--accent-os)]/45 bg-[var(--bg-workspace)]'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-shell)]/60 opacity-85',
                  )}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={cn(
                          'flex h-7 w-7 items-center justify-center rounded-lg',
                          badge.unlocked
                            ? 'bg-[var(--accent-os)] text-white'
                            : 'bg-[var(--bg-surface)] text-[var(--text-muted)]',
                        )}
                      >
                        {badge.unlocked ? (
                          <Award className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </span>
                      <span className="font-mono text-[10.5px] font-semibold text-[var(--text-muted)] tabular-nums">
                        {badge.current}/{badge.target}
                      </span>
                    </div>
                    <h3 className="mt-2.5 text-xs font-bold text-[var(--text-main)]">
                      {badge.title}
                    </h3>
                    <p className="mt-1 text-[11px] leading-snug text-[var(--text-secondary)]">
                      {badge.description}
                    </p>
                  </div>

                  <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-surface)]">
                    <div
                      className={cn(
                        'h-full rounded-full transition-all duration-300',
                        badge.unlocked ? 'bg-[var(--accent-os)]' : 'bg-[var(--accent-heritage)]/60',
                      )}
                      style={{ width: `${badge.progressPercent}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 2. Vở Bảng viết Math Ink đồng bộ & Tủ Thuật ngữ cá nhân */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Vở Bảng viết Math Ink đã đồng bộ */}
            <div className="space-y-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <PenTool className="h-4 w-4 text-[var(--accent-os)]" aria-hidden="true" />
                  <h2 className="font-serif text-base font-bold text-[var(--text-main)]">
                    Vở Bảng viết Math Ink ({inkBucket.notebooks.length})
                  </h2>
                </div>
                <Link
                  to={ROUTES.mathInk}
                  className="text-xs font-semibold text-[var(--accent-os)] hover:underline"
                >
                  Mở Studio →
                </Link>
              </div>

              <ul className="space-y-2">
                {inkBucket.notebooks.slice(0, 6).map((nb) => (
                  <li
                    key={nb.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)] px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[var(--text-main)]">
                        {nb.title}
                      </p>
                      <p className="text-[10.5px] text-[var(--text-muted)]">
                        {nb.pages.length} trang · Cập nhật {formatDateVi(nb.updatedAt)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleOpenInkNotebook(nb.id)}
                      className="shrink-0 cursor-pointer rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text-main)] hover:border-[var(--accent-os)]/50 hover:text-[var(--accent-os)]"
                    >
                      Mở vở
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Tủ Thuật ngữ cá nhân & Ngân hàng Đề thi */}
            <div className="space-y-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Pin className="h-4 w-4 text-[var(--accent-heritage)]" aria-hidden="true" />
                  <h2 className="font-serif text-base font-bold text-[var(--text-main)]">
                    Tủ Thuật ngữ cá nhân
                  </h2>
                </div>
                <Link
                  to={ROUTES.glossary}
                  className="text-xs font-semibold text-[var(--accent-os)] hover:underline"
                >
                  Kho Thuật ngữ →
                </Link>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)] p-3">
                  <p className="text-[11px] text-[var(--text-muted)]">Đang ghim ôn lại</p>
                  <p className="mt-0.5 font-mono text-lg font-bold text-amber-700 tabular-nums dark:text-amber-300">
                    {glossarySummary.pinned.length}
                  </p>
                </div>
                <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)] p-3">
                  <p className="text-[11px] text-[var(--text-muted)]">Đã thuộc</p>
                  <p className="mt-0.5 font-mono text-lg font-bold text-emerald-700 tabular-nums dark:text-emerald-400">
                    {glossarySummary.mastered.length}
                  </p>
                </div>
              </div>

              {glossarySummary.pinned.length === 0 ? (
                <p className="rounded-xl border border-dashed border-[var(--border-hairline)] p-3 text-xs text-[var(--text-muted)]">
                  Chưa ghim thuật ngữ nào. Vào Kho Thuật ngữ và nhấn biểu tượng ghim để tạo danh
                  sách ôn định nghĩa trước kỳ thi.
                </p>
              ) : (
                <ul className="space-y-1.5">
                  {glossarySummary.pinned.slice(0, 6).map((termId) => {
                    const entry = glossaryById.get(termId);
                    return (
                      <li
                        key={termId}
                        className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-workspace)] px-3 py-2 text-xs"
                      >
                        <Link
                          to={`${ROUTES.glossary}?q=${encodeURIComponent(entry?.nameVi ?? termId)}`}
                          className="truncate font-semibold text-[var(--text-main)] hover:text-[var(--accent-os)]"
                        >
                          {entry?.nameVi ?? termId}
                        </Link>
                        <button
                          type="button"
                          onClick={() => setGlossaryTermStatus(termId, 'mastered')}
                          className="shrink-0 cursor-pointer rounded-md border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-[10.5px] font-semibold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
                        >
                          Đã thuộc
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default ProfilePage;

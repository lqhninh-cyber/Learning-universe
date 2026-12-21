import type { AcademicAchievementsReport } from './achievements';

export interface ExportableLessonNote {
  readonly subjectTitle: string;
  readonly chapterLabel: string;
  readonly lessonTitle: string;
  readonly updatedAt: string;
  readonly body: string;
}

export interface ExportableSubjectProgress {
  readonly title: string;
  readonly completedCount: number;
  readonly totalLessons: number;
  readonly percent: number;
}

function formatDateIsoShort(iso: string): string {
  try {
    return new Intl.DateTimeFormat('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

export function buildNotesMarkdownExport(input: {
  readonly learnerName: string;
  readonly exportedAtIso?: string;
  readonly notes: readonly ExportableLessonNote[];
}): string {
  const exportedDate = formatDateIsoShort(input.exportedAtIso ?? new Date().toISOString());
  const lines: string[] = [
    `# Sổ Ghi chú Học thuật — ${input.learnerName}`,
    '',
    `- **Nền tảng:** Learning Universe (Sư phạm Toán học)`,
    `- **Ngày xuất:** ${exportedDate}`,
    `- **Tổng số ghi chú:** ${input.notes.length}`,
    '',
    '---',
    '',
  ];

  if (input.notes.length === 0) {
    lines.push('_Chưa có ghi chú bài giảng nào được lưu._', '');
    return lines.join('\n');
  }

  const bySubject = new Map<string, ExportableLessonNote[]>();
  for (const note of input.notes) {
    const existing = bySubject.get(note.subjectTitle) ?? [];
    existing.push(note);
    bySubject.set(note.subjectTitle, existing);
  }

  for (const [subjectTitle, subjectNotes] of bySubject.entries()) {
    lines.push(`## ${subjectTitle}`, '');
    for (const note of subjectNotes) {
      lines.push(`### ${note.lessonTitle}`);
      lines.push(
        `> ${note.chapterLabel} · Cập nhật: ${formatDateIsoShort(note.updatedAt)}`,
        '',
        note.body.trim(),
        '',
      );
    }
  }

  return lines.join('\n');
}

export function buildStudyTranscriptMarkdown(input: {
  readonly learnerName: string;
  readonly email: string | null;
  readonly exportedAtIso?: string;
  readonly overallCompleted: number;
  readonly overallTotal: number;
  readonly exercisesDone: number;
  readonly examProblemsDone: number;
  readonly masteredGlossaryCount: number;
  readonly pinnedGlossaryCount: number;
  readonly gdhBestScore: number | null;
  readonly pldcBestScore: number | null;
  readonly streakDays: number;
  readonly pomodoroCount: number;
  readonly subjects: readonly ExportableSubjectProgress[];
  readonly achievements: AcademicAchievementsReport;
}): string {
  const exportedDate = formatDateIsoShort(input.exportedAtIso ?? new Date().toISOString());
  const overallPercent =
    input.overallTotal > 0 ? Math.round((input.overallCompleted / input.overallTotal) * 100) : 0;

  const lines: string[] = [
    `# Học bạ Tiến độ Học tập — ${input.learnerName}`,
    '',
    `- **Tài khoản:** ${input.email ?? 'Học viên Learning Universe'}`,
    `- **Danh hiệu hiện tại:** ${input.achievements.rank.title} (${input.achievements.unlockedCount}/${input.achievements.totalCount} huy hiệu)`,
    `- **Ngày xuất báo cáo:** ${exportedDate}`,
    '',
    '## 1. Tổng quan Chuyên cần & Thực hành',
    '',
    `- **Bài giảng hoàn thành:** ${input.overallCompleted}/${input.overallTotal} (${overallPercent}%)`,
    `- **Bài tập tự luận đã giải:** ${input.exercisesDone}`,
    `- **Câu đề thi tự luận đã tự giải:** ${input.examProblemsDone}`,
    `- **Thuật ngữ đã thuộc / đang ghim:** ${input.masteredGlossaryCount} đã thuộc · ${input.pinnedGlossaryCount} cần ôn`,
    `- **Điểm thi thử cao nhất:** Giáo dục học ${input.gdhBestScore !== null ? `${input.gdhBestScore.toFixed(2)}/10` : 'Chưa thi'} · Pháp luật đại cương ${input.pldcBestScore !== null ? `${input.pldcBestScore.toFixed(2)}/10` : 'Chưa thi'}`,
    `- **Chuỗi chuyên cần & Pomodoro:** ${input.streakDays} ngày · ${input.pomodoroCount} phiên tập trung`,
    '',
    '## 2. Tiến độ theo Học phần',
    '',
    '| Học phần | Hoàn thành | Tỉ lệ |',
    '| --- | ---: | ---: |',
    ...input.subjects.map(
      (s) => `| ${s.title} | ${s.completedCount}/${s.totalLessons} | ${s.percent}% |`,
    ),
    '',
    '## 3. Huy hiệu Học thuật đã đạt',
    '',
  ];

  const unlocked = input.achievements.badges.filter((b) => b.unlocked);
  if (unlocked.length === 0) {
    lines.push('_Chưa mở khóa huy hiệu nào — tiếp tục hoàn thành bài học đầu tiên nhé!_', '');
  } else {
    for (const badge of unlocked) {
      lines.push(`- **${badge.title}** — ${badge.description}`);
    }
    lines.push('');
  }

  return lines.join('\n');
}

export function downloadMarkdownFile(filename: string, content: string): void {
  if (typeof document === 'undefined' || typeof URL === 'undefined') return;
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

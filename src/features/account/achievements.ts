export interface AcademicBadge {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly category: 'lesson' | 'practice' | 'exam' | 'notes' | 'glossary' | 'habit' | 'studio';
  readonly current: number;
  readonly target: number;
  readonly unlocked: boolean;
  readonly progressPercent: number;
}

export interface ScholarRankInfo {
  readonly title: string;
  readonly subtitle: string;
  readonly level: 1 | 2 | 3 | 4;
}

export interface AchievementsComputationInput {
  readonly completedLessonsCount: number;
  readonly exercisesDoneCount: number;
  readonly examProblemsDoneCount: number;
  readonly bestMockExamScore: number;
  readonly notesCount: number;
  readonly masteredGlossaryCount: number;
  readonly currentStreakDays: number;
  readonly pomodoroCount: number;
  readonly inkNotebooksCount: number;
}

export interface AcademicAchievementsReport {
  readonly badges: readonly AcademicBadge[];
  readonly unlockedCount: number;
  readonly totalCount: number;
  readonly rank: ScholarRankInfo;
}

function makeBadge(
  id: string,
  title: string,
  description: string,
  category: AcademicBadge['category'],
  current: number,
  target: number,
): AcademicBadge {
  const safeCurrent = Math.max(0, Math.floor(current));
  const unlocked = safeCurrent >= target;
  const progressPercent = Math.min(100, Math.round((safeCurrent / target) * 100));
  return {
    id,
    title,
    description,
    category,
    current: Math.min(safeCurrent, target),
    target,
    unlocked,
    progressPercent,
  };
}

export function computeAcademicAchievements(
  input: AchievementsComputationInput,
): AcademicAchievementsReport {
  const examMilestoneCurrent =
    input.bestMockExamScore >= 8 ? 3 : Math.min(3, input.examProblemsDoneCount);
  const habitCurrent = Math.max(input.currentStreakDays, input.pomodoroCount);

  const badges: readonly AcademicBadge[] = [
    makeBadge(
      'first-step',
      'Khởi bước Học thuật',
      'Hoàn thành bài học đầu tiên trong chương trình Sư phạm Toán.',
      'lesson',
      input.completedLessonsCount,
      1,
    ),
    makeBadge(
      'scholar-ten',
      'Đà tiến Học phần',
      'Hoàn thành ít nhất 10 bài giảng lý thuyết và định lý.',
      'lesson',
      input.completedLessonsCount,
      10,
    ),
    makeBadge(
      'exercise-solver',
      'Nhà giải toán Bền bỉ',
      'Đánh dấu đã tự giải xong ít nhất 5 bài tập tự luận.',
      'practice',
      input.exercisesDoneCount,
      5,
    ),
    makeBadge(
      'exam-conqueror',
      'Chinh phục Đề thi',
      'Tự giải 3 câu đề thi tự luận hoặc đạt từ 8.0 điểm thi thử GDH/PLĐC.',
      'exam',
      examMilestoneCurrent,
      3,
    ),
    makeBadge(
      'note-keeper',
      'Người ghi chép Tận tâm',
      'Lưu ít nhất 3 ghi chú học thuật cá nhân theo bài giảng.',
      'notes',
      input.notesCount,
      3,
    ),
    makeBadge(
      'glossary-master',
      'Tinh thông Thuật ngữ',
      'Đánh dấu đã thuộc ít nhất 5 thuật ngữ trong Kho Thuật ngữ.',
      'glossary',
      input.masteredGlossaryCount,
      5,
    ),
    makeBadge(
      'habit-keeper',
      'Nhịp học Chuyên cần',
      'Đạt chuỗi học 7 ngày liên tiếp hoặc hoàn thành 7 phiên Pomodoro.',
      'habit',
      habitCurrent,
      7,
    ),
    makeBadge(
      'ink-creator',
      'Kiến trúc sư Bảng viết',
      'Sở hữu ít nhất 2 vở ghi chép Toán học đồng bộ trên Bảng viết.',
      'studio',
      input.inkNotebooksCount,
      2,
    ),
  ];

  const unlockedCount = badges.filter((b) => b.unlocked).length;

  let rank: ScholarRankInfo;
  if (unlockedCount >= 6) {
    rank = {
      level: 4,
      title: 'Học giả Toán học',
      subtitle: 'Kỷ luật tự học xuất sắc và làm chủ toàn diện hệ sinh thái học tập.',
    };
  } else if (unlockedCount >= 4) {
    rank = {
      level: 3,
      title: 'Nghiên cứu sinh Sư phạm',
      subtitle: 'Duy trì tiến độ bền vững cả lý thuyết, bài tập lẫn luyện đề.',
    };
  } else if (unlockedCount >= 2) {
    rank = {
      level: 2,
      title: 'Học viên Chuyên cần',
      subtitle: 'Đã hình thành thói quen đồng bộ tiến độ và ôn tập chủ động.',
    };
  } else {
    rank = {
      level: 1,
      title: 'Tân Học viên',
      subtitle: 'Bắt đầu hành trình xây dựng hồ sơ học thuật cá nhân hóa.',
    };
  }

  return {
    badges,
    unlockedCount,
    totalCount: badges.length,
    rank,
  };
}

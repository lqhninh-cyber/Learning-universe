import { ArrowRight, BookOpen, ClipboardCheck, Clock } from 'lucide-react';
import { type FC } from 'react';
import { Link } from 'react-router';
import type { QuizOnlyCourse } from './quizOnlyCourses';

export const QuizOnlyCourseCards: FC<{ readonly courses: readonly QuizOnlyCourse[] }> = ({
  courses,
}) => {
  if (courses.length === 0) return null;

  return (
    <section
      data-testid="quiz-only-courses"
      aria-label="Học phần ôn tập trắc nghiệm"
      className="mt-8 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-mono text-[11px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
          Học phần ngân hàng trắc nghiệm
        </h3>
        <span className="font-mono text-[11px] text-[var(--text-muted)]">
          Luyện tập &amp; Thi thử trực tiếp
        </span>
      </div>

      <div className="grid grid-cols-1 gap-7 md:grid-cols-2">
        {courses.map((course) => (
          <article
            key={course.id}
            data-testid={`quiz-only-course-${course.id}`}
            className="group relative flex h-full flex-col justify-between overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 hover:border-[#4A3D6E] hover:bg-[var(--bg-workspace)] hover:shadow-[var(--shadow-bento-hover)] dark:hover:border-[#A796DB]"
          >
            {/* Dải sáng mảnh chạy dọc mép trên thẻ khi hover — đồng bộ Editorial Atlas */}
            <div
              aria-hidden="true"
              style={{
                background: 'linear-gradient(90deg, transparent 0%, #4A3D6E 50%, transparent 100%)',
              }}
              className="pointer-events-none absolute top-0 right-0 left-0 z-20 h-[2px] opacity-0 transition-opacity duration-200 group-hover:opacity-100"
            />

            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-3.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-workspace)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#4A3D6E] dark:text-[#A796DB]">
                    <span
                      className="h-2 w-2 rounded-full bg-[#4A3D6E] dark:bg-[#A796DB]"
                      aria-hidden="true"
                    />
                    <span>{course.shortCode}</span>
                  </span>
                  <span className="rounded-md border border-[#D8D0E8] bg-[#F6F4FB] px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-[#4A3D6E] dark:border-[#342B4A] dark:bg-[#1B1726] dark:text-[#A796DB]">
                    {course.categoryLabel}
                  </span>
                  <span className="font-mono text-[11px] font-semibold text-[var(--text-muted)]">
                    {course.courseCode}
                  </span>
                </div>

                <span className="rounded-md border border-[#D8D0E8] bg-[#F6F4FB] px-2 py-0.5 font-mono text-[10px] font-bold text-[#4A3D6E] tabular-nums dark:border-[#342B4A] dark:bg-[#1B1726] dark:text-[#A796DB]">
                  {course.questionCount} câu · {course.partCount} chương
                </span>
              </div>

              <div className="space-y-2">
                <h4 className="font-serif text-2xl font-semibold tracking-tight text-[var(--text-main)]">
                  <Link
                    to={course.quizPath}
                    className="transition-colors hover:text-[#4A3D6E] dark:hover:text-[#A796DB]"
                  >
                    {course.title}
                  </Link>
                </h4>
                <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                  {course.description}
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-hairline)] pt-4">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs text-[var(--text-secondary)] tabular-nums">
                <span className="inline-flex items-center gap-1.5">
                  <BookOpen className="h-3.5 w-3.5 text-[#4A3D6E] dark:text-[#A796DB]" />
                  <span>{course.questionCount} câu trắc nghiệm</span>
                </span>
                <span aria-hidden="true">·</span>
                <span>{course.partCount} chương</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-[#4A3D6E] dark:text-[#A796DB]" />
                  <span>
                    Thi thử {course.mockExamQuestionCount} câu / {course.mockExamMinutes} phút
                  </span>
                </span>
              </div>

              <div className="ml-auto flex flex-wrap items-center gap-2">
                <Link
                  to={`${course.quizPath}?mode=exam`}
                  aria-label={`${course.mockExamLabel} ${course.title}`}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#D8D0E8] bg-[#F6F4FB] px-3 py-2 text-xs font-semibold text-[#4A3D6E] transition-all duration-150 hover:border-[#4A3D6E] active:scale-[0.98] dark:border-[#342B4A] dark:bg-[#1B1726] dark:text-[#A796DB] dark:hover:border-[#A796DB]"
                >
                  <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{course.mockExamLabel}</span>
                </Link>
                <Link
                  to={course.quizPath}
                  aria-label={`Luyện trắc nghiệm ${course.title}`}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#4A3D6E] px-4 py-2 text-xs font-semibold text-white shadow-2xs transition-all duration-200 hover:bg-[#3A2F57] active:scale-[0.98] dark:bg-[#A796DB] dark:text-[#121716] dark:hover:bg-[#BAADE5]"
                >
                  <span>Luyện trắc nghiệm</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
};

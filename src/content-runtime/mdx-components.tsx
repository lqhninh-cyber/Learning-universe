import type { MDXComponents } from 'mdx/types';
import { type ComponentPropsWithoutRef, isValidElement, lazy, Suspense } from 'react';
import {
  LazyBarycentricViz,
  LazyDesarguesProjectiveViz,
  LazyEuclideanDotCrossViz,
  LazySymmetricGroupCycleViz,
} from '@/components/viz/lazy';
import type { DiagramRendererProps } from '@/components/diagrams/DiagramRenderer';
import { AcademicPopover } from '@/shared/components/AcademicPopover';
import { Sidenote } from '@/shared/components/Sidenote';
import { Skeleton } from '@/shared/ui';
import { Note, Remark, Warning } from './components/CalloutBlock';
import { Cite } from './components/Cite';
import { Counterexample, Example } from './components/ExampleBlock';
import { Exercise, Hint, Solution } from './components/ExerciseBlock';
import { Figure } from './components/Figure';
import { KeyTakeaways } from './components/KeyTakeaways';
import type { Chapter0KnowledgeMapProps } from './components/Chapter0KnowledgeMap';
import type { Chapter1KnowledgeMapProps } from './components/Chapter1KnowledgeMap';
import type { Chapter3KnowledgeMapProps } from './components/Chapter3KnowledgeMap';
import type { Chapter5KnowledgeMapProps } from './components/Chapter5KnowledgeMap';
import type { Chapter6KnowledgeMapProps } from './components/Chapter6KnowledgeMap';
import type { Chapter7KnowledgeMapProps } from './components/Chapter7KnowledgeMap';
import { CayleyTable } from './components/CayleyTable';
import { Proof } from './components/Proof';
import { Ref } from './components/Ref';
import {
  Corollary,
  Definition,
  Lemma,
  Property,
  Proposition,
  Theorem,
} from './components/TheoryBlock';
import { EditorialChapterOpener } from '@/components/lesson/EditorialChapterOpener';
import { GlossaryTerm } from '@/components/common/GlossaryTerm';
import { MicroAffine3DCanvas } from '@/components/math/MicroAffine3DCanvas';
import {
  LazyAffineFrame,
  LazyAffineLine,
  LazyAffineMapDemo,
  LazyAffinePlane,
  LazyBarycenter,
  LazyDraggablePoint,
  LazyParallelogram,
  LazyRiemannDarbouxSumDemo,
  LazySequenceEpsilonDemo,
  LazySupremumEpsilonDemo,
  LazyTaylorPolynomialDemo,
  LazyUniformContinuityDemo,
  LazyVectorArrow,
  LazyWeierstrassMTestDemo,
} from './figure-kit/LazyFigureKit';

const DiagramRendererInner = lazy(() =>
  import('@/components/diagrams/DiagramRenderer').then((m) => ({ default: m.DiagramRenderer })),
);
const Chapter0KnowledgeMapInner = lazy(() =>
  import('./components/Chapter0KnowledgeMap').then((m) => ({ default: m.Chapter0KnowledgeMap })),
);
const Chapter1KnowledgeMapInner = lazy(() =>
  import('./components/Chapter1KnowledgeMap').then((m) => ({ default: m.Chapter1KnowledgeMap })),
);
const Chapter3KnowledgeMapInner = lazy(() =>
  import('./components/Chapter3KnowledgeMap').then((m) => ({ default: m.Chapter3KnowledgeMap })),
);
const Chapter5KnowledgeMapInner = lazy(() =>
  import('./components/Chapter5KnowledgeMap').then((m) => ({ default: m.Chapter5KnowledgeMap })),
);
const Chapter6KnowledgeMapInner = lazy(() =>
  import('./components/Chapter6KnowledgeMap').then((m) => ({ default: m.Chapter6KnowledgeMap })),
);
const Chapter7KnowledgeMapInner = lazy(() =>
  import('./components/Chapter7KnowledgeMap').then((m) => ({ default: m.Chapter7KnowledgeMap })),
);

function MdxVisualFallback({
  minHeightClass,
  label,
}: {
  readonly minHeightClass: string;
  readonly label: string;
}) {
  return (
    <div
      role="status"
      aria-label={label}
      className={`my-6 flex w-full flex-col justify-center gap-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 ${minHeightClass}`}
    >
      <Skeleton className="h-5 w-48" />
      <Skeleton className="h-36 w-full rounded-xl" />
      <span className="text-xs font-medium text-[var(--text-secondary)]">{label}…</span>
    </div>
  );
}

function LazyDiagramRenderer(props: DiagramRendererProps) {
  return (
    <Suspense
      fallback={<MdxVisualFallback minHeightClass="min-h-[260px]" label="Đang tải sơ đồ đại số" />}
    >
      <DiagramRendererInner {...props} />
    </Suspense>
  );
}

function LazyChapter0KnowledgeMap(props: Chapter0KnowledgeMapProps) {
  return (
    <Suspense
      fallback={
        <MdxVisualFallback minHeightClass="min-h-[340px]" label="Đang tải bản đồ tri thức" />
      }
    >
      <Chapter0KnowledgeMapInner {...props} />
    </Suspense>
  );
}

function LazyChapter1KnowledgeMap(props: Chapter1KnowledgeMapProps) {
  return (
    <Suspense
      fallback={
        <MdxVisualFallback minHeightClass="min-h-[340px]" label="Đang tải bản đồ tri thức" />
      }
    >
      <Chapter1KnowledgeMapInner {...props} />
    </Suspense>
  );
}

function LazyChapter3KnowledgeMap(props: Chapter3KnowledgeMapProps) {
  return (
    <Suspense
      fallback={
        <MdxVisualFallback minHeightClass="min-h-[340px]" label="Đang tải bản đồ tri thức" />
      }
    >
      <Chapter3KnowledgeMapInner {...props} />
    </Suspense>
  );
}

function LazyChapter5KnowledgeMap(props: Chapter5KnowledgeMapProps) {
  return (
    <Suspense
      fallback={
        <MdxVisualFallback minHeightClass="min-h-[340px]" label="Đang tải bản đồ tri thức" />
      }
    >
      <Chapter5KnowledgeMapInner {...props} />
    </Suspense>
  );
}

function LazyChapter6KnowledgeMap(props: Chapter6KnowledgeMapProps) {
  return (
    <Suspense
      fallback={
        <MdxVisualFallback minHeightClass="min-h-[340px]" label="Đang tải bản đồ tri thức" />
      }
    >
      <Chapter6KnowledgeMapInner {...props} />
    </Suspense>
  );
}

function LazyChapter7KnowledgeMap(props: Chapter7KnowledgeMapProps) {
  return (
    <Suspense
      fallback={
        <MdxVisualFallback minHeightClass="min-h-[340px]" label="Đang tải bản đồ tri thức" />
      }
    >
      <Chapter7KnowledgeMapInner {...props} />
    </Suspense>
  );
}

/**
 * Bảng ánh xạ thẻ MDX và 18 Academic Components dùng chung cho mọi bài học.
 */
export const mdxComponents: MDXComponents = {
  EditorialChapterOpener,
  // 1. Khối lý thuyết (Bộ đếm `theory`: Chương.Bài.Số)
  Definition,
  Theorem,
  Lemma,
  Proposition,
  Corollary,
  Property,

  // 2. Khối chứng minh thu gọn
  Proof,

  // 3. Khối ví dụ & phản ví dụ (Bộ đếm `example` độc lập: Chương.Bài.Số)
  Example,
  Counterexample,

  // 4. Khối nhận xét, ghi chú, cảnh báo (Không đánh số)
  Remark,
  Note,
  Warning,

  // 5. Khối bài tập, gợi ý, lời giải (Bộ đếm `exercise` độc lập: Chương.Bài.Số)
  Exercise,
  Hint,
  Solution,

  // 6. Trích dẫn, tham chiếu chéo, hình biểu diễn & tóm tắt cuối bài
  Cite,
  Ref,
  Figure,
  Sidenote,
  AcademicPopover,
  AcademicTerm: AcademicPopover,
  GlossaryTerm,
  KeyTakeaways,
  Chapter0KnowledgeMap: LazyChapter0KnowledgeMap,
  Chapter1KnowledgeMap: LazyChapter1KnowledgeMap,
  Chapter3KnowledgeMap: LazyChapter3KnowledgeMap,
  Chapter5KnowledgeMap: LazyChapter5KnowledgeMap,
  Chapter6KnowledgeMap: LazyChapter6KnowledgeMap,
  Chapter7KnowledgeMap: LazyChapter7KnowledgeMap,
  CayleyTable,
  DiagramRenderer: LazyDiagramRenderer,

  // 7. Figure Kit 2D tương tác cho Hình học Affine (nạp lười qua React.lazy)
  AffinePlane: LazyAffinePlane,
  DraggablePoint: LazyDraggablePoint,
  VectorArrow: LazyVectorArrow,
  AffineLine: LazyAffineLine,
  AffineFrame: LazyAffineFrame,
  Parallelogram: LazyParallelogram,
  Barycenter: LazyBarycenter,
  AffineMapDemo: LazyAffineMapDemo,
  SupremumEpsilonDemo: LazySupremumEpsilonDemo,
  SequenceEpsilonDemo: LazySequenceEpsilonDemo,
  UniformContinuityDemo: LazyUniformContinuityDemo,
  TaylorPolynomialDemo: LazyTaylorPolynomialDemo,
  RiemannDarbouxSumDemo: LazyRiemannDarbouxSumDemo,
  WeierstrassMTestDemo: LazyWeierstrassMTestDemo,
  MicroAffine3DCanvas,
  BarycentricViz: LazyBarycentricViz,
  EuclideanDotCrossViz: LazyEuclideanDotCrossViz,
  DesarguesProjectiveViz: LazyDesarguesProjectiveViz,
  SymmetricGroupCycleViz: LazySymmetricGroupCycleViz,

  // 8. Tinh chỉnh các thẻ HTML chuẩn trong bài học (chuẩn hóa bảng công thức và bảng học thuật)
  a: (props: ComponentPropsWithoutRef<'a'>) => (
    <a
      className="font-medium text-[var(--indigo-link)] underline decoration-1 underline-offset-4 transition-opacity hover:opacity-80"
      {...props}
    />
  ),
  table: (props: ComponentPropsWithoutRef<'table'>) => (
    <div className="my-6 overflow-hidden overflow-x-auto rounded-xl border border-[var(--border-subtle)] bg-white/80 p-0 shadow-xs dark:border-[#1D3629] dark:bg-[#0B1712]">
      <table
        className="w-full border-collapse text-left text-sm text-stone-800 dark:text-[#E8F1EC]"
        {...props}
      />
    </div>
  ),
  thead: (props: ComponentPropsWithoutRef<'thead'>) => (
    <thead
      className="border-b border-[var(--border-subtle)] bg-[#1B3D2F]/[0.06] font-serif text-[13px] font-bold text-stone-900 dark:border-[#1F3D2E] dark:bg-[#12241C] dark:text-[#C5A262]"
      {...props}
    />
  ),
  tbody: (props: ComponentPropsWithoutRef<'tbody'>) => (
    <tbody className="divide-y divide-stone-200/60 dark:divide-[#152B20]" {...props} />
  ),
  tr: (props: ComponentPropsWithoutRef<'tr'>) => (
    <tr
      className="border-b border-stone-200/60 transition-colors hover:bg-stone-50/50 dark:border-b dark:border-[#152B20] dark:text-[#E8F1EC] hover:dark:bg-[#102219]"
      {...props}
    />
  ),
  th: (props: ComponentPropsWithoutRef<'th'>) => (
    <th
      className="border-b border-[var(--border-subtle)] px-4 py-3 text-left font-serif text-[13px] font-bold tracking-wide text-stone-900 dark:border-[#1F3D2E] dark:bg-[#12241C] dark:text-[#C5A262] [&_.katex]:normal-case"
      {...props}
    />
  ),
  td: (props: ComponentPropsWithoutRef<'td'>) => (
    <td
      className="border-b border-stone-200/60 px-4 py-3 text-left text-[14.5px] leading-relaxed text-stone-800 transition-colors dark:border-b dark:border-[#152B20] dark:text-[#E8F1EC] [&_.katex]:text-stone-900 dark:[&_.katex]:text-[#F5F2EB] [&:first-child]:font-semibold dark:[&:first-child]:text-[#739B88]"
      {...props}
    />
  ),
  blockquote: (props: ComponentPropsWithoutRef<'blockquote'>) => (
    <blockquote
      className="my-6 rounded-r-lg border-l-4 border-amber-800/70 bg-[#faf8f2]/70 py-2 pr-4 pl-4 font-serif text-[15.5px] leading-relaxed text-stone-800 italic dark:border-[var(--accent-heritage)] dark:bg-[var(--bg-surface)] dark:text-[var(--text-main)]"
      {...props}
    />
  ),
  hr: (props: ComponentPropsWithoutRef<'hr'>) => (
    <hr className="my-8 border-[var(--border-hairline)]" {...props} />
  ),
  span: (props: ComponentPropsWithoutRef<'span'> & { 'data-katex-html'?: string }) => {
    const { 'data-katex-html': katexHtml, children, ...rest } = props;
    if (typeof katexHtml === 'string') {
      return <span {...rest} dangerouslySetInnerHTML={{ __html: katexHtml }} />;
    }
    return <span {...rest}>{children}</span>;
  },
  pre: (props: ComponentPropsWithoutRef<'pre'>) => {
    const child = props.children;
    if (isValidElement<{ className?: string; children?: unknown }>(child)) {
      const childProps = child.props;
      if (
        typeof childProps.className === 'string' &&
        childProps.className.includes('language-mermaid')
      ) {
        const code =
          typeof childProps.children === 'string'
            ? childProps.children
            : String(childProps.children ?? '');
        const trimmed = code.trim();
        return <LazyDiagramRenderer chart={trimmed} />;
      }
    }
    return (
      <pre
        className="my-6 overflow-x-auto rounded-xl border border-stone-800 bg-[#1c1917] p-4 text-[14px] text-stone-100"
        {...props}
      />
    );
  },
};

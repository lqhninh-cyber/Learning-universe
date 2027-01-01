export type ReviewModuleId = 'G1' | 'G2' | 'G3' | 'R1' | 'R2' | 'R3';

export type ReviewCluster = 'group' | 'ring';

export type ReviewExerciseVerdict = 'verify-true' | 'disprove-false' | 'construct';

export interface ReviewConvention {
  readonly id: string;
  readonly label: string;
  readonly detail: string;
}

export interface ReviewModuleMeta {
  readonly id: ReviewModuleId;
  readonly cluster: ReviewCluster;
  readonly code: string;
  readonly title: string;
  readonly shortTitle: string;
  readonly chapterRefs: readonly string[];
  readonly examScope: string;
}

export interface ReviewGuideMeta {
  readonly courseId: string;
  readonly subjectSlug: string;
  readonly courseCode: string;
  readonly title: string;
  readonly subtitle: string;
  readonly version: string;
  readonly scopeNote: string;
  readonly conventions: readonly ReviewConvention[];
  readonly modules: readonly ReviewModuleMeta[];
}

export interface ReviewLessonTarget {
  readonly chapterSlug: string;
  readonly lessonSlug?: string;
  readonly anchorId?: string;
}

export interface ReviewWorkedExample {
  readonly title: string;
  readonly problem: string;
  readonly solution: string;
}

export interface ReviewConcept extends ReviewLessonTarget {
  readonly id: string;
  readonly moduleId: ReviewModuleId;
  readonly title: string;
  readonly badge: string;
  readonly definition: string;
  readonly keyPoints: readonly string[];
  readonly examples: readonly string[];
  readonly counterExamples: readonly string[];
  readonly workedExample?: ReviewWorkedExample;
  readonly sourceRef: string;
}

export interface ReviewProofStep {
  readonly stepNumber: number;
  readonly label: string;
  readonly prompt: string;
  readonly detail: string;
}

export interface ReviewProof extends ReviewLessonTarget {
  readonly id: string;
  readonly moduleId: ReviewModuleId;
  readonly title: string;
  readonly theoremRef: string;
  readonly statement: string;
  readonly steps: readonly ReviewProofStep[];
  readonly fullProof: string;
  readonly keyWarning: string;
  readonly applicationExample?: ReviewWorkedExample;
}

export interface ReviewExercise {
  readonly id: string;
  readonly moduleId: ReviewModuleId;
  readonly verdict: ReviewExerciseVerdict;
  readonly verdictLabel: string;
  readonly title: string;
  readonly sourceRef: string;
  readonly prompt: string;
  readonly checklist: readonly string[];
  readonly hint: string;
  readonly solution: string;
  readonly trapNote: string;
  readonly extraExample?: ReviewWorkedExample;
}

export interface ReviewComparisonRow {
  readonly id: string;
  readonly aspect: string;
  readonly groupSide: string;
  readonly ringSide: string;
  readonly examDiff: string;
}

export interface ReviewTrap {
  readonly id: string;
  readonly moduleId: ReviewModuleId;
  readonly title: string;
  readonly misconception: string;
  readonly correction: string;
  readonly relatedExerciseIds: readonly string[];
}

export interface CourseReviewGuideData {
  readonly meta: ReviewGuideMeta;
  readonly concepts: readonly ReviewConcept[];
  readonly proofs: readonly ReviewProof[];
  readonly exercises: readonly ReviewExercise[];
  readonly comparisonRows: readonly ReviewComparisonRow[];
  readonly traps: readonly ReviewTrap[];
}

export const REVIEW_STORAGE_VERSION = 1 as const;

export interface ReviewProgressState {
  readonly version: typeof REVIEW_STORAGE_VERSION;
  readonly masteredProofIds: readonly string[];
  readonly completedExerciseIds: readonly string[];
  readonly flaggedExerciseIds: readonly string[];
  readonly checkedChecklistByExercise: Readonly<Record<string, readonly number[]>>;
}

export type ReviewWorkspaceTab = 'concepts' | 'proofs' | 'exercises' | 'comparison';

export { Note, Remark, Warning, type CalloutBlockProps } from './components/CalloutBlock';
export { Cite, type CiteProps } from './components/Cite';
export { Counterexample, Example, type ExampleBlockProps } from './components/ExampleBlock';
export {
  Exercise,
  type ExerciseProps,
  Hint,
  type HintProps,
  Solution,
  type SolutionProps,
} from './components/ExerciseBlock';
export { Figure, type FigureProps } from './components/Figure';
export { KeyTakeaways, type KeyTakeawaysProps } from './components/KeyTakeaways';
export type { Chapter0KnowledgeMapProps } from './components/Chapter0KnowledgeMap';
export type { Chapter1KnowledgeMapProps } from './components/Chapter1KnowledgeMap';
export type { Chapter3KnowledgeMapProps } from './components/Chapter3KnowledgeMap';
export type { Chapter5KnowledgeMapProps } from './components/Chapter5KnowledgeMap';
export type { Chapter6KnowledgeMapProps } from './components/Chapter6KnowledgeMap';
export type { Chapter7KnowledgeMapProps } from './components/Chapter7KnowledgeMap';
export { CayleyTable, type CayleyTableProps } from './components/CayleyTable';
export type { DiagramRendererProps } from '@/components/diagrams/DiagramRenderer';
export { Proof, type ProofProps } from './components/Proof';
export {
  clampProofStep,
  countProofSteps,
  decorateProofSteps,
  getProofStepState,
  stepProofSpotlight,
  type DecoratedProofStepsResult,
  type DecorateProofStepsOptions,
  type ProofStepState,
} from './components/proof-spotlight';
export { Ref, type RefProps } from './components/Ref';
export {
  Sidenote,
  SidenoteProvider,
  type SidenoteProps,
  type SidenoteType,
  useSidenoteContext,
} from '@/shared/components/Sidenote';
export {
  Corollary,
  Definition,
  Lemma,
  Property,
  Proposition,
  Theorem,
  type TheoryBlockProps,
  type TheoryKind,
} from './components/TheoryBlock';
export { MathRenderer, type MathRendererProps } from './components/MathRenderer';
export { useLessonContext, type LessonContextValue } from './lesson-context';
export { LessonProvider, type LessonProviderProps } from './LessonContext';
export { LessonMdxView, type LessonMdxViewProps } from './LessonMdxView';
export { loadLessonModule, type CompiledLessonModule } from './loader';
export {
  type AdjacentLessons,
  getAdjacentLessons,
  getBibliographyEntry,
  getContentDiagnostics,
  getLessonById,
  getLessonBySlug,
  getManifest,
  getSubjectBySlug,
  getSubjectLessons,
  getSubjects,
  getSubjectStats,
  type LessonLocation,
  resolveLessonShortcut,
  type SubjectStats,
} from './manifest';
export { mdxComponents } from './mdx-components';

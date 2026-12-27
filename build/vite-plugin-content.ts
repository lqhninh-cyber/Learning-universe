import path from 'node:path';
import type { Logger, Plugin } from 'vite';
import {
  formatIssues,
  hasErrors,
  scanContent,
  type ContentIssue,
  type ScanResult,
} from './content-scanner.ts';
import { extractContentSearchIndex } from './content-block-extractor.ts';
import { validateContent } from './content-validator.ts';
import type { NumberedBlockName } from '../schemas/blocks.ts';
import type { ContentDiagnostics, ContentManifest } from '../schemas/manifest.ts';
import type { IndexedBlockKind, VirtualSearchIndex } from '../schemas/search.ts';

export const VIRTUAL_MANIFEST_ID = 'virtual:content-manifest';
const RESOLVED_MANIFEST_ID = `\0${VIRTUAL_MANIFEST_ID}`;
export const VIRTUAL_SEARCH_INDEX_ID = 'virtual:search-index';
const RESOLVED_SEARCH_INDEX_ID = `\0${VIRTUAL_SEARCH_INDEX_ID}`;

export interface ContentPluginOptions {
  /** Thư mục nội dung, tương đối so với gốc dự án. Mặc định: `content`. */
  readonly contentDir?: string;
}

/**
 * Sinh mã của module ảo `virtual:content-manifest`.
 *
 * - `manifest`: cây môn → chương → bài (chỉ metadata, rất nhẹ).
 * - `lessonModules`: bộ nạp lazy cho từng bài. Chỉ các bài có trong manifest được
 *   `import()`, nên bài `draft/review/approved` không bao giờ lọt vào bản production.
 * - `contentDiagnostics`: kết quả kiểm định kỹ thuật cho `/dev/preview` (rỗng ở bản production).
 */
export function generateManifestModule(
  manifest: ContentManifest,
  diagnostics: ContentDiagnostics = { issues: [], lessons: [] },
): string {
  const loaders = manifest.subjects
    .flatMap((subject) => subject.chapters)
    .flatMap((chapter) => chapter.lessons)
    .map(
      (lesson) => `  ${JSON.stringify(lesson.id)}: () => import(${JSON.stringify(lesson.file)})`,
    );

  return [
    `export const manifest = ${JSON.stringify(manifest)};`,
    `export const lessonModules = {\n${loaders.join(',\n')}\n};`,
    `export const contentDiagnostics = ${JSON.stringify(diagnostics)};`,
    '',
  ].join('\n');
}

/**
 * Sinh mã của module ảo `virtual:search-index` dưới dạng bảng tuple nén gọn
 * (loại bỏ lặp tên khóa JSON, `id` thừa và chuỗi `lessonId` lặp lại) rồi giải nén
 * tại runtime về đúng cấu trúc `VirtualSearchIndex`.
 */
export function generateSearchIndexModule(index: VirtualSearchIndex): string {
  const filterKinds: readonly IndexedBlockKind[] = ['def', 'thm', 'ex'];
  const blockKinds: readonly NumberedBlockName[] = [
    'Definition',
    'Theorem',
    'Lemma',
    'Proposition',
    'Corollary',
    'Example',
    'Counterexample',
    'Exercise',
  ];
  const blockLabels: readonly string[] = [
    'Định nghĩa',
    'Định lý',
    'Bổ đề',
    'Mệnh đề',
    'Hệ quả',
    'Ví dụ',
    'Phản ví dụ',
    'Bài tập',
  ];

  const lessonList = Object.values(index.lessons);
  const lessonIndexById = new Map<string, number>();
  const compactLessons = lessonList.map((lesson, idx) => {
    lessonIndexById.set(lesson.lessonId, idx);
    return [
      lesson.lessonId,
      lesson.subjectSlug,
      lesson.subjectTitle,
      lesson.chapterSlug,
      lesson.chapterTitle,
      lesson.lessonSlug,
      lesson.lessonTitle,
    ] as const;
  });

  const compactBlocks: Array<readonly unknown[]> = [];
  for (const block of index.blocks) {
    const lessonIdx = lessonIndexById.get(block.lessonId);
    if (lessonIdx === undefined) {
      continue;
    }
    const fkIdx = filterKinds.indexOf(block.filterKind);
    const bkIdx = blockKinds.indexOf(block.blockKind);
    const safeBkIdx = bkIdx >= 0 ? bkIdx : 0;
    const label = blockLabels[safeBkIdx] ?? '';
    const prefix = `${label} `;
    // Nén tiền tố lặp lại ("Định nghĩa ", "Định lý ", "Bài tập "...) bằng dấu "~" ở đầu chuỗi
    const compactTitle =
      label.length > 0 && block.title.startsWith(prefix)
        ? `~${block.title.slice(prefix.length)}`
        : block.title;

    const row: unknown[] = [
      lessonIdx,
      block.anchorId,
      fkIdx >= 0 ? fkIdx : 0,
      safeBkIdx,
      compactTitle,
      block.excerpt,
    ];
    if (block.keywordsText) {
      row.push(block.keywordsText);
    }
    compactBlocks.push(row);
  }

  return [
    `const L=${JSON.stringify(compactLessons)};`,
    `const K=${JSON.stringify(filterKinds)};`,
    `const BK=${JSON.stringify(blockKinds)};`,
    `const LB=${JSON.stringify(blockLabels)};`,
    `const B=${JSON.stringify(compactBlocks)};`,
    `const lessons=Object.create(null);`,
    `for(let i=0;i<L.length;i++){const r=L[i];lessons[r[0]]={lessonId:r[0],subjectSlug:r[1],subjectTitle:r[2],chapterSlug:r[3],chapterTitle:r[4],lessonSlug:r[5],lessonTitle:r[6]};}`,
    `const blocks=B.map((r)=>{const lid=L[r[0]][0];const t=r[4][0]==="~"?LB[r[3]]+" "+r[4].slice(1):r[4];const e={id:lid+"#"+r[1],anchorId:r[1],filterKind:K[r[2]],blockKind:BK[r[3]],title:t,lessonId:lid,excerpt:r[5]};if(r[6])e.keywordsText=r[6];return e;});`,
    `export const searchIndex={lessons,blocks};`,
    '',
  ].join('\n');
}

function report(logger: Logger, issues: readonly ContentIssue[]): void {
  const errors = issues.filter((issue) => issue.severity === 'error');
  const warnings = issues.filter((issue) => issue.severity === 'warning');
  if (errors.length > 0) {
    logger.error(`\n[content] Nội dung có lỗi:\n${formatIssues(errors)}\n`);
  }
  if (warnings.length > 0) {
    logger.warn(`\n[content] Cảnh báo nội dung:\n${formatIssues(warnings)}\n`);
  }
}

export function contentPlugin(options: ContentPluginOptions = {}): Plugin {
  let projectRoot = process.cwd();
  let contentDir = path.resolve(projectRoot, options.contentDir ?? 'content');
  let production = false;
  let logger: Logger | null = null;

  const scan = (): ScanResult => {
    const includeDrafts =
      process.env.VERCEL_ENV === 'preview' || process.env.VITE_INCLUDE_DRAFTS === 'true';
    return scanContent({
      projectRoot,
      contentDir,
      publishedOnly: production && !includeDrafts,
    });
  };

  return {
    name: 'learning-universe:content',

    configResolved(config) {
      projectRoot = config.root;
      contentDir = path.resolve(projectRoot, options.contentDir ?? 'content');
      production = config.isProduction;
      logger = config.logger;
    },

    resolveId(id) {
      if (id === VIRTUAL_MANIFEST_ID) {
        return RESOLVED_MANIFEST_ID;
      }
      if (id === VIRTUAL_SEARCH_INDEX_ID) {
        return RESOLVED_SEARCH_INDEX_ID;
      }
      return null;
    },

    load(id) {
      if (id !== RESOLVED_MANIFEST_ID && id !== RESOLVED_SEARCH_INDEX_ID) {
        return null;
      }

      let result = scan();
      if (production && hasErrors(result.issues)) {
        this.error(`Nội dung không hợp lệ, dừng build:\n${formatIssues(result.issues)}`);
      }

      const totalLessonsInManifest = result.manifest.subjects.reduce(
        (sum, subject) =>
          sum + subject.chapters.reduce((cSum, chapter) => cSum + chapter.lessons.length, 0),
        0,
      );
      if (production && totalLessonsInManifest === 0) {
        if (logger && id === RESOLVED_MANIFEST_ID) {
          logger.warn(
            '\n[content] Chưa có bài học nào ở trạng thái "published"; giữ các bài học mẫu (draft) trong gói build thử nghiệm.\n',
          );
        }
        result = scanContent({
          projectRoot,
          contentDir,
          publishedOnly: false,
        });
      }

      if (id === RESOLVED_SEARCH_INDEX_ID) {
        const searchIndex = extractContentSearchIndex({
          projectRoot,
          manifest: result.manifest,
        });
        return generateSearchIndexModule(searchIndex);
      }

      if (logger) {
        report(logger, result.issues);
      }

      const includeDrafts =
        process.env.VERCEL_ENV === 'preview' || process.env.VITE_INCLUDE_DRAFTS === 'true';
      const diagnostics: ContentDiagnostics =
        !production || includeDrafts
          ? (() => {
              const validated = validateContent({ projectRoot, contentDir });
              return { issues: validated.issues, lessons: validated.lessons };
            })()
          : { issues: [], lessons: [] };

      return generateManifestModule(result.manifest, diagnostics);
    },

    configureServer(server) {
      server.watcher.add(contentDir);

      const normalizedContentDir = contentDir.split(path.sep).join('/');
      const refresh = (file: string): void => {
        const normalized = file.split(path.sep).join('/');
        if (
          !normalized.startsWith(normalizedContentDir) ||
          !/\.(mdx|ya?ml|json)$/i.test(normalized)
        ) {
          return;
        }
        for (const moduleId of [RESOLVED_MANIFEST_ID, RESOLVED_SEARCH_INDEX_ID]) {
          const mod = server.moduleGraph.getModuleById(moduleId);
          if (mod) {
            server.moduleGraph.invalidateModule(mod);
          }
        }
        server.ws.send({ type: 'full-reload' });
      };

      server.watcher.on('add', refresh);
      server.watcher.on('change', refresh);
      server.watcher.on('unlink', refresh);
    },
  };
}

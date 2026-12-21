import type { GdhQuizBank } from './types';

export interface QuizBankLoader {
  readonly load: () => Promise<GdhQuizBank>;
  readonly getCached: () => GdhQuizBank | null;
}

type BankImporter = () => Promise<{ readonly default: unknown }>;

/**
 * Tạo bộ nạp ngân hàng câu hỏi có bộ nhớ đệm từ một hàm `import()` động.
 * Mỗi học phần truyền `import()` riêng của tệp JSON để Vite tách chunk độc lập.
 */
export function createQuizBankLoader(importer: BankImporter): QuizBankLoader {
  let cachedBank: GdhQuizBank | null = null;
  let pendingPromise: Promise<GdhQuizBank> | null = null;

  return {
    load: async () => {
      if (cachedBank) {
        return cachedBank;
      }
      if (!pendingPromise) {
        pendingPromise = importer()
          .then((mod) => {
            const bank = (mod.default ?? mod) as unknown as GdhQuizBank;
            cachedBank = bank;
            return bank;
          })
          .catch((err: unknown) => {
            pendingPromise = null;
            throw err;
          });
      }
      return pendingPromise;
    },
    getCached: () => cachedBank,
  };
}

export const gdhQuizBankLoader: QuizBankLoader = createQuizBankLoader(
  () => import('@/data/gdh-quiz-bank.json'),
);

export const pldcQuizBankLoader: QuizBankLoader = createQuizBankLoader(
  () => import('@/data/pldc-quiz-bank.json'),
);

/**
 * Nạp bất đồng bộ ngân hàng câu hỏi trắc nghiệm Giáo dục học (EDUC2802)
 * qua dynamic `import()` để tách chunk riêng, không làm phình `main.js`.
 */
export function loadGdhQuizBank(): Promise<GdhQuizBank> {
  return gdhQuizBankLoader.load();
}

export function getCachedGdhQuizBank(): GdhQuizBank | null {
  return gdhQuizBankLoader.getCached();
}

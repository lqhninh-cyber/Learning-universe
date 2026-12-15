import type { GdhQuizBank } from './types';

let cachedBank: GdhQuizBank | null = null;
let pendingPromise: Promise<GdhQuizBank> | null = null;

/**
 * Nạp bất đồng bộ ngân hàng 300 câu trắc nghiệm Giáo dục học (EDUC2802)
 * qua dynamic `import()` để tách chunk riêng, không làm phình `main.js`.
 */
export async function loadGdhQuizBank(): Promise<GdhQuizBank> {
  if (cachedBank) {
    return cachedBank;
  }
  if (!pendingPromise) {
    pendingPromise = import('@/data/gdh-quiz-bank.json')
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
}

export function getCachedGdhQuizBank(): GdhQuizBank | null {
  return cachedBank;
}

import { parseStudyGuideText } from '@/features/gdh-quiz/studyGuideParser';

export function splitReviewParagraphs(text: string): readonly string[] {
  if (!text) return [];
  return text.split(/\r?\n\r?\n/);
}

/**
 * Thu thập danh sách khóa từ khóa `{{...}}` khớp 100% với khóa sinh bởi `ReviewMathText`.
 */
export function collectReviewClozeKeys(text: string, keyPrefix: string): readonly string[] {
  const paragraphs = splitReviewParagraphs(text);
  const keys: string[] = [];

  paragraphs.forEach((paragraph, pIdx) => {
    const tokens = parseStudyGuideText(paragraph);
    let keywordIdx = 0;
    for (const token of tokens) {
      if (token.type === 'keyword') {
        keys.push(`${keyPrefix}:p${pIdx}:k${keywordIdx}`);
        keywordIdx += 1;
      }
    }
  });

  return keys;
}

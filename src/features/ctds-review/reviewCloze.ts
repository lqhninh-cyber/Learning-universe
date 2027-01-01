import { parseStudyGuideText } from '@/features/gdh-quiz/studyGuideParser';

/**
 * Thu thập danh sách khóa từ khóa `{{...}}` theo đúng thứ tự xuất hiện trong chuỗi `text`,
 * khớp 100% với bộ đếm tuần tự `${keyPrefix}:k${idx}` của `ReviewMathText`.
 */
export function collectReviewClozeKeys(text: string, keyPrefix: string): readonly string[] {
  if (!text || !text.includes('{{')) return [];
  const tokens = parseStudyGuideText(text);
  const keys: string[] = [];
  let keywordIdx = 0;

  for (const token of tokens) {
    if (token.type === 'keyword') {
      keys.push(`${keyPrefix}:k${keywordIdx}`);
      keywordIdx += 1;
    }
  }

  return keys;
}

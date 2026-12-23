import { z } from 'zod';

const rawEnvSchema = z.object({
  VITE_SUPABASE_URL: z
    .string()
    .trim()
    .optional()
    .transform((val) => (val === '' ? undefined : val))
    .pipe(z.url('VITE_SUPABASE_URL phải là một URL hợp lệ').optional()),
  VITE_SUPABASE_ANON_KEY: z
    .string()
    .trim()
    .optional()
    .transform((val) => (val === '' ? undefined : val))
    .pipe(z.string().min(20, 'VITE_SUPABASE_ANON_KEY không hợp lệ').optional()),
  VITE_SUPABASE_PUBLISHABLE_KEY: z
    .string()
    .trim()
    .optional()
    .transform((val) => (val === '' ? undefined : val))
    .pipe(z.string().min(20, 'VITE_SUPABASE_PUBLISHABLE_KEY không hợp lệ').optional()),
  VITE_SITE_URL: z
    .string()
    .trim()
    .optional()
    .transform((val) => (val === '' ? undefined : val))
    .pipe(z.url('VITE_SITE_URL phải là một URL hợp lệ').optional()),
});

export interface AppEnv {
  readonly supabaseUrl: string | undefined;
  readonly supabaseAnonKey: string | undefined;
  readonly siteUrl: string;
  readonly isSupabaseConfigured: boolean;
}

function isForbiddenSecretKey(key: string): boolean {
  if (/^sb_secret_/i.test(key)) {
    return true;
  }
  const parts = key.split('.');
  if (parts.length === 3 && parts[1]) {
    try {
      const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const jsonText = atob(base64);
      if (/"role"\s*:\s*"service_role"/.test(jsonText)) {
        return true;
      }
    } catch {
      // Không phải payload base64 chuẩn, bỏ qua
    }
  }
  return false;
}

export function parseEnv(input: Record<string, string | undefined>): AppEnv {
  const parsed = rawEnvSchema.safeParse(input);

  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(`Cấu hình biến môi trường không hợp lệ: ${details}`);
  }

  const supabaseUrl = parsed.data.VITE_SUPABASE_URL;
  const supabaseAnonKey =
    parsed.data.VITE_SUPABASE_ANON_KEY ?? parsed.data.VITE_SUPABASE_PUBLISHABLE_KEY;

  if (supabaseAnonKey && isForbiddenSecretKey(supabaseAnonKey)) {
    throw new Error(
      'BẢO MẬT: Tuyệt đối không được truyền service_role hoặc secret key vào biến môi trường frontend!',
    );
  }

  const siteUrl = parsed.data.VITE_SITE_URL ?? 'http://localhost:5173';
  const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

  return {
    supabaseUrl,
    supabaseAnonKey,
    siteUrl,
    isSupabaseConfigured,
  };
}

function resolveRuntimeEnv(input: Record<string, string | undefined>): AppEnv {
  try {
    return parseEnv(input);
  } catch (err) {
    // Tuyệt đối không bỏ qua lỗi rò rỉ khóa bí mật (service_role / sb_secret_)
    if (err instanceof Error && err.message.includes('BẢO MẬT')) {
      throw err;
    }
    if (import.meta.env.MODE !== 'test') {
      console.error(
        '[Learning Universe] Biến môi trường không hợp lệ; chuyển sang chế độ khách chỉ đọc:',
        err,
      );
    }
    return {
      supabaseUrl: undefined,
      supabaseAnonKey: undefined,
      siteUrl: 'http://localhost:5173',
      isSupabaseConfigured: false,
    };
  }
}

export const env: AppEnv = resolveRuntimeEnv({
  VITE_SUPABASE_URL: import.meta.env.VITE_SUPABASE_URL,
  VITE_SUPABASE_ANON_KEY: import.meta.env.VITE_SUPABASE_ANON_KEY,
  VITE_SUPABASE_PUBLISHABLE_KEY: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
  VITE_SITE_URL: import.meta.env.VITE_SITE_URL,
});

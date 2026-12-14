import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// Nhận địa chỉ & khoá CÔNG KHAI của Supabase dưới nhiều tên biến khác nhau
// (VITE_..., hoặc tên do tích hợp Supabase trên Vercel tự tạo).
// Chỉ khoá anon/publishable được đưa vào app — KHÔNG BAO GIỜ đưa service_role/secret key.
export default defineConfig(({ mode }) => {
  const env = { ...process.env, ...loadEnv(mode, process.cwd(), '') };
  const pick = (...keys) => keys.map(k => env[k]).find(Boolean) || '';
  return {
    plugins: [react()],
    define: {
      'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(pick('VITE_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_URL', 'SUPABASE_URL')),
      'import.meta.env.VITE_SUPABASE_ANON_KEY': JSON.stringify(pick('VITE_SUPABASE_ANON_KEY', 'VITE_SUPABASE_PUBLISHABLE_KEY', 'NEXT_PUBLIC_SUPABASE_ANON_KEY', 'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', 'SUPABASE_ANON_KEY', 'SUPABASE_PUBLISHABLE_KEY'))
    },
    build: { target: 'es2020', chunkSizeWarningLimit: 1000 }
  };
});

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@solar/ui': path.resolve(__dirname, '../../packages/ui/src'),
      '@solar/design-tokens': path.resolve(__dirname, '../../packages/design-tokens/src'),
      '@solar/firebase-types': path.resolve(__dirname, '../../packages/firebase-types/src')
    }
  },
  server: {
    port: 5173,
    open: true,
    proxy: {
      '/api': {
        target: 'http://localhost:9000',
        changeOrigin: true
      }
    }
  },
  build: {
    outDir: 'dist',
    sourcemap: true,
    rollupOptions: {
      output: {
        // Función (no objeto) para forzar `scheduler` dentro de `vendor`:
        // con la forma objeto, Rollup asignaba `scheduler` al chunk `charts`
        // (recharts usa react-dom vía Portal) y se creaba el ciclo
        // vendor → charts → ui → vendor, que dejaba React sin inicializar
        // en el chunk `ui` (crash: Cannot read properties of undefined (reading 'forwardRef')).
        manualChunks(id: string) {
          if (!id.includes('node_modules')) return undefined;
          if (
            /node_modules[/\\](react|react-dom|scheduler)[/\\]/.test(id) ||
            id.includes('@tanstack/react-query')
          ) {
            return 'vendor';
          }
          if (/node_modules[/\\](recharts|react-smooth|react-is)[/\\]/.test(id)) {
            return 'charts';
          }
          if (id.includes('firebase') || id.includes('@firebase')) {
            return 'firebase';
          }
          if (/node_modules[/\\](lucide-react|clsx|tailwind-merge)[/\\]/.test(id)) {
            return 'ui';
          }
          return undefined;
        }
      }
    }
  },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    exclude: ['node_modules', 'dist', 'apps/web/src/**/*.e2e.{ts,tsx}'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      thresholds: {
        lines: 80,
        branches: 70,
        functions: 80,
        statements: 80
      }
    }
  }
});

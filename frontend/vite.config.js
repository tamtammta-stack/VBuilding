import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // @mui/icons-material v5 ships CommonJS with `__esModule`. Vite 8's interop hands its default
  // import back as the module object, so every icon becomes an invalid element and the shell
  // renders blank. Restore the pre-8 behaviour until MUI is upgraded to its ESM-first release.
  legacy: { inconsistentCjsInterop: true },
  server: {
    port: 5173,
  },
});

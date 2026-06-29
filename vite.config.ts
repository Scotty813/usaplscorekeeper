import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // Honor the PORT assigned by the preview/host environment when present.
    port: process.env.PORT ? Number(process.env.PORT) : 5173,
  },
});

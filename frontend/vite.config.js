import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Relative base works cleanly with HashRouter on GitHub Pages for any repo name
export default defineConfig({
  plugins: [react()],
  base: process.env.VITE_BASE_PATH || "./",
  server: {
    port: 5173,
    open: false,
  },
});

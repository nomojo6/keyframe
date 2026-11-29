import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: { proxy: { "/api": "http://localhost:3001", "/img": { target: "https://image.tmdb.org", changeOrigin: true, rewrite: (path) => path.replace(/^\/img/, "/t/p") } } },
});

import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api": {
        target: "http://localhost:31090",
        changeOrigin: true,
      },
      "/ai": {
        target: "http://localhost:8001",
        changeOrigin: true,
      },
      "/images": {
        target: "http://localhost:31090",
        changeOrigin: true,
      },
      "/oauth2": {
        target: "http://localhost:31090",
        changeOrigin: true,
      },
      "/login/oauth2": {
        target: "http://localhost:31090",
        changeOrigin: true,
      },
    },
  },
});

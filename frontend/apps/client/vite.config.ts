import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-oxc";
import tailwindcss from "@tailwindcss/vite";

const apiTarget = process.env.LARAVEL_API_URL ?? "http://127.0.0.1:3200";

export default defineConfig({
  plugins: [tailwindcss(), react()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  server: {
    host: "127.0.0.1",
    port: 3100,
    proxy: {
      "/api": { target: apiTarget, changeOrigin: true },
      "/storage": { target: apiTarget, changeOrigin: true },
    },
  },
});

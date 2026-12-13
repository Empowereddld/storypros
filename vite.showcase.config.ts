import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
// Keep the private review build independent of authentication and cloud services.
export default defineConfig({
  plugins: [react()],
  base: "./",
  build: { outDir: "dist/showcase", rollupOptions: { input: "showcase.html" } },
});

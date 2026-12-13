// Isolated private QA build. No env files, backend, server functions or remote art.
import { build } from "vite";
import tailwind from "@tailwindcss/vite";
import { resolve } from "node:path";
import { writeFileSync } from "node:fs";
const root = resolve(process.argv[2] || ".");
const outDir = resolve(process.argv[3] || "dist/flagship");
const blocked = "const blocked=async()=>{throw Error('Offline review')};";
const isolate = {
  name: "review-only",
  enforce: "pre",
  transform(code, id) {
    if (id.endsWith("/src/routes/__root.tsx"))
      return `import {Outlet,createRootRoute} from "@tanstack/react-router";
    import {AuthProvider} from "@/contexts/AuthContext";
    export const Route=createRootRoute({component:()=> <AuthProvider><Outlet/></AuthProvider>})`;
    if (id.endsWith("/src/integrations/supabase/client.ts"))
      return (
        blocked +
        `
   export const supabase={auth:{
      onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}}),getSession:async()=>({data:{session:null}}),signOut:async()=>({}),
      signInWithPassword:blocked,signUp:blocked,updateUser:blocked,resetPasswordForEmail:blocked
    },from:()=>{throw Error('Offline review')}}`
      );
    if (id.endsWith("/src/lib/privileged.functions.ts"))
      return (
        blocked +
        "export const createSlpInvite=blocked,redeemSlpInvite=blocked,getPaperPlanes=blocked"
      );
    if (id.endsWith("/src/integrations/lovable/index.ts"))
      return blocked + "export const lovable={auth:{signInWithOAuth:blocked}}";
    if (id.endsWith("/src/services/storyImages.ts"))
      return code.replace("Object.entries(assetPointers)", "[]");
    if (id.endsWith("/StoryEngine.tsx")) {
      if (!code.includes("[phaseIndex, setPhaseIndex] = useState(0)"))
        throw Error("Review jump point moved");
      return code.replace(
        "[phaseIndex, setPhaseIndex] = useState(0)",
        "[phaseIndex, setPhaseIndex] = useState(Math.max(0,PHASE_ORDER.indexOf(window.requestedPhase)))",
      );
    }
  },
};
await build({
  root,
  configFile: false,
  envFile: false,
  publicDir: false,
  logLevel: "error",
  base: "/qa-asset/",
  resolve: { alias: { "@": resolve(root, "src") }, dedupe: ["react", "react-dom"] },
  define: { "import.meta.env.VITE_PRIVATE_VILLAGE": '"enabled"' },
  esbuild: { jsx: "automatic" },
  plugins: [isolate, tailwind()],
  build: {
    outDir,
    emptyOutDir: true,
    target: "es2022",
    assetsInlineLimit: 0,
    cssCodeSplit: false,
    rollupOptions: {
      input: resolve("scripts/flagship/viewer.tsx"),
      output: {
        format: "iife",
        inlineDynamicImports: true,
        entryFileNames: "app.js",
        assetFileNames: (asset) =>
          asset.names[0]?.endsWith(".css") ? "app.css" : "[name]-[hash][extname]",
      },
    },
  },
});
writeFileSync(
  resolve(outDir, "index.html"),
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'self' data: blob: 'unsafe-inline'; connect-src 'none'; form-action 'none'"><link rel="stylesheet" href="/qa-asset/app.css"></head><body><div id="app"></div><script src="/qa-asset/app.js"></script></body></html>`,
);

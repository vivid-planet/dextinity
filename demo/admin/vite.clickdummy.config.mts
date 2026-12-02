import { resolve } from "path";
import { defineConfig, mergeConfig } from "vite";

import baseConfig from "./vite.config.mts";

export default defineConfig((env) => {
    const base = typeof baseConfig === "function" ? baseConfig(env) : baseConfig;
    base.plugins = (base.plugins ?? []).filter((plugin) => !["inject-environment-values"].includes((plugin as { name?: string })?.name ?? "") && !String((plugin as { name?: string })?.name).includes("compression"));
    return mergeConfig(base, {
        base: "./",
        build: {
            outDir: "build-clickdummy",
            emptyOutDir: true,
            rollupOptions: { input: resolve(import.meta.dirname, "clickdummy.html") },
            chunkSizeWarningLimit: 20000,
        },
    });
});

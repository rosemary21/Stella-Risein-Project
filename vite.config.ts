import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],

  define: {
    global: "globalThis",
  },

  resolve: {
    alias: {
      buffer: "buffer/",
    },
  },

  optimizeDeps: {
    include: [
      "@stellar/stellar-sdk",
      "@creit.tech/stellar-wallets-kit",
      "buffer",
    ],
    esbuildOptions: {
      define: {
        global: "globalThis",
      },
    },
  },

  build: {
    target: "esnext",
    chunkSizeWarningLimit: 2000,
    rollupOptions: {
      output: {
        manualChunks: {
          "stellar-sdk": ["@stellar/stellar-sdk"],
          "wallet-kit": ["@creit.tech/stellar-wallets-kit"],
        },
      },
    },
  },
});

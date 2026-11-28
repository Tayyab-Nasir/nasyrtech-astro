import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { cloudflare } from '@cloudflare/vite-plugin';
import { sites } from './scripts/vite/sites-vite-plugin';
export default defineConfig({
  plugins: [react(), sites({mockAuth:false}), cloudflare({
    viteEnvironment:{name:'server'}, inspectorPort:false,
    config:{name:'nasyrtech', main:'./worker/index.ts', compatibility_date:'2026-05-15', compatibility_flags:['nodejs_compat'],
      assets:{binding:'ASSETS', run_worker_first:[
        '/api/assistant/*','/api/site-count','/privacy','/privacy/','/assistant-inbox','/assistant-inbox/*',
        '/services/explainer-videos-toronto','/services/explainer-videos-toronto/',
        '/first-workflow','/first-workflow/*',
        '/game-brief','/game-brief/',
      ], not_found_handling:'404-page'},
      d1_databases:[{binding:'DB',database_name:'nasyrtech-assistant',database_id:'00000000-0000-4000-8000-000000000000',migrations_dir:'drizzle'}],
    },
  })],
  environments: {client:{build:{outDir:'dist/client'}},server:{build:{outDir:'dist/server'}}},
  build: {
    rollupOptions: {
      output: {
        manualChunks: { motion: ["framer-motion", "lenis"], timeline: ["gsap", "gsap/ScrollTrigger"] },
      },
    },
  },
});

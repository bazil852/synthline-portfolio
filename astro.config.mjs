// @ts-check
import { defineConfig } from 'astro/config';

import tailwindcss from '@tailwindcss/vite';

import react from '@astrojs/react';

// https://astro.build/config
export default defineConfig({
  site: 'https://bazil852.github.io',
  base: '/synthline-portfolio',
  vite: {
    plugins: [tailwindcss()]
  },

  integrations: [react()]
});
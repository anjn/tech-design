import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwind from '@tailwindcss/vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
export default defineConfig({
  base:'./',plugins:[vue(),tailwind(),viteSingleFile()],
  build:{target:'es2022',assetsInlineLimit:Infinity}
})

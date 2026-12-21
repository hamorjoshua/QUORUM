import { defineConfig } from 'vite'
import { frame } from './src/frame/plugin.ts'
export default defineConfig({
  base: './',
  plugins: [
    frame({
      name: 'The Sixth Ballot',
      shortName: 'Quorum',
      cachePrefix: 'quorum',
      theme: '#5b091c',
      background: '#f8f1e2',
      bar: '#5b091c',
    }),
  ],
})

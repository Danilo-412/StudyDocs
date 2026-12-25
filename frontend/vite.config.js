import {defineConfig} from 'vite';
export default defineConfig({
  server:{host:'127.0.0.1', port:5173, strictPort:true, proxy:{'/api':'http://127.0.0.1:5080'}},
  build:{outDir:'../backend/wwwroot',emptyOutDir:true}
});

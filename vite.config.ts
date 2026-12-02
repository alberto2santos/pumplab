import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin, type ViteDevServer } from 'vite';

function reescreverGuia(server: Pick<ViteDevServer, 'middlewares'>) {
  server.middlewares.use((request, _response, next) => {
    const requisicao = request as typeof request & { url?: string };
    const [caminho, consulta] = (requisicao.url ?? '').split('?', 2);
    if (caminho === '/guia') requisicao.url = `/guia.html${consulta ? `?${consulta}` : ''}`;
    next();
  });
}

const rotaGuia: Plugin = {
  name: 'pumplab-guia-url-limpa',
  configureServer: reescreverGuia,
  configurePreviewServer: reescreverGuia,
};

export default defineConfig({
  plugins: [react(), tailwindcss(), rotaGuia],
  server: {
    port: 3001,
    strictPort: true,
  },
  build: {
    rollupOptions: {
      input: {
        index: 'index.html',
        guia: 'guia.html',
      },
    },
  },
});

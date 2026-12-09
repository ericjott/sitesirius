// Servidor de desenvolvimento local: arquivos estáticos + funções de /api no formato Vercel.
// Uso: node dev-server.js  (porta 8766; lê variáveis de .env.local)
import http from 'node:http';
import { promises as fs, readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
process.chdir(ROOT);
const PORT = Number(process.env.PORT || 8766);

if (existsSync('.env.local')) {
  for (const linha of readFileSync('.env.local', 'utf8').split(/\r?\n/)) {
    const m = linha.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

const TIPOS = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.ico': 'image/x-icon', '.mp4': 'video/mp4',
  '.pdf': 'application/pdf', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml',
};

function ajudantes(res) {
  res.status = (c) => { res.statusCode = c; return res; };
  res.json = (o) => { if (!res.getHeader('Content-Type')) res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.end(JSON.stringify(o)); return res; };
  res.send = (b) => { res.end(b); return res; };
  return res;
}

async function lerCorpo(req, limite = 5 * 1024 * 1024) {
  const partes = []; let total = 0;
  for await (const c of req) { total += c.length; if (total > limite) throw new Error('Corpo grande demais.'); partes.push(c); }
  const buf = Buffer.concat(partes);
  if (!buf.length) return undefined;
  return (req.headers['content-type'] || '').includes('application/json') ? JSON.parse(buf.toString('utf8')) : buf;
}

http.createServer(async (req, res) => {
  ajudantes(res);
  const url = new URL(req.url, `http://localhost:${PORT}`);
  try {
    if (url.pathname.startsWith('/api/')) {
      const nome = url.pathname.slice(5).replace(/\/$/, '');
      if (!/^[a-z0-9-]+$/.test(nome)) return res.status(404).json({ erro: 'Rota inexistente.' });
      const arquivo = path.join(ROOT, 'api', nome + '.js');
      if (!existsSync(arquivo)) return res.status(404).json({ erro: 'Rota inexistente.' });
      req.query = Object.fromEntries(url.searchParams);
      try { req.body = await lerCorpo(req); } catch { return res.status(400).json({ erro: 'Corpo inválido.' }); }
      const mod = await import(pathToFileURL(arquivo).href + '?t=' + (await fs.stat(arquivo)).mtimeMs);
      return await mod.default(req, res);
    }
    let rel = decodeURIComponent(url.pathname);
    if (rel.endsWith('/')) rel += 'index.html';
    const alvo = path.normalize(path.join(ROOT, rel));
    if (!alvo.startsWith(ROOT) || /[\\/]\.(data|env|git)/.test(alvo)) return res.status(403).end('Proibido');
    const dados = await fs.readFile(alvo);
    res.setHeader('Content-Type', TIPOS[path.extname(alvo).toLowerCase()] || 'application/octet-stream');
    res.setHeader('Cache-Control', 'no-cache');
    return res.end(dados);
  } catch (e) {
    if (e.code === 'ENOENT' || e.code === 'EISDIR') return res.status(404).end('Não encontrado');
    console.error(e);
    if (!res.headersSent) res.status(500).json({ erro: 'Erro interno.' });
  }
}).listen(PORT, () => console.log(`Sirius dev server: http://localhost:${PORT}`));

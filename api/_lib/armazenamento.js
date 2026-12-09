// Armazenamento dos pedidos e planos.
// - Com BLOB_READ_WRITE_TOKEN (Vercel): Vercel Blob com acesso PRIVADO — nada é acessível por link direto.
// - Sem o token (desenvolvimento): pasta local .data/.
import { promises as fs } from 'node:fs';
import path from 'node:path';

const usarBlob = () => !!process.env.BLOB_READ_WRITE_TOKEN || process.env.ORCAMENTO_ARMAZENAMENTO === 'blob';
let blobMod = null;
const blob = async () => (blobMod ||= globalThis.__blobMock || (await import('@vercel/blob')));

async function streamParaBuffer(stream) {
  const partes = [];
  for await (const c of stream) partes.push(Buffer.from(c));
  return Buffer.concat(partes);
}

/* ---------- Vercel Blob (privado) ---------- */
const nuvem = {
  async ler(chave) {
    const { get } = await blob();
    const r = await get(chave, { access: 'private', useCache: false });
    if (!r || !r.stream) return null;
    return streamParaBuffer(r.stream);
  },
  async gravar(chave, dados, tipo) {
    const { put } = await blob();
    await put(chave, dados, { access: 'private', contentType: tipo, addRandomSuffix: false, allowOverwrite: true, cacheControlMaxAge: 60 });
  },
  async listar(prefixo) {
    const { list } = await blob();
    const chaves = [];
    let cursor;
    do {
      const r = await list({ prefix: prefixo, cursor, limit: 1000 });
      r.blobs.forEach((b) => chaves.push(b.pathname));
      cursor = r.hasMore ? r.cursor : undefined;
    } while (cursor);
    return chaves;
  },
  async apagar(chave) {
    const { del } = await blob();
    await del(chave);
  },
};

/* ---------- Pasta local ---------- */
const RAIZ = () => path.resolve(process.env.ORCAMENTO_DATA_DIR || '.data');
const local = {
  async ler(chave) {
    try { return await fs.readFile(path.join(RAIZ(), chave)); } catch (e) { if (e.code === 'ENOENT') return null; throw e; }
  },
  async gravar(chave, dados) {
    const f = path.join(RAIZ(), chave);
    await fs.mkdir(path.dirname(f), { recursive: true });
    await fs.writeFile(f, dados);
  },
  async listar(prefixo) {
    const dir = path.join(RAIZ(), prefixo);
    try { return (await fs.readdir(dir)).map((n) => prefixo + n); } catch (e) { if (e.code === 'ENOENT') return []; throw e; }
  },
  async apagar(chave) { await fs.rm(path.join(RAIZ(), chave), { force: true }); },
};

const driver = () => {
  if (usarBlob()) return nuvem;
  // No Vercel o disco é somente leitura: sem Blob Store conectado, falha com mensagem clara.
  if (process.env.VERCEL) throw new Error('Armazenamento não configurado: conecte um Blob Store ao projeto no Vercel.');
  return local;
};

export const armazenamento = {
  nome: () => (usarBlob() ? 'vercel-blob' : 'local'),
  ler: (c) => driver().ler(c),
  gravar: (c, d, t = 'application/octet-stream') => driver().gravar(c, d, t),
  listar: (p) => driver().listar(p),
  apagar: (c) => driver().apagar(c),
  async lerJSON(c) { const b = await this.ler(c); return b ? JSON.parse(b.toString('utf8')) : null; },
  gravarJSON(c, o) { return this.gravar(c, Buffer.from(JSON.stringify(o, null, 2)), 'application/json'); },
};

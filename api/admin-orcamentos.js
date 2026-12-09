// Painel interno (cabeçalho X-Admin-Senha obrigatório).
// GET    /api/admin-orcamentos                     → lista de pedidos
// GET    /api/admin-orcamentos?protocolo=…&pdf=1   → PDF anexado
// GET    /api/admin-orcamentos?protocolo=…&anexo=N → anexo enviado pelo cliente
// POST   /api/admin-orcamentos  {protocolo, nome, pdfBase64} → anexa o plano
// DELETE /api/admin-orcamentos?protocolo=…         → remove o plano
import { adminAutorizado, listarPedidos, lerPedido, salvarPlano, removerPlano, lerPlano, lerAnexo, limitar, ipDe, protocoloValido } from './_lib/orcamento.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (limitar('admin:' + ipDe(req), 60, 10 * 60e3)) return res.status(429).json({ erro: 'Muitas requisições.' });
  if (!adminAutorizado(req)) return res.status(401).json({ erro: 'Senha inválida.' });

  const protocolo = String(req.query?.protocolo || req.body?.protocolo || '');
  try {
    if (req.method === 'GET') {
      if (req.query?.anexo !== undefined && req.query?.anexo !== '') {
        const { buf, nome } = await lerAnexo(protocolo, Number(req.query.anexo));
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `inline; filename*=UTF-8''${encodeURIComponent(nome)}`);
        return res.status(200).send(buf);
      }
      if (req.query?.pdf) {
        const pdf = await lerPlano(protocolo);
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `inline; filename="Plano-${protocolo}.pdf"`);
        return res.status(200).send(pdf);
      }
      return res.status(200).json({ pedidos: await listarPedidos() });
    }
    if (!protocoloValido(protocolo)) return res.status(400).json({ erro: 'Protocolo inválido.' });
    if (req.method === 'POST') {
      const b64 = String(req.body?.pdfBase64 || '');
      if (!b64) return res.status(400).json({ erro: 'Envie o PDF.' });
      const pedido = await salvarPlano(protocolo, Buffer.from(b64, 'base64'), String(req.body?.nome || 'plano.pdf'));
      return res.status(200).json({ pedido });
    }
    if (req.method === 'DELETE') return res.status(200).json({ pedido: await removerPlano(protocolo) });
    res.setHeader('Allow', 'GET, POST, DELETE');
    return res.status(405).json({ erro: 'Método não permitido.' });
  } catch (e) {
    const conhecido = /não encontrado|PDF|3 MB/.test(e.message);
    if (!conhecido) console.error('admin-orcamentos:', e);
    return res.status(conhecido ? 400 : 500).json({ erro: conhecido ? e.message : 'Erro interno.' });
  }
}

export const config = { api: { bodyParser: { sizeLimit: '4.5mb' } } };

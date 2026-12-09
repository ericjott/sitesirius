// POST /api/plano — o cliente informa e-mail (+ protocolo) e consulta o plano do projeto.
// GET  /api/plano?token=… — entrega o PDF (token assinado e temporário).
import {
  lerPedido, buscarPorEmail, lerPlano, gerarToken, validarToken, resumoPublico,
  limitar, ipDe, EXIGIR_PROTOCOLO,
} from './_lib/orcamento.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'GET') {
    const protocolo = validarToken(req.query?.token);
    if (!protocolo) return res.status(403).json({ erro: 'Link expirado. Consulte o plano novamente.' });
    try {
      const pdf = await lerPlano(protocolo);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `inline; filename="Plano-${protocolo}.pdf"`);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      return res.status(200).send(pdf);
    } catch {
      return res.status(404).json({ erro: 'Plano não encontrado.' });
    }
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ erro: 'Método não permitido.' });
  }
  if (limitar('plano:' + ipDe(req), 20, 15 * 60e3)) return res.status(429).json({ erro: 'Muitas tentativas. Aguarde alguns minutos.' });

  const email = String(req.body?.email || '').trim().toLowerCase();
  const protocolo = String(req.body?.protocolo || '').trim().toUpperCase();
  let pedido = null;
  if (EXIGIR_PROTOCOLO) {
    const p = await lerPedido(protocolo);
    if (p && p.email === email) pedido = p;
  } else {
    const lista = await buscarPorEmail(email);
    pedido = lista.find((p) => p.plano) || lista[0] || null;
  }
  // Resposta idêntica para "não existe" e "e-mail não confere": não revela quem é cliente.
  if (!pedido) return res.status(404).json({ status: 'nao_encontrado', erro: 'Não encontramos um pedido com esses dados.' });

  const resumo = resumoPublico(pedido);
  if (!pedido.plano) return res.status(200).json({ status: 'em_preparo', pedido: resumo });
  return res.status(200).json({ status: 'pronto', pedido: resumo, url: '/api/plano?token=' + encodeURIComponent(gerarToken(pedido.protocolo)) });
}

// POST /api/orcamento — registra um pedido de orçamento e devolve o protocolo.
import { validarPedido, validarAnexos, criarPedido, limitar, ipDe, PRAZO_HORAS, codigoErro, EXIGIR_PROTOCOLO } from './_lib/orcamento.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ erro: 'Método não permitido.' });
  }
  const ip = ipDe(req);
  if (limitar('pedido:' + ip, 5, 60 * 60e3)) return res.status(429).json({ erro: 'Muitos pedidos em pouco tempo. Tente novamente mais tarde.' });
  const corpo = req.body || {};
  if (corpo.site) return res.status(200).json({ ok: true }); // campo-isca preenchido por robôs
  const { pedido, erros } = validarPedido(corpo);
  if (erros.length) return res.status(400).json({ erro: 'Revise os campos destacados.', campos: erros });
  const { anexos, erro: erroAnexo } = validarAnexos(corpo.anexos);
  if (erroAnexo) return res.status(400).json({ erro: erroAnexo });
  try {
    const r = await criarPedido(pedido, { ip, agente: req.headers['user-agent'] }, anexos);
    return res.status(201).json({
      protocolo: r.protocolo,
      criadoEm: r.criadoEm,
      previstoAte: r.previstoAte,
      prazoHoras: PRAZO_HORAS,
      exigeProtocolo: EXIGIR_PROTOCOLO,
    });
  } catch (e) {
    console.error('orcamento:', e);
    return res.status(500).json({ erro: 'Não foi possível registrar o pedido agora.', codigo: codigoErro(e) });
  }
}

export const config = { api: { bodyParser: { sizeLimit: '4.5mb' } } };

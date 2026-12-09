// Núcleo do sistema de orçamentos: validação, protocolo, armazenamento e tokens de acesso.
// Armazenamento: Vercel Blob privado em produção, pasta .data/ em desenvolvimento (ver armazenamento.js).
import crypto from 'node:crypto';
import { armazenamento as A } from './armazenamento.js';

export const PRAZO_HORAS = 24;
export const PDF_MAX_BYTES = 3 * 1024 * 1024;
// true: o cliente informa e-mail + protocolo. false: basta o e-mail (menos seguro).
export const EXIGIR_PROTOCOLO = (process.env.ORCAMENTO_EXIGIR_PROTOCOLO ?? 'true') !== 'false';

export const TECNOLOGIAS = {
  prototipos: 'P&D e protótipos integrados',
  ia: 'Inteligência artificial e agentes',
  simulacao: 'Simulação ANSYS (FEA/CFD)',
  uav: 'UAV / drones',
  visao: 'Visão computacional e Edge AI',
  medico: 'Tecnologia médica e endoscopia',
  software: 'Software e sistemas web',
  eletronica: 'Eletrônica e firmware',
};
const ESTAGIOS = ['ideia', 'conceito', 'prototipo', 'produto', 'existente'];
const PRAZOS = ['imediato', '3m', '6m', '12m', 'flexivel'];
const SERVICOS = ['desenvolvimento', 'mvp', 'consultoria', 'arquitetura', 'migracao', 'integracao', 'sustentacao', 'equipe', 'pesquisa', 'hardware', 'seguranca', 'regulatorio', 'treinamento', 'outro'];
const SETORES = ['industria', 'saude', 'agro', 'energia', 'varejo', 'financeiro', 'logistica', 'governo', 'defesa', 'educacao', 'construcao', 'telecom', 'mineracao', 'automotivo', 'tecnologia', 'servicos', 'pesquisa', 'outro'];
export const ANEXOS_MAX = 3;
export const ANEXOS_MAX_BYTES = 2.5 * 1024 * 1024;
const INVESTIMENTOS = ['ate50', '50a150', '150a500', 'acima500', 'definir'];

const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,24}$/i;
const txt = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

export function validarPedido(b = {}) {
  const p = {
    nome: txt(b.nome, 120),
    empresa: txt(b.empresa, 160),
    cargo: txt(b.cargo, 120),
    email: txt(b.email, 200).toLowerCase(),
    telefone: txt(b.telefone, 40),
    // Catálogo aberto: aceita os itens do catálogo e tecnologias digitadas pelo cliente.
    tecnologias: Array.isArray(b.tecnologias)
      ? [...new Set(b.tecnologias.map((t) => (typeof t === 'string' ? (TECNOLOGIAS[t] || t).replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 80) : '')).filter(Boolean))].slice(0, 40)
      : [],
    servicos: Array.isArray(b.servicos) ? [...new Set(b.servicos.filter((s) => SERVICOS.includes(s)))] : [],
    setor: SETORES.includes(b.setor) ? b.setor : '',
    titulo: txt(b.titulo, 160),
    descricao: txt(b.descricao, 5000),
    estagio: ESTAGIOS.includes(b.estagio) ? b.estagio : '',
    prazo: PRAZOS.includes(b.prazo) ? b.prazo : '',
    investimento: INVESTIMENTOS.includes(b.investimento) ? b.investimento : '',
    nda: b.nda === true,
    consentimento: b.consentimento === true,
  };
  const erros = [];
  if (p.nome.length < 2) erros.push('nome');
  if (!EMAIL.test(p.email)) erros.push('email');
  if (!p.tecnologias.length) erros.push('tecnologias');
  if (p.descricao.length < 20) erros.push('descricao');
  if (!p.consentimento) erros.push('consentimento');
  return { pedido: p, erros };
}

// Anexos enviados pelo cliente: até 3 PDFs, 2,5 MB no total.
export function validarAnexos(lista) {
  if (!Array.isArray(lista) || !lista.length) return { anexos: [], erro: '' };
  if (lista.length > ANEXOS_MAX) return { anexos: [], erro: 'No máximo 3 anexos.' };
  const anexos = [];
  let total = 0;
  for (const a of lista) {
    const buf = Buffer.from(String(a?.base64 || ''), 'base64');
    total += buf.length;
    if (!buf.length || buf.subarray(0, 5).toString('latin1') !== '%PDF-') return { anexos: [], erro: 'Os anexos devem ser arquivos PDF.' };
    if (total > ANEXOS_MAX_BYTES) return { anexos: [], erro: 'Os anexos passam de 2,5 MB no total.' };
    const nome = String(a?.nome || 'anexo.pdf').replace(/[\u0000-\u001f\\/:*?"<>|]/g, '_').slice(0, 120) || 'anexo.pdf';
    anexos.push({ nome, buf });
  }
  return { anexos, erro: '' };
}

function novoProtocolo() {
  const d = new Date();
  const data = d.toISOString().slice(2, 10).replace(/-/g, '');
  const alfabeto = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // sem 0/O/1/I
  const sufixo = Array.from(crypto.randomBytes(5), (n) => alfabeto[n % alfabeto.length]).join('');
  return `SD-${data}-${sufixo}`;
}

const chavePedido = (protocolo) => `orcamentos/${protocolo}.json`;
const chavePlano = (protocolo) => `planos/${protocolo}.pdf`;
const chaveAnexo = (protocolo, i) => `anexos/${protocolo}/${i}.pdf`;

export async function lerAnexo(protocolo, i) {
  const pedido = await lerPedido(protocolo);
  const meta = pedido?.anexos?.[i];
  if (!meta) { const e = new Error('Anexo não encontrado.'); e.code = 'ENOENT'; throw e; }
  const buf = await A.ler(chaveAnexo(protocolo, i));
  if (!buf) { const e = new Error('Anexo não encontrado.'); e.code = 'ENOENT'; throw e; }
  return { buf, nome: meta.nome };
}
const PROTOCOLO = /^SD-\d{6}-[A-Z2-9]{5}$/;
export const protocoloValido = (p) => typeof p === 'string' && PROTOCOLO.test(p);

export async function criarPedido(pedido, meta = {}, anexos = []) {
  let protocolo;
  do { protocolo = novoProtocolo(); } while (await A.ler(chavePedido(protocolo)));
  const agora = new Date();
  const registro = {
    protocolo,
    ...pedido,
    criadoEm: agora.toISOString(),
    previstoAte: new Date(agora.getTime() + PRAZO_HORAS * 3600e3).toISOString(),
    status: 'recebido',
    plano: null,
    anexos: [],
    origem: { ip: meta.ip || '', agente: (meta.agente || '').slice(0, 200) },
  };
  for (const [i, a] of anexos.entries()) {
    await A.gravar(chaveAnexo(protocolo, i), a.buf, 'application/pdf');
    registro.anexos.push({ nome: a.nome, bytes: a.buf.length, sha256: crypto.createHash('sha256').update(a.buf).digest('hex') });
  }
  await A.gravarJSON(chavePedido(protocolo), registro);
  return registro;
}

export async function lerPedido(protocolo) {
  if (!protocoloValido(protocolo)) return null;
  try { return await A.lerJSON(chavePedido(protocolo)); } catch { return null; }
}

export async function listarPedidos() {
  const chaves = (await A.listar('orcamentos/')).filter((c) => c.endsWith('.json'));
  const itens = await Promise.all(chaves.map((c) => A.lerJSON(c).catch(() => null)));
  return itens.filter(Boolean).sort((a, b) => b.criadoEm.localeCompare(a.criadoEm));
}

export async function buscarPorEmail(email) {
  const e = String(email || '').trim().toLowerCase();
  return (await listarPedidos()).filter((p) => p.email === e);
}

export async function salvarPlano(protocolo, buffer, nomeOriginal = 'plano.pdf') {
  const pedido = await lerPedido(protocolo);
  if (!pedido) throw new Error('Pedido não encontrado.');
  if (buffer.length > PDF_MAX_BYTES) throw new Error('PDF acima de 3 MB.');
  if (buffer.subarray(0, 5).toString('latin1') !== '%PDF-') throw new Error('O arquivo não é um PDF válido.');
  await A.gravar(chavePlano(protocolo), buffer, 'application/pdf');
  pedido.plano = {
    nome: nomeOriginal.slice(0, 120),
    bytes: buffer.length,
    sha256: crypto.createHash('sha256').update(buffer).digest('hex'),
    enviadoEm: new Date().toISOString(),
  };
  pedido.status = 'pronto';
  await A.gravarJSON(chavePedido(protocolo), pedido);
  return pedido;
}

export async function removerPlano(protocolo) {
  const pedido = await lerPedido(protocolo);
  if (!pedido) throw new Error('Pedido não encontrado.');
  await A.apagar(chavePlano(protocolo));
  pedido.plano = null;
  pedido.status = 'recebido';
  await A.gravarJSON(chavePedido(protocolo), pedido);
  return pedido;
}

export async function lerPlano(protocolo) {
  const b = await A.ler(chavePlano(protocolo));
  if (!b) { const e = new Error('Plano não encontrado.'); e.code = 'ENOENT'; throw e; }
  return b;
}

// Token assinado (HMAC) que libera a visualização do PDF por tempo limitado.
function segredo() {
  const s = process.env.ORCAMENTO_SEGREDO;
  if (!s || s.length < 32) throw new Error('ORCAMENTO_SEGREDO ausente ou curto (mín. 32 caracteres).');
  return s;
}
const b64url = (b) => Buffer.from(b).toString('base64url');
export function gerarToken(protocolo, minutos = 30) {
  const carga = b64url(JSON.stringify({ p: protocolo, exp: Date.now() + minutos * 60e3 }));
  const assinatura = crypto.createHmac('sha256', segredo()).update(carga).digest('base64url');
  return `${carga}.${assinatura}`;
}
export function validarToken(token) {
  if (typeof token !== 'string' || !token.includes('.')) return null;
  const [carga, assinatura] = token.split('.');
  const esperado = crypto.createHmac('sha256', segredo()).update(carga).digest('base64url');
  const a = Buffer.from(assinatura || ''), b = Buffer.from(esperado);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const { p, exp } = JSON.parse(Buffer.from(carga, 'base64url').toString());
    return exp > Date.now() && protocoloValido(p) ? p : null;
  } catch { return null; }
}

export function adminAutorizado(req) {
  const esperado = process.env.ORCAMENTO_ADMIN_SENHA;
  const recebido = req.headers['x-admin-senha'] || '';
  if (!esperado || esperado.length < 12) return false;
  const a = crypto.createHash('sha256').update(String(recebido)).digest();
  const b = crypto.createHash('sha256').update(esperado).digest();
  return crypto.timingSafeEqual(a, b);
}

// Limite simples de tentativas por IP (memória do processo).
const tentativas = new Map();
export function limitar(chave, max, janelaMs) {
  const agora = Date.now();
  const lista = (tentativas.get(chave) || []).filter((t) => agora - t < janelaMs);
  lista.push(agora);
  tentativas.set(chave, lista);
  return lista.length > max;
}
export const ipDe = (req) => String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '').split(',')[0].trim();

export const resumoPublico = (p) => ({
  protocolo: p.protocolo,
  titulo: p.titulo,
  empresa: p.empresa,
  tecnologias: p.tecnologias.map((t) => TECNOLOGIAS[t]),
  criadoEm: p.criadoEm,
  previstoAte: p.previstoAte,
  status: p.status,
  plano: p.plano ? { nome: p.plano.nome, bytes: p.plano.bytes, sha256: p.plano.sha256, enviadoEm: p.plano.enviadoEm } : null,
});

// Código de diagnóstico seguro (sem segredos) para erros de infraestrutura.
export function codigoErro(e) {
  const nome = String(e?.name || '');
  const msg = String(e?.message || '');
  if (msg.startsWith('Armazenamento não configurado')) return 'ARMAZENAMENTO_NAO_CONFIGURADO';
  if (/^Blob/.test(nome) || /blob/i.test(msg)) return (nome || 'BlobError') + ': ' + msg.replace(/vercel_blob_rw_[A-Za-z0-9_]+/g, '***').slice(0, 160);
  return 'ERRO_INTERNO';
}

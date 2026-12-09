/* Página de orçamento técnico: formulário em etapas, prévia ao vivo do pedido e área do cliente. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);

  const EN = (document.documentElement.lang || '').toLowerCase().startsWith('en');
  // Rótulos em português: usados no aviso por e-mail à equipe.
  const TECH_PT = {
    prototipos: 'P&D e protótipos integrados', ia: 'Inteligência artificial e agentes', simulacao: 'Simulação ANSYS',
    uav: 'UAV / drones', visao: 'Visão computacional', medico: 'Tecnologia médica', software: 'Software e sistemas web', eletronica: 'Eletrônica e firmware',
  };
  const ROTULO_PT = {
    estagio: { ideia: 'Ideia', conceito: 'Conceito', prototipo: 'Protótipo', produto: 'Produto' },
    prazo: { imediato: 'Imediato', '3m': 'Até 3 meses', '6m': 'Até 6 meses', '12m': 'Até 12 meses' },
    investimento: { ate50: 'Até R$ 50 mil', '50a150': 'R$ 50–150 mil', '150a500': 'R$ 150–500 mil', acima500: 'Acima de R$ 500 mil', definir: 'A definir' },
    servicos: { desenvolvimento: 'Desenvolvimento sob medida', mvp: 'MVP / prova de conceito', consultoria: 'Consultoria técnica', arquitetura: 'Arquitetura e revisão', migracao: 'Migração / modernização', integracao: 'Integração de sistemas', sustentacao: 'Manutenção e suporte', equipe: 'Equipe dedicada', pesquisa: 'Pesquisa e P&D', hardware: 'Fabricação / hardware', seguranca: 'Auditoria e segurança', regulatorio: 'Certificação e regulatório', treinamento: 'Treinamento', outro: 'Outro' },
    setor: { industria: 'Indústria', saude: 'Saúde', agro: 'Agronegócio', energia: 'Energia', varejo: 'Varejo e e-commerce', financeiro: 'Financeiro', logistica: 'Logística', governo: 'Governo', defesa: 'Defesa', educacao: 'Educação', construcao: 'Construção', telecom: 'Telecom', mineracao: 'Mineração', automotivo: 'Automotivo', tecnologia: 'Tecnologia', servicos: 'Serviços', pesquisa: 'Pesquisa / universidade', outro: 'Outro' },
  };
  ROTULO_PT.estagio.existente = 'Sistema em operação';
  ROTULO_PT.prazo.flexivel = 'Flexível';
  const TECH = EN ? {
    prototipos: 'Integrated R&D and prototypes', ia: 'Artificial intelligence and agents', simulacao: 'ANSYS simulation',
    uav: 'UAV / drones', visao: 'Computer vision', medico: 'Medical technology', software: 'Software and web systems', eletronica: 'Electronics and firmware',
  } : TECH_PT;
  const ROTULO = EN ? {
    estagio: { ideia: 'Idea', conceito: 'Concept', prototipo: 'Prototype', produto: 'Product' },
    prazo: { imediato: 'Immediate', '3m': 'Within 3 months', '6m': 'Within 6 months', '12m': 'Within 12 months' },
    investimento: { ate50: 'Up to R$ 50k', '50a150': 'R$ 50–150k', '150a500': 'R$ 150–500k', acima500: 'Above R$ 500k', definir: 'To be defined' },
    servicos: { desenvolvimento: 'Custom development', mvp: 'MVP / proof of concept', consultoria: 'Technical consulting', arquitetura: 'Architecture and review', migracao: 'Migration / modernization', integracao: 'Systems integration', sustentacao: 'Maintenance and support', equipe: 'Dedicated team', pesquisa: 'Research and R&D', hardware: 'Manufacturing / hardware', seguranca: 'Audit and security', regulatorio: 'Certification and regulatory', treinamento: 'Training', outro: 'Other' },
    setor: { industria: 'Industry', saude: 'Healthcare', agro: 'Agribusiness', energia: 'Energy', varejo: 'Retail and e-commerce', financeiro: 'Finance', logistica: 'Logistics', governo: 'Government', defesa: 'Defense', educacao: 'Education', construcao: 'Construction', telecom: 'Telecom', mineracao: 'Mining', automotivo: 'Automotive', tecnologia: 'Technology', servicos: 'Services', pesquisa: 'Research / university', outro: 'Other' },
  } : ROTULO_PT;
  if (EN) { ROTULO.estagio.existente = 'System in operation'; ROTULO.prazo.flexivel = 'Flexible'; }
  const T = EN ? {
    nome: 'Please enter your name.', email: 'Please enter a valid email address.', tecnologias: 'Select at least one technology.',
    descricao: 'Describe the challenge in at least 20 characters.', consentimento: 'You must authorize the use of your data to submit.',
    rev: ['Contact', 'Email', 'Technologies', 'Title', 'Challenge', 'Stage · timeline', 'Investment', 'NDA'], ndaSim: 'Yes, before detailed scoping', ndaNao: 'No',
    enviando: 'Sending…', enviar: 'Submit request', falhaEnvio: 'We could not submit right now. Please try again.', falhaRede: 'Connection failed. Check your internet and try again.',
    ate: 'by ', copiado: 'Protocol copied', copiar: 'Select and copy the protocol', formatoProto: 'The protocol has the format SD-000000-XXXXX.',
    falhaConsulta: 'We could not check right now.', falhaRede2: 'Connection failed. Please try again.', emBreve: 'soon',
    espera: (p, c, d) => `Request ${p} received on ${c}. The plan will be published here by ${d}.`, esperaFim: (p) => `Request ${p}: the plan is in final review and will be published here soon.`,
    plano: 'Project plan', publicado: 'published on', estado: ['draft', 'valid', 'sent'],
    rev2: ['Services', 'Sector', 'Attachments'], pop: 'Popular', adicionar: 'Add', nada: 'Nothing found. Press Enter or click Add to include it.',
    soPdf: 'Only PDF files are accepted.', max3: 'Up to 3 files.', maxTam: 'Attachments exceed 2.5 MB in total.', remover: 'Remove', mais: (n) => `Show ${n} more`,
  } : {
    nome: 'Informe seu nome.', email: 'Informe um e-mail válido.', tecnologias: 'Selecione pelo menos uma tecnologia.',
    descricao: 'Descreva o desafio com pelo menos 20 caracteres.', consentimento: 'É preciso autorizar o uso dos dados para enviar.',
    rev: ['Contato', 'E-mail', 'Tecnologias', 'Título', 'Desafio', 'Estágio · prazo', 'Investimento', 'NDA'], ndaSim: 'Sim, antes do detalhamento', ndaNao: 'Não',
    enviando: 'Enviando…', enviar: 'Enviar pedido', falhaEnvio: 'Não foi possível enviar agora. Tente novamente.', falhaRede: 'Falha de conexão. Verifique a internet e tente novamente.',
    ate: 'até ', copiado: 'Protocolo copiado', copiar: 'Selecione e copie o protocolo', formatoProto: 'O protocolo tem o formato SD-000000-XXXXX.',
    falhaConsulta: 'Não foi possível consultar agora.', falhaRede2: 'Falha de conexão. Tente novamente.', emBreve: 'em breve',
    espera: (p, c, d) => `Pedido ${p} recebido em ${c}. O plano será publicado aqui até ${d}.`, esperaFim: (p) => `Pedido ${p}: o plano está em revisão final e será publicado aqui em breve.`,
    plano: 'Plano do projeto', publicado: 'publicado em', estado: ['rascunho', 'válido', 'enviado'],
    rev2: ['Serviços', 'Setor', 'Anexos'], pop: 'Populares', adicionar: 'Adicionar', nada: 'Nada encontrado. Tecle Enter ou clique em Adicionar para incluir.',
    soPdf: 'Apenas arquivos PDF são aceitos.', max3: 'No máximo 3 arquivos.', maxTam: 'Os anexos passam de 2,5 MB no total.', remover: 'Remover', mais: (n) => `Ver mais ${n}`,
  };

  const form = $('#oc-form');
  const steps = $$('.oc-step', form);
  const marks = $$('.oc-steps li');
  const bar = $('.oc-progress i');
  const btnBack = $('#oc-back'), btnNext = $('#oc-next'), btnSend = $('#oc-submit');
  const err = $('#oc-error');
  let atual = 1;

  const toast = (msg) => { const t = $('#oc-toast'); t.textContent = msg; t.classList.add('is-on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('is-on'), 2200); };
  const fmtData = (iso) => new Date(iso).toLocaleString(EN ? 'en-US' : 'pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  /* ---------- Catálogo de tecnologias ---------- */
  const escolhidas = new Set();
  const norm = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const CAT = (window.OC_CATALOGO || []).map(([id, pt, en, itens]) => {
    const lista = itens.split('|').map((i) => ({ nome: i.replace(/^\*/, ''), pop: i.startsWith('*') }));
    return { id, rotulo: EN ? en : pt, lista };
  });
  const TODAS = [...new Map(CAT.flatMap((c) => c.lista.map((i) => [i.nome, i]))).values()];
  TODAS.forEach((i) => (i.n = norm(i.nome)));
  let area = 'pop', abertoMais = false;
  const nuvem = $('#oc-tech'), busca = $('#oc-busca');

  function chip(nome, extra) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'oc-chip' + (extra ? ' ' + extra : '');
    b.textContent = nome; b.dataset.v = nome;
    b.setAttribute('aria-pressed', String(escolhidas.has(nome)));
    return b;
  }
  function renderCats() {
    const box = $('#oc-cats'); box.innerHTML = '';
    [{ id: 'pop', rotulo: T.pop, lista: TODAS.filter((i) => i.pop) }, ...CAT].forEach((c) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'oc-cat'; b.dataset.area = c.id;
      b.setAttribute('aria-pressed', String(c.id === area && !busca.value.trim()));
      b.innerHTML = `${esc(c.rotulo)} <small>${c.lista.length}</small>`;
      box.append(b);
    });
  }
  function renderNuvem() {
    const q = norm(busca.value.trim());
    let itens;
    if (q) itens = TODAS.filter((i) => i.n.includes(q)).sort((a, b) => a.n.indexOf(q) - b.n.indexOf(q) || a.nome.length - b.nome.length);
    else itens = area === 'pop' ? TODAS.filter((i) => i.pop) : CAT.find((c) => c.id === area).lista;
    nuvem.innerHTML = '';
    const LIM = 60;
    itens.slice(0, abertoMais ? 400 : LIM).forEach((i) => nuvem.append(chip(i.nome)));
    if (itens.length > LIM && !abertoMais) { const m = chip(T.mais(itens.length - LIM), 'oc-chip-more'); m.dataset.v = ''; m.dataset.mais = '1'; m.removeAttribute('aria-pressed'); nuvem.append(m); }
    const texto = busca.value.trim();
    if (texto && !TODAS.some((i) => i.n === q) && !escolhidas.has(texto)) {
      const add = chip('+ ' + T.adicionar + ' “' + texto.slice(0, 60) + '”', 'oc-chip-add');
      add.dataset.v = texto.slice(0, 60); add.dataset.novo = '1'; add.removeAttribute('aria-pressed');
      nuvem.append(add);
      if (!itens.length) { const p = document.createElement('p'); p.className = 'oc-empty'; p.textContent = T.nada; nuvem.prepend(p); }
    }
  }
  function renderEscolhidas() {
    const box = $('#oc-picked'); box.innerHTML = '';
    escolhidas.forEach((n) => { const b = chip(n, 'oc-chip-on'); b.title = T.remover; b.dataset.remove = '1'; box.append(b); });
    $('#oc-picked-n').textContent = escolhidas.size;
    $('#oc-picked-box').hidden = !escolhidas.size;
  }
  function alternar(nome) {
    if (!nome) return;
    if (escolhidas.has(nome)) escolhidas.delete(nome); else if (escolhidas.size < 40) escolhidas.add(nome);
    nuvem.classList.remove('is-bad'); err.textContent = '';
    renderNuvem(); renderEscolhidas(); renderJSON();
  }
  $('#oc-cats').addEventListener('click', (e) => {
    const b = e.target.closest('.oc-cat'); if (!b) return;
    area = b.dataset.area; busca.value = ''; abertoMais = false; renderCats(); renderNuvem();
  });
  nuvem.addEventListener('click', (e) => {
    const b = e.target.closest('.oc-chip'); if (!b) return;
    if (b.dataset.mais) { abertoMais = true; renderNuvem(); return; }
    alternar(b.dataset.v);
    if (b.dataset.novo) { busca.value = ''; renderCats(); renderNuvem(); busca.focus(); }
  });
  $('#oc-picked').addEventListener('click', (e) => { const b = e.target.closest('.oc-chip'); if (b) alternar(b.dataset.v); });
  busca.addEventListener('input', () => { abertoMais = false; renderCats(); renderNuvem(); });
  busca.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault(); e.stopPropagation();
    const texto = busca.value.trim(); if (!texto) return;
    const exato = TODAS.find((i) => i.n === norm(texto));
    alternar(exato ? exato.nome : texto.slice(0, 60));
    busca.value = ''; renderCats(); renderNuvem();
  });

  /* ---------- Anexos ---------- */
  const anexos = [];
  const MAX_ANEXOS = 2.5 * 1024 * 1024;
  const fmtKB = (n) => (n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB');
  function addArquivos(lista) {
    for (const f of lista) {
      if (!/\.pdf$/i.test(f.name) && f.type !== 'application/pdf') { toast(T.soPdf); continue; }
      if (anexos.length >= 3) { toast(T.max3); break; }
      if (anexos.reduce((s, a) => s + a.size, 0) + f.size > MAX_ANEXOS) { toast(T.maxTam); continue; }
      if (!anexos.some((a) => a.name === f.name && a.size === f.size)) anexos.push(f);
    }
    renderAnexos(); renderJSON();
  }
  function renderAnexos() {
    const ul = $('#oc-file-list'); ul.innerHTML = '';
    anexos.forEach((f, i) => {
      const li = document.createElement('li');
      li.innerHTML = '<span class="oc-file-ico">PDF</span>';
      const nome = document.createElement('b'); nome.textContent = f.name;
      const tam = document.createElement('small'); tam.textContent = fmtKB(f.size);
      const rm = document.createElement('button'); rm.type = 'button'; rm.textContent = '×'; rm.setAttribute('aria-label', T.remover + ' ' + f.name);
      rm.addEventListener('click', () => { anexos.splice(i, 1); renderAnexos(); renderJSON(); });
      li.append(nome, tam, rm); ul.append(li);
    });
  }
  const drop = $('#oc-drop'), inFiles = $('#oc-files');
  inFiles.addEventListener('change', () => { addArquivos([...inFiles.files]); inFiles.value = ''; });
  ['dragenter', 'dragover'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('is-over'); }));
  ['dragleave', 'drop'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove('is-over'); }));
  drop.addEventListener('drop', (e) => addArquivos([...e.dataTransfer.files]));
  const paraBase64 = (f) => new Promise((ok, falha) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = falha; r.readAsDataURL(f); });

  /* ---------- Abas ---------- */
  function ir(aba, foco = true) {
    const novo = aba !== 'acesso';
    $('#painel-novo').hidden = !novo;
    $('#painel-acesso').hidden = novo;
    $('#tab-novo').setAttribute('aria-selected', String(novo));
    $('#tab-acesso').setAttribute('aria-selected', String(!novo));
    $('.oc-seg').dataset.on = novo ? 'novo' : 'acesso';
    if (!novo) {
      const salvo = JSON.parse(localStorage.getItem('sirius_orcamento') || 'null');
      const f = $('#oc-access');
      if (salvo && !f.email.value) { f.email.value = salvo.email; f.protocolo.value = salvo.protocolo; }
      if (foco) setTimeout(() => (f.email.value ? f.protocolo : f.email).focus(), 50);
    }
    history.replaceState(null, '', novo ? location.pathname : '#acesso');
  }
  $$('[data-go]').forEach((b) => b.addEventListener('click', (e) => { e.preventDefault(); ir(b.dataset.go); $('.oc-seg').scrollIntoView({ behavior: 'smooth', block: 'start' }); }));

  /* ---------- Estado do pedido ---------- */
  function dados() {
    const f = new FormData(form);
    return {
      nome: (f.get('nome') || '').trim(), empresa: (f.get('empresa') || '').trim(), cargo: (f.get('cargo') || '').trim(),
      email: (f.get('email') || '').trim(), telefone: (f.get('telefone') || '').trim(),
      tecnologias: [...escolhidas], servicos: f.getAll('servicos'), setor: f.get('setor') || '', titulo: (f.get('titulo') || '').trim(), descricao: (f.get('descricao') || '').trim(),
      estagio: f.get('estagio') || '', prazo: f.get('prazo') || '', investimento: f.get('investimento') || '',
      nda: !!f.get('nda'), consentimento: !!f.get('consentimento'), site: f.get('site') || '',
    };
  }

  /* ---------- Prévia em JSON ---------- */
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  let anterior = [];
  function renderJSON() {
    const d = dados();
    const resumo = d.descricao.length > 90 ? d.descricao.slice(0, 90) + '…' : d.descricao;
    const obj = {
      cliente: { nome: d.nome || null, empresa: d.empresa || null, cargo: d.cargo || null, email: d.email || null },
      tecnologias: d.tecnologias,
      projeto: { titulo: d.titulo || null, descricao: resumo || null, servicos: d.servicos, setor: d.setor || null, estagio: d.estagio || null, prazo: d.prazo || null, investimento: d.investimento || null, nda: d.nda },
      anexos: anexos.map((f) => f.name),
      entrega: { formato: 'application/pdf', prazo_h: 24 },
    };
    const linhas = JSON.stringify(obj, null, 2).split('\n');
    const html = linhas.map((l, i) => {
      let h = esc(l)
        .replace(/^(\s*)("[^"]+")(:)/, '$1<span class="k">$2</span><span class="p">$3</span>')
        .replace(/: ("(?:[^"\\]|\\.)*")/, ': <span class="s">$1</span>')
        .replace(/^(\s*)("(?:[^"\\]|\\.)*")(,?)$/, '$1<span class="s">$2</span>$3')
        .replace(/: (-?\d+(?:\.\d+)?)/, ': <span class="n">$1</span>')
        .replace(/: (true|false|null)/, ': <span class="b">$1</span>');
      const mudou = anterior.length && anterior[i] !== l;
      return `<span class="l${mudou ? ' flash' : ''}">${h || ' '}</span>`;
    });
    html.unshift('<span class="l"><span class="c">// POST /api/orcamento</span></span>');
    $('#oc-code').innerHTML = html.join('');
    anterior = linhas;
    const pronto = d.nome.length > 1 && /\S+@\S+\.\S+/.test(d.email) && d.tecnologias.length && d.descricao.length >= 20;
    const st = $('#oc-state');
    st.textContent = pronto ? T.estado[1] : T.estado[0];
    st.classList.toggle('is-ok', !!pronto);
  }

  /* ---------- Validação por etapa ---------- */
  function marcar(el, ruim) { (el.closest('.oc-field, .oc-check') || el).classList.toggle('is-bad', ruim); }
  function validar(n) {
    const d = dados();
    const falhas = [];
    if (n === 1) {
      if (d.nome.length < 2) falhas.push(['nome', T.nome]);
      if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(d.email)) falhas.push(['email', T.email]);
    }
    if (n === 2 && !d.tecnologias.length) falhas.push(['tecnologias', T.tecnologias]);
    if (n === 3 && d.descricao.length < 20) falhas.push(['descricao', T.descricao]);
    if (n === 4 && !d.consentimento) falhas.push(['consentimento', T.consentimento]);
    $$('.is-bad', steps[n - 1]).forEach((e) => e.classList.remove('is-bad'));
    $('#oc-tech').classList.remove('is-bad');
    falhas.forEach(([campo]) => {
      if (campo === 'tecnologias') $('#oc-tech').classList.add('is-bad');
      else marcar(form.elements[campo], true);
    });
    err.textContent = falhas.length ? falhas[0][1] : '';
    if (falhas.length && falhas[0][0] !== 'tecnologias') form.elements[falhas[0][0]].focus();
    return !falhas.length;
  }

  function mostrar(n) {
    atual = n;
    steps.forEach((s, i) => s.classList.toggle('is-on', i === n - 1));
    marks.forEach((m, i) => { m.classList.toggle('is-on', i === n - 1); m.classList.toggle('is-done', i < n - 1); });
    bar.style.width = n * 25 + '%';
    btnBack.hidden = n === 1;
    btnNext.hidden = n === 4;
    btnSend.hidden = n !== 4;
    err.textContent = '';
    if (n === 4) revisar();
    const alvo = steps[n - 1].querySelector('input:not([type=hidden]):not(.oc-hp), textarea');
    if (alvo && n !== 2) setTimeout(() => alvo.focus({ preventScroll: true }), 60);
  }

  function revisar() {
    const d = dados();
    const linhas = [
      [T.rev[0], [d.nome, d.cargo, d.empresa].filter(Boolean).join(' · ')],
      [T.rev[1], d.email + (d.telefone ? ' · ' + d.telefone : '')],
      [T.rev[2], d.tecnologias.join(', ')],
      [T.rev2[0], d.servicos.map((s) => ROTULO.servicos[s]).join(', ') || '—'],
      [T.rev2[1], ROTULO.setor[d.setor] || '—'],
      [T.rev[3], d.titulo || '—'],
      [T.rev[4], d.descricao],
      [T.rev[5], [ROTULO.estagio[d.estagio], ROTULO.prazo[d.prazo]].filter(Boolean).join(' · ') || '—'],
      [T.rev[6], ROTULO.investimento[d.investimento] || '—'],
      [T.rev[7], d.nda ? T.ndaSim : T.ndaNao],
      [T.rev2[2], anexos.map((f) => f.name).join(', ') || '—'],
    ];
    const dl = $('#oc-review');
    dl.innerHTML = '';
    linhas.forEach(([k, v]) => { const div = document.createElement('div'); const dt = document.createElement('dt'); const dd = document.createElement('dd'); dt.textContent = k; dd.textContent = v; div.append(dt, dd); dl.append(div); });
  }

  btnNext.addEventListener('click', () => { if (validar(atual)) mostrar(atual + 1); });
  btnBack.addEventListener('click', () => mostrar(atual - 1));
  form.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.tagName === 'INPUT' && e.target !== busca && atual < 4) { e.preventDefault(); btnNext.click(); }
  });
  form.addEventListener('input', (e) => {
    if (e.target === busca || e.target === inFiles) return;
    if (e.target.name === 'descricao') $('#oc-count').textContent = e.target.value.length;
    if (e.target.closest('.is-bad')) e.target.closest('.is-bad').classList.remove('is-bad');
    err.textContent = '';
    renderJSON();
  });

  /* ---------- Envio ---------- */
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    for (let n = 1; n <= 4; n++) if (!validar(n)) { mostrar(n); validar(n); return; }
    const d = dados();
    btnSend.disabled = true;
    btnSend.textContent = T.enviando;
    try {
      const corpo = { ...d, anexos: await Promise.all(anexos.map(async (f) => ({ nome: f.name, base64: await paraBase64(f) }))) };
      const r = await fetch('/api/orcamento', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) {
        err.textContent = (EN ? T.falhaEnvio : j.erro || T.falhaEnvio) + (j.codigo ? ` (${j.codigo})` : '');
        (j.campos || []).forEach((c) => form.elements[c] && marcar(form.elements[c], true));
        return;
      }
      localStorage.setItem('sirius_orcamento', JSON.stringify({ email: d.email, protocolo: j.protocolo }));
      notificar(d, j.protocolo);
      concluir(j);
      if (typeof window.gtag === 'function') window.gtag('event', 'generate_lead', { form_name: 'orcamento' });
    } catch {
      err.textContent = T.falhaRede;
    } finally {
      btnSend.disabled = false;
      btnSend.innerHTML = T.enviar + ' <span aria-hidden="true">↗</span>';
    }
  });

  // Aviso por e-mail para a equipe (somente no site publicado).
  function notificar(d, protocolo) {
    if (LOCAL) return;
    fetch('https://formsubmit.co/ajax/eric@siriusdynamics.com.br', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        _subject: `Novo orçamento ${protocolo} — ${d.empresa || d.nome}`, _template: 'table', _captcha: 'false',
        protocolo, nome: d.nome, empresa: d.empresa, cargo: d.cargo, email: d.email, telefone: d.telefone,
        tecnologias: d.tecnologias.join(', '), servicos: d.servicos.map((s) => ROTULO_PT.servicos[s]).join(', '), setor: ROTULO_PT.setor[d.setor] || '',
        anexos: anexos.length ? anexos.map((f) => f.name).join(', ') + ' (ver no painel)' : '', titulo: d.titulo, descricao: d.descricao,
        estagio: ROTULO_PT.estagio[d.estagio] || '', prazo: ROTULO_PT.prazo[d.prazo] || '', investimento: ROTULO_PT.investimento[d.investimento] || '', nda: d.nda ? 'Sim' : 'Não', idioma: EN ? 'inglês' : 'português',
      }),
    }).catch(() => {});
  }

  function concluir(j) {
    form.hidden = true;
    $$('.oc-steps, .oc-progress').forEach((e) => (e.hidden = true));
    const done = $('#oc-done');
    done.hidden = false;
    $('#oc-proto').textContent = j.protocolo;
    $('#oc-t1').textContent = fmtData(j.criadoEm);
    $('#oc-t3').textContent = T.ate + fmtData(j.previstoAte);
    $('#oc-state').textContent = T.estado[2];
    $('#oc-state').classList.add('is-ok');
    done.focus();
    done.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  $('#oc-copy').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText($('#oc-proto').textContent); toast(T.copiado); } catch { toast(T.copiar); }
  });
  $('#oc-new').addEventListener('click', () => {
    form.reset(); form.hidden = false; $('#oc-done').hidden = true;
    $$('.oc-steps, .oc-progress').forEach((e) => (e.hidden = false));
    $('#oc-count').textContent = '0'; anterior = []; escolhidas.clear(); anexos.length = 0; busca.value = ''; area = 'pop';
    renderCats(); renderNuvem(); renderEscolhidas(); renderAnexos(); renderJSON(); mostrar(1);
  });

  /* ---------- Área do cliente ---------- */
  const acesso = $('#oc-access');
  acesso.protocolo.addEventListener('input', (e) => { e.target.value = e.target.value.toUpperCase().replace(/\s/g, ''); });
  acesso.addEventListener('submit', async (e) => {
    e.preventDefault();
    const ae = $('#oc-access-error');
    const email = acesso.email.value.trim(), protocolo = acesso.protocolo.value.trim();
    ae.textContent = '';
    if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email)) { ae.textContent = T.email; acesso.email.focus(); return; }
    if (!$('#oc-proto-field').hidden && !/^SD-\d{6}-[A-Z2-9]{5}$/.test(protocolo)) { ae.textContent = T.formatoProto; acesso.protocolo.focus(); return; }
    const btn = acesso.querySelector('button[type=submit]');
    btn.disabled = true;
    $('#oc-wait').hidden = true; $('#oc-viewer').hidden = true;
    try {
      const r = await fetch('/api/plano', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, protocolo }) });
      const j = await r.json().catch(() => ({}));
      if (j.status === 'pronto') abrirPlano(j);
      else if (j.status === 'em_preparo') aguardar(j.pedido);
      else ae.textContent = (EN ? (r.status === 404 ? 'We could not find a request with these details.' : T.falhaConsulta) : j.erro || T.falhaConsulta);
    } catch {
      ae.textContent = T.falhaRede2;
    } finally { btn.disabled = false; }
  });

  function aguardar(p) {
    const total = new Date(p.previstoAte) - new Date(p.criadoEm);
    const resta = Math.max(0, new Date(p.previstoAte) - Date.now());
    const h = Math.floor(resta / 3600e3), m = Math.floor((resta % 3600e3) / 60e3);
    $('#oc-left').textContent = resta > 0 ? `${h}h ${String(m).padStart(2, '0')}m` : T.emBreve;
    $('#oc-wait-txt').textContent = resta > 0 ? T.espera(p.protocolo, fmtData(p.criadoEm), fmtData(p.previstoAte)) : T.esperaFim(p.protocolo);
    $('#oc-wait').hidden = false;
    requestAnimationFrame(() => { $('#oc-ring').style.strokeDashoffset = String(326.7 * (1 - resta / total)); });
  }

  function abrirPlano(j) {
    const p = j.pedido;
    $('#oc-v-title').textContent = p.titulo ? `${T.plano} — ${p.titulo}` : T.plano;
    $('#oc-v-meta').textContent = `${p.protocolo} · ${(p.plano.bytes / 1024).toFixed(0)} KB · ${T.publicado} ${fmtData(p.plano.enviadoEm)}`;
    $('#oc-v-hash').textContent = p.plano.sha256;
    $('#oc-v-open').href = j.url;
    $('#oc-v-down').href = j.url;
    $('#oc-v-down').setAttribute('download', `Plano-${p.protocolo}.pdf`);
    $('#oc-v-frame').src = j.url + '#view=FitH';
    $('#oc-viewer').hidden = false;
    $('#oc-viewer').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /* ---------- Início ---------- */
  renderCats(); renderNuvem();
  renderJSON();
  if (location.hash === '#acesso') ir('acesso', false);
})();

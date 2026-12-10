/* Diário: lê data/index.json, data/dias/AAAA-MM-DD.json, data/lancamentos.json,
   data/coletor/precos (cotações e históricos do coletor) e, se houver, a planilha de data/config.json.
   Todo texto vindo dos dados entra por textContent. */
(function () {
'use strict';

var WD = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
var WDL = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
var MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
var MES3 = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
var TEMAS = [['tudo', 'Tudo'], ['mundo', 'Mundo'], ['brasil', 'Brasil'], ['jogos', 'Jogos'], ['tecnologia', 'Tecnologia'], ['financas', 'Finanças']];
var TEMA_NOME = { mundo: 'Mundo', brasil: 'Brasil', jogos: 'Jogos', tecnologia: 'Tecnologia', financas: 'Finanças', fundo: 'Em profundidade' };
var SUBS = {
  jogos: [['noticias', 'Notícias'], ['lancamentos', 'Lançamentos'], ['estudios', 'Estúdios'], ['desenvolvimento', 'Desenvolvimento'], ['plataformas', 'Plataformas e regulação']],
  tecnologia: [['hardware', 'Hardware'], ['software', 'Software e Linux'], ['pesquisa', 'Pesquisa'], ['ia', 'IA']],
  financas: [['portfolio', 'Portfólio'], ['mercado', 'Mercado'], ['fool', 'Motley Fool']]
};
/* seções do formato antigo → tema e subseção */
var ANTIGO = { tech: ['tecnologia', ''], ia: ['tecnologia', 'ia'], portfolio: ['financas', 'portfolio'], fool: ['financas', 'fool'], lancamentos: ['jogos', 'lancamentos'], fundo: ['fundo', ''] };
var ED_NOME = { manha: 'manhã', noite: 'noite', avulso: 'edição avulsa' };
var CORES = ['#E6EEEC', '#F2B632', '#9AA2FF', '#5FD3B0', '#F29A85', '#7FC4D0', '#D7A6E8', '#B8C76A'];
var PAINEL = [['SPY', 'S&P 500'], ['QQQ', 'Nasdaq 100'], ['USD/BRL', 'Dólar'], ['EUR/BRL', 'Euro'], ['BTC/USD', 'Bitcoin'], ['XAU/USD', 'Ouro'], ['XAG/USD', 'Prata'], ['XBR/USD', 'Brent']];
var GRUPOS = [['etf', 'Índices, por ETF'], ['cambio', 'Câmbio'], ['commodity', 'Commodities'], ['cripto', 'Cripto'], ['acao', 'Ações']];
var IC = {
  dia: 'M5 6h14M5 12h14M5 18h9',
  lancamentos: 'M12 3l2.6 5.6 6 .8-4.4 4.2 1.1 6-5.3-3-5.3 3 1.1-6L3.4 9.4l6-.8z',
  mercado: 'M4 18l5-6 4 3 7-9',
  calendario: 'M6 5h12a2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V7a2 2 0 012-2zM4 10h16M9 3v4M15 3v4'
};
var VISTAS = [['dia', 'O dia'], ['lancamentos', 'Lançamentos'], ['mercado', 'Mercado'], ['calendario', 'Calendário']];

var S = {
  vista: 'dia', dia: null, tema: 'tudo', sub: '', soNao: false, aberto: null, busca: '', tudoAberto: false,
  dias: [], docs: {}, lanc: null, cot: null, cotHora: null, hist: {}, vivo: null,
  mesMini: null, mesLanc: null, mesCal: null, porte: 'todos', genero: '', soAcomp: false,
  medida: 'pct', periodo: 30, marcados: null, todasAcoes: false
};
var $ = function (id) { return document.getElementById(id); };

/* ---------- utilidades ---------- */
function el(tag, attrs, kids) {
  var n = document.createElement(tag), k;
  for (k in attrs || {}) {
    if (attrs[k] == null || attrs[k] === false) continue;
    if (k === 'class') n.className = attrs[k];
    else if (k === 'text') n.textContent = attrs[k];
    else if (k.slice(0, 2) === 'on') n.addEventListener(k.slice(2), attrs[k]);
    else n.setAttribute(k, attrs[k] === true ? '' : attrs[k]);
  }
  (kids || []).forEach(function (c) { if (c != null) n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
  return n;
}
function svgEl(tag, attrs, text) {
  var n = document.createElementNS('http://www.w3.org/2000/svg', tag), k;
  for (k in attrs || {}) n.setAttribute(k, attrs[k]);
  if (text != null) n.textContent = text;
  return n;
}
function icone(nome, tam) {
  var s = svgEl('svg', { 'aria-hidden': 'true', width: tam || 17, height: tam || 17, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linejoin': 'round' });
  s.appendChild(svgEl('path', { d: IC[nome] }));
  return s;
}
function limpa(n) { while (n.firstChild) n.removeChild(n.firstChild); return n; }
function p2(n) { return (n < 10 ? '0' : '') + n; }
function iso(d) { return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); }
function dt(s) { var a = s.split('-'); return new Date(+a[0], +a[1] - 1, +a[2] || 1); }
function soma(s, n) { var d = dt(s); d.setDate(d.getDate() + n); return iso(d); }
function hojeISO() { return iso(new Date()); }
function ddmm(s) { return s.slice(8, 10) + '/' + s.slice(5, 7); }
function porExtenso(s) { var d = dt(s); return WDL[d.getDay()] + ', ' + d.getDate() + ' de ' + MES[d.getMonth()] + ' de ' + d.getFullYear(); }
function norm(t) { return (t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }
function hash(t) { var h = 5381, i; for (i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }
function num(v, casas) {
  if (v == null || isNaN(v)) return '–';
  var c = casas != null ? casas : (Math.abs(v) >= 1000 ? 0 : 2);
  return v.toLocaleString('pt-BR', { minimumFractionDigits: c, maximumFractionDigits: c });
}
function varTxt(v) { return v == null || isNaN(v) ? '–' : (v >= 0 ? '▲ ' : '▼ ') + num(Math.abs(v), 2) + '%'; }
function varCls(v) { return v == null || isNaN(v) ? 'mut' : (v >= 0 ? 'sobe' : 'desce'); }
function guarda(k, v) { try { localStorage.setItem('diario.' + k, JSON.stringify(v)); } catch (e) { /* sem armazenamento: segue em memória */ } }
function pega(k, padrao) { try { var v = localStorage.getItem('diario.' + k); return v == null ? padrao : JSON.parse(v); } catch (e) { return padrao; } }
function json(url) { return fetch(url, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(url + ' ' + r.status); return r.json(); }); }

/* ---------- leitura (por aparelho) ---------- */
var LIDAS = pega('lidas', {});
function lida(it) { return !!LIDAS[it.id]; }
function marca(its) { its.forEach(function (it) { LIDAS[it.id] = 1; }); guarda('lidas', LIDAS); }
var VISITA_ANT = (function () {
  var agora = Date.now(), atual = pega('visita', 0), ant = pega('visitaAnt', 0);
  if (agora - atual > 30 * 60 * 1000) { ant = atual; guarda('visitaAnt', ant); guarda('visita', agora); }
  return ant;
})();

/* ---------- dias ---------- */
function preparaDoc(doc) {
  var its = [], acomp = [], temPeso = false;
  (doc.secoes || []).forEach(function (sec) {
    (sec.items || []).forEach(function (raw) {
      var m = ANTIGO[sec.id] || [sec.id, ''];
      var it = Object.assign({}, raw, { tema: m[0], sub: raw.sub || m[1] || '', dia: doc.data, id: doc.data + ':' + hash(norm(raw.t)) });
      if (raw.peso != null) temPeso = true;
      if (sec.id === 'acompanhar') acomp.push(it); else its.push(it);
    });
  });
  if (!temPeso) { /* dias gravados antes do campo peso: destaque = fundo + a primeira de cada tema */
    var visto = {};
    its.forEach(function (it) {
      if (it.tema === 'fundo') it.peso = 1;
      else if (!visto[it.tema + it.ed] && it.sub !== 'lancamentos' && it.sub !== 'fool') { visto[it.tema + it.ed] = 1; it.peso = 1; }
    });
  }
  doc._its = its; doc._acomp = acomp;
  doc._more = [];
  (doc.secoes || []).forEach(function (sec) {
    var m = ANTIGO[sec.id] || [sec.id, ''];
    ((sec.more || {}).rows || []).forEach(function (r) { doc._more.push({ t: r[0], s: r[1], url: r[2], v: r[3], tema: m[0] }); });
  });
  return doc;
}
function carregaDia(d) {
  if (S.docs[d]) return Promise.resolve(S.docs[d]);
  return json('data/dias/' + d + '.json').then(function (doc) { S.docs[d] = preparaDoc(doc); return S.docs[d]; })
    .catch(function () { S.docs[d] = preparaDoc({ data: d, edicoes: [], secoes: [], _erro: true }); return S.docs[d]; });
}
function carregaTodos() { return Promise.all(S.dias.map(carregaDia)); }
function temDia(d) { return S.dias.indexOf(d) >= 0; }
function rotuloTema(it) {
  var t = TEMA_NOME[it.tema] || it.tema, s = '';
  (SUBS[it.tema] || []).forEach(function (x) { if (x[0] === it.sub) s = x[1]; });
  return s ? t + ', ' + (s === 'IA' || s === 'Motley Fool' ? s : s.toLowerCase()) : t;
}
function ehPrimaria(it) { return (it.src || []).some(function (f) { return f[2]; }); }

/* ---------- rota ---------- */
function rota() {
  var h = location.hash.replace(/^#/, '').split('/');
  var v = h[0] || 'dia';
  if (!VISTAS.some(function (x) { return x[0] === v; })) v = 'dia';
  if (v !== S.vista) window.scrollTo(0, 0);
  S.vista = v;
  if (v === 'dia') {
    var d = h[1] && temDia(h[1]) ? h[1] : (S.dia && temDia(S.dia) ? S.dia : S.dias[S.dias.length - 1]);
    if (d !== S.dia) { S.tudoAberto = false; }
    S.dia = d; S.aberto = h[2] ? d + ':' + h[2] : null;
  }
  desenha();
}
function vai(d, it) { location.hash = 'dia/' + d + (it ? '/' + it.id.split(':')[1] : ''); }

/* ---------- desenho geral ---------- */
function desenha() {
  document.body.className = 'v-' + S.vista + (S.vista === 'dia' && S.aberto ? ' leitor' : '');
  navs();
  $('ticker').hidden = !S.cot;
  $('busca-caixa').style.visibility = S.vista === 'dia' ? '' : 'hidden';
  if (S.vista === 'dia') return vistaDia();
  /* a régua e a faixa ficam em todas as seções, para o conteúdo não mudar de altura */
  if (S.dias.length) { var jan = janelaDias(); Promise.all(jan.filter(temDia).map(carregaDia)).then(function () { if (S.vista !== 'dia') regua(jan); }); }
  if (S.vista === 'lancamentos') vistaLanc();
  else if (S.vista === 'mercado') vistaMercado();
  else vistaCalendario();
  paineis();
}
function navs() {
  [$('secoes'), $('barra')].forEach(function (alvo, i) {
    limpa(alvo);
    VISTAS.forEach(function (v) {
      alvo.appendChild(el('a', { class: (i ? '' : 'nav') + (S.vista === v[0] ? ' sel' : ''), href: '#' + v[0], 'aria-current': S.vista === v[0] ? 'page' : null }, [icone(v[0], i ? 20 : 17), v[1]]));
    });
  });
}

/* ---------- O dia ---------- */
function vistaDia() {
  if (!S.dia) {
    $('topo-sub').textContent = '';
    limpa($('meio')).appendChild(el('div', { class: 'vazio', text: 'Ainda não há nenhum dia gravado. A primeira edição aparece aqui depois que a tarefa do briefing rodar.' }));
    limpa($('direita')); paineis(); return;
  }
  $('topo-sub').textContent = porExtenso(S.dia);
  var janela = janelaDias();
  Promise.all(janela.filter(temDia).concat(temDia(S.dia) ? [S.dia] : []).map(carregaDia)).then(function () {
    regua(janela);
    if (S.busca) resultadoBusca(); else listaDia();
    leitor(); paineis();
  });
}
function janelaDias() {
  var ult = S.dias[S.dias.length - 1], fim = ult > hojeISO() ? ult : hojeISO(), ref = S.dia || ult, janela = [];
  if (ref < soma(fim, -9)) fim = soma(ref, 4) > fim ? fim : soma(ref, 4);
  for (var i = 9; i >= 0; i--) janela.push(soma(fim, -i));
  return janela;
}
function regua(janela) {
  var r = limpa($('regua')); r.className = '';
  janela.forEach(function (d) {
    var doc = S.docs[d], tem = temDia(d) && doc, D = dt(d);
    var naoLidas = tem ? doc._its.filter(function (it) { return !lida(it); }).length : 0;
    var eds = tem ? doc.edicoes.map(function (e) { return e.tipo; }) : [];
    var pm = el('span', { class: 'pip' + (eds.indexOf('manha') >= 0 || eds.indexOf('avulso') >= 0 ? (naoLidas ? ' tem' : ' lido') : '') });
    var pn = el('span', { class: 'pip' + (eds.indexOf('noite') >= 0 ? (naoLidas ? ' tem' : ' lido') : '') });
    var rot = WDL[D.getDay()] + ', ' + D.getDate() + ' de ' + MES[D.getMonth()] + (tem ? ', ' + eds.length + (eds.length === 1 ? ' edição' : ' edições') + (naoLidas ? ', ' + naoLidas + ' por ler' : '') : ', sem edição');
    var kids = [el('span', { class: 'wd', text: WD[D.getDay()] }), el('span', { class: 'n', text: String(D.getDate()) }),
      el('span', { class: 'ps' }, [pm, pn, el('span', { text: naoLidas ? naoLidas + ' por ler' : '' })])];
    r.appendChild(tem ? el('a', { class: 'rd' + (d === S.dia && S.vista === 'dia' ? ' sel' : ''), href: '#dia/' + d, 'aria-label': rot, 'aria-current': d === S.dia ? 'date' : null }, kids)
      : el('span', { class: 'rd sem', 'aria-label': rot }, kids));
  });
  r.appendChild(el('a', { class: 'mes', href: '#calendario', 'aria-label': 'Abrir o calendário do mês' }, [icone('calendario', 16), 'Mês']));
}
function refaz() { if (S.aberto && window.matchMedia('(min-width:1181px)').matches) { S.aberto = null; history.replaceState(null, '', '#dia/' + S.dia); } listaDia(); leitor(); }
function filtra(its) {
  return its.filter(function (it) {
    if (S.tema !== 'tudo' && it.tema !== S.tema) return false;
    if (S.sub && it.sub !== S.sub) return false;
    return true;
  });
}
function listaDia() {
  var doc = S.docs[S.dia], m = limpa($('meio'));
  /* abas */
  var abas = el('div', { class: 'abas', role: 'tablist', 'aria-label': 'Temas' });
  TEMAS.forEach(function (t) {
    abas.appendChild(el('button', { class: 'aba', role: 'tab', 'aria-selected': String(S.tema === t[0]), text: t[1], onclick: function () { S.tema = t[0]; S.sub = ''; S.tudoAberto = false; refaz(); } }));
  });
  m.appendChild(abas);
  var subsTem = (SUBS[S.tema] || []).filter(function (s) { return doc._its.some(function (it) { return it.tema === S.tema && it.sub === s[0]; }); });
  if (subsTem.length > 1) {
    var sb = el('div', { class: 'abas sub', role: 'tablist', 'aria-label': 'Subseções' });
    [['', 'Todas']].concat(subsTem).forEach(function (s) {
      sb.appendChild(el('button', { class: 'aba', role: 'tab', 'aria-selected': String(S.sub === s[0]), text: s[1], onclick: function () { S.sub = s[0]; refaz(); } }));
    });
    m.appendChild(sb);
  } else if (S.sub) S.sub = '';
  var its = filtra(doc._its), lidasN = its.filter(lida).length;
  var pg = el('div', { class: 'prog' }, [
    el('span', { text: its.length ? lidasN + ' de ' + its.length + ' lidas' : 'Nenhuma notícia aqui' }),
    el('span', { class: 'tr' }, [el('span', { style: 'width:' + (its.length ? Math.round(100 * lidasN / its.length) : 0) + '%' })]),
    el('span', { class: 'esp' }),
    el('label', {}, [el('input', { type: 'checkbox', checked: S.soNao || null, onchange: function (e) { S.soNao = e.target.checked; refaz(); } }), 'Só não lidas'])
  ]);
  m.appendChild(pg);
  var bl = el('div', { class: 'blocos' }); m.appendChild(bl);
  if (doc._erro) { bl.appendChild(el('div', { class: 'vazio', text: 'O arquivo deste dia não abriu. Recarregue a página para tentar de novo.' })); return; }

  /* resumo do dia */
  if (S.tema === 'tudo' && doc.edicoes.length) {
    var eds = doc.edicoes.slice(), ul = el('ul', { class: 'tldr' }), n = 0;
    eds.slice().reverse().forEach(function (e, i) {
      (e.tldr || []).forEach(function (linha) {
        n++; ul.appendChild(el('li', {}, [linha, eds.length > 1 && i === 0 ? el('span', { class: 'new', text: ED_NOME[e.tipo] || e.tipo }) : null]));
      });
    });
    bl.appendChild(el('section', {}, [
      el('div', { class: 'bh' }, [el('h2', { text: 'O dia em resumo' }), el('span', { text: eds.map(function (e) { return ED_NOME[e.tipo] || e.tipo; }).join(' e ') + ', ' + n + (n === 1 ? ' ponto' : ' pontos') })]), ul]));
  }
  /* destaques por edição, da mais nova para a mais velha */
  var vis = S.soNao ? its.filter(function (it) { return !lida(it) || it.id === S.aberto; }) : its;
  var ordem = [];
  doc.edicoes.slice().reverse().forEach(function (e) {
    var leads = vis.filter(function (it) { return it.peso === 1 && it.ed === e.tipo; });
    if (!leads.length) return;
    var quando = new Date(S.dia + 'T' + (e.hora || '00:00') + ':00').getTime();
    var nova = quando > VISITA_ANT && leads.some(function (it) { return !lida(it); }) && S.dia >= soma(hojeISO(), -1);
    var naoL = leads.filter(function (it) { return !lida(it); });
    var sec = el('section', {}, [el('div', { class: 'bh' }, [
      el('h2', { text: nova ? 'Novo desde a sua última leitura' : 'Destaques da ' + (ED_NOME[e.tipo] || e.tipo) }),
      el('span', { text: (nova ? 'edição da ' + (ED_NOME[e.tipo] || e.tipo) + ', ' : '') + (e.hora || '') }),
      el('span', { class: 'esp' }),
      naoL.length ? el('button', { class: 'lk', text: naoL.length === 1 ? 'Marcar como lida' : 'Marcar as ' + naoL.length + ' como lidas', onclick: function () { marca(naoL); vistaDia(); } }) : null
    ])]);
    leads.forEach(function (it) { sec.appendChild(linhaItem(it, true)); ordem.push(it); });
    bl.appendChild(sec);
  });
  /* o resto */
  var resto = vis.filter(function (it) { return it.peso !== 1; });
  var semEd = vis.filter(function (it) { return it.peso === 1 && !doc.edicoes.some(function (e) { return e.tipo === it.ed; }); });
  resto = semEd.concat(resto);
  var mais = doc._more.filter(function (r) { return S.tema === 'tudo' || r.tema === S.tema; });
  if (S.sub) mais = [];
  if (resto.length || mais.length) {
    var sec2 = el('section', {}, [el('div', { class: 'bh' }, [el('h2', { text: ordem.length ? 'O resto do dia' : 'Notícias' }),
      el('span', { text: resto.length + (resto.length === 1 ? ' notícia' : ' notícias') + (mais.length ? ' e ' + mais.length + ' manchetes não checadas' : '') })])]);
    var corte = S.tudoAberto || S.tema !== 'tudo' ? resto.length : Math.min(resto.length, 8);
    resto.slice(0, corte).forEach(function (it) { sec2.appendChild(linhaItem(it, false)); ordem.push(it); });
    var falta = resto.length - corte;
    if (falta > 0 || (mais.length && !S.tudoAberto)) {
      var txt = falta > 0 ? 'Mostrar as outras ' + falta + (mais.length ? ' e as ' + mais.length + ' manchetes não checadas' : '') : 'Mostrar as ' + mais.length + ' manchetes não checadas';
      sec2.appendChild(el('button', { class: 'lk mais', text: txt, onclick: function () { S.tudoAberto = true; refaz(); } }));
    } else if (mais.length) {
      sec2.appendChild(el('div', { class: 'bh', style: 'margin-top:22px' }, [el('h2', { text: 'Manchetes não checadas' }), el('span', { text: 'só o título foi visto; o link abre o veículo' })]));
      mais.forEach(function (r) {
        sec2.appendChild(el('a', { class: 'mr', href: r.url, target: '_blank', rel: 'noopener' }, [el('b', { text: r.t }), el('span', { text: [r.s, r.v].filter(Boolean).join(' ') })]));
      });
    }
    bl.appendChild(sec2);
  }
  if (!ordem.length && !mais.length) bl.appendChild(el('div', { class: 'vazio', style: 'padding:10px 0', text: S.soNao && its.length ? 'Tudo lido por aqui.' : 'Nenhuma notícia nesta seção neste dia.' }));
  var rod = doc.edicoes.map(function (e) { return e.rodape; }).filter(Boolean);
  if (S.tema === 'tudo' && rod.length) bl.appendChild(el('div', { class: 'rodape' }, [el('b', { text: 'O que ficou menos coberto. ' }), rod.join(' ')]));
  S._ordem = ordem;
  /* no computador, abre a primeira não lida ao lado */
  if (!S.aberto && window.matchMedia('(min-width:1181px)').matches) {
    var prim = ordem.filter(function (it) { return !lida(it); })[0] || ordem[0];
    if (prim) { S._auto = prim.id; marcaAberto(); }
  } else S._auto = null;
}
function linhaItem(it, lead) {
  var ab = it.id === (S.aberto || S._auto);
  var meta = el('span', { class: 'rm' }, [el('span', { text: rotuloTema(it) }),
    it.flag ? el('span', { class: 'tag', text: it.flag }) : null,
    ehPrimaria(it) ? el('span', { text: 'fonte primária' }) : null,
    it.pub && it.pub !== it.dia ? el('span', { text: 'publicada em ' + ddmm(it.pub) }) : null,
    lida(it) ? el('span', { text: 'lida' }) : null]);
  var corpo = lead
    ? el('span', {}, [el('span', { class: 'lt', text: it.t }), el('span', { class: 'lc', text: it.s }), meta])
    : el('span', { class: 'ct' }, [it.t, el('small', { text: rotuloTema(it) })]);
  return el('button', { class: (lead ? 'ld' : 'cr') + (lida(it) ? ' lida' : '') + (ab ? ' ab' : ''), 'data-id': it.id, 'aria-label': (lida(it) ? '' : 'Não lida: ') + it.t, onclick: function () { vai(it.dia, it); } },
    [el('span', { class: 'dot' }), corpo]);
}
function marcaAberto() {
  var id = S.aberto || S._auto;
  Array.prototype.forEach.call($('meio').querySelectorAll('[data-id]'), function (b) { b.classList.toggle('ab', b.getAttribute('data-id') === id); });
}
function achaItem(id) {
  var doc = S.docs[id.split(':')[0]]; if (!doc) return null;
  return doc._its.concat(doc._acomp).filter(function (it) { return it.id === id; })[0] || null;
}

/* ---------- leitor ---------- */
function leitor() {
  var d = limpa($('direita')), id = S.aberto || S._auto, it = id && achaItem(id);
  if (!it) {
    d.appendChild(el('div', { class: 'vazio', style: 'padding:30px 0', text: S.busca ? 'Escolha um resultado para ler aqui.' : 'Escolha uma notícia na lista para ler aqui.' }));
    return;
  }
  if (S.aberto && !lida(it)) { marca([it]); setTimeout(function () { var b = $('meio').querySelector('[data-id="' + it.id + '"]'); if (b) b.classList.add('lida'); }, 0); }
  var ordem = S._ordem || [], pos = ordem.map(function (x) { return x.id; }).indexOf(it.id);
  var ant = pos > 0 ? ordem[pos - 1] : null;
  var prox = ordem.filter(function (x, i) { return i > pos && !lida(x); })[0] || ordem.filter(function (x) { return !lida(x) && x.id !== it.id; })[0];
  var a = el('article', { class: 'lei' });
  a.appendChild(el('div', { class: 'lei-m' }, [
    el('button', { class: 'b1 fechar', text: 'Voltar à lista', onclick: function () { vai(S.dia); } }),
    el('span', { text: rotuloTema(it) }), it.ed ? el('span', { text: 'edição da ' + (ED_NOME[it.ed] || it.ed) }) : null,
    it.flag ? el('span', { class: 'tag', text: it.flag }) : null,
    el('span', { class: 'esp' }),
    el('button', { class: 'b1', text: 'Anterior', disabled: !ant || null, onclick: function () { if (ant) vai(ant.dia, ant); } }),
    el('button', { class: 'b2', text: 'Próxima não lida', disabled: !prox || null, onclick: function () { if (prox) vai(prox.dia, prox); } })
  ]));
  a.appendChild(el('h1', { text: it.t }));
  a.appendChild(el('p', { class: 'abre', text: it.s }));
  if (!S.aberto && !lida(it)) a.appendChild(el('button', { class: 'lk', style: 'align-self:flex-start', text: 'Marcar como lida', onclick: function () { marca([it]); vistaDia(); } }));
  if ((it.p || []).length) a.appendChild(el('div', { class: 'txt' }, it.p.map(function (t) { return el('p', { text: t }); })));
  if ((it.d || []).length) a.appendChild(el('ul', {}, it.d.map(function (t) { return el('li', { text: t }); })));
  if (it.why) a.appendChild(el('div', { class: 'pv' }, [el('div', { class: 'cx-t', text: 'Pra você' }), el('div', { text: it.why })]));
  if (it.next || it.gap) a.appendChild(el('div', { class: 'cxs' }, [
    it.next ? el('div', { class: 'cx' }, [el('div', { class: 'cx-t', text: 'O que observar' }), el('div', { text: it.next })]) : null,
    it.gap ? el('div', { class: 'cx nv' }, [el('div', { class: 'cx-t', text: 'Não verificado' }), el('div', { text: it.gap })]) : null]));
  if ((it.src || []).length) a.appendChild(el('div', { class: 'fts' }, [el('div', { class: 'cx-t', text: 'Fontes' })].concat(it.src.map(function (f) {
    return el('a', { href: f[1], target: '_blank', rel: 'noopener', text: f[0] + (f[2] ? ', fonte primária' : '') });
  }))));
  /* mesmo assunto em outros dias */
  var outros = [];
  if (it.fio) Object.keys(S.docs).sort().reverse().forEach(function (dia) {
    S.docs[dia]._its.forEach(function (x) { if (x.fio === it.fio && x.id !== it.id) outros.push(x); });
  });
  if (it.fio) a.appendChild(el('div', { class: 'outros' }, [el('div', { class: 'cx-t', text: 'Este assunto em outros dias' })].concat(
    outros.length ? outros.slice(0, 8).map(function (x) { return el('button', { class: 'lk', style: 'text-align:left;font-size:14.5px', text: ddmm(x.dia) + ' · ' + x.t, onclick: function () { vai(x.dia, x); } }); })
      : [el('span', { class: 'mut', text: 'Primeira notícia deste assunto nos dias já abertos.' })])));
  d.appendChild(a);
  if (S.aberto) d.scrollTop = 0;
  marcaAberto();
}

/* ---------- busca ---------- */
function resultadoBusca() {
  var m = limpa($('meio')), q = norm(S.busca), bl = el('div', { class: 'blocos' });
  m.appendChild(bl);
  bl.appendChild(el('div', { class: 'vazio', style: 'padding:0', text: 'Procurando em ' + S.dias.length + ' dias…' }));
  carregaTodos().then(function () {
    if (norm(S.busca) !== q) return;
    limpa(bl); var total = 0, ordem = [];
    S.dias.slice().reverse().forEach(function (d) {
      var ach = S.docs[d]._its.filter(function (it) { return norm([it.t, it.s].concat(it.d || [], it.p || []).join(' ')).indexOf(q) >= 0; });
      if (!ach.length) return;
      total += ach.length;
      var sec = el('section', {}, [el('div', { class: 'bh' }, [el('h2', { text: porExtenso(d) })])]);
      ach.forEach(function (it) { sec.appendChild(linhaItem(it, false)); ordem.push(it); });
      bl.appendChild(sec);
    });
    S._ordem = ordem;
    bl.insertBefore(el('div', { class: 'bh' }, [el('h2', { text: total ? total + (total === 1 ? ' resultado' : ' resultados') + ' para “' + S.busca + '”' : 'Nada encontrado para “' + S.busca + '”' }),
      el('span', { class: 'esp' }), el('button', { class: 'lk', text: 'Limpar a busca', onclick: function () { S.busca = ''; $('busca').value = ''; vistaDia(); } })]), bl.firstChild);
  });
}

/* ---------- painéis da esquerda ---------- */
function paineis() {
  var p = limpa($('paineis'));
  if (S.dias.length) p.appendChild(miniCal());
  if (S.cot && S.vista !== 'mercado') {
    var pn = el('div', { class: 'pn' }, [el('div', { class: 'ph', text: 'Índices, câmbio e commodities' })]);
    PAINEL.forEach(function (x) {
      var c = cotDe(x[0]); if (!c) return;
      pn.appendChild(el('div', { class: 'pl' }, [el('span', { class: 'esp', text: x[1] }), el('b', { text: num(c.preco) }), el('span', { class: 'v ' + varCls(c.variacao_pct), text: varTxt(c.variacao_pct) })]));
    });
    pn.appendChild(el('div', { class: 'nota', text: 'S&P 500 e Nasdaq pelos ETFs SPY e QQQ. ' + S.cotHora }));
    p.appendChild(pn);
  }
  var ult = S.docs[S.dias[S.dias.length - 1]];
  var prox = proximosDias(ult);
  if (prox.length) p.appendChild(el('div', { class: 'pn' }, [el('div', { class: 'ph', text: 'Próximos dias' })].concat(prox.map(function (r) {
    return el('div', { class: 'pl' }, [el('b', { class: 'q', text: r[0] }), el('span', { text: r[1] })]);
  }))));
  if (ult && ult._acomp.length) p.appendChild(el('div', { class: 'pn' }, [el('div', { class: 'ph', text: 'Em acompanhamento' })].concat(ult._acomp.map(function (it) {
    return el('button', { class: 'fio', text: it.t, onclick: function () { vai(it.dia, it); } });
  }))));
}
function proximosDias(doc) {
  var hoje = hojeISO(), mapa = {}, saida = [];
  function poe(d, txt, nome) {
    if (d < hoje || d > soma(hoje, 10)) return;
    var l = mapa[d] = mapa[d] || [];
    /* jogo que a agenda da edição já cita não entra de novo */
    if (nome && l.some(function (x) { return norm(x).indexOf(norm(nome).split(/[:(-]/)[0].trim()) >= 0; })) return;
    l.push(txt);
  }
  if (doc) (doc.secoes || []).forEach(function (sec) {
    (sec.week || []).forEach(function (r) {
      var m = /(\d{2})\/(\d{2})/.exec(r[0]); if (!m) return;
      var ano = doc.data.slice(0, 4), d = ano + '-' + m[2] + '-' + m[1];
      if (d < soma(doc.data, -60)) d = (+ano + 1) + '-' + m[2] + '-' + m[1];
      poe(d, r[1]);
    });
  });
  if (S.lanc) Object.keys(S.lanc.jogos).forEach(function (k) { var j = S.lanc.jogos[k]; if ((j.data || '').length === 10) poe(j.data, j.nome + '.', j.nome); });
  Object.keys(mapa).sort().slice(0, 5).forEach(function (d) { var D = dt(d); var l = mapa[d]; saida.push([WD[D.getDay()] + ' ' + D.getDate(), l.slice(0, 3).join(' ') + (l.length > 3 ? ' E mais ' + (l.length - 3) + '.' : '')]); });
  return saida;
}
function miniCal() {
  var ult = S.dias[S.dias.length - 1], ref = S.mesMini || (S.vista === 'dia' && S.dia ? S.dia : ult).slice(0, 7);
  var D = dt(ref + '-01'), prim = S.dias[0].slice(0, 7), fim = ult.slice(0, 7) > hojeISO().slice(0, 7) ? ult.slice(0, 7) : hojeISO().slice(0, 7);
  function muda(n) { var x = new Date(D.getFullYear(), D.getMonth() + n, 1); S.mesMini = iso(x).slice(0, 7); paineis(); }
  var g = el('div', { class: 'mc' });
  ['d', 's', 't', 'q', 'q', 's', 's'].forEach(function (h) { g.appendChild(el('span', { class: 'h', text: h })); });
  for (var i = 0; i < D.getDay(); i++) g.appendChild(el('span'));
  var n = new Date(D.getFullYear(), D.getMonth() + 1, 0).getDate();
  for (var d = 1; d <= n; d++) {
    var s = ref + '-' + p2(d);
    g.appendChild(temDia(s) ? el('a', { href: '#dia/' + s, class: s === S.dia && S.vista === 'dia' ? 'sel' : '', text: String(d), 'aria-label': d + ' de ' + MES[D.getMonth()] + ', com edição' }) : el('span', { text: String(d) }));
  }
  return el('div', { class: 'pn' }, [
    el('div', { class: 'mch' }, [el('div', { class: 'ph', text: MES[D.getMonth()] + (D.getFullYear() !== new Date().getFullYear() ? ' de ' + D.getFullYear() : '') }),
      el('button', { 'aria-label': 'Mês anterior', text: '‹', disabled: ref <= prim || null, onclick: function () { muda(-1); } }),
      el('button', { 'aria-label': 'Próximo mês', text: '›', disabled: ref >= fim || null, onclick: function () { muda(1); } })]),
    g, el('div', { class: 'nota', text: 'Dias marcados têm edição.' })]);
}

/* ---------- cotações ---------- */
function cotDe(simb) {
  if (!S.cot) return null;
  var c = S.cot[simb]; if (!c) return null;
  var v = S.vivo && S.vivo[simb];
  return v ? Object.assign({}, c, { preco: v.preco, variacao_pct: v.var != null ? v.var : c.variacao_pct }) : c;
}
function carregaCot() {
  var base = hojeISO(), tenta = [];
  for (var i = 0; i < 9; i++) tenta.push(soma(base, -i));
  function prox() {
    if (!tenta.length) return Promise.resolve(null);
    var d = tenta.shift();
    return fetch('data/coletor/precos/' + d + '.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : prox(); }).catch(prox);
  }
  return prox().then(function (runs) {
    if (!runs || !runs.length) return;
    var run = runs[runs.length - 1], mapa = {};
    run.cotacoes.forEach(function (c) { if (c.status === 'ok' && c.preco != null) mapa[c.simbolo] = c; });
    S.cot = mapa;
    var h = new Date(run.coletado_em);
    S.cotHora = 'Lido às ' + p2(h.getHours()) + ':' + p2(h.getMinutes()) + ' de ' + p2(h.getDate()) + '/' + p2(h.getMonth() + 1) + '.';
    ticker();
  });
}
function ticker() {
  var tk = limpa($('tk')), acoes = Object.keys(S.cot).map(cotDe).filter(function (c) { return c.tipo === 'acao'; });
  if (!acoes.length) return;
  for (var k = 0; k < 2; k++) acoes.forEach(function (c) {
    tk.appendChild(el('span', { 'aria-hidden': k ? 'true' : null }, [c.simbolo + ' ', el('b', { text: num(c.preco, 2) }), ' ', el('span', { class: varCls(c.variacao_pct), text: varTxt(c.variacao_pct) })]));
  });
  tk.style.animationDuration = Math.max(40, acoes.length * 3.2) + 's';
  $('ticker').hidden = false;
}
function carregaVivo() {
  return json('data/config.json').then(function (cfg) {
    if (!cfg.planilha_id) return;
    return new Promise(function (ok) {
      var nome = 'diarioPlanilha' + Date.now(), s = document.createElement('script');
      var fim = setTimeout(function () { ok(); }, 8000);
      window[nome] = function (resp) {
        clearTimeout(fim);
        try {
          var vivo = {};
          resp.table.rows.forEach(function (r) {
            var c = r.c, simb = c[0] && c[0].v, preco = c[2] && c[2].v, vr = c[3] && c[3].v;
            if (simb && typeof preco === 'number') vivo[simb] = { preco: preco, var: typeof vr === 'number' ? vr : null };
          });
          if (Object.keys(vivo).length) { S.vivo = vivo; S.cot = S.cot || {};
            /* ações que só a planilha tem entram na faixa e na lista, sem histórico */
            Object.keys(vivo).forEach(function (k) { if (!S.cot[k] && k.indexOf('/') < 0) S.cot[k] = { simbolo: k, nome: k, tipo: 'acao', preco: vivo[k].preco, variacao_pct: vivo[k].var, status: 'ok' }; }); S.cotHora = 'Planilha, com atraso de até 20 minutos.'; }
        } catch (e) { /* planilha fora do formato: fica o coletor */ }
        ok();
      };
      s.src = 'https://docs.google.com/spreadsheets/d/' + encodeURIComponent(cfg.planilha_id) + '/gviz/tq?headers=1' + (cfg.planilha_aba ? '&sheet=' + encodeURIComponent(cfg.planilha_aba) : '') + '&tqx=out:json;responseHandler:' + nome;
      s.onerror = function () { clearTimeout(fim); ok(); };
      document.head.appendChild(s);
    });
  }).catch(function () {});
}
function arqHist(simb) { return 'data/coletor/precos/historico/' + simb.replace(/\//g, '-') + '.csv'; }
function carregaHist(simb) {
  if (S.hist[simb]) return Promise.resolve(S.hist[simb]);
  return fetch(arqHist(simb), { cache: 'no-cache' }).then(function (r) { return r.ok ? r.text() : ''; }).catch(function () { return ''; }).then(function (txt) {
    var pts = [];
    txt.split('\n').slice(1).forEach(function (l) { var c = l.split(','); if (c.length >= 5 && +c[4]) pts.push([c[0], +c[4]]); });
    var c = S.cot && S.cot[simb];
    if (c && c.horario_cotacao) { var d = c.horario_cotacao.slice(0, 10); if (!pts.length || d > pts[pts.length - 1][0]) pts.push([d, c.preco]); }
    S.hist[simb] = pts; return pts;
  });
}
function varPeriodo(pts, dias) {
  if (!pts || pts.length < 2) return null;
  var corte = soma(pts[pts.length - 1][0], -dias), base = null;
  for (var i = pts.length - 1; i >= 0; i--) { if (pts[i][0] <= corte) { base = pts[i][1]; break; } }
  if (base == null) return null;
  return (pts[pts.length - 1][1] / base - 1) * 100;
}

/* ---------- Mercado ---------- */
function vistaMercado() {
  $('topo-sub').textContent = 'Mercado';
  var m = limpa($('meio')), d = limpa($('direita'));
  if (!S.cot) { m.appendChild(el('div', { class: 'vazio', text: 'As cotações do coletor ainda não chegaram a este site. Elas aparecem depois da próxima coleta.' })); return; }
  var todos = Object.keys(S.cot);
  if (!S.marcados) S.marcados = pega('marcados', null) || ['SPY', 'NVDA', 'MSFT', 'BTC/USD'];
  S.marcados = S.marcados.filter(function (s) { return S.cot[s]; });
  var mk = el('div', { class: 'mk' }); m.appendChild(mk);
  function segs(rot, ops, atual, f) {
    var g = el('div', { class: 'segs', role: 'group', 'aria-label': rot });
    ops.forEach(function (o) { g.appendChild(el('button', { class: 'seg', 'aria-pressed': String(o[0] === atual), text: o[1], onclick: function () { f(o[0]); vistaMercado(); } })); });
    return g;
  }
  mk.appendChild(el('div', { class: 'pg-h' }, [el('h1', { text: 'Comparar ativos' }),
    segs('Medida', [['pct', 'Variação %'], ['preco', 'Preço']], S.medida, function (v) { S.medida = v; }),
    segs('Período', [[7, '7 dias'], [30, '30 dias'], [92, '3 meses'], [366, '1 ano'], [0, 'Tudo']], S.periodo, function (v) { S.periodo = v; })]));
  var lg = el('div', { class: 'lg' }), caixa = el('div', { class: 'graf' }), nota = el('div', { class: 'mut', style: 'font-size:13px' });
  S.marcados.forEach(function (s, i) { lg.appendChild(el('span', {}, [el('i', { style: 'background:' + CORES[i % 8] }), S.cot[s].nome + ' (' + s + ')'])); });
  mk.appendChild(lg); mk.appendChild(caixa); mk.appendChild(nota);
  var tb = el('div', { class: 'tb' }); mk.appendChild(tb);
  Promise.all(S.marcados.map(carregaHist)).then(function (series) { grafico(caixa, nota, series); });
  Promise.all(todos.map(carregaHist)).then(function () { tabela(tb, todos); });
  tabela(tb, todos);

  /* lista de ativos */
  d.appendChild(el('div', { style: 'display:flex;align-items:baseline;gap:8px' }, [el('h2', { style: 'font-size:17px;flex:1', text: 'No gráfico' }),
    el('button', { class: 'lk', text: 'Limpar', onclick: function () { S.marcados = []; guarda('marcados', []); vistaMercado(); } })]));
  d.appendChild(el('div', { class: 'mut', style: 'font-size:13px;margin:4px 0 6px', text: S.marcados.length + ' de ' + todos.length + ' marcados. Até 8 por vez.' }));
  GRUPOS.forEach(function (g) {
    var lista = todos.filter(function (s) { return S.cot[s].tipo === g[0]; });
    if (!lista.length) return;
    d.appendChild(el('div', { class: 'gp', text: g[1] + (g[0] === 'acao' ? ', ' + lista.length : '') }));
    var corte = g[0] === 'acao' && !S.todasAcoes ? 8 : lista.length;
    if (g[0] === 'acao') lista.sort(function (a, b) { return (S.marcados.indexOf(b) >= 0) - (S.marcados.indexOf(a) >= 0); });
    lista.slice(0, corte).forEach(function (s) {
      var c = cotDe(s), on = S.marcados.indexOf(s) >= 0;
      d.appendChild(el('label', { class: 'as' }, [el('input', { type: 'checkbox', checked: on || null, disabled: (!on && S.marcados.length >= 8) || null, onchange: function (e) {
        if (e.target.checked) S.marcados.push(s); else S.marcados = S.marcados.filter(function (x) { return x !== s; });
        guarda('marcados', S.marcados); vistaMercado();
      } }), el('span', {}, [c.nome + ' ', el('i', { text: g[0] === 'acao' ? s : '' })]), el('b', { text: num(c.preco) }), el('span', { class: varCls(c.variacao_pct), text: varTxt(c.variacao_pct) })]));
    });
    if (lista.length > corte) d.appendChild(el('button', { class: 'lk', style: 'margin-top:8px;font-size:14px', text: 'Mostrar as outras ' + (lista.length - corte), onclick: function () { S.todasAcoes = true; vistaMercado(); } }));
  });
  d.appendChild(el('div', { class: 'nota', style: 'margin-top:14px', text: S.cotHora + ' Fechamentos diários gravados pelo coletor.' }));
}
function tabela(tb, todos) {
  limpa(tb);
  var t = el('table'), cab = el('tr');
  ['Ativo', 'Último', 'Dia', '7 dias', '30 dias', '3 meses'].forEach(function (h) { cab.appendChild(el('th', { text: h })); });
  t.appendChild(cab);
  var ordem = S.marcados.concat(todos.filter(function (s) { return S.marcados.indexOf(s) < 0; }));
  ordem.forEach(function (s) {
    var c = cotDe(s), h = S.hist[s], tr = el('tr');
    tr.appendChild(el('td', {}, [c.nome + ' ', el('span', { class: 'mut', text: s })]));
    tr.appendChild(el('td', { text: num(c.preco, c.preco < 100 ? 2 : null) }));
    [c.variacao_pct, varPeriodo(h, 7), varPeriodo(h, 30), varPeriodo(h, 92)].forEach(function (v) { tr.appendChild(el('td', { class: varCls(v), text: varTxt(v) })); });
    t.appendChild(tr);
  });
  tb.appendChild(t);
}
function grafico(caixa, nota, series) {
  limpa(caixa);
  var W = 760, H = 330, L = 48, R = 56, T = 14, B = 30;
  var ult = ''; series.forEach(function (p) { if (p.length && p[p.length - 1][0] > ult) ult = p[p.length - 1][0]; });
  if (!ult) { nota.textContent = 'Marque um ativo na lista ao lado para ver o gráfico.'; return; }
  var ini = S.periodo ? soma(ult, -S.periodo) : '0000';
  var linhas = series.map(function (p, i) {
    var pts = p.filter(function (x) { return x[0] >= ini; });
    if (pts.length < 2) return null;
    var base = pts[0][1];
    return { simb: S.marcados[i], cor: CORES[i % 8], pts: pts.map(function (x) { return [x[0], S.medida === 'pct' ? (x[1] / base - 1) * 100 : x[1]]; }) };
  }).filter(Boolean);
  if (!linhas.length) { nota.textContent = 'Ainda não há fechamentos suficientes neste período.'; return; }
  var datas = {}, lo = Infinity, hi = -Infinity;
  linhas.forEach(function (l) { l.pts.forEach(function (x) { datas[x[0]] = 1; if (x[1] < lo) lo = x[1]; if (x[1] > hi) hi = x[1]; }); });
  datas = Object.keys(datas).sort();
  if (S.medida === 'pct') { lo = Math.min(lo, 0); hi = Math.max(hi, 0); }
  var folga = (hi - lo) * 0.08 || 1; lo -= folga; hi += folga;
  var t0 = dt(datas[0]).getTime(), t1 = dt(datas[datas.length - 1]).getTime() || t0 + 1;
  function X(d) { return L + (W - L - R) * (dt(d).getTime() - t0) / Math.max(1, t1 - t0); }
  function Y(v) { return T + (H - T - B) * (1 - (v - lo) / (hi - lo)); }
  var passo = Math.pow(10, Math.floor(Math.log10((hi - lo) / 4))); [5, 2, 1].forEach(function (k) { if ((hi - lo) / (passo * k) >= 3.5) passo = passo * k; });
  var svg = svgEl('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': 'Gráfico de ' + linhas.map(function (l) { return l.simb; }).join(', ') + (S.medida === 'pct' ? ', em variação percentual' : ', em preço') + ', de ' + ddmm(datas[0]) + ' a ' + ddmm(datas[datas.length - 1]) });
  for (var v = Math.ceil(lo / passo) * passo; v <= hi; v += passo) {
    var zero = S.medida === 'pct' && Math.abs(v) < passo / 1000;
    svg.appendChild(svgEl('path', { d: 'M' + L + ' ' + Y(v) + 'H' + (W - R), stroke: zero ? '#5E777D' : '#2B434C', 'stroke-width': zero ? 1.2 : 1 }));
    svg.appendChild(svgEl('text', { x: L - 8, y: Y(v) + 4, 'text-anchor': 'end', fill: '#9DB0B0', 'font-size': 12 }, S.medida === 'pct' ? (v > 0 ? '+' : '') + num(v, passo < 1 ? 1 : 0) + '%' : num(v, passo < 1 ? 2 : 0)));
  }
  var nRot = Math.min(5, datas.length);
  for (var i = 0; i < nRot; i++) {
    var d = datas[Math.round(i * (datas.length - 1) / Math.max(1, nRot - 1))];
    svg.appendChild(svgEl('text', { x: X(d), y: H - 8, 'text-anchor': i === 0 ? 'start' : (i === nRot - 1 ? 'end' : 'middle'), fill: '#9DB0B0', 'font-size': 12 }, +d.slice(8) + ' ' + MES3[+d.slice(5, 7) - 1]));
  }
  var fins = [];
  linhas.forEach(function (l) {
    svg.appendChild(svgEl('path', { d: l.pts.map(function (x, i) { return (i ? 'L' : 'M') + X(x[0]).toFixed(1) + ' ' + Y(x[1]).toFixed(1); }).join(''), fill: 'none', stroke: l.cor, 'stroke-width': 2.2, 'stroke-linejoin': 'round' }));
    fins.push({ y: Y(l.pts[l.pts.length - 1][1]), l: l });
  });
  fins.sort(function (a, b) { return a.y - b.y; });
  fins.forEach(function (f, i) { if (i && f.y - fins[i - 1].y < 14) f.y = fins[i - 1].y + 14; });
  fins.forEach(function (f) { svg.appendChild(svgEl('text', { x: W - R + 6, y: f.y + 4, fill: f.l.cor, 'font-size': 12.5, 'font-weight': 600 }, f.l.simb.replace('/USD', ''))); });
  var guia = svgEl('path', { stroke: '#9DB0B0', 'stroke-width': 1, 'stroke-dasharray': '3 3', d: '' });
  svg.appendChild(guia);
  caixa.appendChild(svg);
  var dica = el('div', { class: 'dica', hidden: true }); caixa.appendChild(dica);
  function move(ev) {
    var r = svg.getBoundingClientRect(), cx = (ev.touches ? ev.touches[0].clientX : ev.clientX) - r.left, x = cx / r.width * W, melhor = datas[0];
    datas.forEach(function (d) { if (Math.abs(X(d) - x) < Math.abs(X(melhor) - x)) melhor = d; });
    guia.setAttribute('d', 'M' + X(melhor) + ' ' + T + 'V' + (H - B));
    limpa(dica).appendChild(el('b', { text: +melhor.slice(8) + ' de ' + MES[+melhor.slice(5, 7) - 1] }));
    linhas.forEach(function (l) {
      var p = l.pts.filter(function (q) { return q[0] <= melhor; }).pop(); if (!p) return;
      dica.appendChild(el('div', {}, [el('span', { style: 'color:' + l.cor, text: l.simb }), el('span', { text: S.medida === 'pct' ? (p[1] > 0 ? '+' : '') + num(p[1], 2) + '%' : num(p[1], 2) })]));
    });
    dica.hidden = false;
    dica.style.left = (X(melhor) / W * r.width > r.width / 2 ? X(melhor) / W * r.width - 170 : X(melhor) / W * r.width + 12) + 'px';
  }
  svg.addEventListener('mousemove', move); svg.addEventListener('touchmove', move, { passive: true });
  svg.addEventListener('mouseleave', function () { dica.hidden = true; guia.setAttribute('d', ''); });
  nota.textContent = (S.medida === 'pct' ? 'Variação desde ' + ddmm(datas[0]) + ', pelo fechamento de cada dia.' : 'Preço de fechamento. Ativos de valores muito diferentes ficam achatados nesta medida; a variação % compara melhor.')
    + ' Histórico disponível desde ' + ddmm(datas[0]) + '/' + datas[0].slice(0, 4) + (S.periodo && datas[0] > soma(ini, 5) ? ', menor que o período pedido.' : '.');
}

/* ---------- Lançamentos ---------- */
function jogosFiltrados() {
  if (!S.lanc) return [];
  return Object.keys(S.lanc.jogos).map(function (k) { return S.lanc.jogos[k]; }).filter(function (j) {
    var grande = j.porte === 'AAA' || j.porte === 'AA';
    if (S.porte === 'grandes' && !grande) return false;
    if (S.porte === 'indies' && j.porte !== 'indie') return false;
    if (S.genero && j.genero !== S.genero) return false;
    if (S.soAcomp && !j.acompanhado) return false;
    return true;
  });
}
function linkJogo(j) { return j.fonte && j.fonte[1] ? j.fonte[1] : null; }
function quando(d) {
  var n = Math.round((dt(d) - dt(hojeISO())) / 864e5);
  return n === 0 ? 'hoje' : n === 1 ? 'amanhã' : n < 0 ? 'saiu há ' + (-n) + (n === -1 ? ' dia' : ' dias') : n <= 30 ? 'em ' + n + ' dias' : '';
}
function dataSolta(d) {
  if (d.length === 10) return +d.slice(8) + ' ' + MES3[+d.slice(5, 7) - 1] + (d.slice(0, 4) !== hojeISO().slice(0, 4) ? ' ' + d.slice(2, 4) : '');
  if (/^\d{4}-\d{2}$/.test(d)) return MES3[+d.slice(5) - 1] + ' ' + d.slice(0, 4);
  if (/^\d{4}-T\d$/.test(d)) return d.slice(6) + 'º tri ' + d.slice(2, 4);
  return d || 'sem data';
}
function chaveOrdem(d) {
  if (d.length === 10) return d;
  if (/^\d{4}-\d{2}$/.test(d)) return d + '-99';
  if (/^\d{4}-T\d$/.test(d)) return d.slice(0, 4) + '-' + p2(+d.slice(6) * 3) + '-99';
  return d ? d + '-99-99' : '9999';
}
function vistaLanc() {
  $('topo-sub').textContent = 'Lançamentos de jogos';
  var m = limpa($('meio')), d = limpa($('direita'));
  if (!S.lanc) { m.appendChild(el('div', { class: 'vazio', text: 'O calendário de lançamentos ainda não foi gravado.' })); return; }
  var hoje = hojeISO(), todos = jogosFiltrados(), pg = el('div', { class: 'pg' }); m.appendChild(pg);
  var generos = {}; Object.keys(S.lanc.jogos).forEach(function (k) { var g = S.lanc.jogos[k].genero; if (g) generos[g] = 1; });
  var selG = el('select', { class: 'sel', 'aria-label': 'Gênero', onchange: function (e) { S.genero = e.target.value; vistaLanc(); } }, [el('option', { value: '', text: 'Todos os gêneros' })].concat(
    Object.keys(generos).sort().map(function (g) { return el('option', { value: g, selected: S.genero === g || null, text: g }); })));
  var segP = el('div', { class: 'segs', role: 'group', 'aria-label': 'Porte' });
  [['todos', 'Todos'], ['grandes', 'AAA e AA'], ['indies', 'Indies']].forEach(function (o) {
    segP.appendChild(el('button', { class: 'seg', 'aria-pressed': String(S.porte === o[0]), text: o[1], onclick: function () { S.porte = o[0]; vistaLanc(); } }));
  });
  pg.appendChild(el('div', { class: 'pg-h' }, [el('h1', { text: 'O que vem aí' }), segP, selG,
    el('label', { class: 'chk' }, [el('input', { type: 'checkbox', checked: S.soAcomp || null, onchange: function (e) { S.soAcomp = e.target.checked; vistaLanc(); } }), 'Estúdios que acompanho'])]));
  var comDia = todos.filter(function (j) { return (j.data || '').length === 10; }).sort(function (a, b) { return a.data < b.data ? -1 : 1; });
  var futuros = comDia.filter(function (j) { return j.data >= hoje; });
  /* quatro próximos: no máximo dois por dia, jogos grandes e de estúdios acompanhados primeiro */
  var quatro = [], porDia = {};
  function nota(j) { return (j.acompanhado ? 4 : 0) + (j.porte === 'AAA' || j.porte === 'AA' ? 2 : 0) + (j.tipo ? 0 : 1); }
  futuros.slice().sort(function (a, b) { return a.data !== b.data ? (a.data < b.data ? -1 : 1) : nota(b) - nota(a); }).forEach(function (j) {
    porDia[j.data] = (porDia[j.data] || 0) + 1;
    if (quatro.length < 4 && porDia[j.data] <= 2) quatro.push(j);
  });
  if (futuros.length) {
    var g4 = el('div', { class: 'fts4' });
    quatro.forEach(function (j) {
      var q = quando(j.data), link = linkJogo(j);
      g4.appendChild(el(link ? 'a' : 'div', { class: 'ft', href: link, target: link ? '_blank' : null, rel: link ? 'noopener' : null }, [
        el('span', { style: 'display:flex;align-items:baseline;gap:7px' }, [el('span', { class: 'fn', text: String(+j.data.slice(8)) }), el('span', { class: 'fq', text: MES3[+j.data.slice(5, 7) - 1] + (q ? ', ' + q : j.data.slice(0, 4) !== hoje.slice(0, 4) ? ' de ' + j.data.slice(0, 4) : '') })]),
        el('span', { class: 'fnm', text: j.nome + (j.confirmada === false ? ' ?' : '') }),
        el('span', { class: 'fde', text: [(j.plataformas || []).join(', '), j.estudio].filter(Boolean).join('. ') })]));
    });
    pg.appendChild(g4);
  } else pg.appendChild(el('div', { class: 'vazio', style: 'padding:24px 0 0', text: 'Nenhum lançamento com dia marcado neste filtro.' }));
  /* mês */
  var ref = S.mesLanc || hoje.slice(0, 7), D = dt(ref + '-01');
  function muda(n) { S.mesLanc = iso(new Date(D.getFullYear(), D.getMonth() + n, 1)).slice(0, 7); vistaLanc(); }
  var hist = el('nav', { class: 'hist', 'aria-label': 'Pular para um mês' }), H0 = dt(hoje.slice(0, 7) + '-01');
  for (var i = 0; i < 12; i++) (function (i) {
    var x = new Date(H0.getFullYear(), H0.getMonth() + i, 1), k = iso(x).slice(0, 7);
    var n = todos.filter(function (j) { return (j.data || '').slice(0, 7) === k; }).length;
    hist.appendChild(el('button', { class: (n ? 'tem' : '') + (k === ref ? ' sel' : ''), 'aria-label': MES[x.getMonth()] + ' de ' + x.getFullYear() + ', ' + n + ' lançamentos', onclick: function () { S.mesLanc = k; vistaLanc(); } },
      [el('i', { style: 'height:' + (n ? Math.min(40, 6 + n * 3) : 3) + 'px' }), MES3[x.getMonth()]]));
  })(i);
  pg.appendChild(el('div', { class: 'cal-h' }, [el('div', { class: 'cal-n' }, [
    el('button', { class: 'sq', 'aria-label': 'Mês anterior', text: '‹', onclick: function () { muda(-1); } }),
    el('h2', { text: MES[D.getMonth()] + ' de ' + D.getFullYear() }),
    el('button', { class: 'sq', 'aria-label': 'Próximo mês', text: '›', onclick: function () { muda(1); } })]), hist]));
  var gr = el('div', { class: 'grade' });
  WD.forEach(function (h) { gr.appendChild(el('div', { class: 'gh', text: h })); });
  for (var v = 0; v < D.getDay(); v++) gr.appendChild(el('div', { class: 'cel fora' }));
  var nd = new Date(D.getFullYear(), D.getMonth() + 1, 0).getDate(), doMes = [];
  for (var dia = 1; dia <= nd; dia++) {
    var s = ref + '-' + p2(dia), cel = el('div', { class: 'cel' + (s < hoje ? ' pass' : '') + (s === hoje ? ' hoje' : '') }, [el('span', { class: 'num', text: String(dia) })]);
    comDia.filter(function (j) { return j.data === s; }).forEach(function (j) { cel.appendChild(entrada(j)); doMes.push(j); });
    gr.appendChild(cel);
  }
  for (var f = (D.getDay() + nd) % 7; f && f < 7; f++) gr.appendChild(el('div', { class: 'cel fora' }));
  pg.appendChild(gr);
  var soMes = todos.filter(function (j) { return j.data === ref; });
  pg.appendChild(el('div', { class: 'leg' }, [
    el('span', {}, [el('span', { class: 'd g' }), 'AAA e AA']), el('span', {}, [el('span', { class: 'd' }), 'Indie ou porte não classificado']),
    el('span', {}, [el('span', { class: 'd o' }), 'Atualização ou evento']), el('span', { text: 'Um “?” depois do nome: data ainda não confirmada em fonte oficial.' })]));
  /* no celular a grade mostra só as bolinhas; a lista do mês vem embaixo */
  var lm = el('div', { class: 'lista-mes' });
  doMes.forEach(function (j) { lm.appendChild(linhaFrente(j)); });
  pg.appendChild(lm);
  if (soMes.length) pg.appendChild(el('div', { class: 'semn', style: 'margin-top:14px', text: 'Neste mês, ainda sem dia: ' + soMes.map(function (j) { return j.nome; }).join(', ') + '.' }));

  /* coluna da direita */
  d.appendChild(el('h2', { style: 'font-size:19px', text: 'Mais à frente' }));
  var fimMes = hoje.slice(0, 7) + '-99';
  var frente = todos.filter(function (j) { return j.data && quatro.indexOf(j) < 0 && chaveOrdem(j.data) > fimMes; }).sort(function (a, b) { return chaveOrdem(a.data) < chaveOrdem(b.data) ? -1 : 1; });
  d.appendChild(el('div', { class: 'sh', style: 'margin-top:16px', text: 'Com data' }));
  if (frente.length) frente.slice(0, 14).forEach(function (j) { d.appendChild(linhaFrente(j)); });
  else d.appendChild(el('div', { class: 'semn', text: 'Nada marcado depois deste mês neste filtro.' }));
  var sem = todos.filter(function (j) { return !j.data; });
  d.appendChild(el('div', { class: 'sh', text: 'Ainda sem data' }));
  if (sem.length) sem.forEach(function (j) { d.appendChild(linhaFrente(j)); });
  else d.appendChild(el('div', { class: 'semn', text: 'Nenhum jogo sem data neste filtro.' }));
  d.appendChild(el('div', { class: 'sh', text: 'Datas que mudaram' }));
  var mud = todos.filter(function (j) { return (j.historico || []).length; });
  if (mud.length) mud.forEach(function (j) {
    var h = j.historico[j.historico.length - 1], de = h.de || h[0] || '', em = h.em || h[2] || '';
    d.appendChild(el('div', { class: 'fw' }, [el('span', { class: 'fd', text: em ? ddmm(em) : '' }), el('span', {}, [el('b', { text: j.nome }), el('span', { class: 'fs', text: 'De ' + dataSolta(String(de)) + ' para ' + dataSolta(j.data || '') })])]));
  });
  else d.appendChild(el('div', { class: 'semn', text: 'Nenhuma até agora. Adiamentos aparecem aqui com a data antiga e a nova.' }));
}
function entrada(j) {
  var grande = j.porte === 'AAA' || j.porte === 'AA', outro = j.tipo === 'atualizacao' || j.tipo === 'evento', link = linkJogo(j);
  return el(link ? 'a' : 'span', { class: 'e' + (grande ? ' g' : ''), href: link, target: link ? '_blank' : null, rel: link ? 'noopener' : null, title: j.nome },
    [el('span', { class: 'd' + (outro ? ' o' : grande ? ' g' : '') }), el('span', { text: j.nome + (j.confirmada === false ? ' ?' : '') })]);
}
function linhaFrente(j) {
  var link = linkJogo(j), sub = [(j.plataformas || []).join(', '), j.estudio, j.acompanhado ? 'estúdio que você acompanha' : ''].filter(Boolean).join('. ');
  return el(link ? 'a' : 'div', { class: 'fw', href: link, target: link ? '_blank' : null, rel: link ? 'noopener' : null },
    [el('span', { class: 'fd', text: j.data ? dataSolta(j.data) : '' }), el('span', {}, [el('b', { text: j.nome + (j.confirmada === false ? ' ?' : '') }), sub ? el('span', { class: 'fs', text: sub }) : null])]);
}

/* ---------- Calendário ---------- */
function vistaCalendario() {
  $('topo-sub').textContent = 'Calendário';
  var m = limpa($('meio')); limpa($('direita'));
  if (!S.dias.length) { m.appendChild(el('div', { class: 'vazio', text: 'Ainda não há dias gravados.' })); return; }
  var ult = S.dias[S.dias.length - 1], ref = S.mesCal || (S.dia || ult).slice(0, 7), D = dt(ref + '-01');
  var comEd = S.dias.filter(function (d) { return d.slice(0, 7) === ref; });
  function muda(n) { S.mesCal = iso(new Date(D.getFullYear(), D.getMonth() + n, 1)).slice(0, 7); vistaCalendario(); }
  var pg = el('div', { class: 'pg' }); m.appendChild(pg);
  var antes = S.dias.filter(function (d) { return d.slice(0, 7) < ref; }).pop(), depois = S.dias.filter(function (d) { return d.slice(0, 7) > ref; })[0];
  pg.appendChild(el('div', { class: 'pg-h' }, [el('div', { class: 'cal-n' }, [
    el('button', { class: 'sq', 'aria-label': 'Mês anterior', text: '‹', onclick: function () { muda(-1); } }),
    el('h1', { style: 'flex:none;min-width:0;margin:0 8px', text: MES[D.getMonth()] + ' de ' + D.getFullYear() }),
    el('button', { class: 'sq', 'aria-label': 'Próximo mês', text: '›', onclick: function () { muda(1); } })]),
    antes ? el('button', { class: 'lk', text: 'Edição anterior: ' + ddmm(antes) + '/' + antes.slice(0, 4), onclick: function () { S.mesCal = antes.slice(0, 7); vistaCalendario(); } }) : null,
    depois ? el('button', { class: 'lk', text: 'Próxima: ' + ddmm(depois) + '/' + depois.slice(0, 4), onclick: function () { S.mesCal = depois.slice(0, 7); vistaCalendario(); } }) : null]));
  var gr = el('div', { class: 'grade cg' }); pg.appendChild(gr);
  pg.appendChild(el('div', { class: 'leg' }, [el('span', {}, [el('span', { class: 'pip tem' }), 'Edição com notícias por ler']), el('span', {}, [el('span', { class: 'pip lido' }), 'Edição toda lida']),
    el('span', { text: comEd.length ? comEd.length + (comEd.length === 1 ? ' dia com edição neste mês.' : ' dias com edição neste mês.') : 'Nenhum dia com edição neste mês.' })]));
  Promise.all(comEd.map(carregaDia)).then(function () {
    limpa(gr);
    WD.forEach(function (h) { gr.appendChild(el('div', { class: 'gh', text: h })); });
    for (var v = 0; v < D.getDay(); v++) gr.appendChild(el('div', { class: 'cel fora' }));
    var nd = new Date(D.getFullYear(), D.getMonth() + 1, 0).getDate(), hoje = hojeISO();
    for (var dia = 1; dia <= nd; dia++) {
      var s = ref + '-' + p2(dia), doc = temDia(s) && S.docs[s];
      if (!doc) { gr.appendChild(el('div', { class: 'cel pass' + (s === hoje ? ' hoje' : '') }, [el('span', { class: 'num', text: String(dia) })])); continue; }
      var nl = doc._its.filter(function (it) { return !lida(it); }).length, lead = doc._its.filter(function (it) { return it.peso === 1; })[0] || doc._its[0];
      gr.appendChild(el('a', { class: 'cel' + (s === hoje ? ' hoje' : ''), href: '#dia/' + s, 'aria-label': dia + ' de ' + MES[D.getMonth()] + ', ' + doc._its.length + ' notícias' + (nl ? ', ' + nl + ' por ler' : '') }, [
        el('span', { class: 'num', text: String(dia) }),
        el('div', { class: 'lin' }, doc.edicoes.map(function () { return el('span', { class: 'pip ' + (nl ? 'tem' : 'lido') }); }).concat([el('span', { text: nl ? nl + ' por ler' : doc._its.length ? 'tudo lido' : 'só manchetes' })])),
        lead ? el('div', { class: 'ti', text: lead.t }) : null]));
    }
    for (var f = (D.getDay() + nd) % 7; f && f < 7; f++) gr.appendChild(el('div', { class: 'cel fora' }));
  });
}

/* ---------- início ---------- */
var tBusca;
$('busca').addEventListener('input', function (e) {
  clearTimeout(tBusca);
  tBusca = setTimeout(function () { S.busca = e.target.value.trim(); if (S.vista === 'dia') { if (S.aberto) vai(S.dia); else vistaDia(); } }, 250);
});
document.addEventListener('keydown', function (e) {
  if (e.key === 'Escape' && S.vista === 'dia' && S.aberto) vai(S.dia);
  if (e.key === '/' && document.activeElement.tagName !== 'INPUT') { e.preventDefault(); $('busca').focus(); }
});
window.addEventListener('hashchange', rota);

json('data/index.json').then(function (ix) { S.dias = (ix.dias || []).slice().sort(); }, function () { S.dias = []; }).then(function () {
  rota();
  json('data/lancamentos.json').then(function (l) { S.lanc = l; if (S.vista === 'lancamentos') vistaLanc(); paineis(); }).catch(function () {});
  carregaCot().then(function () {
    if (S.vista === 'mercado') vistaMercado(); paineis();
    return carregaVivo();
  }).then(function () { if (S.vivo) { ticker(); if (S.vista === 'mercado') vistaMercado(); paineis(); } });
});
})();

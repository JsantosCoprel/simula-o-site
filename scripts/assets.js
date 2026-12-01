// Copia para a própria simulação (Vercel) tudo o que as páginas carregam de fora:
// imagens e CSS do site da Coprel e as bibliotecas (jQuery, Bootstrap, Owl Carousel).
// Imagens JPG/PNG grandes viram WebP, bem mais leves.
// Se um arquivo não puder ser baixado, a página continua usando o endereço original.

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

let sharp = null;
try { sharp = require('sharp'); } catch (e) { console.warn('sharp indisponível: imagens serão copiadas sem otimizar'); }

// domínios copiados e onde ficam na simulação
const ORIGENS = [
  { re: /^https:\/\/(?:www\.)?copreltelecom\.com\.br\/assets\//, local: '/assets/' },
  { re: /^https:\/\/cdnjs\.cloudflare\.com\/ajax\/libs\//, local: '/_libs/cdnjs/' },
  { re: /^https:\/\/cdn\.jsdelivr\.net\/npm\//, local: '/_libs/jsdelivr/' },
  { re: /^https:\/\/owlcarousel2\.github\.io\/OwlCarousel2\/assets\//, local: '/_libs/owl/' }
];
const URL_RE = /https:\/\/(?:(?:www\.)?copreltelecom\.com\.br\/assets\/|cdnjs\.cloudflare\.com\/ajax\/libs\/|cdn\.jsdelivr\.net\/npm\/|owlcarousel2\.github\.io\/OwlCarousel2\/assets\/)[^"'()\s<>,]+/g;

const LARGURA_MAX = 1600;      // as páginas são exibidas com 1200px ou menos
const OTIMIZAR_ACIMA = 25 * 1024;

function localDe(url) {
  const u = new URL(url);
  const o = ORIGENS.filter(function (x) { return x.re.test(u.origin + u.pathname); })[0];
  if (!o) return null;
  const resto = (u.origin + u.pathname).replace(o.re, '');
  // query string vira parte do nome (custom.css?123 pode mudar de conteúdo)
  const q = u.search ? '-' + crypto.createHash('md5').update(u.search).digest('hex').slice(0, 8) : '';
  const ext = path.extname(resto);
  return o.local + (q ? resto.slice(0, resto.length - ext.length) + q + ext : resto);
}

async function baixar(url, tentativas) {
  for (let t = 1; t <= (tentativas || 3); t++) {
    try {
      const r = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (simulacao-coprel-telecom)' } });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return Buffer.from(await r.arrayBuffer());
    } catch (e) {
      if (t === (tentativas || 3)) throw e;
      await new Promise(function (ok) { setTimeout(ok, 800 * t); });
    }
  }
}

async function emParalelo(itens, n, fn) {
  let i = 0;
  const trab = Array.from({ length: n }, async function () {
    while (i < itens.length) { const k = i++; await fn(itens[k]); }
  });
  await Promise.all(trab);
}

async function copiarAssets(htmls, saida) {
  const mapa = new Map();       // url original -> caminho local
  const pendentes = new Set();
  htmls.forEach(function (h) { (h.match(URL_RE) || []).forEach(function (u) { pendentes.add(u.replace(/&amp;/g, '&')); }); });

  let bytesAntes = 0, bytesDepois = 0, falhas = 0;

  async function processar(url) {
    if (mapa.has(url)) return;
    const local = localDe(url);
    if (!local) return;
    mapa.set(url, null);
    let dados;
    try { dados = await baixar(url); } catch (e) { falhas++; console.warn('  não baixou ' + url + ': ' + e.message); mapa.delete(url); mapa.set(url, url); return; }
    bytesAntes += dados.length;
    let destino = local;
    const ext = path.extname(local).toLowerCase();

    if (ext === '.css') {
      // URLs dentro do CSS também são copiadas
      let css = dados.toString('utf8');
      const refs = [];
      css.replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g, function (_, __, ref) {
        if (/^(data:|#)/.test(ref)) return;
        try { refs.push([ref, new URL(ref, url).href]); } catch (e) {}
      });
      for (const [ref, abs] of refs) {
        if (localDe(abs)) { await processar(abs); }
      }
      css = css.replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g, function (todo, q, ref) {
        if (/^(data:|#)/.test(ref)) return todo;
        let abs; try { abs = new URL(ref, url).href; } catch (e) { return todo; }
        const l = mapa.get(abs);
        return l ? 'url(' + q + l + q + ')' : 'url(' + q + abs + q + ')';
      });
      dados = Buffer.from(css, 'utf8');
    } else if (sharp && ext === '.gif' && dados.length > OTIMIZAR_ACIMA) {
      // GIF animado pesado vira WebP animado
      try {
        // exibido com no máximo ~700px na página: reduz e tenta duas qualidades, fica a menor
        const meta = await sharp(dados, { animated: true }).metadata();
        const largura = Math.min(meta.width || 800, 800);
        const opcoes = [{ quality: 70, effort: 5 }, { quality: 80, effort: 5, nearLossless: true }];
        let otim = null;
        for (const o of opcoes) {
          const b = await sharp(dados, { animated: true }).resize({ width: largura, withoutEnlargement: true }).webp(o).toBuffer();
          if (!otim || b.length < otim.length) otim = b;
        }
        if (otim.length < dados.length) { dados = otim; destino = local + '.webp'; }
      } catch (e) { console.warn('  não otimizou ' + url + ': ' + e.message); }
    } else if (sharp && /^\.(jpe?g|png)$/.test(ext) && dados.length > OTIMIZAR_ACIMA) {
      try {
        const img = sharp(dados);
        const meta = await img.metadata();
        const otim = await img
          .resize({ width: Math.min(meta.width || LARGURA_MAX, LARGURA_MAX), withoutEnlargement: true })
          .webp({ quality: 78, effort: 4 })
          .toBuffer();
        if (otim.length < dados.length) { dados = otim; destino = local + '.webp'; }
      } catch (e) { console.warn('  não otimizou ' + url + ': ' + e.message); }
    }

    const arq = path.join(saida, destino);
    fs.mkdirSync(path.dirname(arq), { recursive: true });
    fs.writeFileSync(arq, dados);
    bytesDepois += dados.length;
    mapa.set(url, destino);
  }

  await emParalelo(Array.from(pendentes), 8, processar);

  function reescrever(h) {
    return h.replace(URL_RE, function (u) {
      const l = mapa.get(u.replace(/&amp;/g, '&'));
      return l || u;
    });
  }
  const copiados = Array.from(mapa.values()).filter(function (v) { return v && v.charAt(0) === '/'; }).length;
  console.log('Arquivos copiados: ' + copiados + ' (' + Math.round(bytesAntes / 1024) + ' KB originais → ' + Math.round(bytesDepois / 1024) + ' KB)' + (falhas ? ', ' + falhas + ' falharam' : ''));
  return reescrever;
}

module.exports = { copiarAssets };

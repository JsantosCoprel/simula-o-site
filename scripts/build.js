// Gera a simulação pronta em public/:
//   public/antes/<pagina>.html   site atual, com os pontos que vão mudar em azul
//   public/depois/<pagina>.html  site com as propostas aplicadas, em rosa
//   public/dados.json            detalhes de cada mudança, por página
//   public/index.html            tela de comparação
//
// Roda no deploy da Vercel (npm run build). Para atualizar com o conteúdo
// mais recente do site da Coprel, basta fazer um novo deploy.
//
// Teste local sem internet: FONTE=/pasta/com/html node scripts/build.js
// (arquivos <pagina>.html; páginas sem arquivo são puladas)

const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');
const { transformar, SITE } = require('./transformar');
const { copiarAssets } = require('./assets');

const RAIZ = path.join(__dirname, '..');
const SAIDA = path.join(RAIZ, 'public');
const SCRIPT = fs.readFileSync(path.join(RAIZ, '_ag', 'mudancas-agencia.js'), 'utf8');

const PAGINAS = [
  { caminho: '/', slug: 'home', nome: 'Home' },
  { caminho: '/internet', slug: 'internet', nome: 'Internet' },
  { caminho: '/servicos-digitais', slug: 'adicionais', nome: 'Adicionais' },
  { caminho: '/cameras', slug: 'cameras', nome: 'Câmeras' },
  { caminho: '/movel', slug: 'movel', nome: 'Móvel' },
  { caminho: '/empresas', slug: 'empresas', nome: 'Pra sua empresa' },
  { caminho: '/cliente', slug: 'cliente', nome: 'Cliente' },
  { caminho: '/blog/coprel-telecom-lanca-fonte-nobreak-para-manter-sua-conexao-ativa-na-falta-de-energia-11400', slug: 'blog-fonte-nobreak', nome: 'Blog: Fonte Nobreak' },
  { caminho: '/quem-somos', slug: 'quem-somos', nome: 'Sobre nós' }
];
const POR_CAMINHO = {};
PAGINAS.forEach(function (p) { POR_CAMINHO[p.caminho] = p; });

// Depois de gerada, a página Empresas precisa atualizar o "Você escolheu" ao clicar no plano
const RODAPE_DEPOIS = '<script>(function(){var o=window.alterarTexto;if(typeof o!=="function")return;' +
  'window.alterarTexto=function(v){o(v);var s=document.getElementById("ag-plano-escolhido");if(s)s.textContent=v;};})();</script>\n';

async function baixar(p) {
  if (process.env.FONTE) {
    const arq = path.join(process.env.FONTE, p.slug + '.html');
    return fs.existsSync(arq) ? fs.readFileSync(arq, 'utf8') : null;
  }
  for (let tentativa = 1; tentativa <= 3; tentativa++) {
    try {
      const r = await fetch(SITE + p.caminho, {
        redirect: 'follow',
        headers: { 'user-agent': 'Mozilla/5.0 (simulacao-coprel-telecom)', 'accept-language': 'pt-BR' }
      });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return await r.text();
    } catch (e) {
      console.warn('  tentativa ' + tentativa + ' falhou para ' + p.caminho + ': ' + e.message);
      if (tentativa === 3) throw e;
      await new Promise(function (ok) { setTimeout(ok, 2000 * tentativa); });
    }
  }
}

function destino(href, modo) {
  const [semHash, hash] = href.split('#');
  const base = (semHash.split('?')[0].replace(/\/+$/, '')) || '/';
  const p = POR_CAMINHO[base];
  if (p) return { href: '/' + modo + '/' + p.slug + '.html' + (hash ? '#' + hash : ''), externo: false };
  return { href: SITE + href, externo: true };
}

function gerar(html, p, modo) {
  const dom = new JSDOM(html, { url: SITE + p.caminho, runScripts: 'outside-only', pretendToBeVisual: true });
  const w = dom.window;
  w.name = 'ag-' + modo;
  w.__AG_GERAR = true;
  w.scrollTo = function () {};
  w.eval(SCRIPT);
  // o script espera o DOMContentLoaded, que no jsdom já aconteceu ou acontece em seguida
  return new Promise(function (ok) {
    const fim = function () {
      const d = w.document;
      // links internos: páginas da simulação ficam na simulação, o resto abre o site real
      // imagens fora do primeiro bloco da página só carregam quando chegam perto da tela
      d.querySelectorAll('img').forEach(function (img, i) {
        img.setAttribute('decoding', 'async');
        if (i > 3 && !img.closest('header, .topslide, #slide, .menu-desktop, .menu-responsivo')) img.setAttribute('loading', 'lazy');
      });
      d.querySelectorAll('a[href^="/"]:not([href^="//"])').forEach(function (a) {
        const t = destino(a.getAttribute('href'), modo);
        a.setAttribute('href', t.href);
        if (t.externo) { a.setAttribute('target', '_blank'); a.setAttribute('rel', 'noopener'); }
      });
      let saida = dom.serialize();
      saida = saida.replace(/window\.location\.href = '(\/[^']*)'/g, function (_, h) {
        const t = destino(h, modo);
        return t.externo ? "window.open('" + t.href + "')" : "window.location.href = '" + t.href + "'";
      });
      if (modo === 'depois') saida = saida.replace(/<\/body>(?![\s\S]*<\/body>)/i, RODAPE_DEPOIS + '</body>');
      const itens = w.__agItens || [];
      w.close();
      ok({ html: saida, itens: itens });
    };
    if (w.__agItens) return fim();
    let n = 0;
    const espera = setInterval(function () {
      if (w.__agItens || ++n > 50) { clearInterval(espera); fim(); }
    }, 20);
  });
}

(async function () {
  fs.rmSync(SAIDA, { recursive: true, force: true });
  fs.mkdirSync(path.join(SAIDA, 'antes'), { recursive: true });
  fs.mkdirSync(path.join(SAIDA, 'depois'), { recursive: true });

  const dados = { geradoEm: new Date().toISOString(), paginas: [] };
  const arquivos = [];
  for (const p of PAGINAS) {
    process.stdout.write('• ' + p.nome + ' (' + p.caminho + ')\n');
    const bruto = await baixar(p);
    if (!bruto) { console.log('  pulada (sem fonte)'); continue; }
    const limpo = transformar(bruto, p.caminho);
    const antes = await gerar(limpo, p, 'antes');
    const depois = await gerar(limpo, p, 'depois');
    arquivos.push([path.join(SAIDA, 'antes', p.slug + '.html'), antes.html]);
    arquivos.push([path.join(SAIDA, 'depois', p.slug + '.html'), depois.html]);
    dados.paginas.push({ caminho: p.caminho, slug: p.slug, nome: p.nome, itens: depois.itens });
    console.log('  ' + depois.itens.length + ' mudanças');
  }
  if (!dados.paginas.length) throw new Error('Nenhuma página gerada');

  // imagens, CSS e bibliotecas servidos pela própria simulação
  const reescrever = process.env.SEM_ASSETS ? function (h) { return h; } : await copiarAssets(arquivos.map(function (a) { return a[1]; }), SAIDA);
  arquivos.forEach(function (a) { fs.writeFileSync(a[0], reescrever(a[1])); });

  fs.writeFileSync(path.join(SAIDA, 'dados.json'), JSON.stringify(dados));
  fs.copyFileSync(path.join(RAIZ, 'src', 'index.html'), path.join(SAIDA, 'index.html'));
  fs.copyFileSync(path.join(RAIZ, 'robots.txt'), path.join(SAIDA, 'robots.txt'));
  console.log('Pronto: ' + dados.paginas.length + ' páginas em public/');
})().catch(function (e) {
  console.error(e);
  process.exit(1);
});

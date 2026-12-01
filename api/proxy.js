// Busca a página no site real da Coprel Telecom, limpa o que não deve rodar
// na simulação (GTM, envio de formulários) e injeta o script da proposta.

const SITE = 'https://copreltelecom.com.br';
// muda a cada deploy, para o navegador não usar o script antigo
const VERSAO = (process.env.VERCEL_GIT_COMMIT_SHA || 'dev').slice(0, 7);
const SITE_RE = /https?:\/\/(?:www\.)?copreltelecom\.com\.br(?=[\/"'?#)\s]|$)/gi;

function transformar(html) {
  let h = html;

  // Google Tag Manager fora, para não sujar GA / pixels com acessos da simulação
  h = h.replace(/<!-- Google Tag Manager -->[\s\S]*?<!-- End Google Tag Manager -->/g, '');
  h = h.replace(/<!-- Google Tag Manager \(noscript\) -->[\s\S]*?<!-- End Google Tag Manager \(noscript\) -->/g, '');

  // Links absolutos para o site viram relativos e continuam dentro da simulação
  // (subdomínios como ecommerce.copreltelecom.com.br e portal. não são afetados)
  h = h.replace(SITE_RE, '');

  // Imagens, CSS e ícones vêm direto do site da Coprel (sem passar pela Vercel)
  h = h.replace(/(src|href)=(["'])\s*(?:\.\.)?\/assets\//gi, '$1=$2' + SITE + '/assets/');
  h = h.replace(/url\((["']?)(?:\.\.)?\/assets\//gi, 'url($1' + SITE + '/assets/');

  // Não indexar a simulação no Google
  h = h.replace(/<meta name="(robots|googlebot)"[^>]*>/gi, '');
  h = h.replace(/<head>/i, '<head>\n<meta name="robots" content="noindex, nofollow">');

  // Formulários não enviam nada daqui
  h = h.replace(/<form\b/gi, '<form data-ag-bloqueado="1" onsubmit="alert(\'Simulação: formulários desativados.\');return false;"');

  // Script da proposta
  const inj = '<script src="/_ag/mudancas-agencia.js?v=' + VERSAO + '"></script>\n';
  const i = h.toLowerCase().lastIndexOf('</body>');
  h = i >= 0 ? h.slice(0, i) + inj + h.slice(i) : h + inj;
  return h;
}

module.exports = async (req, res) => {
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.statusCode = 403;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    return res.end(JSON.stringify({ erro: 'Simulação: envios desativados.' }));
  }

  const u = new URL(req.url, 'http://local');
  const p = (u.searchParams.get('__p') || '').replace(/^\/+/, '');
  u.searchParams.delete('__p');
  u.searchParams.delete('ag');
  const qs = u.searchParams.toString();
  const alvo = `${SITE}/${p}${qs ? '?' + qs : ''}`;

  let r;
  try {
    r = await fetch(alvo, {
      redirect: 'follow',
      headers: {
        'user-agent': req.headers['user-agent'] || 'Mozilla/5.0 (simulacao-coprel)',
        accept: req.headers.accept || '*/*',
        'accept-language': 'pt-BR,pt;q=0.9',
      },
    });
  } catch (e) {
    res.statusCode = 502;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    return res.end('Não foi possível acessar o site da Coprel Telecom: ' + e.message);
  }

  const tipo = r.headers.get('content-type') || 'application/octet-stream';
  res.statusCode = r.status;
  res.setHeader('Content-Type', tipo);

  if (!tipo.includes('text/html')) {
    res.setHeader('Cache-Control', 'public, max-age=3600');
    return res.end(Buffer.from(await r.arrayBuffer()));
  }

  const html = transformar(await r.text());
  // Cache na Vercel: a página abre na hora e é atualizada em segundo plano
  // a cada 10 minutos, então os preços e planos continuam os do site real.
  res.setHeader('Cache-Control', r.ok ? 'public, max-age=0, s-maxage=600, stale-while-revalidate=86400' : 'no-store');
  res.end(html);
};

module.exports.transformar = transformar;

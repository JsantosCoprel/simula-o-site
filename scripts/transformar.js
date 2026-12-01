// Limpa o HTML do site real para a simulação:
// remove GTM, deixa links e assets corretos, desativa formulários e marca noindex.

const SITE = 'https://copreltelecom.com.br';
const SITE_RE = /https?:\/\/(?:www\.)?copreltelecom\.com\.br(?=[\/"'?#)\s]|$)/gi;

// Roda no <head> de cada página gerada:
// - aberta fora da tela de comparação, volta para ela;
// - a barra de rolagem da página fica escondida: quem rola é a tela de
//   comparação, que move as duas ao mesmo tempo;
// - eventos de rolagem do site rodam no máximo uma vez por quadro.
const CABECA = `<script>(function(){
if(window.top===window){location.replace('/');return;}
var add=EventTarget.prototype.addEventListener;
function leve(t,fn,o){
if(t==='scroll'&&typeof fn==='function'&&!fn.__agLeve){var pend=false,ev=null,orig=fn,self=this;
fn=function(e){ev=e;if(pend)return;pend=true;requestAnimationFrame(function(){pend=false;orig.call(self,ev);});};
fn.__agLeve=true;o=(o&&typeof o==='object')?Object.assign({},o,{passive:true}):{capture:!!o,passive:true};}
return add.call(this,t,fn,o);}
window.addEventListener=leve;document.addEventListener=leve;
})();</script>
<style>html{scrollbar-width:none;scroll-behavior:auto!important}html::-webkit-scrollbar,body::-webkit-scrollbar{display:none}.cookiealert{display:none!important}</style>
`;

function transformar(html, caminho) {
  let h = html;

  h = h.replace(/<!-- Google Tag Manager -->[\s\S]*?<!-- End Google Tag Manager -->/g, '');
  h = h.replace(/<!-- Google Tag Manager \(noscript\) -->[\s\S]*?<!-- End Google Tag Manager \(noscript\) -->/g, '');
  // o script de cookies da Agência Jung carrega GTM, pixel da Meta, LinkedIn e Google Ads:
  // fora da simulação, para não pesar nem registrar visitas no pixel da Coprel
  h = h.replace(/<script[^>]*cookies\.agenciajung\.com\.br[^>]*>\s*<\/script>/gi, '');
  h = h.replace(/<script\b[^>]*>(?:(?!<\/script>)[\s\S])*?(googletagmanager|fbevents|connect\.facebook\.net|snap\.licdn)[\s\S]*?<\/script>/gi, '');
  // as bibliotecas passam a ser servidas pela própria simulação
  h = h.replace(/\s(integrity|crossorigin|referrerpolicy)=("[^"]*"|'[^']*')/gi, '');

  // links absolutos do site viram caminhos (resolvidos depois pelo build)
  h = h.replace(SITE_RE, '');

  // imagens, CSS e ícones direto do site da Coprel
  h = h.replace(/(src|href)=(["'])\s*(?:\.\.)?\/assets\//gi, '$1=$2' + SITE + '/assets/');
  h = h.replace(/url\((["']?)(?:\.\.)?\/assets\//gi, 'url($1' + SITE + '/assets/');
  // manifest de outro domínio é bloqueado por CORS: remove
  h = h.replace(/<link[^>]*rel=["']manifest["'][^>]*>/gi, '');

  // scripts do site que dependem do endereço da página
  h = h.replace(/window\.location\.pathname === "\/"/g, caminho === '/' ? 'true' : 'false');
  h = h.replace(/\["\/quem-somos", "\/lojas"\]\.includes\(window\.location\.pathname\)/g, caminho === '/quem-somos' ? 'true' : 'false');

  h = h.replace(/<meta name="(robots|googlebot)"[^>]*>/gi, '');
  h = h.replace(/<head>/i, '<head>\n<meta name="robots" content="noindex, nofollow">\n' + CABECA);

  h = h.replace(/<form\b/gi, '<form data-ag-bloqueado="1" onsubmit="alert(\'Simulação: formulários desativados.\');return false;"');
  return h;
}

module.exports = { transformar, SITE };

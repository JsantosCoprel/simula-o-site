/*
 * Coprel Telecom - simulação das propostas da agência
 * Aplica, por cima do site atual, os ajustes do documento
 * "COPREL - Análise e propostas site Telecom".
 *
 * Como a troca Antes/Depois é instantânea:
 * as mudanças são aplicadas com um MutationObserver gravando tudo o que foi
 * alterado no DOM. "Antes" desfaz essas alterações na ordem inversa;
 * "Depois" aplica de novo. Nada recarrega.
 */
(function () {
  if (window.__agenciaAplicada) return;
  window.__agenciaAplicada = true;

  var SITE = 'https://copreltelecom.com.br';
  var PATH = location.pathname.replace(/\/+$/, '') || '/';
  var WHATS = '558000390039';
  var STORE = 'coprel_agencia_modo';

  // Nos quadros da tela /comparar o modo fica preso ao nome da janela
  var QUADRO = window.name === 'ag-antes' ? 'antes' : window.name === 'ag-depois' ? 'depois' : null;

  function url(p) { return p; }
  function wa(msg) { return 'https://api.whatsapp.com/send?phone=+' + WHATS + '&text=' + encodeURIComponent(msg); }

  function modoInicial() {
    if (QUADRO) return QUADRO;
    var q = /[?&]ag=(antes|depois)/.exec(location.search);
    if (q) { salvaModo(q[1]); return q[1]; }
    try { return localStorage.getItem(STORE) || 'depois'; } catch (e) { return 'depois'; }
  }
  function salvaModo(m) { try { localStorage.setItem(STORE, m); } catch (e) {} }

  /* ---------- estilos ---------- */
  var ROSA = '#ff2e74', AZUL = '#1d6fe0';
  var css = document.createElement('style');
  css.id = 'ag-css';
  css.textContent = [
    /* depois: o que mudou */
    '.ag-mudou{outline:3px solid ' + ROSA + '!important;outline-offset:6px;border-radius:14px;box-shadow:0 0 0 10px rgba(255,46,116,.10)!important;animation:agPulso 1.6s ease-out 2}',
    '@keyframes agPulso{0%{box-shadow:0 0 0 0 rgba(255,46,116,.55)}100%{box-shadow:0 0 0 22px rgba(255,46,116,0)}}',
    /* "Pra sua empresa" é mais longo que "Empresas": o menu do site quebrava em duas linhas */
    '.btn-menu{white-space:nowrap}',
    '.ag-foco{animation:agFoco 1.8s ease-out 1!important}',
    '@keyframes agFoco{0%,40%{box-shadow:0 0 0 14px rgba(255,196,0,.85),0 0 0 9999px rgba(0,0,0,.25)}100%{box-shadow:0 0 0 0 rgba(255,196,0,0)}}',
    '.ag-texto{background:rgba(255,46,116,.16)!important;box-shadow:inset 0 -3px 0 ' + ROSA + '!important;border-radius:6px}',
    /* antes: o que vai mudar */
    '.ag-vai{outline:3px dashed ' + AZUL + '!important;outline-offset:6px;border-radius:14px;box-shadow:0 0 0 10px rgba(29,111,224,.08)!important}',
    '.ag-vai-texto{background:rgba(29,111,224,.14)!important;box-shadow:inset 0 -3px 0 ' + AZUL + '!important;border-radius:6px}',
    /* etiquetas */
    '.ag-tag{position:absolute;top:-16px;left:10px;z-index:60;display:inline-flex;align-items:center;gap:6px;max-width:min(92%,420px);padding:5px 12px 5px 5px;border-radius:999px;color:#fff;font:700 12.5px/1.2 system-ui,-apple-system,Segoe UI,sans-serif;letter-spacing:.1px;box-shadow:0 3px 10px rgba(0,0,0,.22);white-space:normal;text-align:left;pointer-events:none;text-transform:none}',
    '.ag-tag b{display:inline-flex;align-items:center;justify-content:center;min-width:22px;height:22px;border-radius:999px;background:#fff;font-size:12px}',
    '.ag-tag.dep{background:' + ROSA + '}.ag-tag.dep b{color:' + ROSA + '}',
    '.ag-tag.ant{background:' + AZUL + '}.ag-tag.ant b{color:' + AZUL + '}',
    '.ag-nota{display:block;width:fit-content;max-width:100%;white-space:normal;text-align:left;margin-top:8px;background:#fff3cd;color:#6b4e00;border:1px dashed #e0b200;border-radius:8px;padding:4px 8px;font:500 12px/1.3 system-ui,sans-serif}',
    'body.ag-limpo .ag-tag,body.ag-limpo .ag-nota{display:none!important}',
    'body.ag-limpo .ag-mudou,body.ag-limpo .ag-vai{outline:none!important;box-shadow:none!important;animation:none}',
    'body.ag-limpo .ag-texto,body.ag-limpo .ag-vai-texto{background:none!important;box-shadow:none!important}',
    /* barra de modo */
    '#ag-barra{position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:100000;display:flex;align-items:center;gap:4px;padding:4px;border-radius:999px;background:#fff;box-shadow:0 8px 26px rgba(0,0,0,.28);font:700 14px/1 system-ui,-apple-system,Segoe UI,sans-serif}',
    '#ag-barra button{border:0;border-radius:999px;padding:10px 18px;cursor:pointer;font:inherit;background:transparent;color:#4b5563;transition:background .15s,color .15s}',
    '#ag-barra button.on[data-m=antes]{background:' + AZUL + ';color:#fff}',
    '#ag-barra button.on[data-m=depois]{background:' + ROSA + ';color:#fff}',
    '#ag-barra .sep{font-weight:500;font-size:12px;color:#6b7280;padding:0 8px 0 6px;white-space:nowrap}',
    '#ag-barra a{color:#002b5c;font-size:12px;padding:0 12px 0 4px;white-space:nowrap}',
    '@media (max-width:640px){#ag-barra{top:auto;bottom:12px}#ag-barra .sep,#ag-barra a{display:none}}',
    /* faixa de cor no topo indicando o modo */
    '#ag-faixa{position:fixed;left:0;right:0;top:0;height:5px;z-index:100000;pointer-events:none}',
    /* painel */
    '#ag-painel{position:fixed;left:16px;bottom:16px;z-index:99999;width:320px;max-height:62vh;display:flex;flex-direction:column;background:#fff;border-radius:16px;box-shadow:0 10px 30px rgba(0,0,0,.25);font:14px/1.35 system-ui,-apple-system,Segoe UI,sans-serif;color:#1d1d1d;overflow:hidden}',
    '#ag-painel .ag-cab{display:flex;justify-content:space-between;align-items:center;color:#fff;padding:10px 14px;font-weight:700;cursor:pointer}',
    '#ag-painel .ag-corpo{padding:10px 14px;overflow:auto}',
    '#ag-painel ol{margin:6px 0 0;padding-left:0;list-style:none}',
    '#ag-painel li{display:flex;gap:8px;margin:6px 0;cursor:pointer;align-items:flex-start}',
    '#ag-painel li:hover span{text-decoration:underline}',
    '#ag-painel li b{flex:none;display:inline-flex;align-items:center;justify-content:center;min-width:22px;height:22px;border-radius:999px;color:#fff;font-size:12px}',
    '#ag-painel li small{display:block;color:#6b7280}',
    '#ag-painel.min .ag-corpo{display:none}',
    '#ag-painel label{display:flex;gap:6px;align-items:center;margin-bottom:6px;cursor:pointer}',
    '@media (max-width:640px){#ag-painel{width:calc(100% - 32px);bottom:70px}}',
    /* componentes novos */
    '.ag-destaques{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:24px;margin-top:10px}',
    '.ag-destaques .card-planos{margin:0;height:100%}',
    '.ag-dif{margin:10px 0 0;padding:10px 12px;border-radius:12px;background:#f2f4f7;font-size:14px;line-height:1.35;color:#333;text-align:left}',
    '.ag-dif a{font-weight:700;text-decoration:underline}',
    '.ag-mesh{margin-top:30px;padding:24px;border-radius:30px;background:#f2f4f7}',
    '.ag-btns{display:flex;flex-wrap:wrap;gap:12px;justify-content:flex-end}',
    '.ag-atalhos{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:16px}',
    '.ag-atalho{display:block;padding:22px;border-radius:24px;text-decoration:none!important;transition:transform .15s}',
    '.ag-atalho:hover{transform:translateY(-3px)}',
    '.ag-atalho strong{display:block;font-size:20px;margin-bottom:4px}',
    '.ag-indicado{margin:0 0 14px;padding:8px 12px;border-radius:12px;background:rgba(255,255,255,.15);font-size:14px}',
    '.ag-escolha{color:#fff;text-align:center;margin:8px 0 4px;font-size:16px}'
  ].join('\n');
  document.head.appendChild(css);

  /* ---------- utilidades ---------- */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function trocaTextoInicial(el, novo) {
    for (var i = 0; i < el.childNodes.length; i++) {
      var n = el.childNodes[i];
      if (n.nodeType === 3 && n.textContent.trim()) { n.textContent = novo + ' '; return; }
    }
    el.insertBefore(document.createTextNode(novo + ' '), el.firstChild);
  }
  function seta(cor) {
    var mapa = { amarelo: ['icon-boll-amarelo', 'flecha-branco'], branco: ['icon-boll-branco', 'flecha-amarelo'], azul: ['icon-boll', 'flecha-azul-escuro'] };
    var m = mapa[cor];
    return '<div class="' + m[0] + '"><img src="' + SITE + '/assets/svg/' + m[1] + '.svg" class="icon-flecha" alt=""></div>';
  }
  function nota(txt) { var s = document.createElement('div'); s.className = 'ag-nota'; s.textContent = txt; return s; }
  function tag(tipo, n, rotulo) {
    var t = document.createElement('span');
    t.className = 'ag-tag ' + tipo;
    t.innerHTML = '<b>' + n + '</b>';
    t.appendChild(document.createTextNode(rotulo));
    return t;
  }
  function relativo(el) { if (getComputedStyle(el).position === 'static') el.style.position = 'relative'; }

  /* ---------- detalhe de cada mudança (aparece na coluna da tela dividida) ---------- */
  // antes: como está hoje | depois: como fica | porque: argumento do documento da agência
  // validar: o que precisa ser confirmado antes de publicar
  var DET = {
    'Menu: "Adicionais"': {
      antes: 'Menu "Pra você" e rodapé chamam a seção de "serviços digitais".',
      depois: 'O item passa a se chamar "adicionais".',
      porque: 'O nome abrange equipamentos, serviços e futuras ofertas.'
    },
    'Menu: "Pra sua empresa"': {
      antes: 'Cabeçalho e rodapé mostram "Empresas".',
      depois: 'Passa a ser "Pra sua empresa".',
      porque: 'Conversa com o visitante no mesmo tom de "Pra você".'
    },
    'Submenu: "Pedir contato"': {
      antes: 'Submenu de Empresas tem "agende uma visita".',
      depois: 'Passa a ser "pedir contato de um consultor".',
      porque: 'Botões, submenu e formulário com a mesma proposta.',
      validar: 'Se o objetivo for visita presencial, usar "Solicitar uma visita" nos três lugares.'
    },
    'Preço do Móvel': {
      antes: 'Card Móvel da Home diz "Planos a partir de R$ 49,90".',
      depois: 'Mostra "a partir de R$ 49,00 para clientes de fibra", igual à página Móvel (Coprel Light).',
      porque: 'Home e página Móvel mostram valores diferentes para o mesmo plano.',
      validar: 'Confirmar valor e condição com o Comercial.'
    },
    'Planos no topo, 3 em destaque': {
      antes: 'Os planos só aparecem depois das dobras "100% fibra" e "Por que escolher", num carrossel com 9 planos sem hierarquia.',
      depois: 'Planos logo abaixo do banner. Três planos em destaque, cada um com o seu diferencial junto ao preço e ao "Assinar". O catálogo completo fica em "Ver todos os planos".',
      porque: 'A prioridade é mostrar os serviços logo de cara.',
      validar: 'Escolher com o Comercial os 3 planos por município e os textos de diferencial (os atuais são exemplo).'
    },
    'Explicação do Wi-Fi mesh': {
      antes: 'O Wi-Fi mesh (C-Box) só é explicado nas Dúvidas frequentes, no fim da página.',
      depois: 'Bloco "O que é Wi-Fi mesh?" logo abaixo dos planos, com link no card do Prime.',
      porque: 'Sempre que um serviço como o Wi-Fi mesh for citado, explicar na mesma página.'
    },
    '"Ver todos os planos" e cidades': {
      antes: 'Bloco "Conheça todos os nossos planos" tem só um botão "Assinar", que na verdade abre o catálogo.',
      depois: 'Botão "Ver todos os planos", novo botão "Ver cidades atendidas" (busca de municípios em Abrangência) e "Fale com o atendimento" para consultar um endereço.',
      porque: 'O nome do botão passa a dizer o que ele faz e a cobertura fica a um clique.'
    },
    '"Conhecer os adicionais"': {
      antes: 'Botão "Conhecer" abaixo de Tocalivros, Qualifica, Security e Play.',
      depois: 'Botão "Conhecer os adicionais".',
      porque: 'Deixa claro para onde o link leva.'
    },
    'Cooperativismo + botão Sobre nós': {
      antes: '"Por que escolher a Coprel Telecom?" fala de operadora regional, equipamentos e teste de 30 dias.',
      depois: 'Abre com um parágrafo sobre cooperativismo (resultado reinvestido na rede, atendimento local e expansão) e ganha o botão "Conheça nossa história".',
      porque: 'Mostrar o valor da Coprel além de uma empresa de telecomunicações qualquer.',
      validar: 'Texto sugerido, a validar com Comunicação.'
    },
    'Título "Adicionais para o seu plano"': {
      antes: 'Título da página: "Serviços digitais".',
      depois: 'Título: "Adicionais para o seu plano".',
      porque: 'Acompanha o novo nome no menu.'
    },
    'Preço da Fonte Nobreak': {
      antes: 'Fonte Nobreak tem só o botão "Assinar", sem preço.',
      depois: 'Mensalidade de R$ 19,90/mês junto ao "Assinar".',
      porque: 'Quem chega na página vê o valor sem precisar perguntar.',
      validar: 'Valor tirado da matéria do blog de out/2026. Confirmar com o Comercial.'
    },
    'Câmeras nos Adicionais': {
      antes: 'Câmeras não aparecem na página, só têm página própria.',
      depois: 'Bloco Câmeras "Acompanhe sua casa pelo celular" ao lado de Fonte Nobreak, Play e Security. "Assinar" abre o WhatsApp com mensagem pronta e "Ver modelos" leva à página Câmeras.',
      porque: 'Todos os serviços em um lugar só, reforçando a robustez da operação.',
      validar: 'O preço "a partir de R$ 31,90" não está no documento da agência; foi tirado da página Câmeras.'
    },
    'Link para a Fonte Nobreak': {
      antes: 'Página Câmeras não menciona a Fonte Nobreak.',
      depois: 'Bloco abaixo dos planos explicando que a Fonte Nobreak mantém câmeras e roteador ligados quando falta energia, com "Conhecer a Fonte Nobreak".',
      porque: 'Quem compra câmera é público natural para a Fonte Nobreak.'
    },
    'Preço a confirmar (Home x Móvel)': {
      antes: 'Coprel Light aparece a R$ 49,00 para clientes de fibra, mas a Home anuncia "a partir de R$ 49,90".',
      depois: 'Valor mantido, com nota para conferir.',
      porque: 'Os dois valores precisam bater ou a condição precisa estar explicada.',
      validar: 'Confirmar valor e condição com o Comercial.'
    },
    'Planos no topo': {
      antes: 'Planos aparecem depois de "Soluções personalizadas", "Nossa rede" e "Estrutura robusta".',
      depois: 'Os três planos (profissionais, empresariais e corporativos) logo depois do banner.',
      porque: 'Mesmo critério da internet residencial: mostrar a oferta primeiro.'
    },
    '"Indicado para..." em cada plano': {
      antes: 'Descrições falam da qualidade da Coprel, mas podem soar vagas.',
      depois: 'Cada plano ganha uma linha "Indicado para..." com tipos de negócio.',
      porque: 'Gera identificação: a empresa se reconhece no plano.',
      validar: 'Os tipos de negócio são exemplo; validar com o Comercial.'
    },
    'Botões e formulário: "Pedir contato"': {
      antes: 'Botões "Falar com consultor" levam ao formulário "Agende uma visita".',
      depois: 'Botões e formulário dizem "Pedir contato de um consultor" e o formulário mostra "Você escolheu: ...".',
      porque: 'A mesma proposta do clique ao envio, e o consultor já sabe por onde começar a conversa.',
      validar: 'Se o objetivo for visita, trocar por "Solicitar uma visita".'
    },
    'Atalhos: fatura e suporte': {
      antes: 'A página abre com acesso a serviços digitais, Clube de Vantagens, Security e Play. Fatura e atendimento só aparecem depois.',
      depois: 'Logo após o banner: "2ª via da fatura" (abre a Central do Assinante) e "Pedir suporte" (Discoprel 24h e WhatsApp).',
      porque: 'São os motivos mais comuns de um cliente entrar na página.'
    },
    'Atalhos: upgrade e adicionais': {
      antes: 'Não há caminho direto para melhorar o plano.',
      depois: '"Melhorar meu plano" (WhatsApp com o Comercial) e "Conhecer os adicionais".',
      porque: 'Aproveita a visita do cliente para gerar venda.'
    },
    'Da notícia à oferta': {
      antes: 'A matéria termina com o número de WhatsApp.',
      depois: 'Botão "Ver condições da Fonte Nobreak" levando à seção do produto em Adicionais.',
      porque: 'Leva o leitor da notícia direto para a oferta.',
      validar: 'O mesmo critério pode valer para outras matérias de produto.'
    }
  };

  /* ---------- registro das mudanças ---------- */
  // item(): cria a mudança; antes(): aponta o elemento original; depois(): marca o resultado
  var itens = [];
  function item(secao, rotulo, texto) {
    itens.push({ secao: secao, rotulo: rotulo, texto: texto, antes: [], depois: [], textoAntes: [], textoDepois: [] });
    return itens.length;
  }
  function antes(n, el, soTexto) { if (el) itens[n - 1][soTexto ? 'textoAntes' : 'antes'].push(el); }
  function depois(n, el) {
    if (!el) return;
    var it = itens[n - 1];
    it.depois.push(el);
    el.classList.add('ag-mudou');
    if (it.depois.length === 1) { relativo(el); el.insertBefore(tag('dep', n, it.rotulo), el.firstChild); }
  }
  function depoisTexto(n, el) { if (el) { itens[n - 1].textoDepois.push(el); el.classList.add('ag-texto'); } }

  /* ---------- mudanças globais (menu e rodapé) ---------- */
  function aplicaGlobal() {
    var a1 = $$('a[href$="/servicos-digitais"]').filter(function (a) { return /servi[cç]os digitais/i.test(a.textContent); });
    if (a1.length) {
      var n1 = item('Pra você', 'Menu: "Adicionais"', 'Menu e rodapé: "serviços digitais" passa a ser "adicionais"');
      a1.forEach(function (a) { antes(n1, a, true); a.textContent = 'adicionais'; a.title = 'adicionais'; depoisTexto(n1, a); });
    }
    var b2 = $$('button').filter(function (b) { return b.textContent.trim() === 'Empresas'; })
      .concat($$('footer p').filter(function (p) { return p.textContent.trim() === 'Empresas'; }));
    if (b2.length) {
      var n2 = item('Pra sua empresa', 'Menu: "Pra sua empresa"', 'Cabeçalho e rodapé: "Empresas" passa a ser "Pra sua empresa"');
      b2.forEach(function (b) { antes(n2, b, true); b.textContent = 'Pra sua empresa'; depoisTexto(n2, b); });
    }
    var a3 = $$('a[href$="#agende-visita"]').filter(function (a) { return /agende uma visita/i.test(a.textContent); });
    if (a3.length) {
      var n3 = item('Pra sua empresa', 'Submenu: "Pedir contato"', 'Submenu: "agende uma visita" passa a ser "pedir contato de um consultor"');
      a3.forEach(function (a) { antes(n3, a, true); a.textContent = 'pedir contato de um consultor'; a.title = a.textContent; depoisTexto(n3, a); });
    }
  }

  /* ---------- Home ---------- */
  function home() {
    var lbl = $('label[for="movel"] .descricao-conexao p');
    if (!lbl) return;
    // o card corta o que passa da borda: a marcação e o aviso ficam na área dos cards
    var area = lbl.closest('.conexao-desktop') || lbl.parentElement;
    var secao = area.parentElement; // área com respiro, para a etiqueta não ser cortada
    var n = item('Pra você', 'Preço do Móvel', 'Preço da telefonia móvel alinhado com a página Móvel (valor e condição a confirmar)');
    antes(n, secao);
    lbl.innerHTML = 'Planos a partir <br>de R$ 49,00<br><span style="font-size:14px;font-weight:400">para clientes de fibra</span>';
    var av = nota('Card Móvel: Home dizia R$ 49,90 e a página Móvel mostra R$ 49,00. Confirmar valor e condição com o Comercial.');
    av.style.margin = '14px auto 0';
    area.parentNode.insertBefore(av, area.nextSibling);
    depois(n, secao);
    // o card do Móvel fica fechado; abre para a mudança aparecer
    $$('input[name="card"]').forEach(function (x) { x.removeAttribute('checked'); });
    var r = document.getElementById('movel'); if (r) { r.setAttribute('checked', ''); r.checked = true; }
  }

  /* ---------- Internet ---------- */
  var DIFS = [
    { nome: '1000 Mega Residencial Prime', txt: 'Com Wi-Fi mesh: o sinal chega aos cômodos mais distantes da casa. <a href="#ag-mesh">O que é Wi-Fi mesh?</a>' },
    { nome: 'Combo 600 Mega', txt: 'Para casas com vários aparelhos conectados e streaming em mais de uma TV ao mesmo tempo.' },
    { nome: 'Combo 400 Mega Residencial', txt: 'Para navegar, estudar, trabalhar e assistir no dia a dia com estabilidade.' }
  ];
  function internet() {
    var banner = $('.sliderfixo');
    var planos = $('#planosinternet');
    var conhece = $('.conheceplanos');
    if (banner && planos) {
      var carrossel = $('.sliderplanos', planos);
      var cards = $$('.card-planos', planos).filter(function (c) { return !c.closest('.cloned'); });
      var escolhidos = DIFS.map(function (d) {
        var c = cards.filter(function (x) { var h = x.querySelector('h3'); return h && h.textContent.replace('(COMBO)', '').trim() === d.nome; })[0];
        if (!c) return null;
        var k = c.cloneNode(true);
        var preco = $$('p', k).filter(function (p) { return /R\$/.test(p.textContent); })[0];
        var dif = document.createElement('div');
        dif.className = 'ag-dif';
        dif.innerHTML = d.txt;
        (preco || k.querySelector('.card-body-planos')).insertAdjacentElement(preco ? 'beforebegin' : 'beforeend', dif);
        return k;
      }).filter(Boolean);

      if (escolhidos.length && carrossel) {
        var n = item('Pra você', 'Planos no topo, 3 em destaque', 'Planos de internet logo abaixo do banner, com 3 opções em destaque e o diferencial de cada uma junto ao preço');
        antes(n, planos);
        banner.parentNode.insertBefore(planos, banner.nextSibling);
        if (conhece) planos.parentNode.insertBefore(conhece, planos.nextSibling);
        var grade = document.createElement('div');
        grade.className = 'ag-destaques';
        escolhidos.forEach(function (k) { grade.appendChild(k); });
        carrossel.style.display = 'none';
        carrossel.parentNode.insertBefore(grade, carrossel);
        var t = $('h2', planos);
        if (t) t.innerHTML = 'ESCOLHA SEU PLANO<br><span class="subtitulo bold">Os mais indicados pra você</span>';
        grade.parentNode.insertBefore(nota('Exemplo: os 3 planos e os textos de cada um seriam definidos com o Comercial para cada município'), grade.nextSibling);
        depois(n, grade);

        var n2 = item('Pra você', 'Explicação do Wi-Fi mesh', 'Explicação do Wi-Fi mesh na mesma página dos planos que o mencionam');
        antes(n2, $$('#duvidas .accordion-item').filter(function (i) { return /C-box/i.test(i.textContent); })[0]);
        var mesh = document.createElement('div');
        mesh.id = 'ag-mesh';
        mesh.className = 'ag-mesh';
        mesh.innerHTML = '<h3 class="mediosubtitulo txt-azul-escuro bold">O que é Wi-Fi mesh?</h3>' +
          '<div class="txt-menor txt-cinza"><p>É o C-Box, o serviço de Wi-Fi mesh da Coprel Telecom. Ele usa mais de um ponto de Wi-Fi espalhado pela casa e cria uma única rede para todo o espaço. Assim o sinal chega com qualidade aos cômodos mais distantes e em lugares com paredes e barreiras, sem precisar trocar de rede ao andar pela casa.</p></div>';
        var letras = $('.letrasmenores', planos);
        (letras || grade).parentNode.insertBefore(mesh, letras || grade.nextSibling);
        depois(n2, mesh);
      }
    }

    if (conhece) {
      var btn = $('a[href="/assinar"]', conhece);
      if (btn) {
        var n3 = item('Pra você', '"Ver todos os planos" e cidades', '"Assinar" vira "Ver todos os planos"; novo botão "Ver cidades atendidas" e caminho para consultar endereço');
        var card = conhece.querySelector('.card-conheceplanos') || conhece;
        antes(n3, card);
        trocaTextoInicial(btn, 'Ver todos os planos');
        btn.title = 'Ver todos os planos';
        var wrap = btn.parentElement;
        wrap.classList.add('ag-btns');
        var cid = document.createElement('a');
        cid.className = 'btn-branco a-tam';
        cid.href = url('/quem-somos#abrangencia');
        cid.title = 'Ver cidades atendidas';
        cid.innerHTML = 'Ver cidades atendidas ' + seta('amarelo');
        wrap.appendChild(cid);
        var end = document.createElement('p');
        end.className = 'txt-medio txt-azul-escuro mt-3 mb-0';
        end.style.cssText = 'width:100%;text-align:right';
        end.innerHTML = 'Quer confirmar um endereço específico? <a class="bold" target="_blank" href="' + wa('Olá! Quero saber se a Coprel Telecom atende o meu endereço.') + '">Fale com o atendimento</a>';
        wrap.appendChild(end);
        depois(n3, card);
      }
    }

    var conh = $('.beneficiosinternet a[href="/servicos-digitais"]');
    if (conh) {
      var n4 = item('Pra você', '"Conhecer os adicionais"', 'Link "Conhecer" passa a ser "Conhecer os adicionais"');
      antes(n4, conh.parentElement);
      trocaTextoInicial(conh, 'Conhecer os adicionais');
      depois(n4, conh.parentElement);
    }

    var porque = $$('h2').filter(function (h) { return /Por que escolher/i.test(h.textContent); })[0];
    if (porque) {
      var box = porque.parentElement;
      var txt = box.querySelector('.centro-txt');
      if (txt) {
        var n5 = item('Sobre nós', 'Cooperativismo + botão Sobre nós', 'Cooperativismo como argumento de venda em "Por que escolher a Coprel Telecom?", com botão para Sobre nós');
        antes(n5, box);
        var p = document.createElement('p');
        p.innerHTML = '<strong>A Coprel Telecom é uma cooperativa.</strong> Fazemos parte da Coprel e seguimos os princípios do cooperativismo: o nosso resultado é reinvestido na melhoria da infraestrutura, no atendimento local e na expansão da cobertura para pequenos municípios e áreas rurais.';
        txt.insertBefore(p, txt.firstChild);
        var b = document.createElement('a');
        b.className = 'btn-branco a-tam mt-2';
        b.href = url('/quem-somos');
        b.title = 'Sobre nós';
        b.innerHTML = 'Conheça nossa história ' + seta('amarelo');
        txt.parentNode.insertBefore(b, txt.nextSibling);
        txt.parentNode.insertBefore(nota('Texto sugerido, a validar com Comunicação'), b.nextSibling);
        depois(n5, box);
      }
    }
  }

  /* ---------- Serviços digitais -> Adicionais ---------- */
  function adicionais() {
    var h = $$('h1').filter(function (e) { return e.textContent.trim() === 'Serviços digitais'; })[0];
    if (h) {
      var n = item('Pra você', 'Título "Adicionais para o seu plano"', 'Título da página: "Adicionais para o seu plano"');
      antes(n, h.parentElement);
      h.textContent = 'Adicionais para o seu plano';
      depois(n, h.parentElement);
    }
    document.title = document.title.replace(/Serviços digitais/i, 'Adicionais');

    var nb = $$('h1').filter(function (e) { return e.textContent.trim() === 'Fonte Nobreak'; })[0];
    if (!nb) return;
    var bloco = nb.closest('.pad-100');
    bloco.id = 'fonte-nobreak';
    var btn = $('a.btn-branco', bloco);
    if (btn) {
      var n2 = item('Pra você', 'Preço da Fonte Nobreak', 'Valor da mensalidade da Fonte Nobreak junto ao botão "Assinar"');
      antes(n2, btn.parentElement);
      var preco = document.createElement('p');
      preco.className = 'txt-maior txt-cinza-escuro bold mb-2';
      preco.innerHTML = 'R$ 19,90<span class="regular">/mês</span>';
      btn.parentNode.insertBefore(preco, btn);
      depois(n2, btn.parentElement);
    }

    var n3 = item('Pra você', 'Câmeras nos Adicionais', 'Câmeras também nos Adicionais: "Assinar" abre o WhatsApp e "Ver modelos" leva à página Câmeras');
    var cam = bloco.cloneNode(true);
    cam.id = 'cameras-adicionais';
    $$('.ag-tag', cam).forEach(function (t) { t.remove(); });
    $$('.ag-mudou', cam).forEach(function (t) { t.classList.remove('ag-mudou'); });
    var linhas = $$('.row', cam);
    if (linhas[1]) linhas[1].remove();
    var img = $('img', cam);
    if (img) { img.src = SITE + '/assets/banners/1slidecamerasdesk.jpg'; img.alt = 'Câmeras Coprel Telecom'; img.style.borderRadius = '30px'; }
    $('h1', cam).textContent = 'Câmeras';
    $('.centro-txt', cam).innerHTML = '<p><b>Acompanhe sua casa pelo celular.</b> Câmeras inteligentes Wi-Fi com visão noturna, alerta de movimento e gravação em nuvem. Nossa equipe instala e configura o aplicativo pra você.</p>' +
      '<p class="txt-maior txt-cinza-escuro bold mb-2">A partir de R$ 31,90<span class="regular">/mês por câmera</span></p>' +
      '<div class="ag-btns" style="justify-content:flex-start">' +
      '<a class="btn-branco a-tam" target="_blank" title="Assinar câmeras" href="' + wa('Oi! Quero assinar o serviço de câmeras. Podem me ajudar a escolher o modelo?') + '">Assinar ' + seta('amarelo') + '</a>' +
      '<a class="btn-semborda a-auto" title="Ver modelos de câmeras" href="' + url('/cameras') + '">Ver modelos ' + seta('azul') + '</a></div>';
    bloco.parentNode.insertBefore(cam, bloco.nextSibling);
    depois(n3, cam);
  }

  /* ---------- Câmeras ---------- */
  function cameras() {
    var notaV = $$('#planoscameras p').filter(function (p) { return /Valores mensais por c[aâ]mera/i.test(p.textContent); })[0];
    var ancora = notaV ? notaV.closest('.letrasmenores') || notaV : $('#planoscameras');
    if (!ancora) return;
    var n = item('Pra você', 'Link para a Fonte Nobreak', 'Link "Conhecer a Fonte Nobreak" na página Câmeras, com a explicação do produto');
    antes(n, ancora);
    var b = document.createElement('div');
    b.className = 'internetvia bg-azul-escuro mt-4';
    b.innerHTML = '<h3 class="mediosubtitulo txt-branco bold mb-3">Faltou energia? Sua câmera pode continuar ligada.</h3>' +
      '<div class="txt-medio txt-branco mb-3"><p>A Fonte Nobreak tem bateria interna e mantém equipamentos compatíveis, como câmeras e roteadores, ligados temporariamente quando falta energia.</p></div>' +
      '<a class="btn-amarelo a-auto" href="' + url('/servicos-digitais#fonte-nobreak') + '" title="Conhecer a Fonte Nobreak">Conhecer a Fonte Nobreak ' + seta('branco') + '</a>';
    ancora.parentNode.insertBefore(b, ancora.nextSibling);
    depois(n, b);
  }

  /* ---------- Móvel ---------- */
  function movel() {
    var light = $$('#planosmovel h3').filter(function (h) { return /COPREL LIGHT/i.test(h.textContent); })[0];
    if (!light) return;
    var card = light.closest('.card-planos') || light.parentElement.parentElement;
    var n = item('Pra você', 'Preço a confirmar (Home x Móvel)', 'Divergência de preço com a Home (R$ 49,00 x R$ 49,90) a confirmar');
    antes(n, card);
    var preco = $$('p', card).filter(function (p) { return /R\$/.test(p.textContent); })[0];
    if (preco) preco.parentNode.insertBefore(nota('Home anuncia "a partir de R$ 49,90". Confirmar valor e condição com o Comercial'), preco.nextSibling);
    depois(n, card);
  }

  /* ---------- Empresas -> Pra sua empresa ---------- */
  var INDICADO = {
    'Planos profissionais': 'Indicado para consultórios, escritórios e profissionais liberais',
    'Planos empresariais': 'Indicado para lojas, comércios e micro e pequenas empresas',
    'Planos corporativos': 'Indicado para indústrias, cooperativas e empresas com filiais'
  };
  var alterarOriginal = null;
  function empresas() {
    var banner = $('.sliderempresas');
    var primeiro = $('.card-planoperso');
    var bloco = primeiro ? primeiro.closest('.centro-menor.pad-50') : null;
    if (banner && bloco) {
      var n = item('Pra sua empresa', 'Planos no topo', 'Planos logo depois do banner, antes da apresentação da rede');
      antes(n, bloco);
      banner.parentNode.insertBefore(bloco, banner.nextSibling);
      depois(n, bloco);
    }
    if (primeiro) {
      var n2 = item('Pra sua empresa', '"Indicado para..." em cada plano', 'Cada plano lista os tipos de negócio que costumam usá-lo');
      antes(n2, primeiro);
      $$('.card-planoperso').forEach(function (c) {
        var h = $('h2', c);
        var k = h && h.textContent.trim();
        if (k && INDICADO[k]) {
          var d = document.createElement('div');
          d.className = 'ag-indicado txt-branco';
          d.textContent = INDICADO[k];
          h.parentNode.insertBefore(d, h.nextSibling);
        }
      });
      primeiro.parentElement.parentElement.parentElement.appendChild(nota('Exemplos de "Indicado para" a validar com o Comercial'));
      depois(n2, primeiro);
    }

    var botoes = $$('a').filter(function (a) { return /Falar com consultor/i.test(a.textContent) && /agende-visita/.test(a.getAttribute('href') || ''); });
    var form = $('#agende-visita');
    if (botoes.length || form) {
      var n3 = item('Pra sua empresa', 'Botões e formulário: "Pedir contato"', 'Botões, submenu e formulário com a mesma proposta ("Pedir contato de um consultor") e o plano escolhido aparece no formulário');
      botoes.forEach(function (a) { antes(n3, a, true); trocaTextoInicial(a, 'Pedir contato de um consultor'); a.title = 'Pedir contato de um consultor'; depoisTexto(n3, a); });
      if (form) {
        var caixa = form.querySelector('.bg-cinza') || form;
        antes(n3, caixa);
        var t = $('h1', form);
        if (t) t.innerHTML = '<span class="subsubtitulo regular">(SOLUÇÕES EMPRESARIAIS)</span><br>PEDIR CONTATO DE UM CONSULTOR';
        var f = $('form', form);
        var esc = document.createElement('p');
        esc.className = 'ag-escolha';
        esc.innerHTML = 'Você escolheu: <strong id="ag-plano-escolhido">' + (($('#plano') || {}).value || 'Soluções empresariais') + '</strong>';
        if (f) f.parentNode.insertBefore(esc, f);
        depois(n3, caixa);
        if (!alterarOriginal) {
          alterarOriginal = window.alterarTexto || function (v) { var p = document.getElementById('plano'); if (p) p.value = v; };
          window.alterarTexto = function (v) {
            alterarOriginal(v);
            var s = document.getElementById('ag-plano-escolhido'); if (s) s.textContent = v;
          };
        }
      }
    }
  }

  /* ---------- Cliente ---------- */
  function cliente() {
    var banner = $('.slidercliente');
    if (!banner) return;
    var portal = 'https://portal.copreltelecom.com.br/login';
    var login = $('#login');
    var n = item('Cliente', 'Atalhos: fatura e suporte', 'Atalhos "2ª via da fatura" e "Pedir suporte" no início da página');
    var n2 = item('Cliente', 'Atalhos: upgrade e adicionais', 'Opções para quem já é cliente: "Melhorar meu plano" e "Conhecer os adicionais"');
    antes(n, login); // hoje o primeiro bloco depois do banner
    antes(n2, login);
    var s = document.createElement('div');
    s.className = 'centro-menor pad-50';
    var a1 = document.createElement('div');
    a1.className = 'ag-atalhos';
    a1.innerHTML =
      '<a class="ag-atalho bg-azul-escuro txt-branco" target="_blank" href="' + portal + '"><strong>2ª via da fatura</strong>Abre a Central do Assinante</a>' +
      '<a class="ag-atalho bg-azul-escuro txt-branco" href="#atendimento"><strong>Pedir suporte</strong>Discoprel 24h e WhatsApp</a>';
    var a2 = document.createElement('div');
    a2.className = 'ag-atalhos';
    a2.style.marginTop = '40px';
    a2.innerHTML =
      '<a class="ag-atalho bg-cinza-claro txt-azul-escuro" target="_blank" href="' + wa('Olá! Já sou cliente e quero melhorar meu plano.') + '"><strong>Melhorar meu plano</strong>Fale com a equipe comercial</a>' +
      '<a class="ag-atalho bg-cinza-claro txt-azul-escuro" href="' + url('/servicos-digitais') + '"><strong>Conhecer os adicionais</strong>Serviços e equipamentos para o seu plano</a>';
    s.appendChild(a1);
    s.appendChild(a2);
    banner.parentNode.insertBefore(s, banner.nextSibling);
    depois(n, a1);
    depois(n2, a2);
  }

  /* ---------- Blog: matéria da Fonte Nobreak ---------- */
  function blogNobreak() {
    var ps = $$('#blog p').filter(function (p) { return /Consulte a disponibilidade e as condi/i.test(p.textContent); });
    var alvo = ps[ps.length - 1];
    if (!alvo) return;
    var n = item('Blog', 'Da notícia à oferta', 'Link "Ver condições da Fonte Nobreak" no fim da matéria');
    antes(n, alvo);
    var a = document.createElement('a');
    a.className = 'btn-amarelo a-auto mt-3';
    a.href = url('/servicos-digitais#fonte-nobreak');
    a.title = 'Ver condições da Fonte Nobreak';
    a.innerHTML = 'Ver condições da Fonte Nobreak ' + seta('branco');
    var w = document.createElement('div');
    w.style.paddingTop = '24px';
    w.appendChild(a);
    alvo.parentNode.insertBefore(w, alvo.nextSibling);
    depois(n, w);
  }

  /* ---------- aplicar / desfazer ---------- */
  var ROTAS = {
    '/': home, '/internet': internet, '/servicos-digitais': adicionais, '/cameras': cameras,
    '/movel': movel, '/empresas': empresas, '/cliente': cliente
  };
  var registros = null;

  function aplicarDepois() {
    itens = [];
    var obs = new MutationObserver(function () {});
    obs.observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeOldValue: true, characterData: true, characterDataOldValue: true });
    try { aplicaGlobal(); } catch (e) { console.warn('[agencia] global', e); }
    try {
      if (ROTAS[PATH]) ROTAS[PATH]();
      else if (/fonte-nobreak/.test(PATH)) blogNobreak();
    } catch (e) { console.warn('[agencia] pagina', e); }
    registros = obs.takeRecords();
    obs.disconnect();
  }

  function desfazer() {
    if (!registros) return;
    for (var i = registros.length - 1; i >= 0; i--) {
      var r = registros[i];
      if (r.type === 'attributes') {
        if (r.oldValue === null) r.target.removeAttribute(r.attributeName);
        else r.target.setAttribute(r.attributeName, r.oldValue);
      } else if (r.type === 'characterData') {
        r.target.data = r.oldValue;
      } else {
        for (var a = r.addedNodes.length - 1; a >= 0; a--) {
          var n = r.addedNodes[a];
          if (n.parentNode === r.target) r.target.removeChild(n);
        }
        for (var b = 0; b < r.removedNodes.length; b++) {
          var m = r.removedNodes[b];
          if (r.nextSibling && r.nextSibling.parentNode === r.target) r.target.insertBefore(m, r.nextSibling);
          else if (r.previousSibling && r.previousSibling.parentNode === r.target) r.target.insertBefore(m, r.previousSibling.nextSibling);
          else r.target.appendChild(m);
        }
      }
    }
    registros = null;
  }

  // marcações azuis do modo Antes (fora do registro, removidas ao trocar)
  var marcasAntes = [];
  function mostrarAntes() {
    itens.forEach(function (it, i) {
      var n = i + 1;
      it.antes.forEach(function (el, j) {
        el.classList.add('ag-vai');
        if (j === 0) {
          var pos = el.style.position;
          relativo(el);
          var t = tag('ant', n, 'Vai mudar: ' + it.rotulo);
          el.insertBefore(t, el.firstChild);
          marcasAntes.push(function () { t.remove(); el.classList.remove('ag-vai'); el.style.position = pos; if (!el.getAttribute('style')) el.removeAttribute('style'); });
        } else {
          marcasAntes.push(function () { el.classList.remove('ag-vai'); });
        }
      });
      it.textoAntes.forEach(function (el) {
        el.classList.add('ag-vai-texto');
        marcasAntes.push(function () { el.classList.remove('ag-vai-texto'); if (!el.className) el.removeAttribute('class'); });
      });
    });
  }
  function limparAntes() { marcasAntes.forEach(function (f) { f(); }); marcasAntes = []; }

  var modo = modoInicial();

  function irPara(m, primeira) {
    var y = window.scrollY;
    if (m === 'antes') {
      if (registros) desfazer();
      limparAntes();
      mostrarAntes();
    } else {
      limparAntes();
      if (!registros) aplicarDepois();
    }
    modo = m;
    if (!QUADRO && !primeira) salvaModo(m);
    if (!primeira) window.scrollTo(0, y);
    desenharUI();
  }

  /* ---------- interface ---------- */
  var barra, painel, faixa, painelAberto = !QUADRO;

  function desenharUI() {
    if (QUADRO) return; // na tela dividida a lista fica na coluna da direita
    var cor = modo === 'antes' ? AZUL : ROSA;
    if (!faixa) { faixa = document.createElement('div'); faixa.id = 'ag-faixa'; document.body.appendChild(faixa); }
    faixa.style.background = cor;

    if (!QUADRO) {
      if (!barra) {
        barra = document.createElement('div');
        barra.id = 'ag-barra';
        document.body.appendChild(barra);
        barra.addEventListener('click', function (e) {
          var b = e.target.closest('button');
          if (b && b.dataset.m !== modo) irPara(b.dataset.m);
        });
      }
      barra.innerHTML = '<button data-m="antes" class="' + (modo === 'antes' ? 'on' : '') + '">Antes</button>' +
        '<button data-m="depois" class="' + (modo === 'depois' ? 'on' : '') + '">Depois</button>' +
        '<span class="sep">tecla A alterna</span>' +
        '<a href="/comparar?p=' + encodeURIComponent(PATH) + '">lado a lado ↗</a>';
    }

    if (!painel) {
      painel = document.createElement('div');
      painel.id = 'ag-painel';
      document.body.appendChild(painel);
      painel.addEventListener('click', function (e) {
        if (e.target.closest('.ag-cab')) { painelAberto = !painelAberto; painel.classList.toggle('min', !painelAberto); return; }
        var li = e.target.closest('li');
        if (li) {
          var it = itens[+li.dataset.i];
          var el = (modo === 'antes' ? (it.antes[0] || it.textoAntes[0]) : (it.depois[0] || it.textoDepois[0]));
          if (el && el.offsetParent === null) el = document.querySelector('header');
          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      });
      painel.addEventListener('change', function (e) {
        if (e.target.id === 'ag-marcas') document.body.classList.toggle('ag-limpo', !e.target.checked);
      });
    }
    painel.classList.toggle('min', !painelAberto);
    var marcasOn = !document.body.classList.contains('ag-limpo');
    var lista = itens.map(function (it, i) {
      return '<li data-i="' + i + '"><b style="background:' + cor + '">' + (i + 1) + '</b><span><strong>' + it.rotulo + '</strong><small>' + it.secao + ' · ' + it.texto + '</small></span></li>';
    }).join('');
    painel.innerHTML = '<div class="ag-cab" style="background:' + cor + '"><span>' +
      (modo === 'antes' ? 'ANTES · site atual' : 'DEPOIS · proposta da agência') + '</span><span>' + itens.length + ' ▾</span></div>' +
      '<div class="ag-corpo">' +
      '<label><input type="checkbox" id="ag-marcas"' + (marcasOn ? ' checked' : '') + '> Destacar mudanças</label>' +
      (itens.length
        ? '<div style="color:#6b7280">' + (modo === 'antes' ? 'Em azul, o que vai mudar:' : 'Em rosa, o que mudou:') + '</div><ol>' + lista + '</ol>'
        : '<div>Nenhuma mudança proposta para esta página.</div>') +
      '</div>';
  }

  document.addEventListener('keydown', function (e) {
    if (QUADRO || e.ctrlKey || e.metaKey || e.altKey) return;
    var t = e.target;
    if (t && (t.isContentEditable || /^(input|textarea|select)$/i.test(t.tagName))) return;
    if (e.key === 'a' || e.key === 'A') irPara(modo === 'antes' ? 'depois' : 'antes');
  });

  // A tela /comparar usa isto para mudar os quadros sem recarregar
  function alvoDe(n) {
    var it = itens[n - 1];
    if (!it) return null;
    var lista = modo === 'antes' ? it.antes.concat(it.textoAntes) : it.depois.concat(it.textoDepois);
    for (var i = 0; i < lista.length; i++) if (lista[i].offsetParent !== null || lista[i].getClientRects().length) return lista[i];
    return lista.length ? document.querySelector('header') : null;
  }
  function focar(n) {
    var el = alvoDe(n);
    if (!el) return false;
    var r = el.getBoundingClientRect();
    var y = window.scrollY + r.top - Math.max(90, (window.innerHeight - r.height) / 2);
    window.scrollTo({ top: Math.max(0, y), behavior: 'auto' });
    el.classList.remove('ag-foco'); void el.offsetWidth; el.classList.add('ag-foco');
    setTimeout(function () { el.classList.remove('ag-foco'); }, 1800);
    return true;
  }
  window.__agencia = {
    irPara: irPara,
    modo: function () { return modo; },
    focar: focar,
    itens: function () {
      return itens.map(function (it, i) {
        var d = DET[it.rotulo] || {};
        return { n: i + 1, secao: it.secao, rotulo: it.rotulo, texto: it.texto, antes: d.antes || '', depois: d.depois || it.texto, porque: d.porque || '', validar: d.validar || '', temAntes: !!(it.antes.length || it.textoAntes.length) };
      });
    }
  };

  // Geração das páginas prontas (build): aplica, marca os pontos com data-ag e para.
  function gerar() {
    aplicarDepois();
    if (QUADRO === 'antes') {
      desfazer();
      // na Home, o card do Móvel aberto também no Antes, para comparar
      var r = document.getElementById('movel');
      if (PATH === '/' && r) { $$('input[name="card"]').forEach(function (x) { x.removeAttribute('checked'); }); r.setAttribute('checked', ''); }
      mostrarAntes();
    }
    itens.forEach(function (it, i) {
      var lista = QUADRO === 'antes' ? it.antes.concat(it.textoAntes) : it.depois.concat(it.textoDepois);
      if (!lista.length) return;
      var el = lista[0];
      el.setAttribute('data-ag', ((el.getAttribute('data-ag') || '') + ' ' + (i + 1)).trim());
    });
    window.__agItens = window.__agencia.itens();
  }

  function iniciar() {
    if (window.__AG_GERAR) return gerar();
    aplicarDepois(); // aplica sempre para saber o que muda...
    if (modo === 'antes') irPara('antes', true); // ...e desfaz se o modo for Antes
    else irPara('depois', true);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();

/*
 * Coprel Telecom - simulação das propostas da agência
 * Aplica, por cima do site atual, os ajustes do documento
 * "COPREL - Análise e propostas site Telecom".
 * Não altera nada no servidor: só muda o que aparece no navegador.
 */
(function () {
  if (window.__agenciaAplicada) return;
  window.__agenciaAplicada = true;

  var SITE = 'https://www.copreltelecom.com.br';
  var LOCAL = window.__COPREL_LOCAL_PATH || null; // definido nas cópias locais
  var PATH = (LOCAL || location.pathname).replace(/\/+$/, '') || '/';
  var WHATS = '558000390039';
  var STORE = 'coprel_agencia_modo';

  var LOCAIS = { '/': 'index.html', '/empresas': 'empresas.html', '/cliente': 'cliente.html', '/blog': 'blog.html', '/quem-somos': 'quem-somos.html' };

  function url(p) {
    if (!LOCAL) return p;
    var base = p.split('#')[0] || '/';
    var hash = p.indexOf('#') >= 0 ? p.slice(p.indexOf('#')) : '';
    if (LOCAIS[base]) return LOCAIS[base] + hash;
    return SITE + p;
  }
  function wa(msg) { return 'https://api.whatsapp.com/send?phone=+' + WHATS + '&text=' + encodeURIComponent(msg); }

  // Nos quadros da tela /comparar o modo fica preso ao nome da janela,
  // e continua valendo quando se navega dentro do quadro.
  var QUADRO = window.name === 'ag-antes' ? 'antes' : window.name === 'ag-depois' ? 'depois' : null;
  function getModo() {
    if (QUADRO) return QUADRO;
    var q = /[?&]ag=(antes|depois)/.exec(location.search);
    if (q) { try { localStorage.setItem(STORE, q[1]); } catch (e) {} return q[1]; }
    try { return localStorage.getItem(STORE) || 'depois'; } catch (e) { return 'depois'; }
  }
  function setModo(m) {
    try { localStorage.setItem(STORE, m); } catch (e) {}
    location.href = location.pathname + location.hash;
  }

  var modo = getModo();
  var mudancas = [];

  /* ---------- estilos ---------- */
  var css = document.createElement('style');
  css.textContent = [
    '.ag-tag{position:absolute;top:-12px;left:-12px;z-index:50;background:#ff3d7f;color:#fff;font:700 12px/1 system-ui,sans-serif;border-radius:999px;min-width:26px;height:26px;padding:0 7px;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 6px rgba(0,0,0,.25);cursor:help}',
    'body.ag-sem-marcas .ag-tag,body.ag-sem-marcas .ag-nota{display:none!important}',
    '.ag-nota{display:inline-block;margin-top:6px;background:#fff3cd;color:#6b4e00;border:1px dashed #e0b200;border-radius:8px;padding:4px 8px;font:500 12px/1.3 system-ui,sans-serif}',
    '#ag-painel{position:fixed;left:16px;bottom:16px;z-index:99999;width:300px;max-height:70vh;display:flex;flex-direction:column;background:#fff;border-radius:16px;box-shadow:0 10px 30px rgba(0,0,0,.25);font:14px/1.35 system-ui,sans-serif;color:#1d1d1d;overflow:hidden}',
    '#ag-painel header{all:unset;display:block;background:#ff3d7f;color:#fff;padding:10px 14px;font-weight:700;cursor:pointer}',
    '#ag-painel .ag-corpo{padding:10px 14px;overflow:auto}',
    '#ag-painel .ag-seg{display:flex;gap:6px;margin-bottom:8px}',
    '#ag-painel .ag-seg button{flex:1;border:1px solid #ccc;background:#f5f5f5;border-radius:999px;padding:6px;cursor:pointer;font-weight:600}',
    '#ag-painel .ag-seg button.on{background:#002b5c;color:#fff;border-color:#002b5c}',
    '#ag-painel ol{margin:6px 0 0;padding-left:20px}',
    '#ag-painel li{margin:4px 0;cursor:pointer}',
    '#ag-painel li:hover{text-decoration:underline}',
    '#ag-painel.min .ag-corpo{display:none}',
    '#ag-painel .ag-comp{display:block;text-align:center;margin:0 0 8px;font-weight:700;color:#002b5c;text-decoration:underline}',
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
  function porTexto(sel, txt, r) {
    return $$(sel, r).filter(function (e) { return e.textContent.replace(/\s+/g, ' ').trim().toLowerCase() === txt.toLowerCase(); });
  }
  function trocaTextoInicial(el, novo) {
    // troca só o primeiro nó de texto (mantém ícones dentro do botão)
    for (var i = 0; i < el.childNodes.length; i++) {
      var n = el.childNodes[i];
      if (n.nodeType === 3 && n.textContent.trim()) { n.textContent = novo + ' '; return; }
    }
    el.insertBefore(document.createTextNode(novo + ' '), el.firstChild);
  }
  function seta(cor) {
    var mapa = { amarelo: ['icon-boll-amarelo', 'flecha-branco'], branco: ['icon-boll-branco', 'flecha-amarelo'], azul: ['icon-boll', 'flecha-azul-escuro'], brancoAzul: ['icon-boll-branco', 'flecha-azul-escuro'] };
    var m = mapa[cor];
    return '<div class="' + m[0] + '"><img src="' + (LOCAL ? SITE : '') + '/assets/svg/' + m[1] + '.svg" class="icon-flecha" alt=""></div>';
  }
  function marca(el, secao, texto) {
    if (!el) return;
    mudancas.push({ secao: secao, texto: texto, el: el });
    var n = mudancas.length;
    if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
    var t = document.createElement('span');
    t.className = 'ag-tag';
    t.textContent = n;
    t.title = secao + ': ' + texto;
    el.insertBefore(t, el.firstChild);
  }
  function global(secao, texto) { mudancas.push({ secao: secao, texto: texto, el: null }); }
  function nota(txt) { var s = document.createElement('div'); s.className = 'ag-nota'; s.textContent = txt; return s; }

  /* ---------- mudanças globais (menu e rodapé) ---------- */
  function aplicaGlobal() {
    var n1 = 0;
    $$('a[href$="/servicos-digitais"]').forEach(function (a) {
      if (/servi[cç]os digitais/i.test(a.textContent)) { a.textContent = 'adicionais'; a.title = 'adicionais'; n1++; }
    });
    if (n1) global('Pra você', 'Menu e rodapé: "serviços digitais" passa a ser "adicionais"');

    var n2 = 0;
    $$('button').forEach(function (b) { if (b.textContent.trim() === 'Empresas') { b.textContent = 'Pra sua empresa'; n2++; } });
    $$('footer p').forEach(function (p) { if (p.textContent.trim() === 'Empresas') { p.textContent = 'Pra sua empresa'; n2++; } });
    if (n2) global('Pra sua empresa', 'Cabeçalho e rodapé: "Empresas" passa a ser "Pra sua empresa"');

    var n3 = 0;
    $$('a[href$="#agende-visita"]').forEach(function (a) {
      if (/agende uma visita/i.test(a.textContent)) { a.textContent = 'pedir contato de um consultor'; a.title = a.textContent; n3++; }
    });
    if (n3) global('Pra sua empresa', 'Submenu: "agende uma visita" passa a ser "pedir contato de um consultor"');
  }

  /* ---------- Home ---------- */
  function home() {
    var lbl = document.querySelector('label[for="movel"] .descricao-conexao p');
    if (lbl) {
      lbl.innerHTML = 'Planos a partir <br>de R$ 49,00<br><span style="font-size:14px;font-weight:400">para clientes de fibra</span>';
      var box = lbl.parentElement;
      box.appendChild(nota('Confirmar com o Comercial: Home dizia R$ 49,90 e a página Móvel mostra R$ 49,00'));
      marca(box, 'Pra você', 'Preço da telefonia móvel alinhado com a página Móvel (valor e condição a confirmar)');
    }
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
      banner.parentNode.insertBefore(planos, banner.nextSibling);
      if (conhece) planos.parentNode.insertBefore(conhece, planos.nextSibling);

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

      var carrossel = $('.sliderplanos', planos);
      if (escolhidos.length && carrossel) {
        var grade = document.createElement('div');
        grade.className = 'ag-destaques';
        escolhidos.forEach(function (k) { grade.appendChild(k); });
        carrossel.style.display = 'none';
        carrossel.parentNode.insertBefore(grade, carrossel);
        var t = $('h2', planos);
        if (t) t.innerHTML = 'ESCOLHA SEU PLANO<br><span class="subtitulo bold">Os mais indicados pra você</span>';
        grade.parentNode.insertBefore(nota('Exemplo: os 3 planos e os textos de cada um seriam definidos com o Comercial para cada município'), grade.nextSibling);
        marca(planos, 'Pra você', 'Planos de internet logo abaixo do banner, com 3 opções em destaque e o diferencial de cada uma junto ao preço');

        var mesh = document.createElement('div');
        mesh.id = 'ag-mesh';
        mesh.className = 'ag-mesh';
        mesh.innerHTML = '<h3 class="mediosubtitulo txt-azul-escuro bold">O que é Wi-Fi mesh?</h3>' +
          '<div class="txt-menor txt-cinza"><p>É o C-Box, o serviço de Wi-Fi mesh da Coprel Telecom. Ele usa mais de um ponto de Wi-Fi espalhado pela casa e cria uma única rede para todo o espaço. Assim o sinal chega com qualidade aos cômodos mais distantes e em lugares com paredes e barreiras, sem precisar trocar de rede ao andar pela casa.</p></div>';
        var letras = $('.letrasmenores', planos);
        (letras || grade).parentNode.insertBefore(mesh, letras || grade.nextSibling);
        marca(mesh, 'Pra você', 'Explicação do Wi-Fi mesh na mesma página dos planos que o mencionam');
      }
    }

    if (conhece) {
      var btn = $('a[href="/assinar"]', conhece);
      if (btn) {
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
        end.style.width = '100%';
        end.style.textAlign = 'right';
        end.innerHTML = 'Quer confirmar um endereço específico? <a class="bold" target="_blank" href="' + wa('Olá! Quero saber se a Coprel Telecom atende o meu endereço.') + '">Fale com o atendimento</a>';
        wrap.appendChild(end);
        var tit = $('h2', conhece);
        if (tit) tit.innerHTML = 'Conheça todos os <br class="remove-conheceplanos">nossos planos';
        marca(conhece.querySelector('.card-conheceplanos') || conhece, 'Pra você', '"Assinar" vira "Ver todos os planos"; novo botão "Ver cidades atendidas" e caminho para consultar endereço');
      }
    }

    var conh = $('.beneficiosinternet a[href="/servicos-digitais"]');
    if (conh) {
      conh.href = url('/servicos-digitais');
      trocaTextoInicial(conh, 'Conhecer os adicionais');
      marca(conh.parentElement, 'Pra você', 'Link "Conhecer" passa a ser "Conhecer os adicionais"');
    }

    var porque = $$('h2').filter(function (h) { return /Por que escolher/i.test(h.textContent); })[0];
    if (porque) {
      var box = porque.parentElement;
      var txt = box.querySelector('.centro-txt');
      if (txt) {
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
        marca(box, 'Sobre nós', 'Cooperativismo como argumento de venda em "Por que escolher a Coprel Telecom?", com botão para Sobre nós');
      }
    }
  }

  /* ---------- Serviços digitais -> Adicionais ---------- */
  function adicionais() {
    var h = $$('h1').filter(function (e) { return e.textContent.trim() === 'Serviços digitais'; })[0];
    if (h) { h.textContent = 'Adicionais para o seu plano'; marca(h.parentElement, 'Pra você', 'Título da página: "Adicionais para o seu plano"'); }
    document.title = document.title.replace(/Serviços digitais/i, 'Adicionais');

    var nb = $$('h1').filter(function (e) { return e.textContent.trim() === 'Fonte Nobreak'; })[0];
    if (!nb) return;
    var bloco = nb.closest('.pad-100');
    bloco.id = 'fonte-nobreak';
    var btn = $('a.btn-branco', bloco);
    if (btn) {
      var preco = document.createElement('p');
      preco.className = 'txt-maior txt-cinza-escuro bold mb-2';
      preco.innerHTML = 'R$ 19,90<span class="regular">/mês</span>';
      btn.parentNode.insertBefore(preco, btn);
      marca(btn.parentElement, 'Pra você', 'Valor da mensalidade da Fonte Nobreak junto ao botão "Assinar"');
    }

    var cam = bloco.cloneNode(true);
    cam.id = 'cameras-adicionais';
    $$('.ag-tag', cam).forEach(function (t) { t.remove(); });
    var linhas = $$('.row', cam);
    if (linhas[1]) linhas[1].remove();
    var img = $('img', cam);
    if (img) { img.src = SITE + '/assets/banners/1slidecamerasdesk.jpg'; img.alt = 'Câmeras Coprel Telecom'; img.style.borderRadius = '30px'; }
    $('h1', cam).textContent = 'Câmeras';
    var txtc = $('.centro-txt', cam);
    txtc.innerHTML = '<p><b>Acompanhe sua casa pelo celular.</b> Câmeras inteligentes Wi-Fi com visão noturna, alerta de movimento e gravação em nuvem. Nossa equipe instala e configura o aplicativo pra você.</p>' +
      '<p class="txt-maior txt-cinza-escuro bold mb-2">A partir de R$ 31,90<span class="regular">/mês por câmera</span></p>' +
      '<div class="ag-btns" style="justify-content:flex-start">' +
      '<a class="btn-branco a-tam" target="_blank" title="Assinar câmeras" href="' + wa('Oi! Quero assinar o serviço de câmeras. Podem me ajudar a escolher o modelo?') + '">Assinar ' + seta('amarelo') + '</a>' +
      '<a class="btn-semborda a-auto" title="Ver modelos de câmeras" href="' + url('/cameras') + '">Ver modelos ' + seta('azul') + '</a></div>';
    bloco.parentNode.insertBefore(cam, bloco.nextSibling);
    marca(cam, 'Pra você', 'Câmeras também nos Adicionais: "Assinar" abre o WhatsApp e "Ver modelos" leva à página Câmeras');

    if (location.hash) { var alvo = document.getElementById(location.hash.slice(1)); if (alvo) setTimeout(function () { alvo.scrollIntoView(); }, 300); }
  }

  /* ---------- Câmeras ---------- */
  function cameras() {
    var notaV = $$('#planoscameras p').filter(function (p) { return /Valores mensais por c[aâ]mera/i.test(p.textContent); })[0];
    var ancora = notaV ? notaV.closest('.letrasmenores') || notaV : $('#planoscameras');
    if (!ancora) return;
    var b = document.createElement('div');
    b.className = 'internetvia bg-azul-escuro mt-4';
    b.innerHTML = '<h3 class="mediosubtitulo txt-branco bold mb-3">Faltou energia? Sua câmera pode continuar ligada.</h3>' +
      '<div class="txt-medio txt-branco mb-3"><p>A Fonte Nobreak tem bateria interna e mantém equipamentos compatíveis, como câmeras e roteadores, ligados temporariamente quando falta energia.</p></div>' +
      '<a class="btn-amarelo a-auto" href="' + url('/servicos-digitais#fonte-nobreak') + '" title="Conhecer a Fonte Nobreak">Conhecer a Fonte Nobreak ' + seta('branco') + '</a>';
    ancora.parentNode.insertBefore(b, ancora.nextSibling);
    marca(b, 'Pra você', 'Link "Conhecer a Fonte Nobreak" na página Câmeras, com a explicação do produto');
  }

  /* ---------- Móvel ---------- */
  function movel() {
    var light = $$('#planosmovel h3').filter(function (h) { return /COPREL LIGHT/i.test(h.textContent); })[0];
    if (!light) return;
    var card = light.closest('.card-planos') || light.parentElement.parentElement;
    var preco = $$('p', card).filter(function (p) { return /R\$/.test(p.textContent); })[0];
    if (preco) preco.parentNode.insertBefore(nota('Home anuncia "a partir de R$ 49,90". Confirmar valor e condição com o Comercial'), preco.nextSibling);
    marca(card, 'Pra você', 'Divergência de preço com a Home (R$ 49,00 x R$ 49,90) a confirmar');
  }

  /* ---------- Empresas -> Pra sua empresa ---------- */
  var INDICADO = {
    'Planos profissionais': 'Indicado para consultórios, escritórios e profissionais liberais',
    'Planos empresariais': 'Indicado para lojas, comércios e micro e pequenas empresas',
    'Planos corporativos': 'Indicado para indústrias, cooperativas e empresas com filiais'
  };
  function empresas() {
    var banner = $('.sliderempresas');
    var cardsBloco = ($('.card-planoperso') || {}).closest ? $('.card-planoperso').closest('.centro-menor.pad-50') : null;
    if (banner && cardsBloco) {
      banner.parentNode.insertBefore(cardsBloco, banner.nextSibling);
      marca(cardsBloco, 'Pra sua empresa', 'Planos logo depois do banner, antes da apresentação da rede');
    }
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
    var primeiro = $('.card-planoperso');
    if (primeiro) {
      primeiro.parentElement.parentElement.parentElement.appendChild(nota('Exemplos de "Indicado para" a validar com o Comercial'));
      marca(primeiro, 'Pra sua empresa', 'Cada plano lista os tipos de negócio que costumam usá-lo');
    }

    var botoes = $$('a').filter(function (a) { return /Falar com consultor/i.test(a.textContent) && /agende-visita/.test(a.getAttribute('href') || ''); });
    botoes.forEach(function (a) { trocaTextoInicial(a, 'Pedir contato de um consultor'); a.title = 'Pedir contato de um consultor'; });

    var form = $('#agende-visita');
    if (form) {
      var t = $('h1', form);
      if (t) t.innerHTML = '<span class="subsubtitulo regular">(SOLUÇÕES EMPRESARIAIS)</span><br>PEDIR CONTATO DE UM CONSULTOR';
      var f = $('form', form);
      var esc = document.createElement('p');
      esc.className = 'ag-escolha';
      esc.innerHTML = 'Você escolheu: <strong id="ag-plano-escolhido">' + (($('#plano') || {}).value || 'Soluções empresariais') + '</strong>';
      if (f) f.parentNode.insertBefore(esc, f);
      var orig = window.alterarTexto;
      window.alterarTexto = function (v) {
        if (orig) orig(v); else { var p = document.getElementById('plano'); if (p) p.value = v; }
        var s = document.getElementById('ag-plano-escolhido'); if (s) s.textContent = v;
      };
      $$('[onclick^="alterarTexto"]').forEach(function (a) {
        var m = /alterarTexto\('([^']+)'\)/.exec(a.getAttribute('onclick'));
        if (m) a.addEventListener('click', function () { window.alterarTexto(m[1]); });
      });
      marca(form.querySelector('.bg-cinza') || form, 'Pra sua empresa', 'Botões, submenu e formulário com a mesma proposta ("Pedir contato de um consultor") e o plano escolhido aparece no formulário');
    }
  }

  /* ---------- Cliente ---------- */
  function cliente() {
    var banner = $('.slidercliente');
    if (!banner) return;
    var s = document.createElement('div');
    s.className = 'centro-menor pad-50';
    var portal = 'https://portal.copreltelecom.com.br/login';
    s.innerHTML =
      '<div class="ag-atalhos">' +
      '<a class="ag-atalho bg-azul-escuro txt-branco" target="_blank" href="' + portal + '"><strong>2ª via da fatura</strong>Abre a Central do Assinante</a>' +
      '<a class="ag-atalho bg-azul-escuro txt-branco" href="#atendimento"><strong>Pedir suporte</strong>Discoprel 24h e WhatsApp</a>' +
      '</div>' +
      '<div class="ag-atalhos mt-3">' +
      '<a class="ag-atalho bg-cinza-claro txt-azul-escuro" target="_blank" href="' + wa('Olá! Já sou cliente e quero melhorar meu plano.') + '"><strong>Melhorar meu plano</strong>Fale com a equipe comercial</a>' +
      '<a class="ag-atalho bg-cinza-claro txt-azul-escuro" href="' + url('/servicos-digitais') + '"><strong>Conhecer os adicionais</strong>Serviços e equipamentos para o seu plano</a>' +
      '</div>';
    banner.parentNode.insertBefore(s, banner.nextSibling);
    marca(s.firstChild, 'Cliente', 'Atalhos "2ª via da fatura" e "Pedir suporte" no início da página');
    marca(s.lastChild, 'Cliente', 'Opções para quem já é cliente: "Melhorar meu plano" e "Conhecer os adicionais"');
  }

  /* ---------- Blog: matéria da Fonte Nobreak ---------- */
  function blogNobreak() {
    var ps = $$('#blog p').filter(function (p) { return /Consulte a disponibilidade e as condi/i.test(p.textContent); });
    var alvo = ps[ps.length - 1];
    if (!alvo) return;
    var a = document.createElement('a');
    a.className = 'btn-amarelo a-auto mt-3';
    a.href = url('/servicos-digitais#fonte-nobreak');
    a.title = 'Ver condições da Fonte Nobreak';
    a.innerHTML = 'Ver condições da Fonte Nobreak ' + seta('branco');
    var w = document.createElement('div');
    w.appendChild(a);
    alvo.parentNode.insertBefore(w, alvo.nextSibling);
    marca(w, 'Blog', 'Da notícia à oferta: link "Ver condições da Fonte Nobreak" no fim da matéria');
  }

  /* ---------- painel ---------- */
  function painel() {
    if (QUADRO === 'antes') return; // quadro "Antes" da comparação fica igual ao site atual
    var p = document.createElement('div');
    p.id = 'ag-painel';
    if (QUADRO) p.className = 'min';
    var lista = mudancas.map(function (m, i) {
      return '<li data-i="' + i + '"><b>' + m.secao + ':</b> ' + m.texto + (m.el ? '' : ' <i>(menu/rodapé)</i>') + '</li>';
    }).join('');
    var controles = QUADRO ? '' :
      '<div class="ag-seg"><button data-m="antes" class="' + (modo === 'antes' ? 'on' : '') + '">Antes</button><button data-m="depois" class="' + (modo === 'depois' ? 'on' : '') + '">Depois</button></div>' +
      (LOCAL ? '' : '<a class="ag-comp" href="/comparar?p=' + encodeURIComponent(location.pathname) + '">Comparar lado a lado ↗</a>');
    p.innerHTML = '<header>SIMULAÇÃO · Proposta da agência ▾</header><div class="ag-corpo">' +
      controles +
      (modo === 'depois'
        ? '<label style="display:flex;gap:6px;align-items:center;margin-bottom:6px"><input type="checkbox" id="ag-marcas" checked> Mostrar marcações</label>' +
          (mudancas.length ? '<div>Mudanças nesta página:</div><ol>' + lista + '</ol>' : '<div>Nenhuma mudança proposta para esta página.</div>')
        : '<div>Você está vendo o site atual, sem as mudanças.</div>') +
      '</div>';
    document.body.appendChild(p);
    p.querySelector('header').onclick = function () { p.classList.toggle('min'); };
    $$('.ag-seg button', p).forEach(function (b) { b.onclick = function () { if (b.dataset.m !== modo) setModo(b.dataset.m); }; });
    var cb = $('#ag-marcas', p);
    if (cb) cb.onchange = function () { document.body.classList.toggle('ag-sem-marcas', !cb.checked); };
    $$('li', p).forEach(function (li) {
      li.onclick = function () {
        var m = mudancas[+li.dataset.i];
        var el = m.el || $('header');
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      };
    });
  }

  function aplicar() {
    if (modo === 'depois') {
      var rotas = {
        '/': home, '/internet': internet, '/servicos-digitais': adicionais, '/cameras': cameras,
        '/movel': movel, '/empresas': empresas, '/cliente': cliente
      };
      try { aplicaGlobal(); } catch (e) { console.warn('[agencia] global', e); }
      try {
        if (rotas[PATH]) rotas[PATH]();
        else if (/fonte-nobreak/.test(PATH)) blogNobreak();
      } catch (e) { console.warn('[agencia] pagina', e); }
    }
    painel();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', aplicar);
  else aplicar();
})();

# Simulação do site Coprel Telecom: propostas da agência

Mostra o site atual da Coprel Telecom e a versão com os ajustes do documento
*"COPREL - Análise e propostas site Telecom"*, para comparar **antes e depois**
sem mexer no site oficial.

## Como funciona

No deploy, `npm run build` (`scripts/build.js`):

1. baixa as páginas do site real (`copreltelecom.com.br`);
2. limpa o que não deve rodar na simulação (Google Tag Manager, envio de formulários) e marca `noindex`;
3. aplica as mudanças de `_ag/mudancas-agencia.js` e grava duas versões prontas:
   - `public/antes/<pagina>.html`: site atual, com os pontos que vão mudar em **azul**;
   - `public/depois/<pagina>.html`: proposta aplicada, com as mudanças em **rosa**;
4. grava `public/dados.json` com o detalhe de cada mudança.

Como as páginas já vêm prontas, abrem na hora. **Para atualizar com o conteúdo
mais recente do site da Coprel, basta fazer um novo deploy** (Redeploy na Vercel).
A data da cópia aparece no rodapé da lista de mudanças.

## A tela

- **Lado a lado:** Antes à esquerda, Depois à direita. Uma rolagem só move as duas
  páginas ao mesmo tempo, alinhadas pelos pontos de mudança.
- **Individual:** uma página só, com **Antes / Depois** trocando na hora e mantendo a posição (tecla **A**).
- **Computador / Celular:** as páginas são renderizadas na largura real (1200px ou 390px) e reduzidas para caber.
- **Veja as mudanças:** abre a lista com o detalhe de cada mudança: como é hoje, como fica,
  o porquê (do documento) e o que falta validar. Clicar leva as duas versões até o ponto.
- **◀ ▶ no rodapé:** percorre as mudanças uma a uma (ou **Shift + ← / →**).
- **Marcações:** desliga os destaques para ver a página limpa.
- Links dentro da simulação levam as duas versões juntas para a mesma página;
  páginas fora da simulação abrem o site real em outra aba.

## Ajustar as mudanças

Tudo fica em `_ag/mudancas-agencia.js`, separado por página (`home`, `internet`,
`adicionais`, `cameras`, `movel`, `empresas`, `cliente`, `blogNobreak`).

- Os 3 planos em destaque e os textos de diferencial: lista `DIFS`.
- Os textos "Indicado para": `INDICADO`.
- Os textos da lista de mudanças (antes, depois, por quê, validar): `DET`.
- Páginas incluídas na simulação: `PAGINAS` em `scripts/build.js`.

Se a Agência Jung mudar a estrutura de uma página, a mudança daquela parte
deixa de aparecer, mas o resto da simulação continua funcionando.

## Rodar localmente

```bash
npm install
npm run build        # baixa o site e gera public/
npx serve public     # abre em http://localhost:3000
```

## Erros no console que vêm do site real

`l is not defined` (pagination.js) e `Cannot read properties of null (reading 'addEventListener')`
também aparecem em copreltelecom.com.br. São do código do site, não da simulação.

> Uso interno. A simulação mostra a marca da Coprel Telecom: compartilhe o link só com quem vai avaliar a proposta.

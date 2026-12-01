# Simulação do site Coprel Telecom: propostas da agência

Mostra o site atual da Coprel Telecom com os ajustes do documento
*"COPREL - Análise e propostas site Telecom"* aplicados, para comparar
**antes e depois** sem mexer no site oficial.

## Como funciona

- `api/proxy.js` busca cada página em `copreltelecom.com.br` na hora do acesso.
  Por isso a simulação está sempre com o conteúdo, preços e planos atuais do site.
- Antes de entregar a página, o proxy:
  - remove o Google Tag Manager (acessos da simulação não entram no GA nem nos pixels);
  - transforma links do site em links relativos (a navegação continua dentro da simulação);
  - desativa os formulários (nenhum lead de teste chega ao CRM);
  - marca tudo como `noindex` (a simulação não aparece no Google);
  - injeta `/_ag/mudancas-agencia.js`, que aplica as propostas.
- Imagens e CSS (`/assets/...`) vêm direto do site real.

## Telas

| Endereço | O que mostra |
| --- | --- |
| `/comparar` | Antes e depois lado a lado, com rolagem sincronizada e visão de celular |
| `/` , `/internet`, `/empresas`... | Qualquer página do site, com o botão **Antes / Depois** no topo |
| `?ag=antes` ou `?ag=depois` | Força o modo ao abrir um link (bom para mandar para alguém) |

### Como ler as marcações

- **Depois (rosa):** cada mudança tem contorno rosa e etiqueta com número e nome.
  Textos trocados no menu e nos botões ficam com fundo rosa.
- **Antes (azul tracejado):** os mesmos pontos no site atual, com a etiqueta "Vai mudar: ...".
- A troca entre Antes e Depois é instantânea, sem recarregar e sem perder a posição da página.
  Atalho: tecla **A**.
- O painel no canto lista as mudanças da página; clicar num item rola até ele.
  "Destacar mudanças" liga e desliga as marcações para ver a página limpa.
- Notas amarelas mostram o que ainda precisa de validação com o Comercial.

### Velocidade

- As páginas ficam em cache na Vercel por 10 minutos e são atualizadas em segundo plano.
- A função roda em São Paulo (`gru1`), perto do servidor da Coprel.
- Imagens e CSS são carregados direto do site da Coprel.

## Mudanças simuladas

**Pra você**
- "Serviços digitais" vira "Adicionais" no menu, rodapé e título da página
- Internet: planos logo abaixo do banner, 3 em destaque com o diferencial de cada um
- Internet: explicação do Wi-Fi mesh na mesma página
- Internet: "Ver todos os planos", "Ver cidades atendidas" e caminho para consultar endereço
- Internet: "Conhecer os adicionais"
- Adicionais: preço da Fonte Nobreak junto ao "Assinar" e bloco de Câmeras (WhatsApp + "Ver modelos")
- Câmeras: link "Conhecer a Fonte Nobreak"
- Home e Móvel: divergência de preço do plano móvel sinalizada

**Pra sua empresa**
- "Empresas" vira "Pra sua empresa" no cabeçalho e rodapé
- Planos antes da apresentação da rede, com "Indicado para..."
- Botões, submenu e formulário como "Pedir contato de um consultor", mostrando o plano escolhido

**Cliente**
- Atalhos "2ª via da fatura" e "Pedir suporte" no início
- "Melhorar meu plano" e "Conhecer os adicionais"

**Blog**
- Matéria da Fonte Nobreak termina com "Ver condições da Fonte Nobreak"

**Sobre nós**
- Cooperativismo em "Por que escolher a Coprel Telecom?", com botão para Sobre nós

## Ajustar as mudanças

Tudo fica em `_ag/mudancas-agencia.js`, separado por página (`home`, `internet`,
`adicionais`, `cameras`, `movel`, `empresas`, `cliente`, `blogNobreak`).
Os 3 planos em destaque e os textos de diferencial estão na lista `DIFS`;
os textos "Indicado para" estão em `INDICADO`.

Se a Agência Jung mudar a estrutura de uma página, a mudança daquela parte
deixa de aparecer, mas o resto da simulação continua funcionando.

## Deploy na Vercel

1. Importar este repositório na Vercel (Framework Preset: **Other**, sem build).
2. Deploy. Não precisa de variáveis de ambiente.
3. Abrir `https://SEU-PROJETO.vercel.app/comparar`.

Para rodar localmente: `npx vercel dev`.

> Uso interno. A simulação mostra a marca da Coprel Telecom: compartilhe o link só com quem vai avaliar a proposta.

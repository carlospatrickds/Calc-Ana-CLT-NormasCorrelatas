# CLT & GRT — Portal modular

Projeto estático para publicação no GitHub Pages. A arquitetura separa a calculadora original, novas calculadoras, pesquisa legislativa e guias de GRT.

## Estrutura
- `/` — página inicial.
- `/calculadora-original/` — cópia integral do HTML original fornecido.
- `/calculadoras/` — catálogo e módulos independentes.
- `/legislacao/` — pesquisa temática e links oficiais.
- `/central-grt/` — guias operacionais.
- `/legislacao-original/` — ePub original do Senado Federal (8ª edição).

## Publicação no GitHub Pages
1. Envie o conteúdo desta pasta para a raiz do repositório GitHub.
2. Em **Settings → Pages**, selecione **Deploy from a branch**.
3. Escolha a branch `main` e a pasta `/ (root)`.
4. Salve e aguarde a publicação.

## Observação sobre caminhos
Um script de caminhos ajusta os links locais tanto para publicação em domínio próprio quanto para GitHub Pages em `usuario.github.io/nome-do-repositorio/`.

## Legislação e licença
O arquivo ePub foi mantido sem alterações e com identificação da publicação do Senado. Consulte os termos da licença que acompanham a publicação antes de redistribuir. Para redação vigente, consulte também a CLT compilada no Portal do Planalto.

## Limites
As calculadoras são estimativas iniciais e não abrangem automaticamente todas as incidências, médias, reflexos, exceções, regimes especiais ou normas coletivas. Os módulos devem passar por validação jurídica e testes com casos concretos antes de uso profissional definitivo.


## Nova área: Outras funcionalidades

Foi acrescentada a área `/ferramentas/`, com o módulo **Buscador e conferência de nomes** em `/ferramentas/buscador-nomes/`. O usuário informa uma lista de nomes, carrega um arquivo PDF textual, Excel (XLS/XLSX), CSV, Word (DOCX) ou TXT e recebe a relação de encontrados, não encontrados, número de ocorrências e referências (página, aba/linha/células ou linha). A análise pode ser exportada em PDF e Excel (.xlsx).

O processamento ocorre localmente no navegador. As bibliotecas PDF.js, SheetJS, Mammoth e jsPDF são carregadas por CDN, portanto a primeira utilização requer conexão com a internet. PDFs digitalizados sem camada de texto não são reconhecidos (OCR não incluído). O comparador faz correspondência literal normalizada (acentos e caixa ignorados), não aproximação fonética.

## Navegação da calculadora original
A página `calculadora-original/index.html` funciona como uma moldura de navegação: mantém o menu principal, o botão **Voltar às calculadoras** e o acesso às demais áreas. A calculadora original está preservada sem alterações em `calculadora-original/calculadora-original.html` e é exibida dentro da moldura. Assim, a navegação do portal permanece disponível sem reescrever as fórmulas ou a interface original.

## Leitor integrado da CLT em PDF

A área `/legislacao/leitor.html` inclui um leitor integrado com navegação por páginas, zoom e pesquisa textual no documento. A página mantém links para o PDF e o ePub oficiais do Senado e para a CLT compilada do Planalto.

Para exibir o PDF dentro do próprio portal, baixe o PDF original da 8ª edição diretamente do Senado e coloque-o em `legislacao/pdf/CLT_normas_correlatas_8ed.pdf`. O arquivo PDF não foi incluído neste pacote porque o servidor do Senado não liberou o download automatizado nesta execução. O leitor informa essa ausência e mantém disponível o acesso externo ao PDF oficial. O arquivo ePub já existente no repositório foi preservado sem alterações.

O leitor utiliza PDF.js carregado por CDN; portanto, a primeira abertura do visualizador e a pesquisa textual dependem de conexão com a internet. PDFs compostos apenas por imagens podem exigir OCR, que não está incluído nesta versão.

## Correção de layout da calculadora original

A página de integração da calculadora original agora mede a altura do conteúdo sem escutar o evento `resize` do próprio iframe. A regra `min-height: 100vh` do documento original é neutralizada somente dentro da incorporação, evitando o ciclo que aumentava a altura do iframe continuamente e criava uma grande área vazia. O arquivo `calculadora-original.html` permanece inalterado.


## Atualização do índice temático da legislação

O leitor da CLT agora inclui um índice temático filtrável com localização dinâmica de assuntos no PDF, preservando a integração modal já existente na página de pesquisa, o parâmetro `?art=` e o modo incorporado (`?embed=1`). A localização lê o texto do PDF com PDF.js e não utiliza paginação presumida.

Para teste local, coloque o PDF original em `legislacao/pdf/CLT_normas_correlatas_8ed.pdf` e sirva a pasta do projeto por HTTP (por exemplo, `py -m http.server 8000`). O ZIP de origem enviado não continha o PDF em si; continha o ePub original e a documentação da pasta PDF.


### Modal de consulta por assunto

Quando o leitor é aberto em modo incorporado (`embed=1`), o índice temático completo fica oculto. O modal exibe somente o visualizador de PDF e abre a localização inicial do assunto selecionado.

### Índice temático — Teletrabalho

O índice da CLT inclui os arts. 75-A a 75-E, com resumos e palavras-chave para pesquisa e abertura individual no leitor PDF.


### Índice temático — Férias
Foi acrescentada a seção Férias (arts. 129 a 153), com títulos, resumos e palavras-chave por artigo. Os arts. 130-A e 141 estão identificados como revogados.


## Índice temático — Segurança e saúde (arts. 154 a 201)

Foi ampliado o arquivo `legislacao/clt_indice_secoes.json` com resumos e palavras-chave dos arts. 154 a 201, incluindo o art. 169-A da redação compilada consultada no Planalto. O PDF do Senado (8ª edição, setembro de 2025) pode não conter alterações legislativas posteriores; para redação vigente, consulte o Planalto.


## Índice temático — Remuneração

Foi acrescentada a seção Remuneração (arts. 457 a 467), com 11 entradas contendo título, resumo e palavras-chave para pesquisa direta e abertura no leitor PDF. A seção usa a busca textual do leitor para localizar cada artigo; não foram fixadas páginas presumidas.
### Índice temático — Suspensão e interrupção

Incluída a seção dos arts. 471 a 476-A, com atalhos por artigo, resumos e palavras-chave para pesquisa. A página do PDF é localizada pelo mecanismo de busca textual; não foram fixadas páginas presumidas.


### Índice temático — Rescisão e aviso-prévio
Foi acrescentada a seção de consulta dos arts. 477 a 491, com pesquisa por artigo, título, resumo e palavras-chave. A localização no PDF utiliza o mecanismo de busca textual já existente no leitor.
- **Negociação coletiva (arts. 611 a 625):** convenções e acordos coletivos, prevalência do negociado, limites materiais, formalização, vigência e efeitos dos instrumentos coletivos.


### Identificação e registro — Arts. 13 a 56

Incluída seção de pesquisa sobre CTPS, anotações, valor probatório e registro de empregados. Os dispositivos revogados foram mantidos identificados como revogados para preservar a navegação pela faixa legal.

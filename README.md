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

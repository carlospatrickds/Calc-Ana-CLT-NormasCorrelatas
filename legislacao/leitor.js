const PDF_URL = './pdf/CLT_normas_correlatas_8ed.pdf';
const PDFJS_VERSION = '4.10.38';
const statusEl = document.getElementById('status');
const canvas = document.getElementById('pdfCanvas');
const ctx = canvas.getContext('2d');
const pageInfo = document.getElementById('pageInfo');
const prev = document.getElementById('prevPage');
const next = document.getElementById('nextPage');
const zoomIn = document.getElementById('zoomIn');
const zoomOut = document.getElementById('zoomOut');
const searchInput = document.getElementById('searchText');
const searchButton = document.getElementById('searchButton');
const searchSummary = document.getElementById('searchSummary');
const searchResults = document.getElementById('searchResults');
let pdf = null;
let pageNumber = 1;
let scale = 1.15;
let rendering = false;
let pendingPage = null;
let pageTextCache = new Map();

function showStatus(message, error = false) {
  statusEl.textContent = message;
  statusEl.classList.toggle('error', error);
}
function updateControls() {
  pageInfo.textContent = pdf ? `Página ${pageNumber} / ${pdf.numPages}` : 'Página — / —';
  prev.disabled = !pdf || pageNumber <= 1;
  next.disabled = !pdf || pageNumber >= pdf.numPages;
  zoomIn.disabled = !pdf;
  zoomOut.disabled = !pdf;
  searchButton.disabled = !pdf;
}
async function renderPage(number) {
  if (!pdf) return;
  if (rendering) { pendingPage = number; return; }
  rendering = true;
  try {
    const page = await pdf.getPage(number);
    const viewport = page.getViewport({ scale });
    const outputScale = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(viewport.width * outputScale);
    canvas.height = Math.floor(viewport.height * outputScale);
    canvas.style.width = `${Math.floor(viewport.width)}px`;
    canvas.style.height = `${Math.floor(viewport.height)}px`;
    const transform = outputScale !== 1 ? [outputScale, 0, 0, outputScale, 0, 0] : null;
    await page.render({ canvasContext: ctx, transform, viewport }).promise;
    pageNumber = number;
    updateControls();
  } catch (error) {
    showStatus(`Não foi possível renderizar esta página: ${error.message}`, true);
  } finally {
    rendering = false;
    if (pendingPage !== null) {
      const nextPageNumber = pendingPage;
      pendingPage = null;
      renderPage(nextPageNumber);
    }
  }
}
async function loadPdf() {
  try {
    const response = await fetch(PDF_URL, { method: 'HEAD', cache: 'no-store' });
    if (!response.ok) throw new Error('arquivo local não encontrado');
    const pdfjs = await import(`https://cdn.jsdelivr.net/npm/pdfjs-dist@${PDFJS_VERSION}/build/pdf.min.mjs`);
    pdfjs.GlobalWorkerOptions.workerSrc = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${PDFJS_VERSION}/build/pdf.worker.min.mjs`;
    pdf = await pdfjs.getDocument(PDF_URL).promise;
    showStatus(`PDF carregado. ${pdf.numPages} páginas disponíveis. Use os controles para navegar, ampliar ou pesquisar.`);
    updateControls();
    await renderPage(1);
  } catch (error) {
    showStatus('O PDF ainda não está na pasta do repositório. Adicione o arquivo original do Senado em legislacao/pdf/ com o nome CLT_normas_correlatas_8ed.pdf e publique novamente. Enquanto isso, use o botão “Abrir PDF oficial no Senado”.', true);
    updateControls();
  }
}
prev.addEventListener('click', () => { if (pageNumber > 1) renderPage(pageNumber - 1); });
next.addEventListener('click', () => { if (pdf && pageNumber < pdf.numPages) renderPage(pageNumber + 1); });
zoomIn.addEventListener('click', () => { if (pdf && scale < 2.5) { scale = Math.min(2.5, scale + 0.15); renderPage(pageNumber); } });
zoomOut.addEventListener('click', () => { if (pdf && scale > 0.6) { scale = Math.max(0.6, scale - 0.15); renderPage(pageNumber); } });

function normalizeText(value) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR');
}
async function getPageText(number) {
  if (pageTextCache.has(number)) return pageTextCache.get(number);
  const page = await pdf.getPage(number);
  const content = await page.getTextContent();
  const text = content.items.map(item => item.str).join(' ');
  pageTextCache.set(number, text);
  return text;
}
async function searchDocument() {
  const term = searchInput.value.trim();
  if (!term || !pdf) return;
  searchButton.disabled = true;
  searchSummary.textContent = 'Pesquisando…';
  searchResults.replaceChildren();
  const needle = normalizeText(term);
  const matches = [];
  try {
    for (let page = 1; page <= pdf.numPages; page++) {
      const text = await getPageText(page);
      const normalized = normalizeText(text);
      let from = 0;
      let count = 0;
      while ((from = normalized.indexOf(needle, from)) !== -1) { count++; from += needle.length; }
      if (count) matches.push({ page, count, excerpt: text.replace(/\s+/g, ' ').slice(0, 220) });
      if (page % 15 === 0) searchSummary.textContent = `Verificando página ${page} de ${pdf.numPages}…`;
    }
    searchSummary.textContent = `${matches.length} página(s) com ocorrência.`;
    if (!matches.length) {
      searchResults.textContent = 'Nenhuma ocorrência encontrada. PDFs digitalizados como imagem podem exigir OCR.';
    } else {
      for (const match of matches) {
        const row = document.createElement('div');
        row.className = 'search-hit';
        const label = document.createElement('span');
        label.textContent = `Página ${match.page} — ${match.count} ocorrência(s) · ${match.excerpt}`;
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = 'Abrir página';
        button.addEventListener('click', () => renderPage(match.page));
        row.append(label, button);
        searchResults.append(row);
      }
    }
  } catch (error) {
    searchSummary.textContent = `Erro na pesquisa: ${error.message}`;
  } finally {
    searchButton.disabled = false;
  }
}
searchButton.addEventListener('click', searchDocument);
searchInput.addEventListener('keydown', event => { if (event.key === 'Enter') searchDocument(); });
loadPdf();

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


const topicGroups = [
  {group:"Parte geral e contrato de trabalho",items:[
    ["Disposições preliminares","Arts. 1º a 12","art. 1º",["disposições preliminares","normas que regulam as relações individuais e coletivas de trabalho"]],
    ["Identificação profissional e CTPS","Arts. 13 a 56","art. 13",["carteira de trabalho e previdência social","carteira de trabalho"]],
    ["Duração do trabalho","Arts. 57 a 75","art. 57",["duração do trabalho","jornada de trabalho"]],
    ["Salário mínimo","Arts. 76 a 128","art. 76",["salário mínimo"]],
    ["Férias anuais","Arts. 129 a 153","art. 129",["férias anuais"]],
    ["Segurança e medicina do trabalho","Arts. 154 a 201","art. 154",["segurança e medicina do trabalho"]],
    ["Nacionalização do trabalho","Arts. 352 a 371","art. 352",["nacionalização do trabalho"]],
    ["Proteção do trabalho da mulher","Arts. 372 a 401","art. 372",["proteção do trabalho da mulher"]],
    ["Proteção do trabalho do menor","Arts. 402 a 441","art. 402",["proteção do trabalho do menor"]],
    ["Contrato individual de trabalho","Arts. 442 a 510","art. 442",["contrato individual do trabalho","contrato individual de trabalho"]]
  ]},
  {group:"Organização coletiva e fiscalização",items:[
    ["Organização sindical","Arts. 511 a 610","art. 511",["organização sindical"]],
    ["Convenções e acordos coletivos","Arts. 611 a 625","art. 611",["convenção coletiva de trabalho","convenções coletivas de trabalho"]],
    ["Comissões de conciliação prévia","Arts. 625-A a 625-H","art. 625-a",["comissões de conciliação prévia"]],
    ["Fiscalização, autuação e multas","Arts. 626 a 642","art. 626",["fiscalização","penalidades"]],
    ["Justiça do Trabalho","Arts. 643 a 735","art. 643",["justiça do trabalho"]],
    ["Processo judiciário do trabalho","Arts. 763 a 910","art. 763",["processo judiciário do trabalho"]]
  ]}
];
const topicGroupsEl = document.getElementById('topicGroups');
const topicFilter = document.getElementById('topicFilter');
const topicStatus = document.getElementById('topicStatus');
function renderTopicIndex(filter='') {
  if (!topicGroupsEl) return;
  const q = normalizeText(filter.trim());
  topicGroupsEl.replaceChildren();
  for (const group of topicGroups) {
    const items = group.items.filter(item => !q || normalizeText(item.join(' ')).includes(q));
    if (!items.length) continue;
    const heading = document.createElement('h3');
    heading.textContent = group.group;
    topicGroupsEl.append(heading);
    for (const item of items) {
      const row = document.createElement('div');
      row.className = 'search-hit';
      const label = document.createElement('span');
      label.innerHTML = '';
      label.textContent = item[0] + ' · ' + item[1];
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = 'Localizar no PDF';
      button.addEventListener('click', () => locateTopic(item));
      row.append(label, button);
      topicGroupsEl.append(row);
    }
  }
  if (!topicGroupsEl.children.length) topicGroupsEl.textContent = 'Nenhum assunto corresponde ao filtro.';
}
async function locateTopic(item) {
  if (!pdf) return;
  topicStatus.textContent = 'Localizando “' + item[0] + '” no PDF…';
  const titleTerms = item[3].map(normalizeText);
  const articleTerm = normalizeText(item[2]);
  let best = {page:0,score:0,excerpt:''};
  try {
    for (let pageNo=1; pageNo<=pdf.numPages; pageNo++) {
      const raw = await getPageText(pageNo);
      const normalized = normalizeText(raw);
      const titleHit = titleTerms.some(term => normalized.includes(term));
      const articleHit = normalized.includes(articleTerm);
      const score = (titleHit ? 5 : 0) + (articleHit ? 4 : 0);
      if (score > best.score) best = {page:pageNo,score,excerpt:raw.replace(/\\s+/g,' ').slice(0,200)};
      if (score >= 9) break;
      if (pageNo % 20 === 0) topicStatus.textContent = 'Verificando página ' + pageNo + ' de ' + pdf.numPages + '…';
    }
    if (!best.page || best.score < 4) {
      topicStatus.textContent = 'Não foi possível identificar automaticamente a página. Pesquise pelo título ou pelo artigo no campo de pesquisa do PDF.';
      return;
    }
    await renderPage(best.page);
    topicStatus.textContent = item[0] + ' — página ' + best.page + ' do arquivo. ' + best.excerpt;
    document.getElementById('pdfCanvas').scrollIntoView({behavior:'smooth',block:'start'});
  } catch (error) {
    topicStatus.textContent = 'Falha ao localizar o assunto: ' + error.message;
  }
}
if (topicFilter) topicFilter.addEventListener('input', () => renderTopicIndex(topicFilter.value));
renderTopicIndex();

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
    showStatus('Não foi possível carregar o PDF local. Confira o arquivo em legislacao/pdf/ ou utilize o link oficial do Senado.', true);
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

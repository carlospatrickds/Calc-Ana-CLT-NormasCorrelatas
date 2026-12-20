const PDF_URL = './pdf/CLT_normas_correlatas_8ed.pdf';
const OFFICIAL_PDF_URL = 'https://www2.senado.leg.br/bdsf/bitstream/handle/id/799978/CLT_normas_correlatas_8ed.pdf';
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
const openFullscreenBtn = document.getElementById('openFullscreenReader');
const fullscreenModal = document.getElementById('pdfFullscreenModal');
const fullscreenCanvas = document.getElementById('fullscreenPdfCanvas');
const fullscreenCtx = fullscreenCanvas.getContext('2d');
const fullscreenPageInfo = document.getElementById('fullscreenPageInfo');
const fullscreenTitle = document.getElementById('fullscreenPdfTitle');
const fullscreenContext = document.getElementById('fullscreenPdfContext');
let fullscreenScale = 1.25;
let currentReaderContext = 'Documento completo';
let fullscreenRendering = false;
let fullscreenPendingPage = null;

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
  if (openFullscreenBtn) openFullscreenBtn.disabled = !pdf;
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
async function renderFullscreenPage(number) {
  if (!pdf) return;
  if (fullscreenRendering) { fullscreenPendingPage = number; return; }
  fullscreenRendering = true;
  try {
    const safeNumber = Math.max(1, Math.min(pdf.numPages, number));
    const page = await pdf.getPage(safeNumber);
    const stage = document.getElementById('fullscreenPdfStage');
    const availableWidth = Math.max(280, stage.clientWidth - 20);
    const baseViewport = page.getViewport({ scale: 1 });
    const fitScale = Math.min(1.8, Math.max(.65, availableWidth / baseViewport.width));
    const viewport = page.getViewport({ scale: Math.min(2.5, fitScale * fullscreenScale) });
    const outputScale = Math.min(window.devicePixelRatio || 1, 2);
    fullscreenCanvas.width = Math.floor(viewport.width * outputScale);
    fullscreenCanvas.height = Math.floor(viewport.height * outputScale);
    fullscreenCanvas.style.width = `${Math.floor(viewport.width)}px`;
    fullscreenCanvas.style.height = `${Math.floor(viewport.height)}px`;
    await page.render({ canvasContext: fullscreenCtx, transform: outputScale !== 1 ? [outputScale,0,0,outputScale,0,0] : null, viewport }).promise;
    fullscreenPageInfo.textContent = `Página ${safeNumber} / ${pdf.numPages}`;
    document.getElementById('fullscreenPrev').disabled = safeNumber <= 1;
    document.getElementById('fullscreenNext').disabled = safeNumber >= pdf.numPages;
    stage.scrollTop = 0; stage.scrollLeft = Math.max(0, (fullscreenCanvas.clientWidth - stage.clientWidth) / 2);
  } catch (error) { fullscreenContext.textContent = `Não foi possível exibir a página: ${error.message}`; }
  finally {
    fullscreenRendering = false;
    if (fullscreenPendingPage !== null) { const queued = fullscreenPendingPage; fullscreenPendingPage = null; renderFullscreenPage(queued); }
  }
}
function openFullscreenReader(contextLabel = currentReaderContext) {
  if (!pdf || !fullscreenModal) return;
  currentReaderContext = contextLabel || currentReaderContext;
  fullscreenTitle.textContent = 'Leitor da CLT em PDF';
  fullscreenContext.textContent = `${currentReaderContext} · página ${pageNumber}`;
  fullscreenModal.hidden = false;
  document.body.classList.add('pdf-modal-open');
  renderFullscreenPage(pageNumber);
  document.getElementById('closeFullscreenReader').focus();
}
function closeFullscreenReader() {
  fullscreenModal.hidden = true;
  document.body.classList.remove('pdf-modal-open');
  if (openFullscreenBtn) openFullscreenBtn.focus();
}
if (openFullscreenBtn) openFullscreenBtn.addEventListener('click', () => openFullscreenReader());
document.getElementById('closeFullscreenReader').addEventListener('click', closeFullscreenReader);
fullscreenModal.addEventListener('click', event => { if (event.target === fullscreenModal) closeFullscreenReader(); });
document.addEventListener('keydown', event => { if (event.key === 'Escape' && fullscreenModal && !fullscreenModal.hidden) closeFullscreenReader(); });
document.getElementById('fullscreenPrev').addEventListener('click', () => { if (pageNumber > 1) { pageNumber--; updateControls(); renderFullscreenPage(pageNumber); renderPage(pageNumber); fullscreenContext.textContent = `${currentReaderContext} · página ${pageNumber}`; } });
document.getElementById('fullscreenNext').addEventListener('click', () => { if (pdf && pageNumber < pdf.numPages) { pageNumber++; updateControls(); renderFullscreenPage(pageNumber); renderPage(pageNumber); fullscreenContext.textContent = `${currentReaderContext} · página ${pageNumber}`; } });
document.getElementById('fullscreenZoomIn').addEventListener('click', () => { fullscreenScale = Math.min(1.8, fullscreenScale + .12); renderFullscreenPage(pageNumber); });
document.getElementById('fullscreenZoomOut').addEventListener('click', () => { fullscreenScale = Math.max(.7, fullscreenScale - .12); renderFullscreenPage(pageNumber); });
window.addEventListener('resize', () => { if (fullscreenModal && !fullscreenModal.hidden) renderFullscreenPage(pageNumber); });

async function loadPdf() {
  let pdfjs;
  try {
    pdfjs = await import(`https://cdn.jsdelivr.net/npm/pdfjs-dist@${PDFJS_VERSION}/build/pdf.min.mjs`);
    pdfjs.GlobalWorkerOptions.workerSrc = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${PDFJS_VERSION}/build/pdf.worker.min.mjs`;
    // Prioriza o arquivo versionado no próprio repositório.
    try {
      const localResponse = await fetch(PDF_URL, { method: 'HEAD', cache: 'no-store' });
      if (!localResponse.ok) throw new Error('PDF local não encontrado');
      pdf = await pdfjs.getDocument({ url: PDF_URL }).promise;
    } catch (localError) {
      // Se o PDF local não foi publicado, tenta a cópia oficial do Senado.
      showStatus('PDF local indisponível. Tentando carregar a publicação oficial do Senado…');
      pdf = await pdfjs.getDocument({ url: OFFICIAL_PDF_URL, withCredentials: false }).promise;
    }
    showStatus(`PDF carregado. ${pdf.numPages} páginas disponíveis. Use os controles para navegar, ampliar ou pesquisar.`);
    updateControls();
    const params = new URLSearchParams(location.search);
    const articleParam = params.get('art');
    if (articleParam) {
      showStatus(`PDF carregado. Localizando o art. ${articleParam}…`);
      const targetPage = await findArticlePage(articleParam);
      const fallbackPage = Number(params.get('paginaPdf'));
      if (targetPage) {
        await renderPage(targetPage);
        showStatus(`Art. ${articleParam}: localizado no texto do PDF, página ${targetPage}. Confira o título e o contexto no documento.`);
        currentReaderContext = `Art. ${articleParam}`;
      } else if (Number.isInteger(fallbackPage) && fallbackPage >= 1 && fallbackPage <= pdf.numPages) {
        await renderPage(fallbackPage);
        showStatus(`Não foi possível reconhecer automaticamente o cabeçalho do art. ${articleParam}. Exibindo a página de referência cadastrada (${fallbackPage}) para conferência.`);
      } else {
        await renderPage(1);
        showStatus(`Não foi possível localizar automaticamente o art. ${articleParam}. Use a pesquisa do leitor para encontrá-lo.`, true);
      }
    } else {
      await renderPage(1);
    }
  } catch (error) {
    statusEl.replaceChildren(document.createTextNode('Não foi possível carregar o PDF dentro do leitor. O servidor do Senado pode impedir a leitura integrada. '));
    const link = document.createElement('a');
    link.href = OFFICIAL_PDF_URL;
    link.target = '_blank';
    link.rel = 'noopener';
    link.textContent = 'Abrir PDF oficial do Senado em outra aba';
    statusEl.append(link, document.createTextNode(' · Para manter o leitor integrado, publique o arquivo em legislacao/pdf/CLT_normas_correlatas_8ed.pdf.'));
    statusEl.classList.add('error');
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
  const heading = document.createElement('h3'); heading.textContent = group.group; topicGroupsEl.append(heading);
  for (const item of items) {
   const row = document.createElement('div'); row.className = 'search-hit';
   const label = document.createElement('span'); label.textContent = item[0] + ' · ' + item[1];
   const button = document.createElement('button'); button.type = 'button'; button.textContent = 'Localizar no PDF';
   button.addEventListener('click', () => locateTopic(item));
   row.append(label, button); topicGroupsEl.append(row);
  }
 }
 if (!topicGroupsEl.children.length) topicGroupsEl.textContent = 'Nenhum assunto corresponde ao filtro.';
}
async function locateTopic(item) {
 if (!pdf) { if(topicStatus) topicStatus.textContent='O PDF ainda não foi carregado.'; return; }
 topicStatus.textContent = `Localizando “${item[0]}” pelo artigo inicial ${item[2]}…`;
 try {
  // Para assuntos delimitados por artigos, o ponto de entrada é o artigo inicial.
  // Não usar a simples ocorrência do título: o título aparece antes no sumário.
  const target = await findArticlePage(item[2]);
  if (!target) {
   topicStatus.textContent = `Não encontrei o início de ${item[0]} (${item[2]}) no texto extraído. Use a pesquisa textual pelo número do artigo.`;
   return;
  }
  await renderPage(target);
  const excerpt = (await getPageText(target)).replace(/\s+/g,' ').slice(0,260);
  topicStatus.textContent = `${item[0]} — início localizado em ${item[2]}, página ${target} do arquivo. ${excerpt}`;
  currentReaderContext = `${item[0]} · ${item[1]} · início em ${item[2]}`;
  if (fullscreenContext) fullscreenContext.textContent = `${currentReaderContext} · página ${target}`;
  if(!document.body.classList.contains('embed-mode')) canvas.scrollIntoView({behavior:'smooth',block:'start'});
 } catch(e) { topicStatus.textContent='Falha ao localizar o assunto: '+e.message; }
}
if(topicFilter) topicFilter.addEventListener('input',()=>renderTopicIndex(topicFilter.value));
renderTopicIndex();

async function getPageText(number) {
  if (pageTextCache.has(number)) return pageTextCache.get(number);
  const page = await pdf.getPage(number);
  const content = await page.getTextContent();
  const text = content.items.map(item => item.str).join(' ');
  pageTextCache.set(number, text);
  return text;
}

async function getPageLines(number) {
  const page = await pdf.getPage(number);
  const content = await page.getTextContent();
  const rows = new Map();
  for (const item of content.items) {
    if (!item.str || !item.str.trim()) continue;
    const y = Math.round(item.transform?.[5] ?? 0);
    if (!rows.has(y)) rows.set(y, []);
    rows.get(y).push({ x: item.transform?.[4] ?? 0, text: item.str });
  }
  return [...rows.entries()]
    .sort((a,b) => b[0]-a[0])
    .map(([,items]) => items.sort((a,b)=>a.x-b.x).map(x=>x.text).join(' ').replace(/\s+/g,' ').trim())
    .filter(Boolean);
}

async function findArticlePage(articleNumber) {
  // Busca o cabeçalho do artigo no texto integral da página, sem depender
  // de o PDF.js agrupar os fragmentos em uma linha visual única.
  // Mantém o sufixo alfabético: 59, 59-A e 59-B são artigos distintos.
  const token = String(articleNumber).trim().replace(/^art\.?\s*/i, '').replace(/\s+/g, '').toUpperCase();
  const match = token.match(/^(\d+)(?:-([A-Z]))?$/);
  if (!match) return null;
  const number = match[1];
  const suffix = match[2] || '';
  const escaped = number.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // Exige a pontuação típica de abertura do dispositivo e texto normativo
  // logo depois. Isso reduz falsos positivos em referências a outros artigos.
  const head = suffix
    ? new RegExp(`\\bArt\\.?\\s*${escaped}\\s*-\\s*${suffix}\\s*\\.\\s*(?=[A-ZÁÉÍÓÚÂÊÔÃÕÇ])`, 'i')
    : new RegExp(`\\bArt\\.?\\s*${escaped}(?!\\s*-\\s*[A-Z])\\s*[º°]?\\s*\\.\\s*(?=[A-ZÁÉÍÓÚÂÊÔÃÕÇ])`, 'i');
  const candidates = [];
  for (let page = 1; page <= pdf.numPages; page++) {
    const raw = await getPageText(page);
    const text = raw.replace(/\s+/g, ' ').trim();
    const normalized = normalizeText(text);
    // O sumário e o índice remissivo contêm referências aos artigos, não o texto normativo.
    if (/sumario|indice remissivo/.test(normalized) && !/Art\.?\s*\d+\s*\./i.test(text)) continue;
    const found = head.exec(text);
    if (!found) continue;
    const after = text.slice(found.index + found[0].length, found.index + found[0].length + 180).trim();
    // Abertura de artigo deve ser seguida por conteúdo, não apenas por referência isolada.
    if (after.length < 25) continue;
    candidates.push({ page, score: after.length });
  }
  return candidates.length ? candidates[0].page : null;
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

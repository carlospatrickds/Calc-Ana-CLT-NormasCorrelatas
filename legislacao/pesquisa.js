const topics=[
["Identificação e registro", "CTPS, registro de empregados e anotações", "Arts. 13 a 56", 13],
["Jornada de trabalho", "Duração, controle, horas extras e compensação", "Arts. 58 a 75", 58],
["Intervalos e descanso", "Intervalos intrajornada e interjornada, repouso semanal e feriados", "Arts. 66 a 71", 66],
["Trabalho noturno", "Adicional noturno e hora noturna", "Art. 73", 73],
["Teletrabalho", "Regras específicas do trabalho remoto", "Arts. 75-A a 75-E", "75-A"],
["Férias", "Aquisição, concessão, pagamento e abono", "Arts. 129 a 153", 129],
["Segurança e saúde", "Insalubridade, periculosidade e deveres gerais", "Arts. 154 a 201", 154],
["Remuneração", "Salário, remuneração e gorjetas", "Arts. 457 a 467", 457],
["Suspensão e interrupção", "Efeitos de afastamentos e suspensão contratual", "Arts. 471 a 476-A", 471],
["Rescisão e aviso-prévio", "Extinção contratual e aviso-prévio", "Arts. 477 a 491", 477],
["Negociação coletiva", "Convenções e acordos coletivos", "Arts. 611 a 625", 611]
];
const q=document.getElementById('q'),out=document.getElementById('results'),articleOut=document.getElementById('articleResults');
const modal=document.getElementById('cltModal'),frame=document.getElementById('articlePdfFrame');
const closeBtn=document.getElementById('closeCltModal'),subtitle=document.getElementById('cltModalSubtitle');
const backToArticles=document.getElementById('backToArticles');
const articleList=document.getElementById('articleList'),articleFilter=document.getElementById('articleFilter');
const pdfPrompt=document.getElementById('pdfPrompt');
let sectionIndex=[];
const normalize=s=>String(s??'').replace(/[×✕]/g,'x').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR');
const indexUrl=new URL('./clt_indice_secoes.json',window.location.href);
fetch(indexUrl).then(r=>{if(!r.ok)throw new Error(`Falha ao carregar ${indexUrl.pathname}: HTTP ${r.status}`);return r.json();}).then(data=>{sectionIndex=Array.isArray(data.secoes)?data.secoes:[];render();}).catch(err=>{console.error('Índice temático da CLT:',err);const warning=document.createElement('p');warning.className='search-empty';warning.textContent='Não foi possível carregar o índice de artigos. Verifique se clt_indice_secoes.json está publicado na pasta legislacao.';articleOut.replaceChildren(warning);});
function openPdfArticle(article,title,pagePdf){
  modal.classList.add('pdf-focus');
  if(backToArticles) backToArticles.hidden=false;
  pdfPrompt.textContent=`Localizando ${title||`art. ${article}`} no texto do PDF…`;
  const fallback = Number.isInteger(Number(pagePdf)) ? `&paginaPdf=${encodeURIComponent(pagePdf)}` : '';
  frame.src=`leitor.html?embed=1&art=${encodeURIComponent(article)}${fallback}`;
  if (window.matchMedia('(max-width: 760px)').matches) {
    document.querySelector('.article-pdf-pane')?.scrollIntoView({behavior:'smooth',block:'nearest'});
  }
}
function renderArticles(section,filter=''){
  articleList.replaceChildren();
  const term=normalize(filter);
  const articles=(section?.artigos||[]).filter(a=>!term||normalize([a.art,a.titulo,a.resumo,...(a.palavrasChave||[])].join(' ')).includes(term));
  if(!section?.artigos?.length){
    const note=document.createElement('div');note.className='empty-articles';note.textContent='O índice detalhado dos artigos desta seção ainda não foi cadastrado. Você pode abrir o PDF diretamente no artigo inicial indicado.';
    const button=document.createElement('button');button.type='button';button.className='btn primary';button.textContent='Abrir início da seção no PDF';button.addEventListener('click',()=>openPdfArticle(currentTopic[3],`início de ${currentTopic[0]}`));
    note.append(document.createElement('br'),button);articleList.append(note);return;
  }
  if(!articles.length){const empty=document.createElement('p');empty.className='empty-articles';empty.textContent='Nenhum artigo corresponde ao filtro.';articleList.append(empty);return;}
  articles.forEach(a=>{
    const card=document.createElement('article');card.className='article-item';
    const heading=document.createElement('h3');heading.textContent=`Art. ${a.art}`;
    const title=document.createElement('strong');title.textContent=a.titulo;
    const summary=document.createElement('p');summary.textContent=a.resumo;
    const keywords=document.createElement('p');keywords.textContent=`Palavras-chave: ${(a.palavrasChave||[]).join(' · ')}`;
    const button=document.createElement('button');button.type='button';button.textContent='Ver no PDF';button.addEventListener('click',()=>openPdfArticle(a.art,`Art. ${a.art}`,a.paginaPdf));
    card.append(heading,title,summary,keywords,button);articleList.append(card);
  });
}
let currentTopic=null;
function openCltModal(topic){
  modal.classList.remove('pdf-focus');
  if(backToArticles) backToArticles.hidden=true;
  currentTopic=topic;
  const section=sectionIndex.find(s=>normalize(s.titulo)===normalize(topic[0]) || normalize(s.id)===normalize(topic[0]));
  document.getElementById('cltModalTitle').textContent=topic[0];
  subtitle.textContent=`${topic[1]} · ${topic[2]}`;
  articleFilter.value='';
  renderArticles(section);
  pdfPrompt.textContent='Selecione um artigo na lista para abrir sua localização no PDF.';
  frame.src='about:blank';
  modal.classList.add('open');modal.setAttribute('aria-hidden','false');document.body.classList.add('modal-open');closeBtn.focus();
}
function closeCltModal(){modal.classList.remove('open','pdf-focus');if(backToArticles)backToArticles.hidden=true;modal.setAttribute('aria-hidden','true');document.body.classList.remove('modal-open');frame.src='about:blank';}
closeBtn.addEventListener('click',closeCltModal);
backToArticles?.addEventListener('click',()=>{modal.classList.remove('pdf-focus');backToArticles.hidden=true;frame.src='about:blank';pdfPrompt.textContent='Selecione um artigo na lista para abrir sua localização no PDF.';});
modal.addEventListener('click',e=>{if(e.target===modal)closeCltModal();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&modal.classList.contains('open'))closeCltModal();});
articleFilter.addEventListener('input',()=>{const section=sectionIndex.find(s=>normalize(s.titulo)===normalize(currentTopic?.[0]));renderArticles(section,articleFilter.value);});
function renderQuickArticles(term){
 articleOut.replaceChildren();
 if(!term){return;}
 const matches=[];
 sectionIndex.forEach(section=>(section.artigos||[]).forEach(article=>{
  const haystack=normalize([article.art,`artigo ${article.art}`,article.titulo,article.resumo,...(article.palavrasChave||[]),section.titulo,section.descricao].join(' '));
  const tokens=term.split(/\s+/).filter(Boolean);
  if(tokens.every(token=>haystack.includes(token)))matches.push({section,article});
 }));
 if(!matches.length){
  const box=document.createElement('div');box.className='search-empty';box.textContent='Nenhum artigo cadastrado corresponde diretamente à busca. Tente outra palavra ou consulte os assuntos abaixo.';articleOut.append(box);return;
 }
 const wrap=document.createElement('section');wrap.className='quick-results';
 const heading=document.createElement('h2');heading.textContent=`Artigos de referência (${matches.length})`;wrap.append(heading);
 const grid=document.createElement('div');grid.className='quick-results-grid';
 matches.slice(0,30).forEach(({section,article})=>{
  const card=document.createElement('article');card.className='quick-result';
  const meta=document.createElement('div');meta.className='quick-meta';meta.textContent=`${section.titulo} · ${section.faixa||''}`;
  const h=document.createElement('h3');h.textContent=`Art. ${article.art}`;
  const title=document.createElement('strong');title.textContent=article.titulo;
  const summary=document.createElement('p');summary.textContent=article.resumo;
  const button=document.createElement('button');button.type='button';button.className='btn primary';button.textContent='Abrir este artigo';
  button.addEventListener('click',()=>{const topic=topics.find(t=>normalize(t[0])===normalize(section.titulo))||[section.titulo,section.descricao||'',section.faixa||'',article.art];openCltModal(topic);openPdfArticle(article.art,`Art. ${article.art}`,article.paginaPdf);});
  card.append(meta,h,title,summary,button);grid.append(card);
 });
 wrap.append(grid);
 if(matches.length>30){const more=document.createElement('p');more.className='muted';more.textContent=`Exibindo os primeiros 30 de ${matches.length} resultados. Refine a busca para localizar o artigo desejado.`;wrap.append(more);}
 articleOut.append(wrap);
}
function render(){
 const raw=q.value.trim(),term=normalize(raw);
 renderQuickArticles(term);
 const rows=topics.filter(t=>normalize(t.join(' ')).includes(term));out.replaceChildren();
 if(!rows.length){if(!term){return;}const note=document.createElement('p');note.className='muted';note.textContent='Nenhuma seção corresponde diretamente ao termo. Veja os artigos de referência encontrados acima.';out.append(note);return;}
 rows.forEach(topic=>{
  const card=document.createElement('article');card.className='card section-card';
  const h=document.createElement('h2');h.textContent=topic[0];
  const desc=document.createElement('p');desc.textContent=topic[1];
  const range=document.createElement('p');const strong=document.createElement('b');strong.textContent=topic[2];range.append(strong);
  const actions=document.createElement('div');actions.className='actions';
  const open=document.createElement('button');open.type='button';open.className='btn primary';open.textContent='Abrir seção na CLT (PDF)';open.addEventListener('click',()=>openCltModal(topic));
  const planalto=document.createElement('a');planalto.href='https://www.planalto.gov.br/ccivil_03/decreto-lei/del5452compilado.htm';planalto.target='_blank';planalto.rel='noopener';planalto.textContent='Consultar texto vigente no Planalto ↗';
  actions.append(open,planalto);card.append(h,desc,range,actions);out.append(card);
 });
}
q.addEventListener('input',render);render();

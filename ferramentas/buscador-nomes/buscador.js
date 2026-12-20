(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const MAX_BYTES = 50 * 1024 * 1024;
  let analysis = null;
  if (window.pdfjsLib) pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

  const normalize = value => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR').replace(/[^a-z0-9]+/g, ' ').trim().replace(/\s+/g, ' ');
  const escapeHtml = value => String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const br = n => Number(n).toLocaleString('pt-BR');
  const getNames = () => [...new Set($('names').value.split(/[\n;]+/).map(v => v.trim()).filter(Boolean))];
  const setStatus = msg => $('status').textContent = msg;
  const setProgress = n => { $('progress').hidden = false; $('progressBar').style.width = `${Math.max(0,Math.min(100,n))}%`; };
  const records = [];
  function addRecord(text, reference) { if (text && String(text).trim()) records.push({text:String(text), normalized:normalize(text), reference}); }
  async function readPdf(file) {
    if (!window.pdfjsLib) throw new Error('A biblioteca de leitura de PDF não carregou. Verifique a conexão com a internet e atualize a página.');
    const pdf = await pdfjsLib.getDocument({data: await file.arrayBuffer()}).promise;
    for (let pageNo=1; pageNo<=pdf.numPages; pageNo++) {
      const page = await pdf.getPage(pageNo); const content = await page.getTextContent();
      const text = content.items.map(item => item.str).join(' ');
      addRecord(text, `PDF — página ${pageNo}`); setProgress(pageNo/pdf.numPages*100);
    }
    return `${pdf.numPages} página(s) lida(s)`;
  }
  async function readWorkbook(file) {
    if (!window.XLSX) throw new Error('A biblioteca Excel não carregou. Verifique a conexão com a internet e atualize a página.');
    const wb = XLSX.read(await file.arrayBuffer(), {type:'array', cellDates:true}); let count=0;
    wb.SheetNames.forEach(sheetName => {
      const ws=wb.Sheets[sheetName]; const range=XLSX.utils.decode_range(ws['!ref'] || 'A1:A1');
      for(let r=range.s.r;r<=range.e.r;r++) {
        const cells=[]; const refs=[];
        for(let c=range.s.c;c<=range.e.c;c++) { const addr=XLSX.utils.encode_cell({r,c}); const cell=ws[addr]; if(cell && cell.v!==undefined && String(cell.v).trim()){cells.push(String(cell.w ?? cell.v));refs.push(addr);} }
        if(cells.length) { addRecord(cells.join(' | '), `Planilha “${sheetName}” — linha ${r+1} (células ${refs.join(', ')})`); count++; }
      }
    });
    setProgress(100); return `${wb.SheetNames.length} aba(s), ${count} linha(s) lida(s)`;
  }
  async function readDocx(file) {
    if (!window.mammoth) throw new Error('A biblioteca Word não carregou. Verifique a conexão com a internet e atualize a página.');
    const result=await mammoth.extractRawText({arrayBuffer:await file.arrayBuffer()});
    result.value.split(/\r?\n/).forEach((line,i)=>addRecord(line,`Word — linha ${i+1}`)); setProgress(100); return `${result.value.split(/\r?\n/).length} linha(s) lida(s)`;
  }
  async function readText(file) {
    const text=await file.text(); text.split(/\r?\n/).forEach((line,i)=>addRecord(line,`${file.name.toLowerCase().endsWith('.csv')?'CSV':'Texto'} — linha ${i+1}`)); setProgress(100); return `${text.split(/\r?\n/).length} linha(s) lida(s)`;
  }
  function containsWholeName(textNorm, nameNorm) {
    if(!nameNorm) return false;
    let from=0;
    while(true){const i=textNorm.indexOf(nameNorm,from);if(i<0)return false;const before=i===0?' ':textNorm[i-1],after=textNorm[i+nameNorm.length]||' ';if(before===' '&&after===' ')return true;from=i+1;}
  }
  async function run() {
    const names=getNames(), file=$('sourceFile').files[0];
    if(!names.length){setStatus('Informe pelo menos um nome.');$('names').focus();return;}
    if(!file){setStatus('Selecione um arquivo para comparação.');return;}
    if(file.size>MAX_BYTES){setStatus('O arquivo excede o limite recomendado de 50 MB.');return;}
    const ext=file.name.split('.').pop().toLowerCase(); if(!['pdf','xlsx','xls','csv','docx','txt'].includes(ext)){setStatus('Formato não suportado. Utilize PDF, XLSX, XLS, CSV, DOCX ou TXT.');return;}
    records.length=0; analysis=null; $('results').hidden=true; $('runSearch').disabled=true; setProgress(0);setStatus('Lendo o arquivo no navegador…');
    try {
      let detail;
      if(ext==='pdf') detail=await readPdf(file);
      else if(ext==='xlsx'||ext==='xls') detail=await readWorkbook(file);
      else if(ext==='docx') detail=await readDocx(file);
      else detail=await readText(file);
      setStatus(`Arquivo processado: ${detail}. Comparando ${names.length} nome(s)…`);
      const found=[],missing=[];let totalOccurrences=0;
      names.forEach(name=>{
        const norm=normalize(name);const matches=[];
        records.forEach(rec=>{if(containsWholeName(rec.normalized,norm))matches.push(rec.reference);});
        if(matches.length){found.push({name,occurrences:matches.length,references:[...new Set(matches)]});totalOccurrences+=matches.length;}
        else missing.push({name});
      });
      analysis={fileName:file.name,processedAt:new Date(),names,found,missing,totalOccurrences};
      render(analysis);setStatus(`Análise concluída. ${found.length} encontrado(s) e ${missing.length} não encontrado(s).`);$('progressBar').style.width='100%';
    } catch(err){console.error(err);setStatus(`Não foi possível processar o arquivo: ${err.message || err}`);}
    finally{$('runSearch').disabled=false;}
  }
  const copyIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2"></rect><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"></path></svg>';
  function copyButton(name){return `<button class="copy-name" type="button" data-copy-name="${escapeHtml(name)}" aria-label="Copiar ${escapeHtml(name)}" title="Copiar nome">${copyIcon}<span>Copiar</span></button>`;}
  function render(data){
    $('results').hidden=false;$('totalNames').textContent=br(data.names.length);$('foundNames').textContent=br(data.found.length);$('missingNames').textContent=br(data.missing.length);$('occurrences').textContent=br(data.totalOccurrences);
    $('foundBody').innerHTML=data.found.length?data.found.map(item=>`<tr><td><div class="name-cell"><span>${escapeHtml(item.name)}</span>${copyButton(item.name)}</div></td><td>${br(item.occurrences)}</td><td class="refs">${item.references.map(ref=>`<span class="ref-item">${escapeHtml(ref)}</span>`).join('')}</td></tr>`).join(''):'<tr><td colspan="3" class="empty">Nenhum nome foi localizado.</td></tr>';
    $('missingBody').innerHTML=data.missing.length?data.missing.map(item=>`<tr><td><div class="name-cell"><span>${escapeHtml(item.name)}</span>${copyButton(item.name)}</div></td><td><span class="status-missing">Não localizado</span></td></tr>`).join(''):'<tr><td colspan="2" class="empty">Todos os nomes foram localizados.</td></tr>';
  }
  async function copyName(button){
    const value=button.dataset.copyName||'';
    try{
      if(navigator.clipboard && window.isSecureContext) await navigator.clipboard.writeText(value);
      else {const field=document.createElement('textarea');field.value=value;field.style.position='fixed';field.style.opacity='0';document.body.appendChild(field);field.select();const ok=document.execCommand('copy');field.remove();if(!ok)throw new Error('Cópia indisponível');}
      const label=button.querySelector('span');if(label){const previous=label.textContent;label.textContent='Copiado';button.classList.add('copied');setTimeout(()=>{label.textContent=previous;button.classList.remove('copied');},1400);}
      setStatus(`Nome copiado: ${value}`);
    }catch(err){setStatus('Não foi possível copiar automaticamente. Selecione o nome e copie manualmente.');}
  }
  function activateTab(btn){
    const filter=btn.dataset.filter;
    document.querySelectorAll('.result-tab').forEach(b=>{const active=b===btn;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});
    $('missingPanel').hidden=filter==='found';
    $('foundPanel').hidden=filter==='missing';
  }
  function exportExcel(){
    if(!analysis||!window.XLSX){setStatus('Execute uma comparação antes de exportar.');return;}
    const wb=XLSX.utils.book_new();
    const summary=[['RELATÓRIO DE CONFERÊNCIA DE NOMES'],['Arquivo analisado',analysis.fileName],['Data da análise',analysis.processedAt.toLocaleString('pt-BR')],['Nomes pesquisados',analysis.names.length],['Encontrados',analysis.found.length],['Não encontrados',analysis.missing.length],['Ocorrências totais',analysis.totalOccurrences]];
    XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(summary),'Resumo');
    const foundRows=[['Nome pesquisado','Quantidade de ocorrências','Referências']];analysis.found.forEach(x=>foundRows.push([x.name,x.occurrences,x.references.join('\n')]));
    XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(foundRows),'Encontrados');
    const missingRows=[['Nome pesquisado','Resultado']];analysis.missing.forEach(x=>missingRows.push([x.name,'Não encontrado']));
    XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(missingRows),'Não encontrados');
    const occRows=[['Nome pesquisado','Referência no arquivo']];analysis.found.forEach(x=>x.references.forEach(ref=>occRows.push([x.name,ref])));
    XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(occRows),'Ocorrências');
    wb.Sheets['Resumo']['!cols']=[{wch:28},{wch:65}];wb.Sheets['Encontrados']['!cols']=[{wch:35},{wch:22},{wch:75}];wb.Sheets['Não encontrados']['!cols']=[{wch:40},{wch:22}];wb.Sheets['Ocorrências']['!cols']=[{wch:38},{wch:90}];
    XLSX.writeFile(wb,`analise_nomes_${new Date().toISOString().slice(0,10)}.xlsx`);
  }
  function exportPdf(){
    if(!analysis||!window.jspdf){setStatus('Execute uma comparação antes de exportar.');return;}
    const {jsPDF}=window.jspdf;const doc=new jsPDF({unit:'mm',format:'a4'});
    const W=210,H=297,L=16,R=16,C=W-L-R;let y=18;const bottom=H-18;
    const colors={navy:[20,45,72],blue:[37,99,235],pale:[239,246,255],green:[22,101,52],greenBg:[240,253,244],amber:[161,98,7],amberBg:[255,251,235],text:[31,41,55],muted:[100,116,139],line:[226,232,240],white:[255,255,255]};
    const set=(c)=>doc.setTextColor(...c);
    function newPage(){doc.addPage();y=18;}
    function ensure(h){if(y+h>bottom)newPage();}
    function sectionTitle(title,subtitle,color){ensure(15);doc.setFillColor(...color);doc.roundedRect(L,y-5,C,10,2,2,'F');doc.setFont('helvetica','bold');doc.setFontSize(11);set(colors.white);doc.text(title,L+4,y+1.5);y+=12;if(subtitle){doc.setFont('helvetica','normal');doc.setFontSize(8.5);set(colors.muted);doc.text(subtitle,L,y);y+=6;}}
    function paragraph(text,opts={}){const size=opts.size||9;doc.setFont('helvetica',opts.bold?'bold':'normal');doc.setFontSize(size);set(opts.color||colors.text);const lines=doc.splitTextToSize(String(text),C-(opts.indent||0));const lh=opts.lineHeight||4.6;ensure(lines.length*lh+2);doc.text(lines,L+(opts.indent||0),y);y+=lines.length*lh+2;}
    function entry(name,detail,kind){
      doc.setFont('helvetica','bold');doc.setFontSize(9.5);const nameLines=doc.splitTextToSize(name,C-10);
      doc.setFont('helvetica','normal');doc.setFontSize(8.2);const detailLines=detail?doc.splitTextToSize(detail,C-14):[];
      const h=Math.max(10,nameLines.length*4.4+detailLines.length*3.8+4);ensure(h+2);
      const bg=kind==='missing'?colors.amberBg:colors.greenBg;doc.setFillColor(...bg);doc.roundedRect(L,y-4,C,h,1.5,1.5,'F');
      doc.setFillColor(...(kind==='missing'?colors.amber:colors.green));doc.circle(L+3,y+0.2,1.1,'F');
      doc.setFont('helvetica','bold');doc.setFontSize(9.5);set(colors.text);doc.text(nameLines,L+7,y);y+=nameLines.length*4.4;
      if(detailLines.length){doc.setFont('helvetica','normal');doc.setFontSize(8.2);set(colors.muted);doc.text(detailLines,L+7,y);y+=detailLines.length*3.8;}
      y+=h-(nameLines.length*4.4+detailLines.length*3.8)+2;
    }
    // Cabeçalho visual e identificação do relatório.
    doc.setFillColor(...colors.navy);doc.roundedRect(L,12,C,34,3,3,'F');
    doc.setFont('helvetica','bold');doc.setFontSize(16);set(colors.white);doc.text('Relatório de conferência de nomes',L+6,23);
    doc.setFont('helvetica','normal');doc.setFontSize(8.5);doc.text('Resultado da comparação de nomes e referências documentais',L+6,30);
    doc.setFontSize(8);doc.text(`Gerado em ${analysis.processedAt.toLocaleString('pt-BR')}`,L+6,38);y=54;
    paragraph(`Arquivo analisado: ${analysis.fileName}`,{bold:true,size:9});
    // Cartões de resumo.
    const metrics=[['PESQUISADOS',analysis.names.length,colors.navy],['ENCONTRADOS',analysis.found.length,colors.green],['NÃO ENCONTRADOS',analysis.missing.length,colors.amber],['OCORRÊNCIAS',analysis.totalOccurrences,colors.blue]];
    const gap=3,boxW=(C-gap*3)/4;metrics.forEach((m,i)=>{const x=L+i*(boxW+gap);doc.setFillColor(248,250,252);doc.setDrawColor(...colors.line);doc.roundedRect(x,y,boxW,19,2,2,'FD');doc.setFont('helvetica','bold');doc.setFontSize(13);doc.setTextColor(...m[2]);doc.text(br(m[1]),x+4,y+9);doc.setFont('helvetica','normal');doc.setFontSize(6.5);set(colors.muted);doc.text(m[0],x+4,y+15);});y+=27;
    sectionTitle('1. NOMES NÃO ENCONTRADOS',`${analysis.missing.length} nome(s) não localizado(s) no arquivo`,colors.amber);
    if(!analysis.missing.length)paragraph('Todos os nomes pesquisados foram localizados.');
    analysis.missing.forEach(x=>entry(x.name,'Não localizado no conteúdo textual analisado.','missing'));
    y+=5;sectionTitle('2. NOMES ENCONTRADOS',`${analysis.found.length} nome(s) localizado(s)`,colors.green);
    if(!analysis.found.length)paragraph('Nenhum nome foi localizado.');
    analysis.found.forEach(x=>entry(x.name,`${x.occurrences} ocorrência(s)  •  ${x.references.join('  |  ')}`,'found'));
    y+=4;ensure(18);doc.setDrawColor(...colors.line);doc.line(L,y,W-R,y);y+=5;
    paragraph('Critério: comparação textual após normalização de acentos, maiúsculas/minúsculas e pontuação. Não há correspondência aproximada. PDFs digitalizados sem camada de texto podem exigir OCR. Revise os resultados antes de utilizá-los em procedimentos administrativos.',{size:7.5,color:colors.muted,lineHeight:3.8});
    // Rodapé numerado em todas as páginas.
    const pages=doc.getNumberOfPages();for(let i=1;i<=pages;i++){doc.setPage(i);doc.setDrawColor(...colors.line);doc.line(L,H-11,W-R,H-11);doc.setFont('helvetica','normal');doc.setFontSize(7.5);set(colors.muted);doc.text('CLT & GRT • Ferramenta de conferência de nomes',L,H-6);doc.text(`Página ${i} de ${pages}`,W-R,H-6,{align:'right'});}
    doc.save(`analise_nomes_${new Date().toISOString().slice(0,10)}.pdf`);
  }
  $('names').addEventListener('input',()=>{$('nameCount').textContent=`${getNames().length} nome(s) identificados`;});
  $('sourceFile').addEventListener('change',()=>{$('fileInfo').textContent=$('sourceFile').files[0]?`${$('sourceFile').files[0].name} — ${( $('sourceFile').files[0].size/1024/1024).toFixed(2)} MB`:'Nenhum arquivo selecionado.';});
  $('runSearch').addEventListener('click',run);$('exportPdf').addEventListener('click',exportPdf);$('exportExcel').addEventListener('click',exportExcel);
  $('results').addEventListener('click',event=>{const button=event.target.closest('[data-copy-name]');if(button)copyName(button);});
  $('clearNames').addEventListener('click',()=>{$('names').value='';$('nameCount').textContent='0 nomes identificados';});
  $('resetAll').addEventListener('click',()=>{ $('names').value='';$('sourceFile').value='';$('fileInfo').textContent='Nenhum arquivo selecionado.';$('nameCount').textContent='0 nomes identificados';$('results').hidden=true;$('progress').hidden=true;analysis=null;setStatus('');});
  document.querySelectorAll('.result-tab').forEach(btn=>btn.addEventListener('click',()=>activateTab(btn)));
  // Estado inicial: mostrar primeiro os não encontrados e, em seguida, os encontrados.
  $('missingPanel').hidden=false;$('foundPanel').hidden=false;
})();
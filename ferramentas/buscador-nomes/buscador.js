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
  function render(data){
    $('results').hidden=false;$('totalNames').textContent=br(data.names.length);$('foundNames').textContent=br(data.found.length);$('missingNames').textContent=br(data.missing.length);$('occurrences').textContent=br(data.totalOccurrences);
    $('foundBody').innerHTML=data.found.length?data.found.map(item=>`<tr><td>${escapeHtml(item.name)}</td><td>${br(item.occurrences)}</td><td class="refs">${item.references.map(ref=>`<span class="ref-item">${escapeHtml(ref)}</span>`).join('')}</td></tr>`).join(''):'<tr><td colspan="3" class="empty">Nenhum nome foi localizado.</td></tr>';
    $('missingBody').innerHTML=data.missing.length?data.missing.map(item=>`<tr><td>${escapeHtml(item.name)}</td><td>Não localizado</td></tr>`).join(''):'<tr><td colspan="2" class="empty">Todos os nomes foram localizados.</td></tr>';
  }
  function activateTab(btn){document.querySelectorAll('.result-tab').forEach(b=>b.classList.toggle('active',b===btn));document.querySelectorAll('.result-panel').forEach(p=>p.hidden=p.id!==btn.dataset.panel);}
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
    const {jsPDF}=window.jspdf;const doc=new jsPDF({unit:'mm',format:'a4'});const pageW=210,margin=14;let y=18;
    const line=(text,indent=0)=>{const lines=doc.splitTextToSize(String(text),pageW-margin*2-indent);if(y+lines.length*5>282){doc.addPage();y=18;}doc.text(lines,margin+indent,y);y+=lines.length*5;};
    doc.setFont('helvetica','bold');doc.setFontSize(16);line('Relatório de conferência de nomes');doc.setFont('helvetica','normal');doc.setFontSize(9);line(`Arquivo analisado: ${analysis.fileName}`);line(`Data: ${analysis.processedAt.toLocaleString('pt-BR')}`);line(`Nomes pesquisados: ${analysis.names.length} | Encontrados: ${analysis.found.length} | Não encontrados: ${analysis.missing.length} | Ocorrências: ${analysis.totalOccurrences}`);y+=4;
    doc.setFont('helvetica','bold');doc.setFontSize(12);line('NOMES ENCONTRADOS');doc.setFont('helvetica','normal');doc.setFontSize(9);
    if(!analysis.found.length)line('Nenhum nome localizado.');
    analysis.found.forEach(x=>{line(`${x.name} — ${x.occurrences} ocorrência(s)`,2);x.references.forEach(ref=>line(`• ${ref}`,6));});
    y+=4;doc.setFont('helvetica','bold');doc.setFontSize(12);line('NOMES NÃO ENCONTRADOS');doc.setFont('helvetica','normal');doc.setFontSize(9);
    if(!analysis.missing.length)line('Todos os nomes foram localizados.');analysis.missing.forEach(x=>line(x.name,2));
    y+=5;doc.setFontSize(8);line('Critério: comparação textual literal, sem distinção entre maiúsculas/minúsculas e acentos. PDFs digitalizados sem camada de texto podem exigir OCR. Revise os resultados antes de utilizá-los.');
    doc.save(`analise_nomes_${new Date().toISOString().slice(0,10)}.pdf`);
  }
  $('names').addEventListener('input',()=>{$('nameCount').textContent=`${getNames().length} nome(s) identificados`;});
  $('sourceFile').addEventListener('change',()=>{$('fileInfo').textContent=$('sourceFile').files[0]?`${$('sourceFile').files[0].name} — ${( $('sourceFile').files[0].size/1024/1024).toFixed(2)} MB`:'Nenhum arquivo selecionado.';});
  $('runSearch').addEventListener('click',run);$('exportPdf').addEventListener('click',exportPdf);$('exportExcel').addEventListener('click',exportExcel);
  $('clearNames').addEventListener('click',()=>{$('names').value='';$('nameCount').textContent='0 nomes identificados';});
  $('resetAll').addEventListener('click',()=>{ $('names').value='';$('sourceFile').value='';$('fileInfo').textContent='Nenhum arquivo selecionado.';$('nameCount').textContent='0 nomes identificados';$('results').hidden=true;$('progress').hidden=true;analysis=null;setStatus('');});
  document.querySelectorAll('.result-tab').forEach(btn=>btn.addEventListener('click',()=>activateTab(btn)));
})();
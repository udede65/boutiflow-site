const privacy=document.querySelector('#privacy');
document.querySelector('[data-privacy]').addEventListener('click',()=>privacy.showModal());
document.querySelector('[data-close]').addEventListener('click',()=>privacy.close());
privacy.addEventListener('click',event=>{if(event.target===privacy){const r=privacy.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)privacy.close();}});

const languageMenu=document.querySelector('.language-menu');
document.addEventListener('click',event=>{
  if(languageMenu.open && !languageMenu.contains(event.target)) languageMenu.open=false;
});
document.addEventListener('keydown',event=>{
  if(event.key==='Escape' && languageMenu.open){
    languageMenu.open=false;
    languageMenu.querySelector('summary').focus();
  }
});

// Keep the normal URL as a no-JavaScript fallback. Fetching a checked blob
// also provides useful feedback when an embedded browser cannot save a file.
document.querySelectorAll('a[data-action="download"]').forEach(link=>{
  const status=document.createElement('p');
  status.className='tiny download-status';
  status.setAttribute('role','status');
  status.setAttribute('aria-live','polite');
  // Outside a button row the status stays next to its button, so it never becomes a grid column.
  (link.closest('.actions')||link).insertAdjacentElement('afterend',status);
  link.addEventListener('click',async event=>{
    if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey) return;
    event.preventDefault();
    if(link.getAttribute('aria-busy')==='true') return;
    link.setAttribute('aria-busy','true');
    status.textContent=link.dataset.busy;
    document.dispatchEvent(new CustomEvent('bf_download',{detail:{state:'requested'}}));
    try {
      const response=await fetch(link.href,{signal:AbortSignal.timeout(20000)});
      if(!response.ok) throw new Error('Download HTTP '+response.status);
      const bytes=await response.arrayBuffer();
      const signature=new Uint8Array(bytes,0,Math.min(4,bytes.byteLength));
      if(signature.length<4||signature[0]!==0x50||signature[1]!==0x4b) throw new Error('Invalid workbook');
      const url=URL.createObjectURL(new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
      const save=document.createElement('a');
      save.href=url; save.download=link.download;
      document.body.append(save); save.click(); save.remove();
      setTimeout(()=>URL.revokeObjectURL(url),60000);
      status.textContent=link.dataset.done+' ';
      document.dispatchEvent(new CustomEvent('bf_download',{detail:{state:'prepared'}}));
    } catch {
      status.textContent=link.dataset.error+' ';
      document.dispatchEvent(new CustomEvent('bf_download',{detail:{state:'failed'}}));
    } finally {
      const fallback=document.createElement('a');
      fallback.href=link.href; fallback.textContent=link.dataset.direct;
      fallback.target='_blank'; fallback.rel='noopener';
      status.append(fallback);
      link.removeAttribute('aria-busy');
    }
  });
});

// The app is iPhone only for now, so Android visitors get the free workbook as the main button.
if(/Android/i.test(navigator.userAgent)){
  const box=document.querySelector('.hero .actions');
  const store=box?.querySelector('[data-action="app-store"]'),file=box?.querySelector('[data-action="download"]');
  if(store&&file){store.className='text-link secondary-download';file.className='button yellow';box.prepend(file);}
}

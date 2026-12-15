const widgets=new WeakMap()
const fallback='Baixe o áudio e abra o VoiceNote no menu de extensões.'
async function transcribe(blob){
  if(!blob.size || blob.size>24000000) throw Error('Selecione um áudio de até 24 MB.')
  const type=blob.type.split(';')[0].split('/')[1]
  const ext=({mpeg:'mp3','x-wav':'wav','x-m4a':'m4a',opus:'ogg'})[type] ||
    (['ogg','wav','webm','mp4','flac','mp3'].includes(type)?type:blob.name?.split('.').pop().toLowerCase())
  const result=await browser.runtime.sendMessage({data:await blob.arrayBuffer(),ext:ext==='opus'?'ogg':ext})
  if(result.error) throw Error(result.error)
  return result.text
}
function mount(row,audio){
  const host=document.createElement('div')
  const root=host.attachShadow({mode:'closed'})
  root.innerHTML=`<style>
  :host{display:block;clear:both}button{font:600 13px system-ui;background:#08705d;color:white;border:0;border-radius:18px;padding:8px 14px;margin:5px 6px 5px 0;cursor:pointer}
  button:disabled{opacity:.65}p{font:15px/1.55 system-ui;white-space:pre-wrap;user-select:text;overflow-wrap:anywhere;max-width:56ch;margin:6px 0}p:empty{display:none}
  </style><button>Transcrever · Groq</button><button hidden>Copiar</button><p dir="auto" aria-live="polite"></p>`
  const [go,copy]=root.querySelectorAll('button'),out=root.querySelector('p')
  copy.onclick=async e=>{
    e.stopPropagation()
    try{await navigator.clipboard.writeText(out.textContent);copy.textContent='Copiado'}
    catch{copy.textContent='Selecione o texto'}
  }
  go.onclick=async e=>{
    e.stopPropagation()
    if(!e.isTrusted)return
    go.disabled=true
    copy.hidden=true
    copy.textContent='Copiar'
    out.textContent='Verificando áudio…'
    try{
      let blob
      {
        const src=audio.currentSrc||audio.src
        if(!src.startsWith('blob:https://web.whatsapp.com/'))throw Error('Reproduza o áudio e tente novamente. '+fallback)
        blob=await fetch(src).then(r=>{if(!r.ok)throw Error(fallback);return r.blob()}).catch(()=>{throw Error(fallback)})
        if(!blob.type.startsWith('audio/') || src!==(audio.currentSrc||audio.src))throw Error(fallback)
      }
      out.textContent='Transcrevendo…'
      out.textContent=await transcribe(blob)
      copy.hidden=false
    }catch(err){out.textContent=err.message}
    finally{go.disabled=false}
  }
  row.append(host)
  return host
}
{
  function scan(){
    for(const a of document.querySelectorAll('audio')){
      const row=a.closest('[data-id]')
      if(!row||row.querySelectorAll('audio').length!==1)continue
      const prev=widgets.get(row)
      const id=row.dataset.id
      if(prev?.host.isConnected && prev.a===a && prev.id===id)continue
      prev?.host.remove()
      widgets.set(row,{host:mount(row,a),a,id})
    }
  }
  let pending=false
  new MutationObserver(()=>{
    if(!pending){pending=true;setTimeout(()=>{pending=false;scan()},350)}
  }).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['data-id']})
  scan()
}

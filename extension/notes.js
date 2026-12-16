// Firefox content script. Bind portal menus to a specific message, never to the last player.
(()=>{
  const rowSelector='[data-id]'
  const menuSelector='[role="menu"],[data-testid="context-menu"],[data-testid="dropdown"],[role="application"] ul'
  const download=/^(baixar|download|descargar)$/i
  const voice=/^(reproduzir|tocar|pausar|play|pause|ouvir).*(áudio|audio|voz|voice|mensagem de voz)/i
  const audioIcon='[data-icon="audio-play"],[data-icon="audio-pause"],[data-icon="ptt"],[data-testid="audio-play"],[data-testid="audio-pause"],[data-testid="audio-message"],[data-testid="ptt-message"],[data-icon="ptt-status"],[data-icon="audio-waveform"]'
  function icon(){
    const ns='http://www.w3.org/2000/svg'
    const svg=document.createElementNS(ns,'svg')
    for(const [k,v] of Object.entries({viewBox:'0 0 24 24',width:'20',height:'20',fill:'none',stroke:'currentColor','stroke-width':'1.8','stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'}))svg.setAttribute(k,v)
    const path=document.createElementNS(ns,'path')
    path.setAttribute('d','M3 9v5m4-9v13m4-11v9m4-11h6m-6 5h6m-6 5h4m-8 5h10')
    svg.append(path)
    svg.style.flex='none'
    return svg
  }
  let target, inserted, closePopup, frame, expiry
  function own(row,selector){
    return [...row.querySelectorAll(selector)].filter(el=>el.closest(rowSelector)===row &&
      !el.closest('[data-testid*="quoted"],[data-testid*="reply-context"],blockquote'))
  }
  function isAudio(row){
    if(!row||own(row,'video,[data-icon="video-play"],[data-icon="view-once"],[data-icon="view-once-sent"]').length)return false
    return own(row,'audio,'+audioIcon).length>0 ||
      own(row,'[aria-label]').some(el=>voice.test(el.getAttribute('aria-label'))) ||
      own(row,'[data-icon="play"],[data-icon="pause"],[data-icon="play-filled"],[data-icon="pause-filled"]').length>0 &&
      own(row,'canvas,[role="slider"],[data-testid*="waveform"]').length>0
  }
  function valid(t){
    return t && t.row.isConnected && t.row.dataset.id===t.id && isAudio(t.row)
  }
  function reset(){
    clearTimeout(expiry)
    target=null
    inserted?.remove()
    inserted=null
  }
  function remember(e){
    if(!e.isTrusted||inserted?.contains(e.target))return
    if(e.target.closest('[role="menu"],[role="menuitem"],[data-vn-popup]'))return
    reset()
    const row=e.target.closest(rowSelector)
    if(!isAudio(row))return
    target={row,id:row.dataset.id,trigger:e.target.closest('button,[role="button"]')}
    expiry=setTimeout(()=>{if(!inserted?.isConnected)reset()},3500)
    schedule()
  }
  for(const event of ['pointerdown','click','contextmenu'])document.addEventListener(event,remember,true)
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'){reset();closePopup?.()}
    if(['Enter',' ','ContextMenu'].includes(e.key))remember(e)
  },true)
  function schedule(){
    if(!target||frame)return
    frame=requestAnimationFrame(()=>{
      frame=0
      if(!valid(target))return reset()
      if(inserted?.isConnected)return
      if(inserted)return reset()
      for(const label of document.querySelectorAll('[role="menuitem"],[data-testid="mi-download"],[data-testid="menu-item-download"],[role="menu"] li, [role="menu"] [role="button"],[role="menu"] span, [data-animate-dropdown] li, [data-animate-dropdown] [role="button"], [data-testid="context-menu"] span, [role="application"] li')){
        if(!download.test(label.textContent.trim()||label.getAttribute('aria-label')||'')||!label.getClientRects().length)continue
        const item=label.closest('li')||label.closest('[role="menuitem"],[role="button"]')||label
        const menu=item.closest(menuSelector)||item.parentElement
        if(item.closest(rowSelector)&&item.closest(rowSelector)!==target.row)continue
        if(!menu||menu.closest('nav,header')||item.closest('[data-vn-popup]'))continue
        install(item,target)
        break
      }
    })
  }
  new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['data-id','aria-expanded']})
  function install(item,t){
    const action=document.createElement('button')
    action.type='button'
    action.setAttribute('role','menuitem')
    action.dataset.voicenote='transcribe'
    action.textContent='Transcrever áudio'
    const glyph=icon()
    action.prepend(glyph)
    const rect=item.getBoundingClientRect()
    const css=getComputedStyle(item)
    action.style.cssText='display:flex;align-items:center;box-sizing:border-box;white-space:nowrap;width:100%;border:0;cursor:pointer;background:transparent;color:inherit;padding:0 18px;text-align:left;font:inherit'
    action.style.minHeight=Math.max(36,rect.height)+'px'
    action.style.fontSize=css.fontSize
    action.style.gap='12px'
    const native=item.querySelector('svg,[data-icon]')
    if(native){
      const box=native.getBoundingClientRect()
      const inset=box.left-rect.left
      if(inset>=4&&inset<=48)action.style.paddingLeft=inset+'px'
      if(box.width>=15&&box.width<=28)glyph.setAttribute('width',box.width)
      glyph.style.color=getComputedStyle(native).color
    }
    action.onmouseenter=()=>action.style.background='rgba(128,140,145,.16)'
    action.onmouseleave=()=>action.style.background='transparent'
    inserted=action
    if(item.tagName==='LI'){
      inserted=document.createElement('li')
      inserted.setAttribute('role','none')
      inserted.append(action)
    }
    for(const event of ['pointerdown','mousedown','mouseup'])action.addEventListener(event,e=>e.stopPropagation())
    action.onclick=e=>{
      e.preventDefault()
      e.stopPropagation()
      if(!e.isTrusted||!valid(t))return reset()
      reset()
      document.body.dispatchEvent(new MouseEvent('mousedown',{bubbles:true}))
      document.body.click()
      show(t)
    }
    item.after(inserted)
    if(action.getBoundingClientRect().bottom>innerHeight)action.scrollIntoView({block:'nearest'})
  }
  function attachedSource(t){
    let source=''
    const receive=e=>{if(typeof e.detail==='string')source=e.detail}
    t.row.addEventListener('vn-player-source',receive)
    try{t.row.dispatchEvent(new CustomEvent('vn-request-player',{bubbles:true}))}
    finally{t.row.removeEventListener('vn-player-source',receive)}
    return source
  }
  async function read(t){
    if(!valid(t))throw Error('A mensagem mudou. Abra novamente o menu do áudio.')
    const sources=own(t.row,'audio').map(a=>a.currentSrc||a.src||a.querySelector('source')?.src)
    if(!sources.some(u=>u?.startsWith('blob:'+location.origin+'/')))sources.push(attachedSource(t))
    const urls=[...new Set(sources.filter(u=>u?.startsWith('blob:'+location.origin+'/')))]
    if(urls.length!==1)throw Error('Não consegui associar o arquivo a esta mensagem. Feche o painel, inicie a reprodução pelo botão da própria mensagem e abra Transcrever áudio outra vez. Se necessário, escolha o arquivo baixado.')
    try{
      const r=await fetch(urls[0])
      const blob=await r.blob()
      if(!r.ok||!valid(t)||!blob.size||!(/^(audio\/|application\/(ogg|octet-stream))/.test(blob.type)||!blob.type))throw Error()
      return blob
    }catch{throw Error('Áudio indisponível. Use Baixar e escolha o arquivo aqui.')}
  }
  function show(t){
    closePopup?.()
    const host=document.createElement('div')
    host.dataset.vnPopup=''
    const root=host.attachShadow({mode:'closed'})
    root.innerHTML=`<style>
    :host{all:initial;position:fixed;inset:0;z-index:2147483647;pointer-events:none;color-scheme:light dark}
    section{pointer-events:auto;position:absolute;width:min(344px,calc(100vw - 24px));max-height:calc(100vh - 32px);overflow:auto;box-sizing:border-box;padding:18px;background:#fff;color:#16352c;box-shadow:0 10px 44px #001d2540;border:1px solid #839a972f;border-radius:18px;font:14px/1.5 system-ui}
    header,footer{display:flex;align-items:center;gap:8px;flex-wrap:wrap}header{justify-content:space-between}
    b{font-size:17px}button,select{cursor:pointer;border:0;border-radius:14px;padding:7px 11px;background:#e2f3ed;color:#085a48;font:600 13px system-ui}
    button:disabled,select:disabled{opacity:.6;cursor:wait}#copy{background:#006955;color:white}#close{font-size:19px;padding:1px 10px}
    p{white-space:pre-wrap;overflow-wrap:anywhere;user-select:text;max-height:36vh;overflow:auto}
    small{display:block;margin:8px 0;color:inherit;opacity:.75}audio{width:100%;height:38px} [hidden]{display:none}
    @media(prefers-color-scheme:dark){section{background:#192b31;color:#f1faf6}button,select{background:#2a4947;color:#d4fff2}}
    </style><section role="dialog" aria-label="VoiceNote"><header><b>VoiceNote</b><button id="close" aria-label="Fechar">×</button></header>
    <small>Português · Processamento local</small><audio hidden controls></audio>
    <p role="status" dir="auto"></p><footer><button id="copy" hidden>Copiar</button>
    <select aria-label="Modelo"><option value="base">Base</option><option value="small">Small</option></select>
    <button id="again">Tentar novamente</button><button id="pick" hidden>Escolher áudio</button>
    <input hidden type="file" accept="audio/*,.ogg,.opus"></footer></section>`
    document.body.append(host)
    const q=s=>root.querySelector(s),panel=q('section'),out=q('p'),play=q('audio'),copy=q('#copy'),again=q('#again'),pick=q('#pick'),model=q('select')
    q('b').prepend(icon())
    q('b').style.cssText='display:flex;align-items:center;gap:9px'
    const rect=t.row.getBoundingClientRect()
    panel.style.right=Math.max(12,Math.min(innerWidth-356,innerWidth-rect.right+12))+'px'
    panel.style.top=Math.max(12,Math.min(innerHeight-390,rect.top))+'px'
    let blob,url,closed=false
    const outside=e=>{if(!e.composedPath().includes(host))close()}
    function close(){
      closed=true
      play.pause()
      if(url)URL.revokeObjectURL(url)
      blob=null
      host.remove()
      document.removeEventListener('pointerdown',outside,true)
      closePopup=null
    }
    closePopup=close
    document.addEventListener('pointerdown',outside,true)
    q('#close').onclick=close
    q('#close').focus()
    copy.onclick=async()=>{
      try{await navigator.clipboard.writeText(out.textContent);copy.textContent='Copiado'}
      catch{copy.textContent='Selecione o texto'}
    }
    async function run(file){
      if(closed||again.disabled)return
      again.disabled=model.disabled=pick.disabled=copy.hidden=true
      copy.textContent='Copiar'
      out.textContent='Lendo o áudio…'
      try{
        blob=file||blob||await read(t)
        if(closed)return
        if(!blob.size||blob.size>24000000)throw Error('Selecione um áudio de até 24 MB.')
        if(url)URL.revokeObjectURL(url)
        play.src=url=URL.createObjectURL(blob)
        play.hidden=false
        out.textContent='Transcrevendo com Whisper '+model.selectedOptions[0].text+'…'
        const result=await browser.runtime.sendMessage({kind:'local',model:model.value,data:await blob.arrayBuffer()})
        if(result.error)throw Error(result.error)
        out.textContent=result.text
        copy.hidden=false
        pick.hidden=true
        again.textContent='Refazer'
      }catch(e){out.textContent=e.message;pick.hidden=false}
      finally{again.disabled=model.disabled=pick.disabled=false}
    }
    pick.onclick=()=>q('input').click()
    q('input').onchange=e=>{if(e.target.files[0])run(e.target.files[0])}
    again.onclick=()=>run()
    run()
  }
})()

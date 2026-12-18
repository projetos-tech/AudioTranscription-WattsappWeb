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
  let target, inserted, frame, expiry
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
    if(e.target.closest('[role="menu"],[role="menuitem"],[data-vn-inline]'))return
    reset()
    const row=e.target.closest(rowSelector)
    if(!isAudio(row))return
    if(e.type==='click'&&playButton(row)?.contains(e.target)){
      armed={row,id:row.dataset.id,until:performance.now()+12000}
    }
    target={row,id:row.dataset.id,trigger:e.target.closest('button,[role="button"]')}
    expiry=setTimeout(()=>{if(!inserted?.isConnected)reset()},3500)
    schedule()
  }
  for(const event of ['pointerdown','click','contextmenu'])document.addEventListener(event,remember,true)
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'){reset()}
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
        if(!menu||menu.closest('nav,header')||item.closest('[data-vn-inline]'))continue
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
      request(t)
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

  const api=globalThis.browser||chrome
  let auto=true,armed,queue=Promise.resolve(),paintFrame
  const jobs=new Map(),views=new WeakMap()
  const preference=api.storage.local.get({auto:true}).then(v=>{auto=v.auto}).catch(()=>{})
  api.storage.onChanged.addListener((changes,area)=>{
    if(area==='local'&&changes.auto)auto=changes.auto.newValue!==false
  })
  function playButton(row){
    const el=own(row,'[data-icon="audio-play"],[data-icon="ptt-play"],[data-testid="audio-play"],[data-icon="play"],[data-icon="play-filled"]')[0]
    return el?.closest('button,[role="button"]')||el||
      own(row,'[aria-label]').find(b=>/^(reproduzir|play|tocar|ouvir)\b/i.test(b.getAttribute('aria-label')))
  }
  function source(t){
    const urls=own(t.row,'audio').map(a=>a.currentSrc||a.src||a.querySelector('source')?.src)
    urls.push(attachedSource(t))
    const local=[...new Set(urls.filter(u=>u?.startsWith('blob:'+location.origin+'/')))]
    if(local.length===1)return local[0]
  }
  function request(t){
    if(!valid(t))return
    const old=jobs.get(t.id)
    if(old&&!old.error){old.fold=false;render(t.row,old);return}
    const url=source(t)
    if(url)return start(t,url)
    const btn=playButton(t.row)
    if(!btn){
      fail(t.id,'Reproduza a mensagem ou escolha o arquivo baixado.')
      return
    }
    const waiting={status:'Acessando áudio…',waiting:true}
    jobs.set(t.id,waiting)
    render(t.row,waiting)
    t.row.dispatchEvent(new Event('vn-arm',{bubbles:true}))
    btn.click()
    setTimeout(()=>{
      if(jobs.get(t.id)===waiting)fail(t.id,'Reproduza a mensagem ou escolha o arquivo baixado.')
    },11000)
  }
  document.addEventListener('vn-playing',e=>{
    const row=e.target
    if(!(row instanceof HTMLElement))return
    const id=row.dataset.id,t={row,id}
    if(!id||!valid(t))return
    const manual=jobs.get(id)?.waiting
    const trusted=armed?.row===row&&armed.id===id&&armed.until>performance.now()
    if(!manual&&!trusted)return
    if(trusted)armed=null
    const url=source(t)
    if(!url)return
    if(manual)start(t,url)
    else preference.then(()=>{if(auto&&valid(t))start(t,url)})
  },true)
  function update(id,job){
    jobs.set(id,job)
    for(const row of document.querySelectorAll(rowSelector)){
      if(row.dataset.id===id&&isAudio(row))render(row,job)
    }
  }
  function fail(id,error){update(id,{error})}
  async function start(t,url,file){
    const prev=jobs.get(t.id)
    if(prev&&!prev.waiting&&!prev.error)return
    const id=t.id
    const job={status:'Lendo áudio…'}
    update(id,job)
    try{
      // Read now, before a conversation switch revokes the blob URL.
      const blob=file||await fetch(url).then(r=>{
        if(!r.ok)throw Error('Áudio indisponível.')
        return r.blob()
      })
      if(!blob.size||blob.size>24000000||blob.type&&!/^(audio\/|application\/(ogg|octet-stream))/.test(blob.type))
        throw Error('Escolha um áudio de até 24 MB.')
      job.status='Na fila…'
      update(id,job)
      const task=queue.then(async()=>{
        job.status='Transcrevendo…'
        update(id,job)
        const result=await browser.runtime.sendMessage({kind:'local',data:await blob.arrayBuffer()})
        if(!result?.text)throw Error(result?.error||'Não foi possível transcrever.')
        update(id,{text:result.text})
      })
      queue=task.catch(()=>{})
      await task
    }catch(e){fail(id,e.message||'Reproduza o áudio e tente novamente.')}
  }

  // Prefer the painted message surface over the waveform or the outer chat row.
  function frameFor(row){
    const marker=own(row,audioIcon+',audio,[role="slider"],canvas').find(n=>n.getClientRects().length)
    const anchor=playButton(row)||marker||own(row,'[aria-label]').find(n=>voice.test(n.ariaLabel))
    let audio,container,compact
    for(let n=anchor;n&&n!==row;n=n.parentElement){
      if(n.matches('button,[role="button"],audio,canvas,svg,[role="slider"]'))continue
      const rect=n.getBoundingClientRect()
      if(rect.width<140||rect.height<28)continue
      const style=getComputedStyle(n)
      if(style.display==='contents'||style.display==='inline')continue
      if(!['transparent','rgba(0, 0, 0, 0)'].includes(style.backgroundColor))return n
      if(n.matches('[data-testid="msg-container"],.copyable-text'))container??=n
      if(n.matches('[data-testid="audio-message"],[data-testid="ptt-message"]'))audio??=n
      if(rect.width<=440&&rect.height>=44)compact??=n
    }
    return container||audio||compact||row
  }

  function attach(row,host){
    const frame=frameFor(row)
    const css=getComputedStyle(frame)
    const bottom=parseFloat(css.paddingBottom)||0
    const originalHeight=frame.offsetHeight
    const before=new Map()
    function set(name,value){
      if(!before.has(name))before.set(name,[frame.style.getPropertyValue(name),frame.style.getPropertyPriority(name)])
      if(frame.style.getPropertyValue(name)!==value)frame.style.setProperty(name,value,'important')
    }
    // Reserve space INSIDE the native frame. Keep the horizontal player, avatar
    // and controls in their original flex/grid track. Never wrap React children.
    if(css.position==='static')set('position','relative')
    host.style.cssText='position:absolute;inset:auto 0 0 0;width:auto;margin:0;padding:0;box-sizing:border-box;background:transparent'
    frame.append(host)
    let reserved=-1
    function fit(){
      if(host.parentNode!==frame||!frame.isConnected)return
      const height=host.offsetHeight
      if(height===reserved)return
      reserved=height
      set('padding-bottom',(bottom+height)+'px')
      // A border-box player with explicit height consumes padding instead of
      // growing. Preserve the space its controls occupied before insertion.
      if(before.has('min-height')||frame.offsetHeight<originalHeight+height-1){
        if(css.boxSizing==='border-box')set('min-height',(originalHeight+height)+'px')
      }
    }
    const observer=new ResizeObserver(fit)
    observer.observe(host)
    fit()
    return {frame,fit,dispose(){
      observer.disconnect()
      for(const [name,[value,priority]] of before){
        if(value)frame.style.setProperty(name,value,priority)
        else frame.style.removeProperty(name)
      }
      host.remove()
    }}
  }
  function render(row,job){
    const id=row.dataset.id
    const prev=views.get(row)
    let host=prev?.host
    if(!host?.isConnected||prev.id!==id){
      prev?.dispose()

      host=document.createElement('div')
      host.dataset.vnInline=''
      const root=host.attachShadow({mode:'closed'})
      root.innerHTML=`<style>
        :host{display:block;clear:both;box-sizing:border-box;flex:none;min-width:0;
          max-width:none;color:inherit;font:inherit;cursor:auto}
        article{border-top:1px solid color-mix(in srgb,currentColor 15%,transparent);
          padding:7px 10px 8px;margin:0 7px;text-align:start}
        p{font-size:14px;line-height:1.45;margin:0 0 4px;white-space:pre-wrap;
          overflow-wrap:anywhere;user-select:text;cursor:text}
        article{container-type:inline-size}
        footer{display:flex;align-items:center;flex-wrap:wrap;gap:2px;font:12px/1.4 system-ui;
          padding-inline-end:116px}
        span{opacity:.7;margin-inline-end:6px}
        button{color:inherit;background:none;border:none;font:inherit;padding:4px;cursor:pointer;border-radius:6px}
        .tool{display:grid;place-items:center;flex:0 0 30px;height:30px;padding:0;border-radius:50%;opacity:.78}
        svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.85;stroke-linejoin:round;stroke-linecap:round}
        button:hover,button:focus-visible{opacity:1;background:color-mix(in srgb,currentColor 10%,transparent)}
        button:focus-visible{outline:2px solid currentColor}
        #fold[aria-expanded="false"] svg{transform:rotate(180deg)}
        #copy[data-state="done"]{color:var(--icon-ack,#53bdeb);opacity:1}
        #copy:not([data-state="done"]) .tick,#copy[data-state="done"] .pages,[hidden]{display:none}
        @container (max-width:270px){footer{padding-inline-end:0;padding-bottom:18px}}
      </style><article><p id="transcript" dir="auto"></p><footer><span role="status"></span>
      <button type="button" class="tool" id="copy" aria-label="Copiar" title="Copiar transcrição">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <g class="pages"><rect x="8" y="8" width="12" height="13" rx="2"/><path d="M15 5V4a1 1 0 0 0-1-1H5a2 2 0 0 0-2 2v10a1 1 0 0 0 1 1h1"/></g>
          <path class="tick" d="m4 12 5 5L20 6"/>
        </svg>
      </button>
      <button type="button" class="tool" id="fold" aria-controls="transcript">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 15 7-7 7 7" stroke-width="2.3"/></svg>
      </button>
      <button id="retry">Tentar novamente</button><button id="pick">Arquivo</button>
      <input type="file" hidden accept="audio/*,.ogg,.opus"></footer></article>`
      const q=s=>root.querySelector(s)
      for(const ev of ['click','pointerdown','mousedown','dblclick'])host.addEventListener(ev,e=>e.stopPropagation())
      q('#fold').onclick=()=>{
        const j=jobs.get(id)
        if(j&&row.dataset.id===id){j.fold=!j.fold;render(row,j)}
      }
      const copy=q('#copy')
      let feedback
      copy.onclick=async()=>{
        clearTimeout(feedback)
        try{
          await navigator.clipboard.writeText(jobs.get(id).text)
          copy.dataset.state='done'
          copy.title='Copiado'
          copy.setAttribute('aria-label','Copiado')
        }catch{
          copy.dataset.state='error'
          q('span').textContent='Selecione o texto'
        }
        feedback=setTimeout(()=>{
          delete copy.dataset.state
          copy.title='Copiar transcrição'
          copy.setAttribute('aria-label','Copiar')
          q('span').textContent='≋ VoiceNote'
        },1800)
      }
      q('#retry').onclick=()=>request({row,id})
      q('#pick').onclick=()=>q('input').click()
      q('input').onchange=e=>{
        const file=e.target.files[0]
        e.target.value=''
        if(file&&valid({row,id}))start({row,id},null,file)
      }
      const layout=attach(row,host)
      views.set(row,{id,host,q,...layout})
    }
    const {q}=views.get(row)
    q('p').textContent=job.text||job.error||''
    q('p').hidden=!!job.fold||!!job.status
    q('span').textContent=job.status||'≋ VoiceNote'
    q('#copy').hidden=!job.text||!!job.fold
    q('#fold').hidden=!job.text
    const fold=q('#fold')
    fold.title=job.fold?'Mostrar transcrição':'Recolher'
    fold.setAttribute('aria-label',fold.title)
    fold.setAttribute('aria-expanded',String(!job.fold))
    q('#retry').hidden=q('#pick').hidden=!job.error
    views.get(row).fit()
  }
  // Virtualized messages can disappear or reuse their row while a job runs.
  new MutationObserver(records=>{
    if(!jobs.size)return
    for(const record of records){
      if(record.type!=='attributes')continue
      const row=record.target,view=views.get(row)
      if(view&&view.id!==row.dataset.id){view.dispose();views.delete(row)}
    }
    if(paintFrame)return
    paintFrame=requestAnimationFrame(()=>{
      paintFrame=0
      for(const row of document.querySelectorAll(rowSelector)){
        const view=views.get(row),job=jobs.get(row.dataset.id)
        if(!view&&!job)continue
        if(!job||!isAudio(row)||view?.id!==row.dataset.id){
          view?.dispose()

          views.delete(row)
        }
        if(job&&!views.get(row)?.host.isConnected&&isAudio(row))render(row,job)
      }
    })
  }).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['data-id']})
})()

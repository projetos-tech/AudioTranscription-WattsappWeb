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

  // Measure the visible player, excluding the chat gutter, avatar and reaction bar.
  function frameFor(row){
    const anchor=own(row,audioIcon+',audio').find(el=>el.getClientRects().length)||playButton(row)
    let candidate
    for(let node=anchor;node&&node!==row;node=node.parentElement){
      const box=node.getBoundingClientRect()
      if(box.width<150||box.height<32)continue
      const css=getComputedStyle(node)
      if(css.backgroundColor!=='rgba(0, 0, 0, 0)'&&css.backgroundColor!=='transparent')return node
      if(node.matches('.copyable-text,[data-testid="msg-container"],[data-testid="audio-message"],[data-testid="ptt-message"]'))candidate=node
      else if(!candidate&&box.width<=420)candidate=node
    }
    return candidate||row
  }
  const layouts=new WeakMap()
  const resize=new ResizeObserver(entries=>{
    for(const {target} of entries)layouts.get(target)?.()
  })
  function attach(row,host,id){
    const frame=frameFor(row)
    const sent=row.closest('.message-out')||row.querySelector('.message-out')||id.startsWith('true_')
    const css=getComputedStyle(frame)
    // A normal block or vertical flex bubble can grow with the transcript.
    // Fixed-height players and horizontal controls must keep their original layout.
    const inside=frame!==row&&frame.matches('.copyable-text,[data-testid="msg-container"]')&&
      (css.display==='block'||(css.display==='flex'&&css.flexDirection==='column'))&&
      css.overflowY==='visible'&&css.maxHeight==='none'&&!frame.style.height
    if(inside){
      host.style.cssText='width:0;min-width:100%;align-self:stretch'
      frame.append(host)
      return ()=>{}
    }
    let parent=frame
    while(parent!==row){
      const style=getComputedStyle(parent.parentElement)
      if(style.display==='block'||(style.display==='flex'&&style.flexDirection==='column'))break
      parent=parent.parentElement
    }
    if(parent===row)row.append(host)
    else parent.after(host)
    host.style.cssText='margin:0;align-self:flex-start;position:relative;border-radius:0 0 8px 8px'
    let offset=0
    function align(){
      if(!host.isConnected||!frame.isConnected)return
      const box=frame.getBoundingClientRect()
      const width=frame===row?Math.min(340,box.width):box.width
      host.style.width=width+'px'
      const left=frame===row&&sent?box.right-width:box.left
      offset+=left-host.getBoundingClientRect().left
      host.style.left=offset+'px'
      const bg=getComputedStyle(frame).backgroundColor
      host.style.backgroundColor=bg==='rgba(0, 0, 0, 0)'?
        (sent?'var(--outgoing-background,inherit)':'var(--incoming-background,inherit)'):bg
    }
    for(const el of new Set([frame,row,host])){
      layouts.set(el,align)
      resize.observe(el)
    }
    align()
    return ()=>{
      for(const el of [frame,row,host]){
        if(layouts.get(el)===align){resize.unobserve(el);layouts.delete(el)}
      }
    }
  }
  function render(row,job){
    const id=row.dataset.id
    const prev=views.get(row)
    let host=prev?.host
    if(!host?.isConnected||prev.id!==id){
      prev?.dispose()
      host?.remove()
      host=document.createElement('div')
      host.dataset.vnInline=''
      const root=host.attachShadow({mode:'closed'})
      root.innerHTML=`<style>
        :host{display:block;clear:both;box-sizing:border-box;flex:none;min-width:0;
          max-width:none;color:inherit;font:inherit;cursor:auto}
        article{border-top:1px solid color-mix(in srgb,currentColor 15%,transparent);
          padding:7px 10px 5px;margin-top:5px;text-align:start}
        p{font-size:14px;line-height:1.45;margin:0 0 4px;white-space:pre-wrap;
          overflow-wrap:anywhere;user-select:text;cursor:text}
        footer{display:flex;flex-wrap:wrap;gap:6px;align-items:center;font:12px/1.4 system-ui}
        span{opacity:.72;margin-inline-end:auto}
        button{color:inherit;background:none;border:none;font:inherit;padding:4px;cursor:pointer;border-radius:6px}
        button:hover{background:color-mix(in srgb,currentColor 9%,transparent)}
        [hidden]{display:none}
      </style><article><p dir="auto"></p><footer><span role="status"></span>
      <button id="copy">Copiar</button><button id="fold"></button>
      <button id="retry">Tentar novamente</button><button id="pick">Arquivo</button>
      <input type="file" hidden accept="audio/*,.ogg,.opus"></footer></article>`
      const q=s=>root.querySelector(s)
      for(const ev of ['click','pointerdown','mousedown','dblclick'])host.addEventListener(ev,e=>e.stopPropagation())
      q('#fold').onclick=()=>{
        const j=jobs.get(id)
        if(j&&row.dataset.id===id){j.fold=!j.fold;render(row,j)}
      }
      q('#copy').onclick=async()=>{
        try{await navigator.clipboard.writeText(jobs.get(id).text);q('#copy').textContent='Copiado'}
        catch{q('#copy').textContent='Selecione o texto'}
        setTimeout(()=>q('#copy').textContent='Copiar',1800)
      }
      q('#retry').onclick=()=>request({row,id})
      q('#pick').onclick=()=>q('input').click()
      q('input').onchange=e=>{
        const file=e.target.files[0]
        e.target.value=''
        if(file&&valid({row,id}))start({row,id},null,file)
      }
      const dispose=attach(row,host,id)
      views.set(row,{id,host,q,dispose})
    }
    const {q}=views.get(row)
    q('p').textContent=job.text||job.error||''
    q('p').hidden=!!job.fold||!!job.status
    q('span').textContent=job.status||'≋ VoiceNote'
    q('#copy').hidden=!job.text||!!job.fold
    q('#fold').hidden=!job.text
    q('#fold').textContent=job.fold?'Mostrar transcrição':'Recolher'
    q('#retry').hidden=q('#pick').hidden=!job.error
  }
  // Virtualized messages can disappear or reuse their row while a job runs.
  new MutationObserver(records=>{
    if(!jobs.size)return
    for(const record of records){
      if(record.type!=='attributes')continue
      const row=record.target,view=views.get(row)
      if(view&&view.id!==row.dataset.id){view.dispose();view.host.remove();views.delete(row)}
    }
    if(paintFrame)return
    paintFrame=requestAnimationFrame(()=>{
      paintFrame=0
      for(const row of document.querySelectorAll(rowSelector)){
        const view=views.get(row),job=jobs.get(row.dataset.id)
        if(!view&&!job)continue
        if(!job||!isAudio(row)||view?.id!==row.dataset.id){
          view?.dispose()
          view?.host.remove()
          views.delete(row)
        }
        if(job&&!views.get(row)?.host.isConnected&&isAudio(row))render(row,job)
      }
    })
  }).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['data-id']})
})()



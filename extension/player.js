// Runs in the page's JS world. No extension API, no audio bytes or chat history.
(()=>{
  const active='[data-icon="audio-pause"],[data-icon="pause"],[data-icon="pause-filled"],[data-testid="audio-pause"]'
  const controls='[data-icon="audio-play"],[data-testid="audio-play"],[data-icon="play"],[data-icon="play-filled"],[data-icon="ptt-play"]'
  const byRow=new WeakMap()
  const watched=new WeakSet()
  let intent
  const isNote=row=>row && !row.querySelector('video,[data-icon*="view-once"]')
  const pausedButton=row=>row.querySelector(active)||[...row.querySelectorAll('[aria-label]')].some(el=>/^(pausar|pause)\b/i.test(el.ariaLabel||el.getAttribute('aria-label')))
  function arm(row){
    if(!isNote(row))return
    intent={row,id:row.dataset.id,until:performance.now()+10000}
  }
  document.addEventListener('click',e=>{
    if(!e.isTrusted)return
    const button=e.target.closest('button,[role="button"],[aria-label]')||e.target
    const row=button.closest('[data-id]')
    if(!row||button.closest('blockquote,[data-testid*="quoted"]'))return
    if(button.matches(controls)||button.querySelector(controls)||e.target.closest(controls)||
      /^(reproduzir|play|tocar|ouvir)\b/i.test(button.getAttribute('aria-label')||''))arm(row)
    else if(intent?.row!==row)intent=null
  },true)
  function playing(el){
    if(!(el instanceof HTMLAudioElement))return
    const src=el.currentSrc||el.src
    if(!src.startsWith('blob:'+location.origin+'/'))return
    const row=el.closest('[data-id]')
    let t=intent
    if(row&&isNote(row))t={row,id:row.dataset.id,until:Infinity}
    if(!t||!t.id||!t.row.isConnected||t.row.dataset.id!==t.id||performance.now()>t.until)return
    const save=()=>{
      if(!row && (intent!==t||!pausedButton(t.row)))return false
      if(t.row.dataset.id!==t.id||el.paused||(el.currentSrc||el.src)!==src)return false
      byRow.set(t.row,{id:t.id,src,until:performance.now()+300000})
      if(intent===t)intent=null
      return true
    }
    if(!save())for(const ms of [100,400,1000])setTimeout(save,ms)
  }
  document.addEventListener('playing',e=>playing(e.target),true)
  // Detached new Audio() instances never bubble playback events to document.
  const original=HTMLMediaElement.prototype.play
  HTMLMediaElement.prototype.play=function play(){
    if(this instanceof HTMLAudioElement&&!watched.has(this)){
      watched.add(this)
      this.addEventListener('playing',()=>playing(this))
    }
    return Reflect.apply(original,this,arguments)
  }
  document.addEventListener('vn-request-player',e=>{
    const row=e.target
    if(!(row instanceof HTMLElement)||!row.matches('[data-id]')||!isNote(row))return
    const item=byRow.get(row)
    if(item&&item.id===row.dataset.id&&item.until>performance.now())
      row.dispatchEvent(new CustomEvent('vn-player-source',{detail:item.src}))
  },true)
})()

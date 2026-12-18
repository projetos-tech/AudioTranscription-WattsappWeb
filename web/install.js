(() => {
  const ua=navigator.userAgent
  const mobile=/Android|iPhone|iPad|iPod|Mobile/i.test(ua) ||
    (navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)
  const ff=ua.match(/Firefox\/(\d+)/)
  const chrome=!/Edg\/|OPR\/|SamsungBrowser|Chromium\//.test(ua)&&ua.match(/Chrome\/(\d+)/)
  const detected=mobile?'':ff?'firefox':chrome?'chrome':''
  const names={firefox:'Firefox',chrome:'Chrome'}
  const nav=document.querySelector('#install')
  if(nav){
    nav.textContent=detected?'Instalar no '+names[detected]:'Instalar extensão'
    return
  }
  const manual=new URLSearchParams(location.search).get('browser')
  const choice=Object.hasOwn(names,manual)?manual:detected
  const hint=document.querySelector('#hint')
  if(mobile)hint.textContent='A extensão requer um computador. Neste dispositivo, use o VoiceNote no navegador ou consulte o guia para outro dispositivo.'
  else if(!choice)hint.textContent='Escolha o navegador do computador em que deseja instalar o VoiceNote.'
  else if(choice===detected&&Number((ff||chrome)[1])<140)hint.textContent='Atualize o '+names[choice]+' para a versão 140 ou superior antes de instalar.'
  else hint.hidden=true
  for(const el of document.querySelectorAll('[data-guide]'))el.hidden=choice!==el.dataset.guide
  for(const el of document.querySelectorAll('[data-choice]')){
    if(el.dataset.choice===choice)el.setAttribute('aria-current','page')
  }
  for(const el of document.querySelectorAll('[data-guide-common]'))el.hidden=!choice
  if(choice)document.title='Instalar o VoiceNote no '+names[choice]
})()

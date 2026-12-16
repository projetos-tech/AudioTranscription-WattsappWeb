browser.browserAction.onClicked.addListener(() =>
  browser.tabs.create({url:browser.runtime.getURL('file.html')}))

browser.runtime.onMessage.addListener(msg=>{
  if(msg.kind==='local') return localAudio(msg.data,msg.model==='small'?'small':'base')
})

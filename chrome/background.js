chrome.action.onClicked.addListener(()=>chrome.tabs.create({url:chrome.runtime.getURL('file.html')}))
let creating
async function prepare(){
  const url=chrome.runtime.getURL('offscreen.html')
  if((await chrome.runtime.getContexts({documentUrls:[url]})).length)return
  creating ??= chrome.offscreen.createDocument({
    url, reasons:['WORKERS'],
    justification:'Executar o Whisper Base em um worker local para transcrever o áudio escolhido.'
  }).finally(()=>{creating=null})
  await creating
}
chrome.runtime.onMessage.addListener((msg,sender,reply)=>{
  if(msg?.kind!=='prepare'||sender.origin!=='https://web.whatsapp.com')return
  prepare().then(()=>reply({ok:true}),e=>reply({error:e.message}))
  return true
})

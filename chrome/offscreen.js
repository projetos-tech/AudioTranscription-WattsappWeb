chrome.runtime.onMessage.addListener((msg,sender,reply)=>{
  if(msg?.kind!=='local'||sender.origin!=='https://web.whatsapp.com'||sender.id!==chrome.runtime.id)return
  try{
    if(typeof msg.data!=='string'||msg.data.length>32000000)throw Error('Áudio inválido.')
    const bytes=Uint8Array.fromBase64(msg.data)
    localAudio(bytes.buffer).then(reply,e=>reply({error:e.message}))
    return true
  }catch(e){reply({error:e.message})}
})

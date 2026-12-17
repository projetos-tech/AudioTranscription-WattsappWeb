async function transcribeLocal(blob){
  // Chrome serializes runtime messages as JSON. 24 MB encodes to 32 MB.
  const data=new Uint8Array(await blob.arrayBuffer()).toBase64()
  const ready=await chrome.runtime.sendMessage({kind:'prepare'})
  if(!ready?.ok)throw Error(ready?.error||'Não foi possível iniciar o Whisper.')
  return chrome.runtime.sendMessage({kind:'local',data})
}

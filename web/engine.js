let worker
function stop(){
  worker?.terminate()
  worker=null
}
async function localAudio(data,model,progress){
  const audio=await new OfflineAudioContext(1,1,16000).decodeAudioData(data)
  if(audio.duration>600)throw Error('Divida o áudio em trechos de até 10 minutos.')
  const samples=new Float32Array(audio.length)
  for(let c=0;c<audio.numberOfChannels;c++){
    const channel=audio.getChannelData(c)
    for(let i=0;i<samples.length;i++)samples[i]+=channel[i]/audio.numberOfChannels
  }
  return new Promise((resolve,reject)=>{
    worker=new Worker('./worker.js?v=medium1',{type:'module'})
    const timer=setTimeout(()=>finish({error:'Tempo esgotado. Tente um trecho menor ou o Base.'}),900000)
    function finish(result){
      clearTimeout(timer)
      stop()
      if(result.error)reject(Error(result.error))
      else resolve(result)
    }
    worker.onmessage=({data})=>data.message?progress(data.message):finish(data)
    worker.onerror=()=>finish({error:'Falha ao iniciar o modelo. Recarregue a página ou use o Base.'})
    worker.postMessage({samples,model},[samples.buffer])
  })
}
addEventListener('pagehide',stop)

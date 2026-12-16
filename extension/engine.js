async function portableWorker(){
  if(!globalThis.voiceAssets){
    await new Promise((resolve,reject)=>{
      const script=document.createElement('script')
      script.src='vendor/portable.js'
      script.onload=resolve
      script.onerror=()=>reject(Error('Extraia o ZIP completo da versão 0.4.1 e abra extension/file.html. A pasta vendor precisa estar ao lado dele.'))
      document.head.append(script)
    })
  }
  const bundle=globalThis.voiceAssets
  const lib=URL.createObjectURL(new Blob([Uint8Array.from(atob(bundle.lib),ch=>ch.charCodeAt(0))],{type:'text/javascript'}))
  const src=URL.createObjectURL(new Blob([bundle.worker.replace('./vendor/transformers.min.js',lib)],{type:'text/javascript'}))
  const instance=new Worker(src,{type:'module'})
  instance.urls=[lib,src]
  instance.postMessage({assets:bundle.assets})
  return instance
}

let currentModel, worker, idle, busy=false

function stop(){
  worker?.terminate()
  for(const url of worker?.urls||[]) URL.revokeObjectURL(url)
  worker=null
}

async function recognize(samples,model){
  if(currentModel!==model)stop()
  currentModel=model
  if(!worker && location.protocol!=='moz-extension:') worker=await portableWorker()
  return new Promise((resolve,reject)=>{
    worker ??= new Worker(browser.runtime.getURL('worker.js'), {type:'module'})
    const timer=setTimeout(()=>{
      stop()
      reject(Error('Tempo esgotado. Tente um áudio mais curto.'))
    }, 900000)
    worker.onmessage=({data})=>{
      clearTimeout(timer)
      if(data.error) stop()
      resolve(data)
    }
    worker.onerror=e=>{
      clearTimeout(timer)
      stop()
      reject(Error(e.message || 'Confira se o pacote contém a pasta vendor.'))
    }
    worker.postMessage({samples,model},[samples.buffer])
  })
}

async function localAudio(data,model='base'){
  if(busy) return {error:'Outra transcrição está em andamento. Aguarde e tente novamente.'}
  if(!(data instanceof ArrayBuffer) || !data.byteLength || data.byteLength>24000000)
    return {error:'Selecione um áudio de até 24 MB.'}
  busy=true
  clearTimeout(idle)
  try{
    const decoder=new OfflineAudioContext(1,1,16000)
    const audio=await decoder.decodeAudioData(data)
    if(audio.duration>600) throw Error('Divida o áudio em trechos de até 10 minutos.')
    const samples=new Float32Array(audio.length)
    for(let c=0;c<audio.numberOfChannels;c++){
      const channel=audio.getChannelData(c)
      for(let i=0;i<samples.length;i++) samples[i]+=channel[i]/audio.numberOfChannels
    }
    return await recognize(samples,model)
  }catch(e){
    return {error:e.name==='EncodingError'?'O Firefox não conseguiu ler o áudio. Tente OGG/Opus ou WAV.':e.message}
  }finally{
    busy=false
    idle=setTimeout(stop,120000)
  }
}

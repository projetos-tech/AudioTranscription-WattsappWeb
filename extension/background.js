browser.browserAction.onClicked.addListener(() =>
  browser.tabs.create({url:browser.runtime.getURL('file.html')}))

let worker, idle, busy=false

function stop(){
  worker?.terminate()
  worker=null
}

function recognize(samples){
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
    worker.postMessage(samples,[samples.buffer])
  })
}

async function local(data){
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
    return await recognize(samples)
  }catch(e){
    return {error:e.name==='EncodingError'?'O Firefox não conseguiu ler o áudio. Tente OGG/Opus ou WAV.':e.message}
  }finally{
    busy=false
    idle=setTimeout(stop,120000)
  }
}

browser.runtime.onMessage.addListener(msg=>{
  if(msg.kind==='local') return local(msg.data)
})

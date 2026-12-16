import {env,pipeline} from './vendor/transformers.min.js'

env.allowRemoteModels=false
env.useBrowserCache=false
env.localModelPath=new URL('./vendor/',self.location.href).href
env.backends.onnx.wasm.wasmPaths=env.localModelPath
env.backends.onnx.wasm.numThreads=1

let model
self.onmessage=async ({data})=>{
  const {samples,model:choice}=data
  try{
    model ??= await pipeline('automatic-speech-recognition',choice,{quantized:true})
    const result=await model(samples,{
      language:'portuguese', task:'transcribe', chunk_length_s:30, stride_length_s:5
    })
    if(/(?:\b([\p{L}]+)[\s,.!?-]+)(?:\1[\s,.!?-]+){9}/iu.test(result.text))
      throw Error('Repetição excessiva. Experimente o outro modelo.')
    self.postMessage({text:result.text.trim() || 'Nenhuma fala reconhecida.'})
  }catch(e){
    self.postMessage({error:'Falha no Whisper local. Confira o pacote completo. '+e.message})
  }
}

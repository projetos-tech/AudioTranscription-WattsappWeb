import {env,pipeline} from './vendor/transformers.min.js'
env.allowRemoteModels=false
env.useBrowserCache=false
env.localModelPath=new URL('./vendor/',self.location.href).href
env.backends.onnx.wasm.wasmPaths=env.localModelPath
env.backends.onnx.wasm.numThreads=1

const request=self.fetch.bind(self)
const step=32*1024*1024
const sizes={'encoder_model_quantized.onnx':313468028,'decoder_model_merged_quantized.onnx':462661606}
const total=Object.values(sizes).reduce((a,b)=>a+b)
let loaded=0
const status=message=>self.postMessage({message})
// Only static model fragments may enter Cache Storage.
async function fragment(url,expected){
  let cache
  try{
    cache=await caches.open('voicenote-medium-8c5b9088')
    const hit=await cache.match(url)
    if(hit){
      const bytes=await hit.arrayBuffer()
      if(bytes.byteLength===expected)return bytes
    }
  }catch{}
  const response=await request(url)
  if(!response.ok)throw Error('Falha ao baixar o modelo. Confira a conexão e tente novamente.')
  const bytes=await response.arrayBuffer()
  if(bytes.byteLength!==expected)throw Error('Download incompleto. Tente novamente.')
  try{await cache?.put(url,new Response(bytes))}catch{}
  return bytes
}
self.fetch=async (resource,opts)=>{
  const url=new URL(resource.url||resource,self.location.href)
  const size=sizes[url.pathname.split('/').pop()]
  if(!url.href.startsWith(env.localModelPath+'medium/onnx/')||!size)return request(resource,opts)
  let offset=0
  return new Response(new ReadableStream({
    async pull(controller){
      const bytes=await fragment(url.href+'.'+offset/step,Math.min(step,size-offset))
      offset+=bytes.byteLength
      loaded+=bytes.byteLength
      status('Carregando Whisper Medium · '+Math.floor(100*loaded/total)+'%')
      controller.enqueue(new Uint8Array(bytes))
      if(offset===size)controller.close()
    }
  }),{headers:{'Content-Length':String(size)}})
}

self.onmessage=async ({data:{samples,model}})=>{
  try{
    const recognize=await pipeline('automatic-speech-recognition',model,{quantized:true,progress_callback:()=>{}})
    status('Transcrevendo no dispositivo…')
    const result=await recognize(samples,{language:'portuguese',task:'transcribe',chunk_length_s:30,stride_length_s:5})
    const text=result.text.trim()
    if(!text||/(?:\b([\p{L}]+)[\s,.!?-]+)(?:\1[\s,.!?-]+){9}/iu.test(text))
      throw Error('Não foi possível reconhecer a fala com confiança. Tente um trecho mais curto ou outro modelo.')
    self.postMessage({text})
  }catch(e){self.postMessage({error:e.message||'Falha no modelo. Tente a opção Base.'})}
  finally{samples.fill(0)}
}

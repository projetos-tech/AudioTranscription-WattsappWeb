import {step,sizes} from './weights.js'

// Only reassemble our two bundled weight files. No web requests or persistent cache.
const request=self.fetch.bind(self)
const root=new URL('./vendor/small/',self.location.href).href
self.fetch=async(resource,options)=>{
  const url=new URL(resource.url||resource,self.location.href).href
  const file=url.slice(root.length)
  if(!url.startsWith(root)||!Object.hasOwn(sizes,file))return request(resource,options)
  const size=sizes[file]
  let offset=0
  return new Response(new ReadableStream({
    async pull(controller){
      const response=await request(url+'.'+offset/step+'.gz')
      if(!response.ok)throw Error('Parte do modelo indisponível.')
      const stream=response.body.pipeThrough(new DecompressionStream('gzip'))
      const bytes=new Uint8Array(await new Response(stream).arrayBuffer())
      if(bytes.length!==Math.min(step,size-offset))throw Error('Modelo incompleto.')
      offset+=bytes.length
      controller.enqueue(bytes)
      if(offset===size)controller.close()
    }
  }),{headers:{'Content-Length':String(size),'Content-Type':'application/octet-stream'}})
}

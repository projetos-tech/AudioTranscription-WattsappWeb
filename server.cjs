const http = require('node:http')
const key = process.env.GROQ_API_KEY?.trim()
const host = '127.0.0.1:48372'
const server = http.createServer(async (req,res)=>{
  const send = (status,data)=>res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'}).end(JSON.stringify(data))
  if(req.headers.host!==host) return send(403,{error:'Host inválido'})
  if(req.method==='GET' && ['/','/manual.js','/engine.js','/vendor/portable.js'].includes(req.url)){
    const html=req.url==='/'
    res.writeHead(200,{'Content-Type':(html?'text/html':'application/javascript')+'; charset=utf-8','Cache-Control':'no-store','Content-Security-Policy':"default-src 'self'; script-src 'self' blob: 'wasm-unsafe-eval'; worker-src 'self' blob:; style-src 'unsafe-inline'; frame-ancestors 'none'"})
    return res.end(require('node:fs').readFileSync(__dirname+'/extension/'+(html?'file.html':req.url.slice(1))))
  }
  if( req.headers['x-voicenote']!=='1' ||
    (req.headers.origin && req.headers.origin!==`http://${host}` && !req.headers.origin.startsWith('moz-extension://'))) return send(403,{error:'Forbidden'})
  if(req.url==='/status') return send(200,{demo:!key,language:'pt-BR'})
  const match=/^\/transcribe\/(ogg|mp3|wav|mp4|m4a|webm|flac)$/.exec(req.url)
  if(req.method!=='POST'||!match) return send(400,{error:'Formato não aceito'})
  const size=Number(req.headers['content-length'])
  if(!(size>0 && size<=24000000)) return send(413,{error:'Escolha um áudio de até 24 MB.'})
  try {
    const chunks=[]
    for await(const chunk of req) chunks.push(chunk)
    if(!key) return send(503,{error:'Modo demonstração. Reinicie o Start.cmd com uma chave da Groq.'})
    
    const form=new FormData()
    form.append('file',new Blob(chunks),'note.'+match[1])
    form.append('model','whisper-large-v3-turbo')
    form.append('language','pt')
    form.append('prompt','Transcrição em português do Brasil, com pontuação e ortografia brasileiras.')
    const r=await fetch('https://api.groq.com/openai/v1/audio/transcriptions',{method:'POST',headers:{Authorization:'Bearer '+key},body:form,signal:AbortSignal.timeout(120000)})
    if(!r.ok) return send(502,{error:'Groq HTTP '+r.status+' · '+(r.status===401?'Confira sua chave.':r.status===429?'Tente novamente mais tarde.':'Verifique o formato e os limites da conta.')})
    send(200,{text:(await r.json()).text?.trim()||'Nenhuma fala detectada.'})
  } catch {send(502,{error:'Falha na conexão com a Groq.'})}
})
module.exports=server
if(require.main===module) server.listen(48372,'127.0.0.1',()=>console.log('VoiceNote · http://'+host+' · '+(key?'Groq':'Demonstração')+' · Ctrl+C para sair'))

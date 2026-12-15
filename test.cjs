const assert=require('node:assert/strict')
const httpFetch=global.fetch
process.env.GROQ_API_KEY='mock'
global.fetch=async(url,{body})=>{
  assert.equal(url,'https://api.groq.com/openai/v1/audio/transcriptions')
  assert.equal(body.get('language'),'pt')
  assert.match(body.get('prompt'),/Brasil/)
  assert.equal(body.get('file').name,'note.ogg')
  assert.equal(body.get('file').size,4)
  return Response.json({text:'Olá, mundo!'})
}
const server=require('./server.cjs')
server.listen(48372,'127.0.0.1',async()=>{
  try{
    const base='http://127.0.0.1:48372'
    const headers={'X-VoiceNote':'1',Origin:base}
    assert.match(await (await httpFetch(base)).text(),/Transcrever/)
    assert.equal((await httpFetch(base+'/status')).status,403)
    assert.equal((await (await httpFetch(base+'/status',{headers})).json()).language,'pt-BR')
    const r=await httpFetch(base+'/transcribe/ogg',{method:'POST',body:'OggS',headers})
    assert.deepEqual(await r.json(),{text:'Olá, mundo!'})
    console.log('OK')
  }finally{server.close()}
})


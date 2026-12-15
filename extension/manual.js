const $=s=>document.querySelector(s)
const input=$('input'), out=$('output'), go=$('#go'), retry=$('#retry'), copy=$('#copy')
const mode=$('#mode')
const extension=location.protocol==='moz-extension:'
if(!extension){mode.value='cloud';mode.disabled=true}
else mode.value='local'
let ready=false
const local='http://127.0.0.1:48372'
async function api(path,body){
  const r=await fetch(local+path,{method:body?'POST':'GET',body,headers:{'X-VoiceNote':'1'},signal:AbortSignal.timeout(body?130000:4500)})
  const result=await r.json()
  if(!r.ok||result.error)throw Error(result.error||'Erro HTTP '+r.status)
  return result
}
function update(){go.disabled=!ready||!input.files.length}
async function check(){
  ready=false
  update()
  retry.disabled=true
  const label=$('#status')
  retry.hidden=mode.value==='local'
  go.textContent=retry.hidden?'Transcrever localmente':'Enviar à Groq e transcrever'
  if(retry.hidden){
    label.textContent='Offline · O áudio fica neste computador. Até 10 minutos por arquivo.'
    ready=true
    update()
    return
  }
  mode.disabled=true
  label.textContent='Verificando serviço local…'
  try{
    if(![local,'moz-extension:'].some(prefix=>location.href.startsWith(prefix)))throw Error()
    const data=await api('/status')
    ready=data.demo===false && data.language==='pt-BR'
    label.textContent=ready?'Serviço conectado · chave configurada':data.language!=='pt-BR'?'Feche a versão anterior e execute o novo Start.cmd.':'Modo demonstração. Feche o serviço e reinicie Start.cmd com sua chave da Groq para transcrever.'
  }catch{label.textContent='Serviço indisponível. Execute Start.cmd e abra '+local+' pelo navegador.'}
  mode.disabled=!extension
  retry.disabled=false
  update()
}
mode.onchange=()=>{out.textContent='';copy.hidden=true;check()}
retry.onclick=check
input.onchange=()=>{out.textContent='';copy.hidden=true;update()}
go.onclick=async()=>{
  const file=input.files[0]
  if(!file||!ready)return
  mode.disabled=input.disabled=go.disabled=retry.disabled=copy.hidden=true
  out.textContent='Transcrevendo…'
  try{
    if(!file.size||file.size>24000000)throw Error('Selecione um áudio de até 24 MB.')
    if(mode.value==='local'){
      out.textContent='Carregando o Whisper e transcrevendo neste computador…'
      const result=await browser.runtime.sendMessage({kind:'local',data:await file.arrayBuffer()})
      if(result.error)throw Error(result.error)
      out.textContent=result.text
      copy.hidden=false
      copy.textContent='Copiar texto'
      return
    }
    const ext=file.name.split('.').pop().toLowerCase().replace(/^opus$/,'ogg')
    if(!/^(ogg|mp3|wav|mp4|m4a|webm|flac)$/.test(ext))throw Error('Formato não aceito. Use OGG, Opus, MP3, WAV, MP4, M4A, WebM ou FLAC.')
    const result=await api('/transcribe/'+ext,file)
    out.textContent=result.text
    copy.hidden=false
    copy.textContent='Copiar texto'
  }catch(e){out.textContent=e instanceof TypeError?'Conexão interrompida. Confira o Start.cmd.':e.message}
  finally{mode.disabled=!extension;input.disabled=retry.disabled=false;update()}
}
copy.onclick=async()=>{try{await navigator.clipboard.writeText(out.textContent);copy.textContent='Copiado'}catch{copy.textContent='Selecione o texto para copiar'}}
check()

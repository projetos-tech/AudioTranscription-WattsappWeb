const input=document.querySelector('input')
const go=document.querySelector('#go')
const copy=document.querySelector('#copy')
const out=document.querySelector('output')
input.onchange=()=>{
  go.disabled=!input.files.length
  copy.hidden=true
  out.textContent=''
}
go.onclick=async()=>{
  const file=input.files[0]
  if(!file)return
  input.disabled=go.disabled=copy.hidden=true
  go.textContent='Transcrevendo…'
  out.textContent='Preparando o modelo e lendo o áudio. Mantenha esta aba aberta.'
  try{
    if(!file.size||file.size>24000000)throw Error('Escolha um arquivo de áudio de até 24 MB.')
    const result=await localAudio(await file.arrayBuffer())
    if(result.error)throw Error(result.error)
    out.textContent=result.text
    copy.hidden=false
    copy.textContent='Copiar texto'
  }catch(e){out.textContent=e.message}
  finally{input.disabled=go.disabled=false;go.textContent='Transcrever áudio'}
}
copy.onclick=async()=>{
  try{await navigator.clipboard.writeText(out.textContent);copy.textContent='Copiado'}
  catch{copy.textContent='Selecione o texto para copiar'}
}

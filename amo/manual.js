const input=document.querySelector('input')
const go=document.querySelector('#go')
const out=document.querySelector('output')
const copy=document.querySelector('#copy')
input.onchange=()=>{
  go.disabled=!input.files.length
  out.textContent=''
  copy.hidden=true
}
go.onclick=async()=>{
  const file=input.files[0]
  if(!file)return
  go.disabled=input.disabled=copy.hidden=true
  out.textContent='Transcrevendo neste dispositivo…'
  try{
    if(!file.size||file.size>24000000)throw Error('Escolha um áudio de até 24 MB.')
    const result=await localAudio(await file.arrayBuffer())
    if(result.error)throw Error(result.error)
    out.textContent=result.text
    copy.hidden=false
    copy.textContent='Copiar texto'
  }catch(e){out.textContent=e.message}
  finally{input.disabled=go.disabled=false}
}
copy.onclick=async()=>{
  try{await navigator.clipboard.writeText(out.textContent);copy.textContent='Copiado'}
  catch{copy.textContent='Selecione o texto'}
}

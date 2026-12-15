browser.browserAction.onClicked.addListener(()=>browser.tabs.create({url:browser.runtime.getURL('file.html')}))
browser.runtime.onMessage.addListener(async ({data,ext})=>{
  try {
    const options={headers:{'X-VoiceNote':'1'}}
    if(data) Object.assign(options,{method:'POST',body:data})
    const r=await fetch('http://127.0.0.1:48372/'+(data?'transcribe/'+ext:'status'),options)
    return await r.json()
  } catch {return {error:'Execute Start.cmd e tente novamente.'}}
})

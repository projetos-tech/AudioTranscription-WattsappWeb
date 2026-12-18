const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp')
const {execFileSync}=require('node:child_process')
process.chdir(path.resolve(__dirname,'..'))
async function build(){
  const dir=fs.mkdtempSync(path.resolve('build-'))
  for(const file of ['extension','amo','build.mjs','checksums.json','LICENSE','THIRD_PARTY.md'])
    fs.cpSync(file,path.join(dir,file),{recursive:true,filter:p=>path.basename(p)!=="vendor"})
  execFileSync(process.execPath,[path.join(dir,'amo/build.mjs'),path.resolve(process.argv[2]||'.cache/whisper-small')],{stdio:'inherit'})
  const out=path.join(dir,'amo-dist')
  const icons={}
  for(const size of [16,32,48,128]){
    icons[size]='icon'+size+'.png'
    await sharp('amo/icon.svg',{density:384}).resize(size).png().toFile(path.join(out,icons[size]))
  }
  for(const f of ['background.js','client.js','offscreen.html','offscreen.js'])fs.copyFileSync('chrome/'+f,path.join(out,f))
  const read=f=>fs.readFileSync(path.join(out,f),'utf8')
  const write=(f,s)=>fs.writeFileSync(path.join(out,f),s)
  const original=JSON.parse(read('manifest.json'))
  const scripts=original.content_scripts
  scripts[0].js.unshift('client.js')
  write('manifest.json',JSON.stringify({
    manifest_version:3,name:original.name,version:original.version,minimum_chrome_version:'140',
    description:'Transcreva áudios do WhatsApp Web em português com Whisper Small. Processamento local, gratuito e de código aberto.',
    icons,action:{default_icon:icons,default_title:'VoiceNote · Abrir áudio'},
    permissions:['offscreen','storage'],background:{service_worker:'background.js'},content_scripts:scripts,
    content_security_policy:{extension_pages:"script-src 'self' 'wasm-unsafe-eval'; object-src 'none'; worker-src 'self'; connect-src 'self'"}
  },null,2))
  write('engine.js',read('engine.js').replaceAll('browser.runtime','chrome.runtime').replaceAll('Firefox','Chrome'))
  write('notes.js',read('notes.js').replace('Firefox content','Chrome content').replace("browser.runtime.sendMessage({kind:'local',data:await blob.arrayBuffer()})",'transcribeLocal(blob)'))
  if(read('notes.js').includes('browser.runtime'))throw Error('Unexpected Firefox code')
  fs.unlinkSync(path.join(out,'icon.svg'))
  fs.renameSync(out,path.resolve('chrome-dist'))
  fs.rmSync(dir,{recursive:true})
}
build().catch(e=>{console.error(e);process.exitCode=1})





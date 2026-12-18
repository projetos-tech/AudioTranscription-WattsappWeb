import {gzipSync,gunzipSync} from 'node:zlib'
import {readFileSync,writeFileSync,cpSync,mkdirSync,existsSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('../',import.meta.url)))
if(existsSync('amo-dist'))throw Error('Use a clean directory without amo-dist.')
execFileSync(process.execPath,['build.mjs',process.argv[2]||'.cache/whisper-small','--small-only'],{stdio:'inherit'})
mkdirSync('amo-dist')
const read=name=>readFileSync('extension/'+name,'utf8').replaceAll('\r','')
const put=(name,data)=>writeFileSync('amo-dist/'+name,data.trimEnd()+'\n')
const m=JSON.parse(read('manifest.json'))
m.name='VoiceNote – Transcrição de áudio'
m.description='Transcreva áudios do WhatsApp Web em português com o Whisper Small no próprio dispositivo. Gratuito e de código aberto.'
m.version='0.5.3'
m.icons={48:'icon.svg',96:'icon.svg'}
m.browser_action.default_icon='icon.svg'
m.permissions=['storage']
m.browser_specific_settings.gecko={id:'voicenote@local.invalid',strict_min_version:'140.0',data_collection_permissions:{required:['none']}}
m.content_security_policy="script-src 'self' 'wasm-unsafe-eval'; object-src 'none'; worker-src 'self'; connect-src 'self'"
put('manifest.json',JSON.stringify(m,null,2))
for(const name of ['icon.svg','manual.js'])cpSync('amo/'+name,'amo-dist/'+name)
for(const name of ['Apache-2.0.txt','LICENSE','THIRD_PARTY.md','notices.txt','ort.txt','whisper.txt','transformers.min.js','ort-wasm-simd.wasm','ort-wasm.wasm'])
  cpSync('extension/vendor/'+name,'amo-dist/vendor/'+name,{recursive:true})
// Package the verified weights in 32 MiB parts, as on the website.
const root='amo-dist/vendor/small/'
mkdirSync(root+'onnx',{recursive:true})
const sizes={}
const step=32*1024*1024
for(const file of Object.keys((await import('./small.mjs')).hashes)){
  const data=readFileSync('extension/vendor/small/'+file)
  if(!file.endsWith('.onnx')){
    writeFileSync(root+file,data)
    continue
  }
  sizes[file]=data.length
  for(let offset=0;offset<data.length;offset+=step){
    const part=data.subarray(offset,offset+step)
    const packed=gzipSync(part,{level:9})
    if(!gunzipSync(packed).equals(part))throw Error('Weight verification failed')
    writeFileSync(root+file+'.'+offset/step+'.gz',packed)
  }
}
put('weights.js','export const step='+step+', sizes='+JSON.stringify(sizes))
cpSync('amo/fragments.js','amo-dist/fragments.js')
put('player.js',read('player.js'))
put('background.js',read('background.js').replace("msg.model==='small'?'small':'base'","'small'"))
put('engine.js',read('engine.js').replace("model='base'","model='small'").replace(/^[\s\S]*?let currentModel/,'let currentModel').replace(/^.*portableWorker.*$/m,''))
put('file.html',read('file.html').replace('0.4.1',m.version)
  .replace('<footer>', '<label><input id="auto" type="checkbox" style="display:inline;width:auto" checked> Transcrever ao dar Play no WhatsApp Web</label><p>Transcrever áudio pode iniciar a reprodução e marcar a mensagem como ouvida. O texto fica na aba até recarregar.</p><footer>')
  .replace(/<label>Onde[\s\S]*?<\/p>/,'<p>Whisper Small · O áudio fica neste dispositivo. Limite de 10 minutos por arquivo.</p>')
  .replace(/ <button id="retry".*?<\/button>/,''))
put('worker.js',"import './fragments.js'\n"+read('worker.js').replace('Experimente o outro modelo.','Tente um trecho mais curto.'))
put('notes.js',read('notes.js'))
for(const file of ['file.html','notes.js','engine.js','manifest.json','manual.js','background.js']){
  if(/Groq|127\.0\.0\.1|portableWorker|model\.selectedOptions|model\.value|value="small"/i.test(readFileSync('amo-dist/'+file,'utf8')))throw Error(file)
}

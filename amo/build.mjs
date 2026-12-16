import {readFileSync,writeFileSync,cpSync,mkdirSync,existsSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('../',import.meta.url)))
if(existsSync('amo-dist'))throw Error('Use a clean directory without amo-dist.')
execFileSync(process.execPath,['build.mjs',...process.argv.slice(2)],{stdio:'inherit'})
mkdirSync('amo-dist')
const read=name=>readFileSync('extension/'+name,'utf8').replaceAll('\r','')
const put=(name,data)=>writeFileSync('amo-dist/'+name,data.trimEnd()+'\n')
const m=JSON.parse(read('manifest.json'))
m.name='VoiceNote – Transcrição de áudio'
m.description='Transcreva áudios do WhatsApp Web em português com o Whisper Base no próprio dispositivo. Gratuito e de código aberto.'
m.version='0.4.2'
m.icons={48:'icon.svg',96:'icon.svg'}
m.browser_action.default_icon='icon.svg'
delete m.permissions
m.browser_specific_settings.gecko={id:'voicenote@local.invalid',strict_min_version:'140.0',data_collection_permissions:{required:['none']}}
m.content_security_policy="script-src 'self' 'wasm-unsafe-eval'; object-src 'none'; worker-src 'self'; connect-src 'self'"
put('manifest.json',JSON.stringify(m,null,2))
for(const name of ['icon.svg','manual.js'])cpSync('amo/'+name,'amo-dist/'+name)
for(const name of ['base','Apache-2.0.txt','LICENSE','THIRD_PARTY.md','notices.txt','ort.txt','whisper.txt','transformers.min.js','ort-wasm-simd.wasm','ort-wasm.wasm'])
  cpSync('extension/vendor/'+name,'amo-dist/vendor/'+name,{recursive:true})
put('player.js',read('player.js'))
put('background.js',read('background.js').replace("msg.model==='small'?'small':'base'","'base'"))
put('engine.js',read('engine.js').replace(/^[\s\S]*?let currentModel/,'let currentModel').replace(/^.*portableWorker.*$/m,''))
put('file.html',read('file.html').replace('0.4.1',m.version)
  .replace(/<label>Onde[\s\S]*?<\/p>/,'<p>Whisper Base · O áudio fica neste dispositivo. Limite de 10 minutos por arquivo.</p>')
  .replace(/ <button id="retry".*?<\/button>/,''))
put('worker.js',read('worker.js').replace('Experimente o outro modelo.','Tente um trecho mais curto.'))
put('notes.js',read('notes.js')
  .replace(/<select aria-label="Modelo">.*?<\/select>/,'<small>Whisper Base</small>')
  .replace(",model=q('select')",'')
  .replaceAll('model.disabled=','')
  .replace("'Transcrevendo com Whisper '+model.selectedOptions[0].text+'…'","'Transcrevendo com Whisper Base…'")
  .replace('model:model.value,',''))
for(const file of ['file.html','notes.js','engine.js','manifest.json','manual.js','background.js']){
  if(/Groq|127\.0\.0\.1|portableWorker|model\.selectedOptions|model\.value|value="small"/i.test(readFileSync('amo-dist/'+file,'utf8')))throw Error(file)
}

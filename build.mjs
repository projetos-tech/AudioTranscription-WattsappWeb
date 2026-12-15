import {mkdirSync,copyFileSync,readFileSync,existsSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {dirname,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'

process.chdir(dirname(fileURLToPath(import.meta.url)))
const cache=resolve(process.argv[2] || '.cache')
const vendor='extension/vendor'
const hashes=JSON.parse(readFileSync('checksums.json'))
const urls={
  't.tgz':'https://registry.npmjs.org/@xenova/transformers/-/transformers-2.17.2.tgz',
  'ort.txt':'https://raw.githubusercontent.com/microsoft/onnxruntime/v1.14.0/LICENSE',
  'notices.txt':'https://raw.githubusercontent.com/microsoft/onnxruntime/v1.14.0/ThirdPartyNotices.txt',
  'whisper.txt':'https://raw.githubusercontent.com/openai/whisper/main/LICENSE'
}
const model='https://huggingface.co/Xenova/whisper-tiny/resolve/5332fcc35e32a33b86612b9a57a89be7906102b1/'
mkdirSync(vendor+'/model/onnx',{recursive:true})
mkdirSync(cache+'/model/onnx',{recursive:true})
for(const [name,hash] of Object.entries(hashes)){
  const path=resolve(cache,name)
  if(!existsSync(path))execFileSync('curl',['--fail','--location','--retry','2','--output',path,urls[name] || model+name.slice(6)],{stdio:'inherit'})
  if(createHash('sha256').update(readFileSync(path)).digest('hex').toUpperCase()!==hash)
    throw Error('SHA-256 inválido: '+path)
  if(name!=='t.tgz')copyFileSync(path,vendor+'/'+name)
}
const files=['transformers.min.js','ort-wasm.wasm','ort-wasm-simd.wasm']
execFileSync('tar',['-xf','t.tgz','package/LICENSE',...files.map(x=>'package/dist/'+x)],{cwd:cache})
for(const file of files)copyFileSync(cache+'/package/dist/'+file,vendor+'/'+file)
copyFileSync(cache+'/package/LICENSE',vendor+'/Apache-2.0.txt')
for(const file of ['LICENSE','THIRD_PARTY.md'])copyFileSync(file,vendor+'/'+file)
console.log('VoiceNote pronto em extension/manifest.json')

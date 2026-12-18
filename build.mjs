import {writeFileSync,mkdirSync,copyFileSync,readFileSync,existsSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {dirname,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'

process.chdir(dirname(fileURLToPath(import.meta.url)))
const cache=resolve(process.argv[2] || '.cache' + '/whisper-base')
const vendor='extension/vendor'
const hashes=JSON.parse(readFileSync('checksums.json'))
const small=process.argv.includes('--small-only')
let weights='https://huggingface.co/Xenova/whisper-base/resolve/64da57285918e20ea79ea5c88eed7197933abaa8/'
if(small){
  const info=await import('./amo/small.mjs')
  weights='https://huggingface.co/Xenova/whisper-small/resolve/'+info.revision+'/'
  for(const key of Object.keys(hashes))if(key.startsWith('base/'))delete hashes[key]
  for(const [name,hash] of Object.entries(info.hashes))hashes['small/'+name]=hash.toUpperCase()
}
const urls={
  't.tgz':'https://registry.npmjs.org/@xenova/transformers/-/transformers-2.17.2.tgz',
  'ort.txt':'https://raw.githubusercontent.com/microsoft/onnxruntime/v1.14.0/LICENSE',
  'notices.txt':'https://raw.githubusercontent.com/microsoft/onnxruntime/v1.14.0/ThirdPartyNotices.txt',
  'whisper.txt':'https://raw.githubusercontent.com/openai/whisper/main/LICENSE'
}
const folder=small?'/small/onnx':'/base/onnx'
mkdirSync(vendor+folder,{recursive:true})
mkdirSync(cache+folder,{recursive:true})
for(const [name,hash] of Object.entries(hashes)){
  const path=resolve(cache,name)
  if(!existsSync(path))execFileSync('curl',['--fail','--location','--retry','2','--output',path,urls[name] || weights+name.slice(name.indexOf('/')+1)],{stdio:'inherit'})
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

if(small)process.exit(0)
// file:// cannot fetch neighboring ONNX or WASM files. A classic script
// packs the same verified bytes for a self-contained module worker.
const assets={}
for(const path of [...Object.keys(hashes).filter(x=>x.startsWith('base/')),...files.filter(x=>x.endsWith('.wasm'))]){
  assets[path]=readFileSync(vendor+'/'+path,'base64')
}
const lib=readFileSync(vendor+'/transformers.min.js','base64')
const worker=readFileSync('extension/worker.js','utf8')
  .replace("new URL('./vendor/',self.location.href).href","'https://offline.invalid/'")
  .replace('let model',`
let dataFiles
self.fetch=async input=>{
  const url=new URL(input.url||input)
  const path=url.pathname.slice(1)
  if(url.origin!=='https://offline.invalid'||!Object.hasOwn(dataFiles,path))
    return new Response(null,{status:404})
  const raw=atob(dataFiles[path])
  const bytes=new Uint8Array(raw.length)
  for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i)
  return new Response(bytes,{headers:{'Content-Type':path.endsWith('.wasm')?'application/wasm':'application/octet-stream'}})
}
let model`)
  .replace('  try{','  if(data.assets){dataFiles=data.assets;return}\n  try{')
writeFileSync(vendor+'/portable.js','globalThis.voiceAssets='+JSON.stringify({assets,lib,worker}))


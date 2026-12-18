import {execFileSync} from 'node:child_process'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'

import {revision,hashes} from '../amo/small.mjs'
const addon=process.argv.includes('--addon')
const root=addon?'extension/vendor/small/':'site/vendor/small/'
mkdirSync(root+'onnx',{recursive:true})
for(const [file,expected] of Object.entries(hashes)){
  const url='https://huggingface.co/Xenova/whisper-small/resolve/'+revision+'/'+file
  execFileSync('curl',['-fsSL','--retry','4','-o','.small.bin',url],{stdio:'inherit'})
  const data=readFileSync('.small.bin')
  if(createHash('sha256').update(data).digest('hex')!==expected)throw Error(file)
  if(!addon && file.endsWith('.onnx')){
    const step=32*1024*1024
    for(let i=0;i<data.length;i+=step)writeFileSync(root+file+'.'+(i/step),data.subarray(i,i+step))
  }else writeFileSync(root+file,data)
}


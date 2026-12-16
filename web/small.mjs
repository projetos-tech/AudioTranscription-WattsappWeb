import {execFileSync} from 'node:child_process'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'

const revision='2d67713f236afa48a18992566e7647f6ca848e13'
const hashes={
  "preprocessor_config.json": "a6a76d28c93edb273669eb9e0b0636a2bddbb1272c3261e47b7ca6dfdbac1b8d",
  "generation_config.json": "0b7407a4e53a677f826e03c75d409e6f830663932bf43dda3b08c5efa2223279",
  "config.json": "5a6429d21d7a3379dd0861b74510f9f7076f32b563bffc9fcb072482d55ab3be",
  "onnx/decoder_model_merged_quantized.onnx": "fcfc6100dc7339e7507e10f8b274350be7c4f8d8b575f0293f94cc0e156d6d24",
  "tokenizer_config.json": "2a4c4281cf9f51ac6ccc406fdc711a087afe6530f671fa7b80953edc498275ce",
  "onnx/encoder_model_quantized.onnx": "969f5ac12974340386bf7a02ea6626003e5e2dee396ffc6ab0eec282bf55ba06",
  "tokenizer.json": "27fc476bfe7f17299480be2273fc0608e4d5a99aba2ab5dec5374b4482d1a566"
}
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

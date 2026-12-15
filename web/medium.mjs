import {execFileSync} from 'node:child_process'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'

const revision='8c5b90880ab9f79487ab33613413431bf661d595'
const hashes={
  "config.json": "a9c2ef0290a8fa3d203231dd01a074891b7f595d5d305ead2aac8ac5e6e47105",
  "generation_config.json": "c57f39da43ff86f60451a1c978743ca48fd995ac5d7e3c3534f856d0bed57770",
  "preprocessor_config.json": "a6a76d28c93edb273669eb9e0b0636a2bddbb1272c3261e47b7ca6dfdbac1b8d",
  "tokenizer.json": "27fc476bfe7f17299480be2273fc0608e4d5a99aba2ab5dec5374b4482d1a566",
  "tokenizer_config.json": "2a4c4281cf9f51ac6ccc406fdc711a087afe6530f671fa7b80953edc498275ce",
  "onnx/encoder_model_quantized.onnx": "7d6b4a00e441271646327f8a71b6e1bd1a305013cd914b51ddd76919c59ee3af",
  "onnx/decoder_model_merged_quantized.onnx": "2cdd6d06ebdf9d993d21117bfeeb7e9b399521b7766d3df77c54a85d6dcf3c08"
}
const root='site/vendor/medium/'
mkdirSync(root+'onnx',{recursive:true})
for(const [file,expected] of Object.entries(hashes)){
  const url='https://huggingface.co/Xenova/whisper-medium/resolve/'+revision+'/'+file
  execFileSync('curl',['-fsSL','--retry','4','-o','.medium.bin',url],{stdio:'inherit'})
  const data=readFileSync('.medium.bin')
  if(createHash('sha256').update(data).digest('hex')!==expected)throw Error(file)
  if(file.endsWith('.onnx')){
    const step=32*1024*1024
    for(let i=0;i<data.length;i+=step)writeFileSync(root+file+'.'+(i/step),data.subarray(i,i+step))
  }else writeFileSync(root+file,data)
}

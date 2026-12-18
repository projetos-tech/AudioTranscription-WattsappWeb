import {cpSync,mkdirSync} from 'node:fs'
mkdirSync('site',{recursive:true})
for(const file of ['index.html','chrome.html','install.js','app.js','engine.js','worker.js'])cpSync('web/'+file,'site/'+file)
cpSync('web/chrome.html','site/instalar.html')
cpSync('extension/vendor','site/vendor',{recursive:true,filter:path=>!path.endsWith('portable.js')})
await import('./small.mjs')


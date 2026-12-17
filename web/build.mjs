import {cpSync,mkdirSync} from 'node:fs'
mkdirSync('site',{recursive:true})
for(const file of ['index.html','chrome.html','app.js','engine.js','worker.js'])cpSync('web/'+file,'site/'+file)
cpSync('extension/vendor','site/vendor',{recursive:true,filter:path=>!path.endsWith('portable.js')})
await import('./small.mjs')


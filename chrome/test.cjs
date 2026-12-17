const {chromium}=require('playwright'),path=require('path'),assert=require('assert')
const dir=path.resolve(__dirname,'../chrome-dist')
const audio=path.resolve(process.argv[2])
async function run(){
 const ctx=await chromium.launchPersistentContext('',{channel:'chromium',headless:true,args:['--disable-extensions-except='+dir,'--load-extension='+dir]})
 try{
 const sw=ctx.serviceWorkers()[0]||await ctx.waitForEvent('serviceworker',{timeout:10000})
 const page=await ctx.newPage()
 page.on('pageerror',e=>console.log(e.message))
 page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,200))})
 await ctx.route('https://web.whatsapp.com/**',route=>route.fulfill({contentType:'text/html',body:'<body><div data-id="a"><button>Voz</button><audio></audio></div><div data-id="b"><button>Texto</button></div><div role="menu"><button role="menuitem">Baixar</button></div></body>'}))
 await page.goto('https://web.whatsapp.com/')
 await page.evaluate(b=>document.querySelector('audio').src=URL.createObjectURL(new Blob([Uint8Array.fromBase64(b)],{type:'audio/wav'})),require('fs').readFileSync(audio).toString('base64'))
 await page.getByText('Texto').click()
 await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
 assert.equal(await page.locator('[data-voicenote]').count(),0)
 await page.getByText('Voz').click()
 await page.locator('[role=menuitem] + [data-voicenote]').click({timeout:5000})
 const session=await ctx.newCDPSession(page)
 async function status(){
 const tree=await session.send('Accessibility.getFullAXTree')
 return tree.nodes.filter(n=>n.role.value==='StaticText').map(n=>n.name.value).join(' ')
 }
 for(let i=0;i<90;i++){
 await new Promise(r=>setTimeout(r,1000))
 const s=await status()
 if(!/Transcrevendo|Lendo o áudio/.test(s)){console.log(s);break}
 }
 assert.match(await status(),/Copiar/)
 await page.goto(new URL(sw.url()).href.replace('background.js','file.html'))
 if(process.argv[3]){
   await page.setViewportSize({width:1280,height:800})
   await page.screenshot({path:process.argv[3]})
 }
 await page.locator('input').setInputFiles(audio)
 await page.click('#go')
 await page.waitForSelector('#go:enabled',{timeout:90000})
 console.log(await page.innerText('output'))
 assert(await page.isVisible('#copy'))
 }finally{await ctx.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})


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
 await ctx.route('https://web.whatsapp.com/**',route=>route.fulfill({contentType:'text/html',body:'<body><div data-id="a"><button>Voz</button><audio></audio></div><div data-id="c"><button id="play" aria-label="Reproduzir áudio"><i data-icon="audio-play">Play</i></button></div><div data-id="d"><button id="start"><i data-icon="audio-play">Ouvir</i></button><button id="menu">Menu</button></div><div data-id="b"><button>Texto</button></div><div role="menu"><button role="menuitem">Baixar</button></div></body>'}))
 await page.goto('https://web.whatsapp.com/')
 await page.evaluate(b=>document.querySelector('audio').src=URL.createObjectURL(new Blob([Uint8Array.fromBase64(b)],{type:'audio/wav'})),require('fs').readFileSync(audio).toString('base64'))
 await page.getByText('Texto').click()
 await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
 assert.equal(await page.locator('[data-voicenote]').count(),0)
 await page.evaluate(()=>{
   for(const btn of document.querySelectorAll('#play,#start'))btn.onclick=()=>{
     const audio=new Audio(document.querySelector('audio').src)
     audio.muted=true
     window[btn.id+'Player']=audio
     btn.firstChild.dataset.icon='audio-pause'
     audio.play()
   }
 })
 await page.click('#play')
 await page.waitForSelector('[data-id=c] [data-vn-inline]')
 assert(await page.evaluate(()=>!window.playPlayer.paused))
 await page.evaluate(()=>window.playPlayer.pause())
 await page.click('#menu')
 await page.locator('[role=menuitem] + [data-voicenote]').click({timeout:5000})
 await page.waitForFunction(()=>window.startPlayer?.paused)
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
 if((s.match(/Copiar/g)||[]).length===3){console.log(s);break}
 }
 assert.equal(((await status()).match(/Copiar/g)||[]).length,3)
 await page.evaluate(()=>document.querySelector('[data-id=c]').dataset.id='recycled')
 await page.waitForSelector('[data-id=recycled] [data-vn-inline]',{state:'detached'})
 await page.evaluate(()=>document.querySelector('[data-id=recycled]').dataset.id='c')
 await page.waitForSelector('[data-id=c] [data-vn-inline]')
 assert.match(await status(),/Recolher/)
 const settings=await ctx.newPage()
 await settings.goto(new URL(sw.url()).href.replace('background.js','file.html'))
 await settings.uncheck('#auto')
 await page.reload()
 await page.evaluate(b=>{
   const btn=document.querySelector('#play')
   btn.onclick=()=>{
     const a=new Audio(URL.createObjectURL(new Blob([Uint8Array.fromBase64(b)],{type:'audio/wav'})))
     a.muted=true
     btn.firstChild.dataset.icon='audio-pause'
     a.onplaying=()=>document.title='playing'
     a.play()
   }
 },require('fs').readFileSync(audio).toString('base64'))
 await page.click('#play')
 await page.waitForFunction(()=>document.title==='playing')
 await page.waitForTimeout(350)
 assert.equal(await page.locator('[data-vn-inline]').count(),0)
 await page.goto(settings.url())
 assert.equal(await page.isChecked('#auto'),false)
 if(process.argv[3]){
   await page.setViewportSize({width:1280,height:800})
   await page.screenshot({path:process.argv[3]})
 }
 await page.locator('input[type=file]').setInputFiles(audio)
 await page.click('#go')
 await page.waitForSelector('#go:enabled',{timeout:90000})
 console.log(await page.innerText('output'))
 assert(await page.isVisible('#copy'))
 }finally{await ctx.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})




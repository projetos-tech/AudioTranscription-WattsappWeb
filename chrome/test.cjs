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
 await ctx.route('https://web.whatsapp.com/**',route=>route.fulfill({contentType:'text/html; charset=utf-8',body:'<body><div data-id="a"><button>Voz</button><audio></audio></div><div data-id="c"><section style="display:flex;align-items:center;box-sizing:border-box;overflow:hidden;margin-left:62px;background:#252525;width:336px;height:66px"><button id="play" aria-label="Reproduzir áudio"><i data-icon="audio-play">Play</i></button></section><aside>👍</aside></div><div data-id="d" class="message-out"><section class="copyable-text" style="width:290px;background:#095443;margin-left:auto;min-height:50px"><button id="start"><i data-icon="audio-play">Ouvir</i></button><button id="menu">Menu</button></section></div><div data-id="b"><button>Texto</button></div><div role="menu"><button role="menuitem">Baixar</button></div></body>'}))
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
 for(let i=0;i<240;i++){
 await new Promise(r=>setTimeout(r,1000))
 const s=await status()
 if((s.match(/Copiar/g)||[]).length===3){console.log(s);break}
 }
 assert.equal(((await status()).match(/Copiar/g)||[]).length,3)
 for(const width of [336,257]){
   await page.evaluate(w=>document.querySelector('[data-id=c] section').style.width=w+'px',width)
   await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
   for(const id of ['c','d']){
     const row=page.locator('[data-id='+id+']')
     const frame=await row.locator('section').boundingBox()
     const note=await row.locator('[data-vn-inline]').boundingBox()
     console.log('Alignment',id,frame.x,frame.width,note.x,note.width)
     assert(Math.abs(frame.x-note.x)<1&&Math.abs(frame.width-note.width)<1)
     assert.equal(await row.locator('section > [data-vn-inline]').count(),1)
     assert(note.y+note.height<=frame.y+frame.height+1)
     if(id==='c')assert(note.y>=frame.y+65)
     const control=await row.locator('button').first().boundingBox()
     assert(control.y+control.height<=note.y)
   }
 }
 await page.evaluate(()=>document.querySelector('[data-id=c]').dataset.id='recycled')
 await page.waitForSelector('[data-id=recycled] [data-vn-inline]',{state:'detached'})
 assert.equal((await page.locator('[data-id=recycled] section').boundingBox()).height,66)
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
 await page.waitForSelector('#go:enabled',{timeout:180000})
 console.log(await page.innerText('output'))
 assert(await page.isVisible('#copy'))
 }finally{await ctx.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})

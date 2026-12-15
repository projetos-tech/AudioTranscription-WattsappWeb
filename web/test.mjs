import {firefox} from 'playwright'
import assert from 'node:assert/strict'
const browser=await firefox.launch()
try{
  const page=await browser.newPage()
  page.on('pageerror',e=>console.error(e.message))
  const writes=[]
  page.on('request',r=>{if(r.method()!=='GET')writes.push(r.method())})
  await page.goto('http://127.0.0.1:8765/')
  assert.equal(await page.locator('#model').inputValue(),'medium')
  for(const model of ['medium','base']){
    await page.selectOption('#model',model)
    await page.locator('input').setInputFiles('sample.ogg')
    await page.locator('#go').click()
    await page.waitForFunction(()=>!document.querySelector('input').disabled,null,{timeout:360000})
    const text=await page.locator('output').innerText()
    console.log(model,text.slice(0,300))
    assert.equal(await page.locator('#copy').isVisible(),true)
    assert.match(text,/brasil|bom|dia|hoje|portugu|mundo|teste|olá/i)
    assert.equal(await page.locator('input').inputValue(),'')
  }
  assert.deepEqual(writes,[])
}finally{await browser.close()}

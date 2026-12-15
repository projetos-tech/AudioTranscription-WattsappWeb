import {firefox} from 'playwright'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'

const browser=await firefox.launch()
try{
  const page=await browser.newPage({offline:true})
  page.on('pageerror',e=>console.error(e.message))
  page.on('console',msg=>{if(msg.type()==='error')console.error(msg.text().slice(0,300))})
  await page.goto(pathToFileURL(resolve('extension/file.html')).href)
  assert.equal(await page.locator('#mode').inputValue(),'local')
  await page.locator('input').setInputFiles('sample.ogg')
  await page.locator('#go').click()
  await page.waitForFunction(()=>!document.querySelector('#go').disabled,null,{timeout:150000})
  const text=await page.locator('output').innerText()
  console.log(text)
  assert.equal(await page.locator('#copy').isVisible(),true)
  assert.match(text,/brasil|bom|dia|hoje|portugu|mundo|teste|olá/i)
}finally{await browser.close()}

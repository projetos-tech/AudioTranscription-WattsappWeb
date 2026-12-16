"""Test a temporary Firefox add-on with a synthetic chat and no real account."""
import json, os, shutil, tempfile, threading, time, urllib.request
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from functools import partial
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.common.keys import Keys

with tempfile.TemporaryDirectory() as folder:
    root = Path(folder)
    addon = root / 'addon'
    shutil.copytree('extension', addon)
    fixture = root / 'fixture'
    fixture.mkdir()
    shutil.copy('sample.ogg', fixture)
    (fixture/'index.html').write_text("""<!doctype html><meta charset="utf-8">
    <div data-id="1"><audio></audio><button id="voice">Menu</button></div>
    <div data-id="2"><video></video><button id="video">Menu</button></div>
    <div data-id="3">Oi<button id="text">Menu</button></div>
    <div data-id="4"><span data-icon="document"></span><button id="doc">Menu</button></div>
    <div data-id="5"><span data-icon="audio-play"></span><button id="missing">Menu</button></div>
    <div data-id="6"><blockquote><audio></audio></blockquote><button id="quote">Menu</button></div>
    <script>
    fetch('sample.ogg').then(r=>r.blob()).then(b=>{
      document.querySelector('audio').src=URL.createObjectURL(b)
      document.title='ok'
    })
    document.onclick=e=>{
      document.querySelector('ul')?.remove()
      if(e.target.matches('button[id]'))document.body.insertAdjacentHTML('beforeend',
       '<ul role="menu"><li role="menuitem">Baixar</li><li role="menuitem">Apagar</li></ul>')
    }
    </script>""", encoding='utf8')
    manifest=json.loads((addon/'manifest.json').read_text())
    manifest['content_scripts'][0]['matches']=['http://127.0.0.1/*']
    (addon/'manifest.json').write_text(json.dumps(manifest))
    notes=addon/'notes.js'
    notes.write_text(notes.read_text().replace("mode:'closed'", "mode:'open'"))
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(fixture)))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    opts=webdriver.FirefoxOptions()
    opts.add_argument('-headless')
    driver=webdriver.Firefox(options=opts)
    try:
        endpoint=driver.service.service_url+'/session/'+driver.session_id+'/moz/addon/install'
        payload=json.dumps({'path':str(addon.resolve()),'temporary':True}).encode()
        print(urllib.request.urlopen(urllib.request.Request(endpoint,data=payload,headers={'Content-Type':'application/json'})).read(),flush=True)
        driver.get('http://127.0.0.1:'+str(server.server_port))
        wait=WebDriverWait(driver,12)
        wait.until(lambda d:d.title=='ok')
        find=lambda selector:driver.find_element(By.CSS_SELECTOR,selector)
        for name in ['video','text','doc','quote']:
            find('#'+name).click()
            time.sleep(.25)
            assert find('ul').text.splitlines()==['Baixar','Apagar'], name
        for name in ['missing','voice']:
            find('#'+name).click()
            action=wait.until(lambda d:find('[data-voicenote]'))
            assert find('ul').text.splitlines()==['Baixar','Transcrever áudio','Apagar']
            action.click()
            host=wait.until(lambda d:find('[data-vn-popup]'))
            def popup(selector):
                return host.shadow_root.find_element(By.CSS_SELECTOR,selector)
            if name=='missing':
                assert wait.until(lambda d:popup('#pick').is_displayed())
                popup('#close').click()
                wait.until(lambda d:not d.find_elements(By.CSS_SELECTOR,'[data-vn-popup]'))
                continue
            WebDriverWait(driver,240).until(lambda d:popup('select').is_enabled())
            text=popup('p').text
            print('VoiceNote result',text[:300],flush=True)
            assert popup('#copy').is_displayed() and 'dia' in text.lower()
            assert popup('audio').is_displayed()
            popup('#close').click()
            wait.until(lambda d:not d.find_elements(By.CSS_SELECTOR,'[data-vn-popup]'))
        print('PASS audio, menu order, negative cases, fallback, popup, local Whisper, close')
    finally:
        driver.quit()
        server.shutdown()

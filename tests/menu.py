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
    <div data-id="7"><section style="margin-left:62px;width:336px;height:66px;box-sizing:border-box;display:flex;align-items:center;overflow:hidden;background:#252525;position:relative"><time style="position:absolute;bottom:7px;right:84px">16:48</time><button aria-label="Reproduzir mensagem de voz" class="play"><span data-icon="audio-play">Play</span></button></section><button id="external">Menu</button></div>
    <div data-id="8"><button aria-label="Reproduzir mensagem de voz" class="play"><span data-icon="audio-play">Play</span></button><button id="detached">Menu</button></div>
    <script>
    window.player=null
    document.querySelectorAll('.play').forEach((btn,i)=>btn.onclick=async()=>{
      if(player)player.pause()
      const data=await fetch('sample.ogg').then(r=>r.blob())
      player=new Audio(URL.createObjectURL(data))
      if(!i)document.body.append(player)
      btn.firstChild.dataset.icon='audio-pause'
      btn.setAttribute('aria-label','Pausar mensagem de voz')
      await player.play()
      document.title='playing'+i
    })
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
    for script in manifest['content_scripts']:
        script['matches']=['http://127.0.0.1/*']
    (addon/'manifest.json').write_text(json.dumps(manifest))
    notes=addon/'notes.js'
    notes.write_text(notes.read_text().replace("mode:'closed'", "mode:'open'"))
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(fixture)))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    opts=webdriver.FirefoxOptions()
    opts.add_argument('-headless')
    opts.set_preference('media.autoplay.default',0)
    opts.set_preference('media.volume_scale','0.0')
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
        def panel(name, selector):
            row=find('#'+name).find_element(By.XPATH,'..')
            return row.find_element(By.CSS_SELECTOR,'[data-vn-inline]').shadow_root.find_element(By.CSS_SELECTOR,selector)
        for name in ['missing','external','detached','voice']:
            if name=='external':
                find('#external').find_element(By.XPATH,'../section/button').click()
                wait.until(lambda d:d.title=='playing0')
                wait.until(lambda d:panel(name,'footer').is_displayed())
                assert not driver.execute_script('return window.player.paused')
                driver.execute_script('window.player.pause()')
            else:
                find('#'+name).click()
                action=wait.until(lambda d:find('[data-voicenote]'))
                assert find('ul').text.splitlines()==['Baixar','Transcrever áudio','Apagar']
                assert action.find_element(By.CSS_SELECTOR,'svg').is_displayed()
                action.click()
            if name=='missing':
                assert wait.until(lambda d:panel(name,'#pick').is_displayed())
                continue
            if name=='detached':
                wait.until(lambda d:d.title=='playing1')
                assert driver.execute_script('return window.player.paused')
            WebDriverWait(driver,180).until(lambda d:panel(name,'#copy').is_displayed())
            if name=='external':
                frame=find('[data-id="7"] section')
                note=find('[data-id="7"] [data-vn-inline]')
                for width in [336,257]:
                    driver.execute_script("arguments[0].style.width=arguments[1]+'px'",frame,width)
                    wait.until(lambda d:abs(note.rect['x']-frame.rect['x'])<1 and abs(note.rect['width']-width)<1)
                    assert note.find_element(By.XPATH,'..')==frame
                    assert note.rect['y'] >= frame.rect['y']+65
                    assert note.rect['y']+note.rect['height'] <= frame.rect['y']+frame.rect['height']+1
                    stamp=find('[data-id="7"] time').rect
                    for control in ['#copy','#fold']:
                        icon=panel(name,control)
                        assert not icon.text and icon.find_element(By.CSS_SELECTOR,'svg').is_displayed()
                        rect=icon.rect
                        assert rect['x']+rect['width']<=stamp['x'] or rect['y']+rect['height']<=stamp['y']
                expanded=frame.rect['height']
            text=panel(name,'p').text
            print('VoiceNote result',name,text[:300],flush=True)
            assert 'dia' in text.lower()
            panel(name,'#fold').click()
            assert not panel(name,'p').is_displayed()
            assert panel(name,'#fold').get_attribute('aria-expanded')=='false'
            assert panel(name,'#fold').get_attribute('title')=='Mostrar transcrição'
            if name=='external': wait.until(lambda d:frame.rect['height']<expanded)
            panel(name,'#fold').click()
            assert panel(name,'p').text==text
        print('PASS playback, menu order, negative cases, fallback, inline Whisper, collapse')
    finally:
        driver.quit()
        server.shutdown()

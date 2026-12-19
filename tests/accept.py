"""Run with Python 3, playwright and local Chrome. Use a fresh temporary database."""
import os, subprocess, tempfile, urllib.request, time, zipfile, struct, shutil
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

root = Path(__file__).resolve().parents[1]
shots = root/'screenshots'
shots.mkdir(exist_ok=True)
def dims(data):
    return struct.unpack('>II',data[16:24])
def run(tmp):
    with sync_playwright() as p:
        browser = p.chromium.launch(channel='chrome',headless=True)
        page=browser.new_page(viewport=dict(width=1440,height=960),color_scheme='light')
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('dialog',lambda d:d.accept())
        def check(name):
            page.wait_for_function('document.querySelector("#poster svg")!==null')
            page.wait_for_load_state('networkidle')
            page.wait_for_timeout(200)
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            page.screenshot(path=shots/(name+'.png'))
        def export(selector):
            with page.expect_download(timeout=60000) as wait:
                page.click(selector)
            return wait.value.path()
        def saved():
            expect(page.locator('#status')).to_have_text('已保存')
        page.goto('http://127.0.0.1:34920/');saved()
        check('01-招牌海报')
        page.click('#roeView')
        assert page.locator('.sauceOverlay').count()==0
        page.click('#roeView');saved()
        assert page.locator('.sauceOverlay').count()==1
        page.click('#tabs button:nth-child(2)')
        page.click('#themeToggle')
        check('02-搭配海报')
        page.click('#themeToggle')
        page.click('#tabs button:nth-child(3)')
        page.click('#pages button:nth-child(2)')
        assert '桂花冰粉' in page.locator('#poster').inner_text()
        page.click('#pages button:nth-child(1)')
        check('03-菜单')
        page.click('#tabs button:nth-child(5)')
        check('04-社交图文')
        page.set_viewport_size(dict(width=390,height=844))
        page.evaluate('window.scrollTo(0,0)')
        check('05-手机版')
        page.set_viewport_size(dict(width=1440,height=960))
        page.click('#tabs button:nth-child(1)')
        svg=export('text=下载 SVG').read_text(encoding='utf8')
        assert '420mm' in svg and '594mm' in svg and 'AI 生成' in svg and 'data:image/' in svg and 'sauceOverlay' in svg
        assert dims(export('text=导出 PNG').read_bytes())==(4961,7016)
        print('A2 PNG + SVG OK',flush=True)
        archive=export('text=全套打包')
        with zipfile.ZipFile(archive) as z:
            assert len(z.namelist())==17
            for n in z.namelist():
                data=z.read(n)
                if n.endswith('.png'):assert dims(data)==(1080,1440)
                else:assert 'AI 生成' in data.decode()
        if os.environ.get('BUILD_EXAMPLES'):
            (root/'examples').mkdir(exist_ok=True)
            shutil.copyfile(archive,root/'examples'/'陶仙居图文.zip')
        print('6 social PNGs, captions, 10 marked SVGs OK',flush=True)
        page.fill('#headline','第 一 养胃')
        assert '极限词' in page.inner_text('#notice')
        page.click('text=全套打包')
        assert '极限词' in page.inner_text('#note')
        page.fill('#headline','今天吃面')
        page.set_input_files('#photoFile',root/'frontend'/'dish-2.png')
        page.wait_for_selector('#originalPhoto');saved()
        page.click('#ownMenu summary')
        page.fill('#priceSheet','牛肉面 19.5\n热干面 5')
        page.click('text=应用价目表');saved()
        page.reload();saved()
        assert page.input_value('#headline')=='今天吃面'
        assert page.input_value('#priceSheet').startswith('牛肉面 19.5')
        assert page.locator('#baseDish').get_attribute('href').startswith('data:image/jpeg')
        state=page.request.get('http://127.0.0.1:34920/api/state').json()
        state['data']['prices'][0]['price']=-1
        assert page.request.put('http://127.0.0.1:34920/api/state',data=state).status==422
        state['rev']-=1
        assert page.request.put('http://127.0.0.1:34920/api/state',data=state).status==409
        assert not errors, errors
        print('Upload, text, price, reload, red lines, revision and validation OK')
        browser.close()
if __name__=='__main__':
    with tempfile.TemporaryDirectory() as tmp:
        proc=subprocess.Popen(['node','backend/server.cjs'],cwd=root,env={**os.environ,'BIND_HOST':'127.0.0.1','PORT':'34920','DB_PATH':str(Path(tmp)/'test.sqlite')})
        try:
            for _ in range(40):
                if proc.poll() is not None:raise RuntimeError('test server failed to start')
                try:
                    urllib.request.urlopen('http://127.0.0.1:34920/api/health',timeout=.5)
                    break
                except OSError:time.sleep(.1)
            run(tmp)
        finally:
            proc.terminate();proc.wait()

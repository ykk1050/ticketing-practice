# 전체 흐름 점검: python -I tools/bot.py  (playtest venv 사용, Edge)
import threading, http.server, socketserver, functools, os
from playwright.sync_api import sync_playwright

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
H = functools.partial(http.server.SimpleHTTPRequestHandler, directory=root)
H.log_message = lambda *a, **k: None
srv = socketserver.TCPServer(('127.0.0.1', 0), H)
port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
errs = []
with sync_playwright() as p:
    b = p.chromium.launch(channel="msedge", headless=True)
    for name, w, h in [('tablet', 1280, 720), ('portrait', 800, 1180)]:
        pg = b.new_page(viewport={'width': w, 'height': h}, has_touch=True)
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(f'http://127.0.0.1:{port}/index.html')
        pg.click('#seg-diff button[data-v=easy]')
        with pg.expect_popup() as clk:
            pg.click('#btn-start')
        clock = clk.value
        clock.wait_for_selector('#t')
        print(name, 'clock:', clock.inner_text('#t'))
        # 오픈 전에는 눌러도 아무 반응이 없어야 한다
        pg.click('#btn-book')
        assert pg.locator('#p-home.on').count() == 1
        assert pg.locator('#btn-book.go').count() == 0
        pg.wait_for_selector('#btn-book.go', timeout=9000)
        print(name, 'clock at open:', clock.inner_text('#t'))
        pg.click('#btn-book')
        assert not pg.context.pages[1:] or all('clock' in q.url for q in pg.context.pages[1:])
        home = pg
        pg.wait_for_selector('#p-date.on', timeout=9000)
        pg.click('.cal-d[data-d="2"]')
        pg.screenshot(path=f'{root}/tools/shot_{name}_0date.png')
        pg.click('#btn-date-go')
        pg.wait_for_selector('#cap-modal:not([hidden])', timeout=9000)
        cap = pg.evaluate('capText')
        pg.fill('#cap-in', cap.lower())
        pg.click('#cap-ok')
        pg.wait_for_selector('#cap-modal', state='hidden')
        sec = pg.evaluate('SECS.map(s => [s.id, remain(s.id)]).sort((a, b) => b[1] - a[1])[0][0]')
        print(name, 'free by section:', pg.evaluate('SECS.map(s => s.id + ":" + remain(s.id)).join(" ")'))
        pg.click(f'.sec[data-id="{sec}"]')
        pg.wait_for_selector('#sv-canvas .s.free')
        for _ in range(12):
            if pg.evaluate('S.sel.length') >= 2:
                break
            pg.locator(f'#sv-canvas .cs:has(.cs-t:text-is("{sec}")) .s.free').last.click()
        pg.wait_for_function('!document.querySelector("#btn-seat-done").disabled')
        pg.click('#btn-seat-done')
        pg.click('.stepper button[data-t=n][data-d="1"]')
        pg.click('.stepper button[data-t=n][data-d="1"]')
        pg.click('#btn-price-done')
        pg.check('#agree-all')
        pg.click('#btn-info-done')
        pg.click('#btn-ready-go')
        pg.click('#btn-pay')
        pg.click('#btn-qr-done')
        pg.wait_for_selector('#p-result.on')
        t = pg.inner_text('#rs-total')
        pg.click('#btn-again')
        home.wait_for_selector('#btn-start:not([hidden])', timeout=5000)
        print(name, 'OK', t)
    b.close()
print('errors:', errs)

# 전체 흐름 점검: python -I bot.py  (playtest venv 사용)
import sys, threading, http.server, socketserver, functools, os
from playwright.sync_api import sync_playwright
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
H = functools.partial(http.server.SimpleHTTPRequestHandler, directory=root)
H.log_message = lambda *a, **k: None
srv = socketserver.TCPServer(('127.0.0.1', 0), H); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
errs = []
with sync_playwright() as p:
    b = p.chromium.launch(channel="msedge", headless=True)
    for name, w, h in [('tablet', 1280, 720), ('portrait', 800, 1180)]:
        pg = b.new_page(viewport={'width': w, 'height': h}, has_touch=True)
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(f'http://127.0.0.1:{port}/index.html')
        pg.click('#seg-diff button[data-v=easy]'); pg.click('#btn-start')
        pg.wait_for_selector('#btn-book.go', timeout=9000); pg.click('#btn-book')
        pg.wait_for_selector('#cap-modal:not([hidden])', timeout=9000)
        cap = pg.evaluate('capText')
        pg.fill('#cap-in', cap.lower()); pg.click('#cap-ok')
        pg.wait_for_selector('#cap-modal', state='hidden')
        pg.screenshot(path=f'{root}/tools/shot_{name}_1map.png')
        pg.click('.sec[data-id="2"]'); pg.wait_for_selector('#grid .s.free')
        pg.screenshot(path=f'{root}/tools/shot_{name}_2seats.png')
        for _ in range(2): pg.locator('#grid .s.free').first.click()
        pg.wait_for_function('!document.querySelector("#btn-seat-done").disabled'); pg.click('#btn-seat-done')
        pg.click('#pr-n ~ button' if False else '.stepper button[data-t=n][data-d="1"]')
        pg.click('.stepper button[data-t=n][data-d="1"]')
        pg.screenshot(path=f'{root}/tools/shot_{name}_3price.png')
        pg.click('#btn-price-done')
        pg.check('#agree-all'); pg.screenshot(path=f'{root}/tools/shot_{name}_4info.png', full_page=True)
        pg.click('#btn-info-done'); pg.screenshot(path=f'{root}/tools/shot_{name}_5ready.png')
        pg.click('#btn-ready-go'); pg.click('#btn-pay'); pg.click('#btn-qr-done')
        pg.wait_for_selector('#p-result.on'); pg.screenshot(path=f'{root}/tools/shot_{name}_6result.png')
        print(name, 'OK', pg.inner_text('#rs-total'))
    b.close()
print('errors:', errs)

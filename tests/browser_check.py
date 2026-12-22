"""선택 실행용 브라우저 점검. playwright 설치 및 Chrome이 필요합니다."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import json
import os
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SCREENSHOTS = ROOT / 'screenshots'


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        pass


def main():
    SCREENSHOTS.mkdir(exist_ok=True)
    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(QuietHandler, directory=str(ROOT)))
    Thread(target=server.serve_forever, daemon=True).start()
    url = f'http://127.0.0.1:{server.server_port}/'
    chrome = os.environ.get('CHROME_PATH', r'C:\Program Files\Google\Chrome\Application\chrome.exe')
    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(executable_path=chrome, headless=True)
            page = browser.new_page(viewport={'width': 1440, 'height': 900}, color_scheme='light')
            errors = []
            page.on('pageerror', lambda error: errors.append(str(error)))
            def configure_test_form(route):
                response = route.fetch()
                script = response.text().replace("formspreeId: 'mgayneao'", "formspreeId: 'test-id'")
                route.fulfill(response=response, body=script)
            page.route('**/js/main.js', configure_test_form)
            # 초기 화면 점검 중 외부 API 호출을 피합니다.
            page.route('https://api.github.com/**', lambda route: route.fulfill(
                status=200, content_type='application/json', body='[]'))
            page.goto(url, wait_until='networkidle')
            page.wait_for_function("document.querySelector('.typing-text').textContent === '해보소입니다.'")
            page.screenshot(path=str(SCREENSHOTS / 'desktop.png'), full_page=True, animations='disabled')
            page.screenshot(path=str(SCREENSHOTS / 'hero-preview.png'), animations='disabled')
            page.locator('.theme-toggle').click()
            assert page.locator('html').get_attribute('data-theme') == 'dark'
            page.reload()
            assert page.locator('html').get_attribute('data-theme') == 'dark'
            page.wait_for_function("document.querySelector('.typing-text').textContent === '해보소입니다.'")
            page.screenshot(path=str(SCREENSHOTS / 'dark.png'), full_page=True, animations='disabled')
            page.locator('.theme-toggle').click()
            page.locator('#contact-form button').click()
            assert page.locator('#name').get_attribute('aria-invalid') == 'true'
            page.locator('#name').fill('해보소123')
            assert page.locator('#name').get_attribute('aria-invalid') == 'true'
            assert '숫자와 특수문자' in page.locator('#name-error').inner_text()
            page.locator('#name').fill('해보소!')
            assert page.locator('#name').get_attribute('aria-invalid') == 'true'
            page.locator('#name').fill('테스트')
            assert page.locator('#name').get_attribute('aria-invalid') == 'false'
            page.locator('#email').fill('wrong-address')
            assert page.locator('#email').get_attribute('aria-invalid') == 'true'
            assert '이메일' in page.locator('#email-error').inner_text()
            page.locator('#email').fill('test@example.com')
            assert page.locator('#email').get_attribute('aria-invalid') == 'false'
            page.locator('#message').fill(' ')
            assert page.locator('#message').get_attribute('aria-invalid') == 'true'
            page.locator('#message').fill('안녕하세요.')
            submissions = []
            def accept_contact(route):
                submissions.append(route.request.post_data_json)
                route.fulfill(status=200, content_type='application/json', body='{"ok":true}')
            page.route('https://formspree.io/f/**', accept_contact)
            page.locator('#contact-form button').click()
            page.get_by_text('문의가 접수되었습니다. 감사합니다.').wait_for()
            assert submissions[0]['email'] == 'test@example.com'
            assert page.locator('#message-error').inner_text() == ''
            page.unroute('https://formspree.io/f/**')
            page.route('https://formspree.io/f/**', lambda route: route.fulfill(
                status=500, content_type='application/json', body='{"errors":[]}'))
            page.locator('#name').fill('테스트')
            page.locator('#email').fill('test@example.com')
            page.locator('#message').fill('재시도 점검')
            page.locator('#contact-form button').click()
            page.get_by_text('전송하지 못했습니다.', exact=False).wait_for()
            assert page.locator('#message').input_value() == '재시도 점검'
            sample = [{'name': 'yoga-notes', 'description': 'Practice notes', 'language': 'HTML',
                       'stargazers_count': 2, 'owner': {'login': 'test-user'}, 'fork': False},
                      {'name': 'practice-js', 'description': 'Notes', 'language': 'JavaScript',
                       'stargazers_count': 0, 'owner': {'login': 'test-user'}, 'fork': False}]
            page.unroute('https://api.github.com/**')
            page.route('https://api.github.com/**', lambda route: route.fulfill(
                status=200, content_type='application/json', body=json.dumps(sample)))
            page.locator('#github-user').fill('test-user')
            page.locator('#github-form button').click()
            page.locator('#project-grid .repo-card').first.wait_for()
            assert page.locator('#project-grid .repo-card').count() == 2
            assert page.locator('.source-card a').count() == 7
            assert page.locator('#project-grid').get_by_role('link', name='코드 보기', exact=False).count() == 2
            page.get_by_role('button', name='HTML', exact=True).click()
            assert page.locator('#project-grid .repo-card').count() == 1
            assert 'yoga-notes' in page.locator('#project-grid .repo-card').inner_text()
            page.get_by_role('button', name='모든 언어').click()
            assert page.locator('#project-grid .repo-card').count() == 2
            page.unroute('https://api.github.com/**')
            page.route('https://api.github.com/**', lambda route: route.fulfill(status=403, body='{}'))
            page.locator('#github-form button').click()
            page.get_by_role('button', name='다시 시도').wait_for()
            page.unroute('https://api.github.com/**')
            page.route('https://api.github.com/**', lambda route: route.fulfill(
                status=200, content_type='application/json', body='[]'))
            page.get_by_role('button', name='다시 시도').click()
            page.get_by_text('표시할 프로젝트가 없습니다.').wait_for()
            page.evaluate('window.scrollTo(0, document.body.scrollHeight)')
            page.wait_for_function("!document.querySelector('.back-to-top').hidden")
            page.locator('.back-to-top').click()
            page.wait_for_function('window.scrollY < 5')
            assert not errors, errors
            system = browser.new_page(color_scheme='dark')
            system.route('https://api.github.com/**', lambda route: route.fulfill(
                status=200, content_type='application/json', body='[]'))
            system.goto(url, wait_until='networkidle')
            assert system.locator('html').get_attribute('data-theme') == 'dark'
            system.emulate_media(color_scheme='light')
            system.wait_for_function("document.documentElement.dataset.theme === 'light'")
            system.locator('.theme-toggle').click()
            system.emulate_media(color_scheme='dark')
            system.emulate_media(color_scheme='light')
            assert system.locator('html').get_attribute('data-theme') == 'dark'
            system.close()
            mobile = browser.new_page(viewport={'width': 390, 'height': 844}, color_scheme='light', is_mobile=True, has_touch=True)
            mobile.route('https://api.github.com/**', lambda route: route.fulfill(
                status=200, content_type='application/json', body='[]'))
            mobile.goto(url, wait_until='networkidle')
            mobile.wait_for_function("document.querySelector('.typing-text').textContent === '해보소입니다.'")
            mobile.screenshot(path=str(SCREENSHOTS / 'mobile.png'), full_page=True, animations='disabled')
            assert mobile.locator('.menu-toggle span').count() == 3
            mobile.locator('.menu-toggle').click()
            assert mobile.locator('#nav-links').is_visible()
            mobile.keyboard.press('Escape')
            assert not mobile.locator('#nav-links').is_visible()
            assert mobile.locator('.menu-toggle').evaluate('(element) => element === document.activeElement')
            mobile.locator('.menu-toggle').click()
            mobile.locator('.breath-strip').click()
            assert not mobile.locator('#nav-links').is_visible()
            mobile.locator('.menu-toggle').click()
            mobile.locator('#nav-links a').first.click()
            assert not mobile.locator('#nav-links').is_visible()
            assert mobile.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
            for width in [768, 1024]:
                page.set_viewport_size({'width': width, 'height': 900})
                assert page.locator('.menu-toggle').is_hidden()
                assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
            browser.close()
            print('브라우저 점검 통과: 테마, 메뉴, 폼, GitHub 성공/오류/빈 상태')
    finally:
        server.shutdown()
        server.server_close()


if __name__ == '__main__':
    main()

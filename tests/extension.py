"""构建后执行 python tests/extension.py。用临时用户目录加载真实扩展，拦截所有 HTTP(S) 请求。"""
import json
import re
from contextlib import contextmanager
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import parse_qs, quote, urlsplit

from playwright.sync_api import expect, sync_playwright


EXTENSION = Path(__file__).resolve().parents[1] / 'dist' / 'OmniSearch'
HOST = '#search-switcher-container'
TERM = '索尼耳机 + C++ & CSS'
BAIDU = 'https://www.baidu.com/s?wd=' + quote(TERM)
GOOGLE = 'https://www.google.com/search?q=' + quote(TERM)
ORDINARY = 'https://example.org/article?q=private'
CUSTOM = 'https://docs.example.org/find?q=notes'
BILI = 'https://www.bilibili.com/'
TARGETS = {
    's.taobao.com': ('/search', 'q'),
    'search.jd.com': ('/Search', 'keyword'),
    'www.goofish.com': ('/search', 'q'),
}
BACKUP = {
    'version': '4.0', 'type': 'config', 'scope': 'matched', 'collapsed': False,
    'engines': [{'id': 'ec_docs', 'name': '旧文档', 'url': 'https://docs.example.org/find?q=%s'}],
    'order': ['google', 'baidu', 'bewlycat', 'bilibili'], 'hidden': ['bing', 'ec_docs'],
    'enabledOptional': ['bewlycat'],
    'groups': [{'id': 'g_legacy', 'name': '旧搜索组', 'icon': 'book', 'visible': False,
                'ids': ['google', 'ec_docs'], 'presetId': '', 'shortcut': ''}],
}


@contextmanager
def browser(playwright, profile):
    errors = []

    def intercept(route):
        request = route.request
        url = urlsplit(request.url)
        if request.method != 'GET' or request.resource_type != 'document' or (
                request.url not in (BAIDU, GOOGLE, BILI, ORDINARY, CUSTOM) and url.hostname not in TARGETS):
            errors.append(f'Unexpected HTTP request: {request.method} {request.url}')
            route.abort()
            return
        route.fulfill(content_type='text/html; charset=utf-8', body='<!doctype html><body></body>')

    context = playwright.chromium.launch_persistent_context(
        profile, channel='chromium', headless=True, reduced_motion='reduce',
        # 浏览器进程创建的标签可能先于 Playwright 的路由启动，禁止实际外连。
        args=['--no-proxy-server', '--host-resolver-rules=MAP * ~NOTFOUND',
              f'--disable-extensions-except={EXTENSION}', f'--load-extension={EXTENSION}'],
    )
    try:
        context.set_default_timeout(7000)
        context.route(re.compile('^https?://'), intercept)
        context.on('weberror', lambda event: errors.append(str(event.error)))
        yield context
        assert not errors, errors
    finally:
        context.close()


def settings(context, url):
    page = context.new_page()
    page.goto(url)
    expect(page.locator('nav [data-page="groups"]')).to_be_visible()
    return page


def check_scope(context, options):
    ordinary = context.new_page()
    ordinary.goto(ORDINARY)
    options.locator('nav [data-page="preferences"]').click()
    scope = options.get_by_label('显示范围', exact=True)
    expect(scope).to_have_value('matched')
    expect(ordinary.locator(HOST)).to_have_count(0)
    probe = """async url => {
        const [tab] = await chrome.tabs.query({url});
        const [probe] = await chrome.scripting.executeScript({
            target:{tabId:tab.id}, func:() => [!!globalThis.omniGate, !!globalThis.omniSidebar]
        });
        return probe.result;
    }"""
    assert options.evaluate(probe, ORDINARY) == [False, False]
    home = context.new_page()
    home.goto(BILI)
    options.wait_for_function('async url => (await (' + probe + ')(url))[0]', arg=BILI)
    assert options.evaluate(probe, BILI) == [True, False]
    home.close()
    print('PASS no entry script on unrelated hosts and no sidebar bundle on Bilibili home')
    scope.select_option('all')
    expect(ordinary.locator(HOST)).to_have_count(1)
    assert options.evaluate(probe, ORDINARY) == [True, True]
    expect(ordinary.locator('dialog nav')).to_have_count(0)
    scope.select_option('matched')
    expect(ordinary.locator(HOST)).to_have_count(0)
    assert ordinary.url == ORDINARY
    ordinary.close()
    print('PASS scope changes mount and remove the sidebar without navigation')


def configure(options):
    def click(label):
        options.get_by_role('button', name=label, exact=True).click()

    def wait_members(group_id, ids):
        options.wait_for_function("""async ([id, ids]) => {
            const {omnisearch_groups = []} = await chrome.storage.local.get('omnisearch_groups');
            const group = omnisearch_groups.find(g => g.id === id || g.presetId === id);
            return JSON.stringify(group?.ids) === JSON.stringify(ids);
        }""", arg=[group_id, ids])

    options.locator('nav [data-page="data"]').click()
    options.locator('input[type="file"]').set_input_files({
        'name': 'OmniSearch-4.0.json', 'mimeType': 'application/json',
        'buffer': json.dumps(BACKUP).encode(),
    })
    click('确认导入')
    wait_members('g_legacy', ['google', 'ec_docs'])
    options.locator('nav [data-page="presets"]').click()
    options.locator('[data-preset="shopping"]').get_by_role('button', name='添加', exact=True).click()
    wait_members('shopping', ['taobao', 'jd', 'tmall'])
    options.locator('nav [data-page="groups"]').click()
    row = options.locator('.g-row').filter(has_text='购物比价')
    row.get_by_role('button', name='编辑', exact=True).click()
    click('移除天猫')
    options.locator('#groupSearch').fill('xianyu')
    click('添加闲鱼')
    click('保存搜索组')
    wait_members('shopping', ['taobao', 'jd', 'xianyu'])
    click('在快搜中查看')
    expect(options.locator('#quick .selected')).to_contain_text('购物比价')
    options.keyboard.press('Escape')
    expect(options.locator('section[data-page=groups]')).to_be_visible()
    options.locator('nav [data-page=keys]').click()
    click('设置快捷键')
    options.keyboard.press('Alt+G')
    options.wait_for_function("""async () =>
        (await chrome.storage.local.get('omnisearch_groups')).omnisearch_groups[1].shortcut === 'Alt+G'""")
    print('PASS 4.0 JSON migration, preset and edited members in chrome.storage.local')


def check_search(context, options):
    source = context.new_page()
    source.goto(BAIDU)
    source.locator('#rail .mark').click()
    expect(source.locator('#queryBox input')).to_have_value(TERM)
    ids = source.locator('#rail [data-engine-id]').evaluate_all('rows => rows.map(r => r.dataset.engineId)')
    assert ids == BACKUP['order'], ids
    group = source.locator('#quick [data-group-id]')
    expect(group).to_have_count(1)
    expect(group).to_contain_text('购物比价')
    before = set(context.pages)
    options.evaluate("""() => {
        window.targets = [];
        chrome.tabs.onCreated.addListener(tab => targets.push(tab.pendingUrl || tab.url));
    }""")
    active = 'async () => (await chrome.tabs.query({active:true, currentWindow:true}))[0].id'
    tab_id = options.evaluate(active)
    with context.expect_page(lambda _: len(set(context.pages) - before) >= len(TARGETS)):
        group.click()
    opened = set(context.pages) - before
    assert len(opened) == len(TARGETS), [p.url for p in opened]
    def expect_tabs(count):
        options.evaluate("""count => new Promise((resolve, reject) => {
            const timer = setTimeout(() => reject(Error(JSON.stringify(targets))), 5000);
            function check() {
                if (targets.length < count) return;
                clearTimeout(timer);
                chrome.tabs.onCreated.removeListener(check);
                resolve();
            }
            chrome.tabs.onCreated.addListener(check);
            check();
        })""", count)
    expect_tabs(3)
    targets = options.evaluate('targets')
    for address in targets:
        url = urlsplit(address)
        path, key = TARGETS[url.hostname]
        assert url.path == path and parse_qs(url.query).get(key) == [TERM], address
    assert [urlsplit(address).hostname for address in targets] == list(TARGETS)
    assert len(set(context.pages) - before) == len(TARGETS)
    assert options.evaluate(active) == tab_id and source.url == BAIDU
    print('PASS three real background tabs with encoded queries, source tab unchanged')
    source.keyboard.press('Alt+G')
    expect_tabs(6)
    assert options.evaluate('targets.slice(3)') == targets
    source.keyboard.press('Alt+Shift+1')
    expect_tabs(7)
    google = urlsplit(options.evaluate('targets[6]'))
    assert google.hostname == 'www.google.com' and parse_qs(google.query)['q'] == [TERM]
    print('PASS native group and single-engine keyboard shortcuts')
    source.bring_to_front()
    source.locator('#rail .mark').click()
    pages = set(context.pages)
    panel = source.locator('#omnisearch-manager')
    def inspect_panel(selector=None):
        return options.evaluate("""async ([url, selector]) => {
            const [tab] = await chrome.tabs.query({url});
            const [state] = await chrome.scripting.executeScript({
                target:{tabId:tab.id}, args:[selector], func:selector => {
                    const host = document.getElementById('omnisearch-manager');
                    const root = chrome.dom.openOrClosedShadowRoot(host);
                    if (selector) {
                        const box = root.querySelector(selector).getBoundingClientRect();
                        return [box.x + box.width/2, box.y + box.height/2];
                    }
                    return root.querySelector('dialog:modal section')?.dataset.page;
                }
            });
            return state.result;
        }""", [source.url, selector])
    source.locator('#queryBox input').fill('还没搜的型号 123')
    source.locator('#quick [aria-label="管理"]').click()
    expect(panel).to_have_count(1)
    assert inspect_panel() == 'groups'
    assert source.evaluate("document.querySelector('#omnisearch-manager').shadowRoot === null")
    source.keyboard.press('Escape')
    expect(panel).to_have_count(0)
    expect(source.locator('#queryBox input')).to_have_value('还没搜的型号 123')
    expect(source.locator('#queryBox input')).to_be_focused()
    source.keyboard.press('Escape')
    source.locator('#rail [aria-label="设置"]').click()
    expect(panel).to_have_count(1)
    assert inspect_panel() == 'favorites'
    source.mouse.click(*inspect_panel('nav [data-page="preferences"]'))
    source.mouse.click(*inspect_panel('[aria-label="深色"]'))
    expect(source.locator('#omni.dark')).to_have_count(1)
    source.mouse.click(*inspect_panel('nav [data-page="library"]'))
    assert inspect_panel() == 'library'
    source.mouse.click(10,10)
    expect(panel).to_have_count(0)
    source.locator('#rail [aria-label="设置"]').click()
    expect(panel).to_have_count(1)
    source.mouse.click(*inspect_panel('[aria-label="关闭设置"]'))
    expect(panel).to_have_count(0)
    assert set(context.pages) == pages and source.url == BAIDU
    source.locator('#rail .mark').click()
    images = source.locator('#quick .batch .logo img')
    expect(images).to_have_count(3)
    for img in images.all():
        assert img.get_attribute('src').startswith('chrome-extension://')
        assert img.evaluate('async img => {await img.decode(); return img.naturalWidth > 0}')
    print('PASS local platform logos on web pages')
    print('PASS same-page settings, groups deep link, draft restore, Escape and backdrop')


def check_spa(context):
    page = context.new_page()
    page.goto(BILI)
    expect(page.locator(HOST)).to_have_count(0)
    page.evaluate("history.pushState({}, '', '/?page=SearchResults&keyword=one')")
    expect(page.locator('[data-engine-id="bewlycat"]')).to_have_attribute('aria-current', 'true')
    page.evaluate("history.replaceState({}, '', '/?keyword=C%2B%2B+%26+CSS&page=SearchResults')")
    page.locator('#rail .mark').click()
    expect(page.locator('#queryBox input')).to_have_value('C++ & CSS')
    page.evaluate("history.pushState({}, '', '/video/abc')")
    expect(page.locator(HOST)).to_have_count(0)
    print('PASS BewlyCat SPA enter, query replacement and exit')


def run(playwright, profile):
    manifest = json.loads((EXTENSION / 'manifest.json').read_text(encoding='utf-8'))
    assert manifest['manifest_version'] == 3
    with browser(playwright, profile) as context:
        worker = context.service_workers[0] if context.service_workers else context.wait_for_event('serviceworker')
        url = urlsplit(worker.url)
        assert url.scheme == 'chrome-extension' and url.path == '/' + manifest['background']['service_worker']
        options_url = f'chrome-extension://{url.hostname}/options.html'
        options = settings(context, options_url)
        assert options.evaluate('chrome.runtime.id') == url.hostname
        print('PASS unpacked Manifest V3 worker and native options page')
        options.locator('nav [data-page=library]').click()
        files = {p.name for p in (EXTENSION / 'sites').iterdir()}
        seen = set()
        while True:
            rows = options.locator('[data-platform]')
            assert 0 < rows.count() <= 32
            images = rows.evaluate_all("""rows => Promise.all(rows.map(async row => {
                const img = row.querySelector('.logo img');
                if (!img) throw Error('缺少图标 ' + row.dataset.platform);
                img.loading = 'eager';
                await img.decode();
                return img.src.startsWith('data:') ? row.dataset.platform : new URL(img.src).pathname.split('/').pop();
            }))""")
            seen.update(images)
            next_page = options.locator('.library-footer [aria-label="下一页"]')
            if next_page.is_disabled():
                break
            next_page.click()
        assert seen == files | {'baidu','bing','bilibili','bewlycat','google'}, files - seen
        print(f'PASS all {len(seen)} logos decoded while paging through the actual library')
        check_scope(context, options)
        custom = context.new_page()
        custom.goto(CUSTOM)
        expect(custom.locator(HOST)).to_have_count(0)
        configure(options)
        custom.locator('#rail .mark').click()
        expect(custom.locator('#queryBox input')).to_have_value('notes')
        print('PASS imported custom search detected on a previously open tab')
        check_search(context, options)
        check_spa(context)

    # 复用同一个临时目录，确保配置确实写入浏览器，而非仅存在页面内存中。
    with browser(playwright, profile) as context:
        options = settings(context, options_url)
        stored = options.evaluate('chrome.storage.local.get(null)')
        groups = stored['omnisearch_groups']
        assert len(groups) == 2 and groups[0] == BACKUP['groups'][0], groups
        assert groups[1]['presetId'] == 'shopping' and groups[1]['ids'] == ['taobao', 'jd', 'xianyu']
        assert stored['omnisearch_custom_engines'][0]['url'] == BACKUP['engines'][0]['url']
        options.locator('nav [data-page="groups"]').click()
        expect(options.locator('.g-row')).to_have_count(2)
        print('PASS persisted settings after browser restart, no unexpected HTTP requests')


if __name__ == '__main__':
    with TemporaryDirectory(prefix='omnisearch-mv3-') as profile, sync_playwright() as playwright:
        run(playwright, profile)

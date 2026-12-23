"""构建后执行 python tests/extension.py。用临时用户目录加载真实扩展，拦截所有 HTTP(S) 请求。"""
import argparse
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


def check_recommendations(options):
    preference = options.get_by_label('默认固定推荐引擎', exact=True)
    options.locator('nav [data-page=preferences]').click()
    expect(preference).not_to_be_checked()
    for enabled in (True, False):
        preference.set_checked(enabled)
        options.wait_for_function("""async value =>
            (await chrome.storage.local.get('omnisearch_pin_recommendations'))
            .omnisearch_pin_recommendations === value""", arg=enabled)
        options.reload()
        options.locator('nav [data-page=presets]').click()
        options.get_by_role('button', name='整套方案', exact=True).click()
        options.get_by_role('button', name='学位论文写作', exact=True).click()
        expect(options.locator('.recommendations .samples')).to_be_visible()
        assert bool(options.locator('.recommendations input:checked').count()) == enabled
        options.locator('nav [data-page=preferences]').click()
    print('PASS opt-in bundle recommendations persist across reloads')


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


def check_group_changes(options):
    options.locator('nav [data-page=groups]').click()
    before = options.evaluate("chrome.storage.local.get('omnisearch_groups')")
    row = options.locator('.g-row').filter(has_text='购物比价')
    row.get_by_role('button', name='更多操作').click()
    row.get_by_role('button', name='删除', exact=True).click()
    expect(row).to_have_count(0)
    assert len(options.evaluate("chrome.storage.local.get('omnisearch_groups')")['omnisearch_groups']) == 1
    options.locator('.group-feedback').get_by_role('button', name='撤销').click()
    expect(row).to_have_count(1)
    assert options.evaluate("chrome.storage.local.get('omnisearch_groups')") == before
    row.get_by_role('button', name='编辑', exact=True).click()
    options.locator('.g-display input[type=file]').set_input_files(str(EXTENSION / 'icons/48.png'))
    expect(options.locator('.g-icon .group-photo')).to_be_visible()
    options.get_by_label('固定到侧栏', exact=True).check()
    options.get_by_role('button', name='保存搜索组').click()
    expect(row.locator('.group-photo')).to_have_count(1)
    print('PASS extension storage delete, undo, thumbnail and group pin')


def check_concurrent_edits(context, options):
    other = settings(context, options.url)
    for page in (options, other):
        page.locator('nav [data-page="library"]').click()
        page.locator('#platformSearch').fill('ec_docs')
        page.locator('[data-platform="ec_docs"] [aria-label="编辑"]').click()
    other.locator('form input.field').first.fill('另一页的修改')
    other.get_by_role('button', name='保存', exact=True).click()
    expect(other.locator('[data-platform="ec_docs"]')).to_contain_text('另一页的修改')
    options.locator('form input.field').first.fill('保留我的草稿')
    options.get_by_role('button', name='保存', exact=True).click()
    expect(options.locator('form .error')).to_contain_text('已在其他页面修改')
    expect(options.locator('form input.field').first).to_have_value('保留我的草稿')
    options.get_by_role('button', name='取消', exact=True).click()
    other.close()
    print('PASS concurrent edits cannot silently overwrite the newer saved platform')


def check_backup(options, profile):
    options.locator('nav [data-page="presets"]').click()
    options.get_by_role('button', name='整套方案', exact=True).click()
    options.get_by_role('button', name='新建方案', exact=True).click()
    options.get_by_role('button', name='导入当前配置', exact=True).click()
    options.locator('#plan-name').fill('个人工作台')
    options.locator('#plan-category').fill('工作室')
    options.get_by_role('button', name='保存方案', exact=True).click()
    expect(options.locator('.bundle-title h3')).to_have_text('个人工作台')
    options.locator('nav [data-page="data"]').click()
    oversized = Path(profile) / 'oversized.json'
    with oversized.open('wb') as test_file:
        test_file.truncate(32 * 1024 * 1024 + 1)
    before = options.evaluate('chrome.storage.local.get(null)')
    options.locator('input[type=file]').set_input_files(str(oversized))
    expect(options.locator('#toast')).to_contain_text('超过 32 MB')
    assert options.evaluate('chrome.storage.local.get(null)') == before
    with options.expect_download() as download:
        options.get_by_role('button', name='导出配置', exact=True).click()
    file = Path(profile) / 'roundtrip.json'
    download.value.save_as(file)
    exported = json.loads(file.read_text(encoding='utf-8'))
    assert exported['type'] == 'config' and 'backups' not in exported
    assert exported['groups'][1]['shortcut'] == 'Alt+G'
    assert exported['groups'][1]['onRail'] and exported['groups'][1]['thumbnail'].startswith('data:image/png;base64,')
    assert exported['engines'][0]['name'] == '另一页的修改'
    assert exported['engines'][0]['url'] == BACKUP['engines'][0]['url']
    assert exported['plans'][0]['groups'][1]['ids'] == ['taobao','jd','xianyu']
    assert exported['plans'][0]['category'] == '工作室'
    options.evaluate("chrome.storage.local.set({omnisearch_groups: [],omnisearch_plans: []})")
    options.locator('input[type=file]').set_input_files(str(file))
    options.get_by_role('button', name='确认导入', exact=True).click()
    options.wait_for_function("""async groups => {
        const stored = await chrome.storage.local.get('omnisearch_groups');
        return JSON.stringify(stored.omnisearch_groups) === JSON.stringify(groups);
    }""", arg=exported['groups'])
    print('PASS real JSON download and restore of groups, shortcuts and custom platforms')


def sidebar(options, page, selector):
    """从扩展隔离环境读取组件状态。鼠标和键盘仍由真实浏览器发送。"""
    expect(page.locator(HOST)).to_have_count(1)
    assert page.locator(HOST).evaluate('host => host.shadowRoot === null')
    return options.evaluate("""async ([url,selector]) => {
        const tab = (await chrome.tabs.query({})).find(t => t.url === url);
        const [state] = await chrome.scripting.executeScript({
            target:{tabId:tab.id}, args:[selector], func:async selector => {
                const host = document.getElementById('search-switcher-container');
                const root = chrome.dom.openOrClosedShadowRoot(host);
                const nodes = [...root.querySelectorAll(selector)];
                const first = nodes[0];
                if (!first) throw Error(selector);
                const rect = first.getBoundingClientRect();
                const images = nodes.filter(n => n.tagName === 'IMG');
                await Promise.all(images.map(n => n.decode()));
                return {
                    point:[rect.x + rect.width/2, rect.y + rect.height/2],
                    count:nodes.length, value:first.value, focused:root.activeElement === first,
                    selection:[first.selectionStart,first.selectionEnd], text:first.textContent,
                    ids:nodes.map(n => n.dataset.engineId), current:first.getAttribute('aria-current'),
                    images:images.map(n => n.naturalWidth > 0 && n.src.startsWith('chrome-extension://')),
                };
            }
        });
        if (!state.result) throw Error('没有找到 ' + selector);
        return state.result;
    }""", [page.url, selector])


def click_sidebar(options, page, selector):
    page.mouse.click(*sidebar(options, page, selector)['point'])


def check_search(context, options):
    source = context.new_page()
    source.goto(BAIDU)
    click_sidebar(options, source, '#rail .mark')
    assert sidebar(options, source, '#queryBox input')['value'] == TERM
    assert sidebar(options, source, '#rail [data-rail-group] img')['count'] == 1
    ids = sidebar(options, source, '#rail [data-engine-id]')['ids']
    assert ids == BACKUP['order'], ids
    group = sidebar(options, source, '#quick [data-group-id]')
    assert group['count'] == 1 and '购物比价' in group['text']
    before = set(context.pages)
    options.evaluate("""() => {
        window.targets = [];
        chrome.tabs.onCreated.addListener(tab => targets.push(tab.pendingUrl || tab.url));
    }""")
    active = 'async () => (await chrome.tabs.query({active:true, currentWindow:true}))[0].id'
    tab_id = options.evaluate(active)
    with context.expect_page(lambda _: len(set(context.pages) - before) >= len(TARGETS)):
        source.mouse.click(*group['point'])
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
    click_sidebar(options, source, '#rail .mark')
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
    source.evaluate("window.keys = []; document.addEventListener('keydown', e => keys.push(e.key))")
    source.keyboard.press('Control+a')
    source.keyboard.insert_text('还没搜的型号 123')
    source.keyboard.press('Shift+ArrowLeft')
    draft = sidebar(options, source, '#queryBox input')
    assert not source.evaluate('keys')
    options.evaluate("chrome.storage.local.set({omnisearch_theme:'light'})")
    assert sidebar(options, source, '#queryBox input') == draft
    click_sidebar(options, source, '#quick [aria-label="管理"]')
    expect(panel).to_have_count(1)
    assert inspect_panel() == 'groups'
    assert source.evaluate("document.querySelector('#omnisearch-manager').shadowRoot === null")
    source.keyboard.press('Escape')
    expect(panel).to_have_count(0)
    restored = sidebar(options, source, '#queryBox input')
    assert restored['value'] == '还没搜的型号 123' and restored['focused']
    assert restored['selection'] == draft['selection']
    source.keyboard.press('Escape')
    click_sidebar(options, source, '#rail [aria-label="设置"]')
    expect(panel).to_have_count(1)
    assert inspect_panel() == 'favorites'
    source.mouse.click(*inspect_panel('nav [data-page="preferences"]'))
    source.mouse.click(*inspect_panel('[aria-label="深色"]'))
    assert sidebar(options, source, '#omni.dark')['count'] == 1
    source.mouse.click(*inspect_panel('nav [data-page="library"]'))
    assert inspect_panel() == 'library'
    source.mouse.click(10,10)
    expect(panel).to_have_count(0)
    click_sidebar(options, source, '#rail [aria-label="设置"]')
    expect(panel).to_have_count(1)
    source.mouse.click(*inspect_panel('[aria-label="关闭设置"]'))
    expect(panel).to_have_count(0)
    assert set(context.pages) == pages and source.url == BAIDU
    click_sidebar(options, source, '#rail .mark')
    assert sidebar(options, source, '#quick .batch .logo img')['images'] == [True] * 3
    print('PASS local platform logos on web pages')
    print('PASS same-page settings, groups deep link, draft restore, Escape and backdrop')


def check_spa(context, options):
    page = context.new_page()
    page.goto(BILI)
    expect(page.locator(HOST)).to_have_count(0)
    page.evaluate("history.pushState({}, '', '/?page=SearchResults&keyword=one')")
    assert sidebar(options, page, '[data-engine-id="bewlycat"]')['current'] == 'true'
    page.evaluate("history.replaceState({}, '', '/?keyword=C%2B%2B+%26+CSS&page=SearchResults')")
    click_sidebar(options, page, '#rail .mark')
    assert sidebar(options, page, '#queryBox input')['value'] == 'C++ & CSS'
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
        expect(options.locator('.manager-version')).to_have_text('v' + manifest['version'])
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
        check_recommendations(options)
        check_scope(context, options)
        custom = context.new_page()
        custom.goto(CUSTOM)
        expect(custom.locator(HOST)).to_have_count(0)
        configure(options)
        click_sidebar(options, custom, '#rail .mark')
        assert sidebar(options, custom, '#queryBox input')['value'] == 'notes'
        print('PASS imported custom search detected on a previously open tab')
        check_group_changes(options)
        check_search(context, options)
        check_spa(context, options)
        check_concurrent_edits(context, options)
        check_backup(options, profile)

    # 复用同一个临时目录，确保配置确实写入浏览器，而非仅存在页面内存中。
    with browser(playwright, profile) as context:
        options = settings(context, options_url)
        stored = options.evaluate('chrome.storage.local.get(null)')
        assert stored['omnisearch_plans'][0]['name'] == '个人工作台'
        groups = stored['omnisearch_groups']
        assert len(groups) == 2 and groups[0] == BACKUP['groups'][0], groups
        assert groups[1]['presetId'] == 'shopping' and groups[1]['ids'] == ['taobao', 'jd', 'xianyu']
        assert stored['omnisearch_custom_engines'][0]['url'] == BACKUP['engines'][0]['url']
        options.locator('nav [data-page="groups"]').click()
        expect(options.locator('.g-row')).to_have_count(2)
        print('PASS persisted settings after browser restart, no unexpected HTTP requests')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--extension', type=Path, default=EXTENSION)
    EXTENSION = parser.parse_args().extension.resolve()
    with TemporaryDirectory(prefix='omnisearch-mv3-') as profile, sync_playwright() as playwright:
        run(playwright, profile)

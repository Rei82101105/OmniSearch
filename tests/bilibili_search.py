"""离线回归测试。安装 Playwright 和 Chromium 后执行 python tests/bilibili_search.py。"""
import json
from pathlib import Path
from urllib.parse import quote

from playwright.sync_api import sync_playwright


SCRIPT = (Path(__file__).resolve().parents[1] / "OmniSearch.js").read_text(encoding="utf8")
BASE = "https://www.bilibili.com/"
RESULTS = BASE + "?page=SearchResults"
CAT = RESULTS + "&keyword="
STANDARD = "https://search.bilibili.com/all?keyword="
WORD = "渐渐被你吸引"
GOOGLE = "https://www.google.com/search?q="
BAIDU = "https://www.baidu.com/s?wd="


def run(browser):
    page = browser.new_page(reduced_motion="reduce")
    page.set_default_timeout(2000)
    page.route("**/*", lambda route: route.fulfill(
        content_type="text/html; charset=utf-8", body="<!DOCTYPE html><body></body>"))
    errors = []
    def record_error(error):
        # 即使不注入脚本，Edge 也会在空白 Bing 模拟页读取站点全局变量 _G。
        if page.url.startswith("https://www.bing.com/") and str(error) == "_G is not defined":
            return
        if page.url.startswith((BASE, "https://search.bilibili.com/", "https://www.bing.com/")):
            errors.append((page.url, str(error)))

    page.on("pageerror", record_error)
    find = page.locator
    host = find("#search-switcher-container")

    def visit(url, scope="matched", saved=None):
        page.goto(url)
        page.evaluate("""([scope, saved]) => {
            const values = window.saved = {omnisearch_scope:scope, omnisearch_switcher_collapsed:false, ...saved};
            window.GM_getValue = (key, fallback) => values[key] ?? fallback;
            window.GM_setValue = (key, value) => values[key] = value;
        }""", [scope, saved or {}])
        page.evaluate(SCRIPT)

    def click_engine(engine, target, word):
        find(f'[data-engine-id="{engine}"]').click()
        page.wait_for_url(target + quote(word, safe=""))

    def settings():
        find('#rail [aria-label="设置"]').click()

    def import_backup(data):
        find('input[type="file"]').set_input_files({
            "name": "config.json", "mimeType": "application/json",
            "buffer": json.dumps(data).encode()
        })
        find('[aria-label="确认导入"]').click()

    cat_button = find('[data-engine-id="bewlycat"]')
    cat_row = find('dialog [data-platform="bewlycat"]')
    visit(CAT + quote(WORD))
    assert find('#rail [data-engine-id]').count() == 4
    assert not cat_button.count()
    find('#rail .mark').click()
    assert not find('.choice').filter(has_text="BewlyCat").count()
    assert find('#queryBox input').input_value() == WORD
    find('#queryBox input').fill("new keyword")
    click_engine("bilibili", CAT, "new keyword")
    visit(STANDARD + quote(WORD), saved={"omnisearch_hidden": ["bing"]})
    assert not cat_button.count()
    assert find('[data-engine-id="bilibili"]').get_attribute('data-number') == '3'
    settings()
    find('nav [aria-label="平台库"]').click()
    cat_row.get_by_role('button', name='设为常用').click()
    assert not find('[data-engine-id="bing"]').count()
    page.keyboard.press("Escape")
    assert cat_button.locator("img").evaluate("img => img.naturalWidth") == 512
    saved = page.evaluate("window.saved")
    click_engine("bewlycat", CAT, WORD)
    visit(CAT + quote(WORD), saved=saved)
    assert cat_button.get_attribute("aria-current") == "true"
    click_engine("bilibili", STANDARD, WORD)
    phrase = "渐渐被你吸引 + C++ & CSS"
    visit("https://www.bing.com/search?q=" + quote(phrase), saved=saved)
    find('#rail .mark').click()
    find('.choice').filter(has_text="BewlyCat").click()
    page.wait_for_url(CAT + quote(phrase))
    visit(CAT + quote(phrase), saved=saved)
    click_engine("google", GOOGLE, phrase)
    print("PASS BewlyCat opt-in, original icon, persistence and separate search URLs")

    visit(STANDARD + quote(WORD), saved=saved)
    settings()
    find('nav [aria-label="数据与备份"]').click()
    with page.expect_download() as download:
        find('[aria-label="导出配置"]').click()
    backup = json.loads(download.value.path().read_text(encoding="utf8"))
    import_backup({"version": "3.2", "engines": [], "hidden": [], "collapsed": False})
    assert not cat_button.count()
    import_backup(backup)
    assert cat_button.count() == 1
    assert not find('[data-engine-id="bing"]').count()
    find('nav [aria-label="平台库"]').click()
    cat_row.get_by_role('button', name='取消常用').click()
    assert not cat_button.count()
    print("PASS legacy and current backups, hide again")

    for separator in ("&", "\\&", "&amp;"):
        visit(RESULTS + separator + "keyword=" + quote(WORD), "all")
        click_engine("google", GOOGLE, WORD)
        print("PASS URL", separator)

    visit(BASE)
    assert not host.count()
    page.evaluate("history.pushState({}, '', '/?page=SearchResults&keyword=one')")
    find('[data-engine-id="bilibili"][aria-current="true"]').wait_for()
    page.evaluate("history.replaceState({}, '', '/?keyword=C%2B%2B+%26+CSS&page=SearchResults&p=2')")
    click_engine("baidu", BAIDU, "C++ & CSS")
    print("PASS SPA")

    for suffix in ("", "&keyword="):
        visit(RESULTS + suffix, "all")
        page.evaluate("""word => {
            document.body.insertAdjacentHTML('afterbegin',
                '<input placeholder="发表评论" value="ignore"><input type="search" hidden value="old">' +
                '<div class="search-box"><input placeholder="搜索"></div>');
            document.querySelector('.search-box input').value = word;
        }""", WORD)
        click_engine("google", GOOGLE, WORD)
    print("PASS input fallback")

    visit(RESULTS)
    find('#rail .mark').click()
    assert find('#queryBox input').input_value() == ""
    page.evaluate("""word => {
        const app = document.createElement('div');
        app.id = 'bewly';
        document.body.append(app);
        const input = document.createElement('input');
        input.type = 'search';
        input.value = word;
        app.attachShadow({mode:'open'}).append(input);
    }""", WORD)
    click_engine("baidu", BAIDU, WORD)
    print("PASS delayed search field in Shadow DOM")

    visit(RESULTS + "&keyword=" + quote(WORD))
    find('#rail .mark').click()
    assert find('#queryBox input').input_value() == WORD
    find('[aria-label="清空"]').click()
    find('[data-engine-id="google"]').click()
    assert find('#queryBox input').input_value() == ""
    find('#queryBox input').fill("My query")
    find('#queryBox input').press('Alt+2')
    page.wait_for_url(GOOGLE + "My%20query")
    print("PASS explicit clear and manual keyword with shortcut")

    visit(RESULTS + "&keyword=")
    find('[data-engine-id="baidu"]').click()
    assert find('#queryBox input').input_value() == ""
    find('#queryBox input').fill(WORD)
    find('#queryBox input').press("Enter")
    page.wait_for_url(BAIDU + quote(WORD))
    for url in [BASE, BASE + "?page=Home&keyword=other", BASE + "video/abc?page=SearchResults&keyword=other"]:
        visit(url)
        assert not host.count()
    visit("https://search.bilibili.com/all?keyword=standard")
    click_engine("google", GOOGLE, "standard")
    assert not errors, errors
    print("PASS empty query, exclusions, standard Bilibili")


if __name__ == "__main__":
    with sync_playwright() as pw:
        chromium = pw.chromium.launch()
        try:
            run(chromium)
        finally:
            chromium.close()

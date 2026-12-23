"""离线浏览器验收。可传 msedge 作为第一个参数。"""
import json
import sys
from harness import load_ui
from urllib.parse import parse_qs, urlsplit

from playwright.sync_api import sync_playwright

TERM = '索尼 WH-1000XM6 + C++ & 音乐'

def run(browser):
    page = browser.new_page(reduced_motion='reduce')
    page.set_default_timeout(2800)
    errors = []
    page.on('pageerror', lambda err: errors.append(str(err)))
    page.route('**/*', lambda r: r.fulfill(content_type='text/html', body='<!doctype html><body></body>'))
    f = page.locator

    def visit(url='https://www.baidu.com/s?wd=abc', saved=None):
        page.goto(url)
        page.evaluate("""saved => {
          window.saved = {omnisearch_switcher_collapsed:false,...saved};
        }""", saved or {})
        load_ui(page)

    def nav(label):
        f('nav').get_by_role('button', name=label, exact=True).click()

    def settings():
        f('#rail [aria-label="设置"]').click()

    def close():
        f('[aria-label="关闭设置"]').click()

    def ids():
        return f('#rail [data-engine-id]').evaluate_all("items=>items.map(i=>i.dataset.engineId)")

    visit(saved={'omnisearch_custom_engines':[{'id':'github','name':'旧自定义平台',
                                                'url':'https://my.example.org/search?q=%s'}],
                 'omnisearch_engine_order':['github','google']})
    assert ids()[:2] == ['ec_legacy_github','google']
    visit(saved=page.evaluate('saved'))
    assert ids()[:2] == ['ec_legacy_github','google']

    old = {'omnisearch_hidden':['baidu'], 'omnisearch_enabled_optional':['bewlycat'],
           'omnisearch_engine_order':['google','bing','bewlycat','bilibili']}
    visit(saved=old)
    assert ids() == ['google','bing','bewlycat','bilibili']
    f('#rail .mark').click()
    assert not f('#quick [data-group-id]').count()
    settings()
    nav('预设中心')
    shopping = f('[data-preset="shopping"]')
    shopping.get_by_role('button',name='添加',exact=True).click()
    assert page.evaluate("saved.omnisearch_groups[0].ids") == ['taobao','jd','tmall']
    nav('平台库')
    assert 5 <= f('[data-platform]').count() <= 48
    f('section [aria-label="下一页"]').click()
    assert not f('[data-platform="baidu"]').count()
    f('section [aria-label="上一页"]').click()
    assert f('[data-platform="baidu"]').count()
    f('#platformPage').select_option('3')
    assert not f('[data-platform="baidu"]').count()
    f('#platformPage').select_option('0')
    f('#tagFilter').click()
    assert f('#tagSearch').evaluate('e => e.matches(":focus")')
    for tag in ['日淘', '电商']:
        f('#tagSearch').fill(tag)
        f(f'.tag-option[data-tag="{tag}"]').click()
    assert f('.library-facets button').count() == 2
    assert f('[data-platform="rakuten"]').count() == 1
    page.keyboard.press('Escape')
    assert not f('#tagFilterPanel').is_visible() and f('dialog').is_visible()
    f('.library-facets [data-tag="电商"]').click()
    assert f('.library-facets button').count() == 1
    f('#platformReset').click()
    f('#platformCategory').click()
    assert f('.category-grid .category-choice').count() == 24
    f('#platformSearch').click()
    assert f('#platformCategoryPanel').is_hidden()
    f('#platformRegion').select_option('日本')
    f('[aria-label="购物"]').click()
    assert f('[data-platform="rakuten"]').count() and not f('[data-platform="jd"]').count()
    f('[data-platform="rakuten"] [data-tag="日淘"]').click()
    assert f('[data-platform="amazonjp"]').count()
    f('#platformSearch').fill('二手')
    assert f('[data-platform="mercari"]').count() and not f('[data-platform="rakuten"]').count()
    f('#platformReset').click()
    f('#platformCategory').click()
    f('.category-choice[aria-label="健康"]').click()
    assert f('[data-platform="pubmed"]').count() and f('[data-platform="who"]').count()
    f('#platformReset').click()
    f('#platformStatus').select_option('favorite')
    assert f('[data-platform]').count() == len(ids())
    f('#platformReset').click()
    print('PASS region, multi-tag, category and favorite filters')
    f('#platformSearch').fill('xianyu')
    row = f('[data-platform="xianyu"]')
    row.get_by_role('button', name='加入组').click()
    row.get_by_text('购物比价',exact=True).click()
    assert page.evaluate("saved.omnisearch_groups[0].ids") == ['taobao','jd','tmall','xianyu']
    assert ids() == ['google','bing','bewlycat','bilibili']
    print('PASS migration, adding a preset and adding a member independently')
    close()
    f('#rail .mark').click()
    f('#queryBox input').fill(TERM)
    f('#quick [data-group-id]').first.click()
    opened = page.evaluate('opened')
    assert len(opened) == 4
    for url, options in opened:
        assert [TERM] in parse_qs(urlsplit(url).query).values(), url
        assert not options['active']
    assert ids() == ['google','bing','bewlycat','bilibili']
    assert not errors, errors
    print('PASS group opens encoded queries in background')
    def btn(label):
        return f('dialog').get_by_role('button', name=label, exact=True)

    def groups():
        return page.evaluate('saved.omnisearch_groups')

    def opened_urls():
        return page.evaluate('opened.splice(0).map(pair=>pair[0])')

    def drag(source, dest):
        source.hover()
        page.mouse.down()
        dest.hover()
        page.mouse.up()

    opened_urls()
    settings()
    nav('搜索组')
    btn('编辑').click()
    f('#groupRegion').select_option('日本')
    assert btn('添加乐天市场').is_visible()
    f('#groupRegion').select_option('')
    btn('移除天猫').click()
    drag(f('.g-member span.crop').last, f('.g-member span.crop').first)
    btn('保存搜索组').click()
    assert groups()[0]['ids'] == ['xianyu','taobao','jd'], groups()
    btn('在快搜中查看').click()
    f('#queryBox input').fill(TERM)
    f('[aria-label="临时选择平台"]').click()
    f('.pick-item input').first.uncheck()
    f('[aria-label="确认搜索"]').click()
    urls = opened_urls()
    assert len(urls) == 2 and 'taobao.com' in urls[0] and 'jd.com' in urls[1]
    assert len(groups()[0]['ids']) == 3
    print('PASS group editor, whole-row sort and one-time subset')
    settings()
    nav('平台库')
    f('#platformSearch').fill('jingdong')
    f('[data-platform="jd"] .favorite').click()
    assert ids()[-1] == 'jd'
    nav('常用引擎')
    btn('定位京东').click()
    assert f('.fav-list .row').last.evaluate('e => e.matches(":focus")')
    assert f('.sample-rail .located').count() == 1
    drag(f('.fav-list .row span.crop').last,f('.fav-list .row span.crop').first)
    assert ids()[0] == 'jd'
    btn('撤销').click()
    assert ids()[-1] == 'jd'
    drag(f('.fav-list .row span.crop').last,f('.fav-list .row span.crop').first)
    f('.fav-list .favorite').first.click()
    assert 'jd' not in ids() and 'jd' in groups()[0]['ids']
    btn('撤销').click()
    assert ids()[0] == 'jd'
    f('.fav-list .favorite').first.click()
    nav('快捷键')
    btn('设置快捷键').click()
    page.keyboard.press('Alt+G')
    assert groups()[0]['shortcut'] == 'Alt+G'
    close()
    page.keyboard.press('Alt+G')
    assert len(opened_urls()) == 3
    settings()
    nav('搜索组')
    f('.g-row input').first.uncheck()
    nav('快捷键')
    assert btn('Alt+G').is_disabled() and btn('清除快捷键').is_visible()
    close()
    page.keyboard.press('Alt+G')
    assert not opened_urls()
    print('PASS favorites order, membership and group shortcuts')
    settings()
    nav('搜索组')
    f('.g-row input').first.check()
    nav('数据与备份')
    btn('立即备份').click()
    btn('选择搜索组').click()
    f('.backup-select input').first.check()
    with page.expect_download() as download:
        btn('导出搜索组').click()
    share = download.value.path().read_bytes()
    assert json.loads(share)['type'] == 'groups'
    f('input[type="file"]').set_input_files({'name':'groups.json','mimeType':'application/json','buffer':share})
    btn('确认导入').click()
    assert len(groups()) == 2 and groups()[1]['shortcut'] == ''
    btn('预览并恢复').first.click()
    btn('确认恢复').click()
    assert len(groups()) == 1
    nav('预设中心')
    btn('整套方案').click()
    btn('电商购物').click()
    previous_favorites = ids()
    assert not f('.bundle-detail .samples input:checked').count()
    btn('应用方案').click()
    assert ids() == previous_favorites
    assert len([g for g in groups() if g['presetId']=='shopping']) == 1
    assert groups()[0]['ids'] == ['xianyu','taobao','jd']
    nav('预设中心')
    btn('整套方案').click()
    btn('极简模式').click()
    f('input[name=mode]').last.check()
    assert btn('应用方案').is_disabled()
    f('.recommendations summary').click()
    btn('全选可用平台').click()
    btn('应用方案').click()
    btn('确认替换').click()
    assert not groups() and ids() == ['baidu','google','bing']
    nav('数据与备份')
    btn('预览并恢复').first.click()
    btn('确认恢复').click()
    assert groups()[0]['ids'] == ['xianyu','taobao','jd']
    print('PASS sharing, restoring, merge and replace')
    nav('预设中心')
    f('[data-preset="coding"]').get_by_text('调整平台').click()
    btn('返回预设中心').click()
    f('[data-preset="coding"]').get_by_text('调整平台').click()
    f('#groupSearch').fill('jd.com')
    btn('添加京东').click()
    btn('保存搜索组').click()
    assert groups()[-1]['ids'][-1] == 'jd'
    assert f('[data-preset="coding"]').get_by_text('编辑我的组').is_visible()
    nav('平台库')
    btn('自定义平台').click()
    f('form input.field').first.fill('内部文档')
    page.once('dialog', lambda dialog: dialog.dismiss())
    nav('常用引擎')
    assert f('form input.field').first.input_value() == '内部文档'
    f('form input.field').nth(1).fill('https://docs.example.org/query?q=%s')
    f('form input.field').nth(2).fill('开发 团队，文档 开发')
    f('form input.switch').uncheck()
    btn('保存').click()
    assert f('[data-platform] [data-tag="团队"]').count() == 1
    assert page.evaluate("saved.omnisearch_custom_engines[0].tags") == ['开发','团队','文档']
    assert not any(i.startswith('ec_') for i in ids())
    nav('搜索组')
    f('.g-row [aria-label="编辑"]').first.click()
    f('#groupSearch').fill('团队 文档')
    btn('添加内部文档').click()
    btn('保存搜索组').click()
    nav('外观与交互')
    f('[aria-label="批量搜索提醒"]').select_option('3')
    f('[aria-label="显示范围"]').select_option('all')
    snapshot = page.evaluate('saved')
    visit('https://example.org/', snapshot)
    page.keyboard.press('Alt+G')
    assert f('#queryBox input').input_value() == ''
    f('#queryBox input').fill(TERM)
    f('#queryBox input').press('Enter')
    assert not opened_urls()
    f('[aria-label="确认搜索"]').click()
    urls = opened_urls()
    assert len(urls) == 4 and 'docs.example.org' in urls[-1]
    print('PASS custom engine, empty input and multi-tab confirmation')
    visit('https://www.goofish.com/search?q=C%2B%2B+%26+CSS', {'omnisearch_groups':[groups()[0]]})
    f('#rail .mark').click()
    assert f('#queryBox input').input_value() == 'C++ & CSS'
    visit('https://www.goofish.com/search?q=unknown')
    assert not f('#search-switcher-container').count()
    visit(saved=snapshot)
    f('#rail .mark').click()
    assert f('#quick [data-group-id]').count() == 3
    f('.batch-more').click()
    assert f('#quick [data-group-id]').count() == len(snapshot['omnisearch_groups'])
    page.keyboard.press('Escape')
    settings()
    nav('搜索组')
    f('.g-row [aria-label="编辑"]').first.click()
    btn('恢复预设').click()
    btn('恢复').click()
    btn('保存搜索组').click()
    assert groups()[0]['ids'] == ['taobao','jd','tmall']
    nav('外观与交互')
    btn('深色').click()
    assert f('#omni.dark').count() == 1
    btn('右侧').click()
    assert f('#dock.right').count() == 1
    f('[aria-label="右侧留白"]').select_option('gap16')
    close()
    assert page.evaluate('saved.omnisearch_right_gap') == 'gap16'
    print('PASS expanding quick groups, resetting preset, dark theme and right gap')
    visit()
    settings()
    nav('预设中心')
    assert f('[data-preset]').count() == 12
    btn('加载更多').click()
    assert f('[data-preset]').count() == 24
    extra = f('[data-preset]').last
    extra.get_by_text('调整平台').click()
    btn('取消').click()
    assert f('[data-preset]').count() == 24
    assert f('.preset-body').evaluate('e => e.scrollTop > 0')
    btn('自然户外').click()
    f('#presetSearch').fill('鸟鸣')
    assert f('[data-preset="birds"]').count() == 1
    btn('整套方案').click()
    assert f('#presetSearch').input_value() == '鸟鸣'
    btn('观鸟与博物').click()
    assert f('.bundle-group').count() == 4
    assert not f('.bundle-detail .samples input:checked').count()
    f('.recommendations summary').click()
    f('.bundle-detail .samples label').filter(has_text='xeno-canto').locator('input').check()
    f('.bundle-group input[aria-label="植物分类与分布"]').uncheck()
    f('#presetSearch').fill('')
    btn('园艺与植物').click()
    btn('观鸟与博物').click()
    assert not f('.bundle-detail .samples input').first.is_checked()
    assert not f('.bundle-group input[aria-label="植物分类与分布"]').is_checked()
    btn('应用方案').click()
    assert ids()[:4] == ['baidu','google','bing','bilibili']
    assert 'xenocanto' in ids() and 'inaturalist' not in ids()
    assert [g['presetId'] for g in groups()] == ['birds','biodiversity','photography']
    nav('预设中心')
    btn('整套方案').click()
    f('#presetSearch').fill('知网 维普')
    btn('中文文献检索').click()
    f('input[name=mode]').last.check()
    f('.recommendations summary').click()
    for checkbox in f('.samples input').all():
        checkbox.uncheck()
    assert btn('应用方案').is_enabled()
    f('.samples input').first.check()
    btn('应用方案').click()
    btn('确认替换').click()
    assert ids() == ['cnki']
    assert groups()[0]['ids'] == ['cnki','wanfang','cqvip','baiduxueshu']
    nav('数据与备份')
    btn('预览并恢复').first.click()
    btn('确认恢复').click()
    assert [g['presetId'] for g in groups()] == ['birds','biodiversity','photography']
    print('PASS vertical search, selective merge and replace, automatic backup')
    visit(saved={'omnisearch_groups': [
        dict(id=f'g_{i}', name=f'测试组 {i}', icon='layers', ids=['google'], visible=True)
        for i in range(9)]})
    settings()
    nav('搜索组')
    f('#myGroupSearch').fill('测试组 8')
    assert f('.g-row:visible').count() == 1
    nav('平台库')
    f('#platformSearch').fill('京东')
    f('[data-platform=jd] [aria-label="加入组"]').click()
    f('#joinSearch').fill('测试组 8')
    btn('测试组 8').click()
    assert groups()[8]['ids'] == ['google','jd']
    f('[data-platform=jd] .chip').click()
    btn('返回平台库').click()
    assert f('#platformSearch').input_value() == '京东'
    print('PASS group search and return to the filtered library')
    assert not errors, errors
    assert not errors, errors
    print('PASS optional platform matching and exclusions')

if __name__ == '__main__':
    with sync_playwright() as pw:
        b = pw.chromium.launch(channel=sys.argv[1] if len(sys.argv)>1 else None)
        try:
            run(b)
        finally:
            b.close()

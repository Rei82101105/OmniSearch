"""搜索组与预设共用的撤销、冲突保护和编辑器草稿。"""
from pathlib import Path
import json

from playwright.sync_api import expect
from harness import load_ui


def run(browser):
    page = browser.new_page(viewport={'width': 1120, 'height': 740}, reduced_motion='reduce')
    page.set_default_timeout(3500)
    errors = []
    page.on('pageerror', lambda exc: errors.append(str(exc)))
    page.route('**/*', lambda r: r.fulfill(content_type='text/html', body='<!doctype html><body></body>'))
    page.goto('https://www.baidu.com/s?wd=demo')
    initial = [dict(id=f'g_{n}', name=f'搜索组 {n}', ids=['bing'], visible=True, shortcut='',
                    icon='book', presetId='') for n in range(12)]
    initial[-1].update(name='购物比价', ids=['jd', 'google'], visible=False, shortcut='Alt+G')
    page.evaluate('groups => window.saved={omnisearch_groups:groups,omnisearch_switcher_collapsed:false}', initial)
    load_ui(page)
    f = page.locator

    def click(label, scope=None):
        (scope or f('dialog')).get_by_role('button', name=label, exact=True).click()

    def groups():
        return page.evaluate('saved.omnisearch_groups')

    f('#rail [aria-label="设置"]').click()
    click('搜索组', f('nav'))
    row = f('.g-row[data-id=g_11]')
    click('更多操作', row)
    click('删除', row)
    assert groups() == initial[:-1], '行尾删除应直接生效，不应再跳到列表顶部二次确认'
    assert f('section').evaluate('e=>e.scrollTop') > 0
    click('撤销')
    assert groups() == initial
    f('#myGroupSearch').fill('购物')
    click('更多操作', row)
    click('删除', row)
    expect(f('#myGroupSearch')).to_have_value('购物')
    click('撤销')
    expect(row).to_be_visible()
    print('PASS immediate deletion and undo retain position, filters, members and shortcut')
    click('编辑', row)
    click('移除Google')
    click('撤销修改')
    assert f('.g-member').count() == 2
    click('重做修改')
    assert f('.g-member').count() == 1
    click('取消')
    expect(f('#myGroupSearch')).to_have_value('购物')
    assert groups() == initial
    click('预设中心', f('nav'))
    card = f('[data-preset=shopping]')
    click('添加', card)
    assert groups() == initial
    assert f('.g-name').input_value() == '购物比价 2'
    click('保存搜索组')
    assert groups()[:-1] == initial and groups()[-1]['name'] == '购物比价 2'
    click('撤销')
    assert groups() == initial
    assert not f('.preset-card').get_by_text('替换平台').count()
    coding = f('[data-preset=coding]')
    click('添加', coding)
    assert groups()[-1]['presetId'] == 'coding'
    click('移除预设组', coding)
    assert groups() == initial
    click('撤销')
    assert groups()[-1]['presetId'] == 'coding'
    click('撤销')
    assert groups() == initial
    print('PASS same-name copy, preset removal and successive undo')
    click('整套方案')
    click('电商购物')
    conflict = f('.bundle-group.conflict').filter(has_text='购物比价')
    expect(conflict.locator('input')).not_to_be_checked()
    click('清空组选择')
    expect(f('.bundle-footer')).to_contain_text('请勾选')
    click('全选新组')
    expect(conflict.locator('input')).not_to_be_checked()
    conflict.click()
    click('应用方案')
    assert groups()[:len(initial)] == initial
    added = next(g for g in groups() if g['name'] == '购物比价 · 副本')
    assert added['ids'] == ['taobao','jd','tmall'] and not added['presetId']
    click('撤销')
    assert groups() == initial
    click('预设中心', f('nav'))
    click('整套方案')
    click('电商购物')
    f('input[name=mode]').last.check()
    assert not f('.bundle-detail .samples input:checked').count()
    expect(f('.recommendations .samples')).to_be_visible()
    click('核对替换内容')
    expect(f('.bundle-detail')).to_contain_text('搜索组 10')
    expect(f('.bundle-detail')).to_contain_text('保留当前常用引擎')
    click('取消')
    assert groups() == initial
    click('核对替换内容')
    click('确认替换')
    assert groups() != initial and not any(g.get('onRail') for g in groups())
    assert f('#rail [data-engine-id]').count() == 4
    click('撤销')
    assert groups() == initial
    click('外观与交互', f('nav'))
    pin = page.get_by_label('默认固定推荐引擎', exact=True)
    expect(pin).not_to_be_checked()
    pin.check()
    assert page.evaluate('saved.omnisearch_pin_recommendations') is True
    click('预设中心', f('nav'))
    click('整套方案')
    click('电商购物')
    expect(f('.recommendations .samples')).to_be_visible()
    assert f('.samples input:enabled:checked').count() > 0
    assert not f('.samples input:enabled:not(:checked)').count()
    click('取消全选')
    expect(f('.bundle-footer')).to_contain_text('常用引擎不变')
    click('全选可用平台')
    click('应用方案')
    assert f('#rail [data-engine-id]').count() > 4
    assert not any(g.get('onRail') for g in groups())
    click('撤销')
    assert f('#rail [data-engine-id]').count() == 4
    click('预设中心', f('nav'))
    click('整套方案')
    click('极简模式')
    f('input[name=mode]').last.check()
    assert f('.samples input:checked').count() == 3
    click('核对替换内容')
    click('确认替换')
    assert not groups()
    click('撤销')
    assert groups() == initial
    assert f('#rail [data-engine-id]').count() == 4
    print('PASS one-click plan undo restores favorites and groups')
    assert not f('[data-rail-group]').count()
    click('编辑', row)
    f('.g-display input[type=file]').set_input_files(str(Path(__file__).resolve().parents[1]/'extension/icons/48.png'))
    expect(f('.g-icon .group-photo')).to_be_visible()
    click('撤销修改')
    assert not f('.g-icon .group-photo').count()
    click('重做修改')
    f('.g-display input[type=checkbox]').last.check()
    click('保存搜索组')
    expect(f('[data-rail-group=g_11] .group-photo')).to_have_count(1)
    assert groups()[-1]['thumbnail'].startswith('data:image/png;base64,')
    assert groups()[-1]['onRail'] and not groups()[-1]['visible']
    click('关闭设置')
    f('[data-rail-group=g_11]').click()
    assert len(page.evaluate('opened')) == 2
    f('#rail .mark').click()
    assert f('#queryBox input').input_value() == 'demo'
    assert f('.quick-label').first.inner_text() == '常用引擎'
    assert not f('#quick [data-group-id=g_11]').count()
    page.keyboard.press('ArrowUp')
    assert f('#quick .selected').get_attribute('data-group-id') == 'g_2'
    page.keyboard.press('Escape')
    f('#rail [aria-label="设置"]').click()
    click('外观与交互', f('nav'))
    page.get_by_label('快搜排列顺序').select_option('groups')
    click('数据与备份', f('nav'))
    with page.expect_download() as download:
        click('导出配置')
    exported = json.loads(download.value.path().read_text(encoding='utf8'))
    assert exported['quickOrder'] == 'groups'
    assert exported['pinRecommendations'] is True
    assert exported['groups'][-1] == groups()[-1]
    click('关闭设置')
    f('#rail .mark').click()
    assert '搜索组' in f('.quick-label').first.inner_text()
    page.keyboard.press('ArrowUp')
    assert f('#quick .selected').get_attribute('data-group-id') == 'g_2'
    page.keyboard.press('Escape')
    f('#rail [aria-label="设置"]').click()
    click('搜索组', f('nav'))
    click('更多操作', row)
    click('从侧栏移除', row)
    expect(f('[data-rail-group]')).to_have_count(0)
    click('撤销')
    expect(f('[data-rail-group=g_11]')).to_have_count(1)
    assert not errors, errors
    page.close()
    print('PASS opt-in sidebar groups, local image, backup and keyboard order in both layouts')

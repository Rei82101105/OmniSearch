"""个人方案的编辑、领域筛选、应用和快照隔离。"""
from playwright.sync_api import expect
from harness import load_ui


def run(browser):
    page = browser.new_page(viewport={'width': 1160, 'height': 840}, reduced_motion='reduce')
    page.set_default_timeout(3500)
    page.route('**/*', lambda r: r.fulfill(content_type='text/html', body='<!doctype html><body></body>'))
    errors = []
    page.on('pageerror', lambda exc: errors.append(str(exc)))
    page.goto('https://www.baidu.com/s?wd=demo')
    initial = [dict(id='g_mine', name='我的组一', ids=['bing'], visible=False, shortcut='Alt+J',
                    icon='book', presetId='', onRail=True)]
    page.evaluate("""groups => window.saved = {omnisearch_groups:groups, omnisearch_switcher_collapsed:false,
        omnisearch_custom_engines:[{id:'ec_demo',name:'内部文库',url:'https://docs.example.org/?q=%s'}],
        omnisearch_hidden:['ec_demo']}""", initial)
    load_ui(page)
    f = page.locator

    def click(label, scope='dialog'):
        f(scope).get_by_role('button', name=label, exact=True).click()

    def plans():
        return page.evaluate('saved.omnisearch_plans')

    def open_plans():
        click('预设中心', 'nav')
        click('整套方案')

    f('#rail [aria-label="设置"]').click()
    click('预设中心', 'nav')
    click('我的方案')
    expect(f('.plan-welcome')).to_be_visible()
    click('用当前配置创建')
    expect(f('.plan-item')).to_have_count(1)
    click('撤销方案修改')
    click('取消')
    click('浏览内置方案')
    expect(f('.bundle-list')).to_be_visible()
    click('新建方案')
    click('保存方案')
    expect(f('.plan-editor .error')).to_contain_text('名称')
    f('#plan-name').fill('研一文献')
    f('#plan-category').fill('实验室')
    click('保存方案')
    expect(f('.plan-editor .error')).to_contain_text('添加')
    click('我的组')
    click('添加我的组一')
    click('定位我的组一')
    expect(f('.plan-item')).to_be_focused()
    click('编辑我的组一')
    page.get_by_label('搜索组名称', exact=True).fill('馆藏')
    f('#groupSearch').fill('内部文库')
    click('添加内部文库')
    click('保存到方案')
    click('预设组')
    f('#planGroupFilter').select_option('学术科研')
    f('#planSearch').fill('中文论文')
    click('添加中文论文')
    click('上移', '.plan-item:last-child')
    click('推荐引擎')
    f('#planEngineFilter').select_option('学术')
    f('#planSearch').fill('知网')
    click('添加中国知网')
    click('编辑搜索组')
    expect(f('#planSearch')).to_have_value('中文论文')
    expect(f('.plan-item')).to_have_count(2)
    click('推荐引擎')
    expect(f('#planSearch')).to_have_value('知网')
    click('保存方案')
    expect(f('.bundle-title h3')).to_have_text('研一文献')
    assert page.evaluate('saved.omnisearch_groups') == initial
    assert not f('.recommendations input:checked').count()
    assert plans()[0]['ids'] == ['cnki']
    assert [g['name'] for g in plans()[0]['groups']] == ['中文论文', '馆藏']
    assert plans()[0]['groups'][1]['ids'] == ['bing', 'ec_demo']
    assert f('#rail [data-engine-id]').count() == 4
    expect(f('.preset-toolbar [aria-label="我的方案"]')).to_have_attribute('aria-pressed','true')
    expect(f('.browse-quick button')).to_have_count(1)
    f('#presetCategory').click()
    click('实验室', '#presetCategoryPanel')
    f('#presetSearch').fill('内部文库')
    expect(f('.bundle-list .page')).to_have_count(1)
    click('应用方案')
    groups = page.evaluate('saved.omnisearch_groups')
    assert [g['name'] for g in groups] == ['我的组一','中文论文','馆藏']
    assert groups[-1]['visible'] and not groups[-1].get('onRail') and not groups[-1]['shortcut']
    assert f('#rail [data-engine-id]').count() == 4
    click('撤销')
    assert page.evaluate('saved.omnisearch_groups') == initial
    assert len(plans()) == 1
    print('PASS isolated plan editor, custom domains, member search, merge and undo')

    open_plans()
    click('中文文献检索')
    click('定制方案')
    f('#plan-name').fill('中文文献检索')
    click('保存方案')
    expect(f('.plan-editor .error')).to_contain_text('同名')
    f('#plan-name').fill('期刊追踪')
    click('移除中文论文')
    click('撤销方案修改')
    expect(f('[aria-label="移除中文论文"]')).to_be_visible()
    click('重做方案修改')
    expect(f('[aria-label="移除中文论文"]')).to_have_count(0)
    click('新建组')
    page.get_by_label('搜索组名称', exact=True).fill('查资料')
    f('#groupSearch').fill('Google')
    click('添加Google')
    click('保存到方案')
    click('保存方案')
    assert plans()[1]['groups'][-1]['name'] == '查资料'
    expect(f('.bundle-title h3')).to_have_text('期刊追踪')
    click('编辑方案')
    click('选择领域')
    click('实验室', '#planDomainPanel')
    click('更换方案图标')
    click('开发', '#planIconPanel')
    click('保存方案')
    assert plans()[1]['category'] == '实验室' and plans()[1]['icon'] == 'code'
    click('复制方案')
    click('保存方案')
    assert len(plans()) == 3
    click('删除方案')
    click('确认删除')
    assert len(plans()) == 2
    click('新建方案')
    click('导入当前配置')
    f('#plan-name').fill('平时')
    click('保存方案')
    assert plans()[-1]['groups'] == [dict(name='我的组一', ids=['bing'], icon='book')]
    assert len(plans()[-1]['ids']) == 4
    click('研一文献')
    f('input[name=mode]').last.check()
    click('编辑方案')
    click('取消')
    expect(f('input[name=mode]').last).to_be_checked()
    click('核对替换内容')
    click('确认替换')
    assert [g['name'] for g in page.evaluate('saved.omnisearch_groups')] == ['中文论文', '馆藏']
    click('撤销')
    assert page.evaluate('saved.omnisearch_groups') == initial
    assert not errors, errors
    print('PASS built-in customization, create group, edit, duplicate, delete, current configuration, replace')
    page.close()

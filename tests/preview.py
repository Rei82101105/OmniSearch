"""离线检查七页布局，可选 --docs 更新 README 的实机截图。"""
import argparse
from harness import load_ui
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


def inspect(browser, output, docs):
    errors = []
    for theme in ['light', 'dark']:
        page = browser.new_page(viewport={'width':1160,'height':840}, device_scale_factor=2 if docs else 1,
                                color_scheme=theme, reduced_motion="reduce")
        page.set_default_timeout(3000)
        page.on("pageerror", lambda err: errors.append(str(err)))
        color = '#eff3f8' if theme == 'light' else '#171b22'
        page.route('**/*', lambda r: r.fulfill(content_type='text/html', body=f'<!doctype html><body style="background:{color}"></body>'))
        page.goto('https://www.bing.com/search?q=CSS%20Grid')
        page.evaluate("""theme => {
            window.saved = {omnisearch_theme:theme, omnisearch_switcher_collapsed:false,
                omnisearch_new_tab:true, omnisearch_groups:[
                {id:'g_buy',name:'购物比价',icon:'shopping',ids:['taobao','jd','xianyu'],visible:true,shortcut:'Alt+G',presetId:'shopping'},
                {id:'g_media',name:'视频评测',icon:'video',ids:['bilibili','youtube'],visible:true,shortcut:'',presetId:'video'},
                {id:'g_paper',name:'学术研究',icon:'book',ids:['scholar','arxiv','pubmed'],visible:false,shortcut:'',presetId:'research'}
            ]};
        }""", theme)
        load_ui(page)
        f = page.locator
        # 给网页留出截图边距，保留控件原有大小。
        f('#omni').evaluate("""app => {
            app.style.setProperty('--edge-gap','26px');
            const style = document.createElement('style');
            style.textContent='dialog::backdrop {background:transparent}';
            app.getRootNode().append(style);
        }""")
        f('#rail .mark').click()
        page.mouse.move(1130,815)
        page.evaluate("document.fonts.ready")
        f('#queryBox input').evaluate('e=>e.setSelectionRange(e.value.length,e.value.length)')
        tag = '-dark' if theme == 'dark' else ''
        if docs:
            page.screenshot(path=ROOT/'docs'/f'quick-search{tag}.png',
                            clip={'x':0,'y':145,'width':468,'height':550}, caret='hide')
        elif output:
            page.screenshot(path=output/f'quick-{theme}.png',
                            clip={'x':0,'y':145,'width':468,'height':550}, caret='hide')
        f('#rail [aria-label="设置"]').click()
        for width in [1160, 768, 390, 320]:
            page.set_viewport_size({'width':width,'height':840})
            for key in ['favorites','library','categories','tags','groups','editor','presets','plans','plan-editor','preferences','keys','data']:
                if key == 'editor':
                    f('.g-tools [aria-label="编辑"]').first.click()
                elif key == 'categories':
                    f('#platformCategory').click()
                elif key == 'tags':
                    page.keyboard.press('Escape')
                    f('#tagFilter').click()
                elif key == 'plan-editor':
                    f('[aria-label="定制方案"]').click()
                    f('#plan-name').fill('周末观鸟手册')
                    f('#plan-category').fill('城市自然观察')
                    f('#plan-category').blur()
                elif key == 'plans':
                    f('button[aria-label="整套方案"]').click()
                    f('#presetCategory').click()
                    f('.category-choice[aria-label="自然户外"]').click()
                    if width <= 550:
                        f('#planSelect').select_option('field')
                    else:
                        f('[data-plan="field"]').click()
                else:
                    f('nav [data-page="'+key+'"]').click()
                if key == 'groups':
                    samples = f('.g-samples .logo')
                    assert samples.count() == 8
                    assert samples.evaluate_all("""logos => logos.every(logo => {
                        const icon = logo.getBoundingClientRect();
                        const name = logo.nextElementSibling.getBoundingClientRect();
                        return icon.width >= 15 && icon.width <= 16 && icon.height === icon.width &&
                            Math.abs(icon.y + icon.height/2 - name.y - name.height/2) < 1 &&
                            !logo.style.backgroundColor;
                    })"""), (theme, width)
                    for platform in ('scholar', 'pubmed'):
                        color = f(f'.g-samples [data-id="{platform}"]').evaluate('el => getComputedStyle(el).backgroundColor')
                        assert (color != 'rgba(0, 0, 0, 0)') == (theme == 'dark' and platform == 'pubmed')
                if key == 'library':
                    f('#platformCategory').click()
                    f('.category-choice[aria-label="购物"]').click()
                page.mouse.move(width-2,830)
                overflow = f('section').evaluate('s => s.scrollWidth-s.clientWidth')
                if overflow > 2:
                    errors.append((theme,key,width,overflow))
                if width == 1160 and docs and key in ['preferences','presets','groups','editor','library','plans','plan-editor','categories','tags','favorites']:
                    page.screenshot(path=ROOT/'docs'/f'{key}{tag}.png',caret='hide')
                if output and width in [1160,390]:
                    f('dialog').screenshot(path=output/f'{theme}-{width}-{key}.png',caret='hide')
                if key == 'plan-editor':
                    page.once('dialog', lambda dialog: dialog.accept())
                    f('.plan-footer [aria-label="取消"]').click()
            print('checked',theme,width)
        page.close()
    errors = [err for err in errors if err != '_G is not defined']
    assert not errors, errors


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--docs',action='store_true')
    parser.add_argument('--output',type=Path)
    args = parser.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        try:
            inspect(browser,args.output,args.docs)
        finally:
            browser.close()

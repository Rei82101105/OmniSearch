"""同页测试侧栏和设置组件。真实隔离环境、注入和原生标签页另见 extension.py。"""
from pathlib import Path

UI = (Path(__file__).resolve().parents[1] / 'dist/OmniSearch/options.js').read_text(encoding='utf8')


def load_ui(page):
    page.evaluate("""() => {
        window.opened = [];
        window.chrome ??= {};
        window.chrome.storage = {
            onChanged: {addListener() {}, removeListener() {}},
            local: {
                async get(keys) {
                    return structuredClone(Object.fromEntries(keys.filter(k => k in saved).map(k => [k,saved[k]])));
                },
                async set(data) { Object.assign(saved,structuredClone(data)); }
            }
        };
        window.chrome.runtime = {
            async sendMessage({type,urls,active}) {
                if (type !== 'openTabs') throw Error(type);
                for (const url of urls) opened.push([url,{active}]);
                return {ok:true, failed:0, count:urls.length};
            }
        };
    }""")
    page.evaluate(UI)
    page.evaluate('() => globalThis.omniOpenManager()')

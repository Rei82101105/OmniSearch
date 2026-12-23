"""同页测试侧栏和设置组件。真实隔离环境、注入和原生标签页另见 extension.py。"""
import json
from pathlib import Path
from base64 import b64encode
from mimetypes import guess_type

UI = (Path(__file__).resolve().parents[1] / 'dist/OmniSearch/options.js').read_text(encoding='utf8')
ICONS = {'sites/' + file.name: 'data:' + guess_type(file.name)[0] + ';base64,' + b64encode(file.read_bytes()).decode()
         for file in (Path(__file__).resolve().parents[1] / 'dist/OmniSearch/sites').glob('*')}


def load_ui(page):
    manifest = json.loads((Path(__file__).resolve().parents[1] / 'dist/OmniSearch/manifest.json').read_text(encoding='utf8'))
    page.evaluate("""([icons,manifest]) => {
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
            getManifest() { return manifest; },
            getURL(path) { return icons[path]; },
            async sendMessage({type,urls,active}) {
                if (type !== 'openTabs') throw Error(type);
                for (const url of urls) opened.push([url,{active}]);
                return {ok:true, failed:0, count:urls.length};
            }
        };
    }""", [ICONS,manifest])
    page.evaluate(UI)
    page.evaluate('() => globalThis.omniOpenManager()')

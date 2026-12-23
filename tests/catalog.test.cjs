'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

// 模拟点击快搜，然后让脚本从目标地址识别平台、读回关键词，全程不访问网络。
const source = ['routes.js', 'builtins.js', 'catalog.js', 'recommendations.js', 'engines.js', 'model.js']
    .map(file => fs.readFileSync(path.join(__dirname, '..', 'src', file), 'utf8')).join('\n');
const location = { assign(url) { this.href = url; } };
const quickInput = { value: '' };
const settings = new Map();
const { catalog, groupPresets, bundles, original, groupIcons, search, currentEngine, getQuery, matchesEngine } =
    vm.runInNewContext(source + `
        const read = (key,fallback) => settings.get(keys[key]) ?? fallback;
        ({ catalog, groupPresets, bundles, original: Object.keys(BUILTIN_ENGINES),
           groupIcons, search, currentEngine, getQuery, matchesEngine })
    `, {
        URL, URLSearchParams, location, queryInput: quickInput, queryEdited: true, quick: { hidden: false },
        settings, isManager:false
    });
const engines = new Set([...original, ...catalog.map(item => item.id)]);
const groups = new Set(groupPresets.map(group => group.id));
test.beforeEach(() => settings.clear());

function checkPage(url, engine, query) {
    location.href = url;
    assert.equal(currentEngine()?.id, engine, url);
    assert.equal(getQuery(), query, url);
}

function checkReferences(owner, ids, valid) {
    assert.ok(Array.isArray(ids), owner);
    assert.equal(ids.length, new Set(ids).size, owner + ' 存在重复引用');
    for (const id of ids) assert.ok(valid.has(id), owner + ' 引用了未知 ID ' + id);
}

test('平台、组合和方案均有唯一的 ID 和名称，保留旧版 ID', () => {
    for (const items of [catalog, groupPresets, bundles]) {
        assert.equal(new Set(items.map(item => item.id)).size, items.length);
        assert.equal(new Set(items.map(item => item.name)).size, items.length);
        for (const { id, name } of items) {
            assert.match(id, /^[a-z][a-z0-9_-]*$/);
            assert.ok(name.trim(), id);
        }
    }
    assert.equal(engines.size, original.length + catalog.length);
    checkReferences('旧版入口', ['baidu', 'google', 'bing', 'bilibili', 'bewlycat'], new Set(original));
    assert.ok(catalog.length >= 100);
    checkReferences('常用平台', ['taobao', 'jd', 'tmall', 'xianyu', 'smzdm', 'amazon', 'youtube',
        'github', 'scholar', 'arxiv', 'pubmed', 'zhihu', 'xiaohongshu'], engines);
});

test('每个平台都有分类、别名和本地图标信息', () => {
    for (const { id, category, aliases, mark, color } of catalog) {
        assert.match(category, /^\S{1,4}$/, id);
        assert.match(aliases, /^\S+(?: \S+)*$/, id);
        assert.match(mark, /^\S{1,2}$/u, id);
        assert.match(color, /^#[0-9a-f]{6}$/i, id);
    }
});

test('用拼音、缩写和分类组合筛选常用平台', () => {
    for (const [text, id] of [['购物 jingdong', 'jd'], ['XHS', 'xiaohongshu'], ['油管', 'youtube'],
        ['开发 GH', 'github'], ['谷歌 学术', 'scholar']]) {
        assert.ok(matchesEngine(catalog.find(item => item.id === id), text), text);
    }
});

test('HTTPS 网址模板只有一个关键词位置，特殊字符不会改变站点或额外参数', () => {
    settings.set('omnisearch_enabled_optional', catalog.map(item => item.id));
    assert.equal(new Set(catalog.map(item => item.url)).size, catalog.length);
    for (const engine of catalog) {
        const { id, url } = engine;
        const template = new URL(url);
        assert.equal(template.protocol, 'https:', id);
        assert.equal(template.username + template.password, '', id);
        assert.equal(url.split('%s').length, 2, id);
        assert.ok(!template.host.includes('%s'), id);
        for (const word of ['中文 空格🚀', 'C++ & C# / 100% ?x=1+2#段', "a'b $& %s = %2F"]) {
            quickInput.value = word;
            search(engine, { type: 'click', button: 0 });
            const actual = new URL(location.href);
            assert.equal(actual.origin, template.origin, id);
            assert.deepEqual([...actual.searchParams.keys()], [...template.searchParams.keys()], id);
            assert.equal(currentEngine()?.id, id);
            assert.equal(getQuery(), word, id);
        }
    }
});

test('组内搜索页可改变筛选条件和结尾斜杠，普通页面仍不读取关键词', () => {
    const group = { name: '测试', ids: ['jd', 'translate', 'arxiv', 'pexels', 'douyin'], visible: true };
    settings.set('omnisearch_groups', [group]);
    checkPage('https://search.jd.com/Search?keyword=shoes', 'jd', 'shoes');
    checkPage('https://search.jd.com/Search/?enc=UTF-8&keyword=C%2B%2B', 'jd', 'C++');
    checkPage('https://arxiv.org/search?searchtype=title&query=machine+learning', 'arxiv', 'machine learning');
    checkPage('https://translate.google.com/?sl=en&tl=zh-CN&text=ice&op=translate', 'translate', 'ice');
    checkPage('https://www.pexels.com/search/blue%20sky', 'pexels', 'blue sky');
    checkPage('https://www.douyin.com/search/a%2Fb/', 'douyin', 'a/b');
    checkPage('https://search.jd.com/Search?p=5', undefined, '');
    checkPage('https://search.jd.com/order?keyword=shoes', undefined, '');
    group.visible = false;
    checkPage('https://search.jd.com/Search?keyword=shoes', undefined, '');
});

test('Google 图片和普通 Google 搜索共用路径时保留分类', () => {
    settings.set('omnisearch_enabled_optional', ['googleimages']);
    checkPage('https://www.google.com/search?q=snow', 'google', 'snow');
    checkPage('https://www.google.com/search?udm=14&q=snow', 'google', 'snow');
    checkPage('https://www.google.com/search?q=snow&udm=2', 'googleimages', 'snow');
    checkPage('https://www.google.com/search?tbm=isch&q=snow', 'googleimages', 'snow');
});

test('片段内的搜索参数不混入筛选条件，路径式片段仍可读取', () => {
    settings.set('omnisearch_enabled_optional', ['netease', 'deepl']);
    const music = 'https://music.163.com/#';
    checkPage(music + '/search/m/?s=hello&type=1', 'netease', 'hello');
    checkPage(music + '/search/m?type=1&s=a%26b+C%2B%2B', 'netease', 'a&b C++');
    checkPage(music + '/search/?s=blue%23sky&type=1', 'netease', 'blue#sky');
    checkPage(music + '/song?s=hidden', undefined, '');
    checkPage(music + '/search/m/?type=1', undefined, '');
    checkPage('https://www.deepl.com/translator#auto/zh/Tom%20%26%20Jerry', 'deepl', 'Tom & Jerry');
    settings.set('omnisearch_custom_engines', [{ id: 'ec_hash', name: '自定义', url: 'https://test.example/#/find?q=%s' }]);
    checkPage('https://test.example/#/find?type=1&q=hello%2Bworld&p=3', 'ec_hash', 'hello+world');
    checkPage('https://test.example/#/other?q=private', undefined, '');
});

test('组合和方案只引用现有平台和组合', () => {
    for (const group of groupPresets) {
        assert.ok(['日常', '工作', '学习', '娱乐'].includes(group.category), group.id);
        assert.ok(Object.hasOwn(groupIcons, group.icon), group.id);
        assert.ok(group.ids.length >= 2, group.id);
        checkReferences(group.id, group.ids, engines);
    }
    assert.equal(groupPresets[0].id, 'shopping');
    assert.deepEqual([...groupPresets[0].ids], ['taobao', 'jd', 'tmall']);
    assert.deepEqual([...groupPresets.find(group => group.id === 'video').ids], ['bilibili', 'youtube']);
    checkReferences('常用组合', ['shopping', 'video', 'research', 'coding'], groups);
    checkReferences('常用方案', ['minimal', 'daily', 'research', 'developer', 'shopping'],
        new Set(bundles.map(item => item.id)));
    for (const bundle of bundles) {
        assert.ok(bundle.ids.length > 0, bundle.id);
        checkReferences(bundle.id, bundle.ids, engines);
        checkReferences(bundle.id, bundle.presets, groups);
    }
});

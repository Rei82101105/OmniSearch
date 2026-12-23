'use strict';

const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = readFileSync(join(__dirname, '..', 'extension', 'worker.js'), 'utf8');
const keys = { engines: 'custom', scope: 'scope', groups: 'groups', enabledOptional: 'optional' };
const catalog = [
    { id: 'shop', url: 'https://shop.example/search?q=%s' },
    { id: 'books', url: 'https://book.example/s/%s' }
];
const basic = ['*://*.bing.com/*', '*://www.baidu.com/*', '*://www.bilibili.com/*'];

function browser() {
    const state = { saved: {}, scripts: [], updates: [], errors: [], opened: [], tabs: [], scans: 0, reads: 0 };
    const listen = name => ({ addListener(fn) { state[name] = fn; } });
    async function write([script]) {
        const entry = structuredClone(script);
        state.scripts = [entry];
        state.updates.push(entry);
    }
    const chrome = {
        runtime: { onInstalled: listen('install'), onStartup: listen('start') },
        storage: { local: {
            onChanged: listen('changed'),
            async get() { state.reads++; return structuredClone(state.saved); }
        } },
        tabs: {
            async query() { state.scans++; return state.tabs; }
        },
        scripting: {
            async getRegisteredContentScripts() { return structuredClone(state.scripts); },
            async registerContentScripts(items) {
                if (state.scripts.length) throw Error('重复注册');
                await write(items);
            },
            async updateContentScripts(items) {
                if (state.scripts[0]?.id !== items[0].id) throw Error('未注册');
                await write(items);
            },
            async executeScript(options) {
                state.opened.push(structuredClone(options));
                if (options.target.tabId === 3) throw Error('标签页已关闭');
            }
        }
    };
    vm.runInNewContext(source, {
        chrome, URL, keys, catalog, sitePaths: { 'www.baidu.com': '/s' },
        console: { error: (...args) => state.errors.push(args), warn: () => {} }
    });
    state.chrome = chrome;
    return state;
}

test('安装时持久注册主框架，启动时沿用注册，更新时重新加载已打开的网页', async () => {
    const b = browser();
    b.tabs = [
        { id: 1, url: 'https://cn.bing.com/search' }, { id: 2, url: 'http://bing.com/' },
        { id: 3, url: 'https://www.bilibili.com/' }, { id: 4, url: 'https://www.baidu.com/s' },
        { id: 5, url: 'https://notbing.com/' }, { id: 6, url: 'https://bing.com.example/' }
    ];
    await b.install({ reason: 'install' });
    const [script] = b.scripts;
    assert.deepEqual(script.matches, basic);
    assert.equal(script.persistAcrossSessions, true);
    assert.equal(script.allFrames, false);
    assert.equal(script.runAt, 'document_idle');
    assert.deepEqual(script.js, ['gate.js']);
    assert.deepEqual(b.opened.map(call => call.target.tabId), [1, 2, 3, 4]);
    for (const call of b.opened) {
        assert.deepEqual(call.files, ['gate.js']);
        assert.ok(!call.target.allFrames);
    }
    await b.start();
    assert.equal(b.scans, 1);
    await b.install({ reason: 'update' });
    assert.equal(b.scans, 2);
    assert.equal(b.updates.length, 1);
    assert.equal(b.errors.length, 0);
});

test('只注册有效自定义平台和已启用平台，重排、改名和无关设置不重复注入', async () => {
    const b = browser();
    b.saved.custom = [
        { url: 'http://LOCALHOST:8123/search?q=%s' }, { url: 'https://localhost/s/%s' },
        { url: 'https://书.example/?q=%s' }, { url: 'https://*/?q=%s' },
        { url: 'https://*.example.com/?query=%s' }, { url: 'file:///tmp/%s' },
        { url: 'https://example.com/no-query' }, { url: 'https://user:pw@bad.test/?q=%s' },
        { url: 'https://%s.example.com/' }, null, {}
    ];
    b.saved.optional = ['shop', 'stale'];
    b.saved.groups = [{ visible: false, ids: ['books'] }, { visible: true, ids: ['shop'] }, null];
    await b.start();
    const active = [...basic, '*://localhost/*', '*://shop.example/*', '*://' + new URL('https://书.example').hostname + '/*'];
    assert.deepEqual(b.scripts[0].matches, active.sort());
    await b.changed({ theme: {} });
    assert.equal(b.reads, 1);
    b.saved.groups.reverse();
    await b.changed({ groups: {} });
    assert.equal(b.scans, 1);
    b.saved.groups = [{ visible: true, ids: ['books', 'shop', 'stale'] }];
    await b.changed({ groups: {} });
    assert.deepEqual(b.scripts[0].matches, [...active, '*://book.example/*'].sort());
    b.saved.groups = [{ visible:false, onRail:true, ids:['books'] }];
    await b.changed({ groups: {} });
    assert.deepEqual(b.scripts[0].matches, [...active, '*://book.example/*'].sort());
    b.saved.custom = [];
    b.saved.groups = [];
    b.saved.optional = [];
    await b.changed({ custom: {}, groups: {}, optional: {} });
    assert.deepEqual(b.scripts[0].matches, basic);
    assert.equal(b.scans, 3);
});

test('全站模式排除内部页、商店、无权限和休眠标签页，切回后收窄范围', async () => {
    const b = browser();
    b.saved.scope = 'all';
    b.tabs = [
        { id: 1, url: 'https://ordinary.example/' }, { id: 2, url: 'edge://settings/' },
        { id: 3, url: 'chrome://extensions/' }, { id: 4, url: 'file:///tmp/test.html' },
        { id: 5, url: 'https://chromewebstore.google.com/detail/test' },
        { id: 6, url: 'https://microsoftedge.microsoft.com/addons/detail/test' },
        { id: 7, url: 'https://shop.example/', discarded: true }, { id: 8 },
        { id: 9, url: 'https://chrome.google.com/webstore/detail/test' }
    ];
    await b.changed({ scope: {} });
    assert.deepEqual(b.scripts[0].matches, ['*://*/*']);
    assert.deepEqual(b.opened.map(call => call.target.tabId), [1]);
    b.saved.optional = ['shop'];
    await b.changed({ optional: {} });
    assert.equal(b.scans, 1);
    b.saved.scope = 'matched';
    await b.changed({ scope: {} });
    assert.deepEqual(b.scripts[0].matches, [...basic, '*://shop.example/*'].sort());
    assert.equal(b.opened.length, 1);
});

test('并发修改按最新设置收敛，单次读取失败不影响下一次同步', async () => {
    const b = browser();
    const { local } = b.chrome.storage;
    const get = local.get;
    local.get = async () => { throw Error('暂不可用'); };
    await b.start();
    assert.equal(b.errors.length, 1);
    assert.equal(b.updates.length, 0);
    let resume;
    const waiting = new Promise(resolve => { resume = resolve; });
    let began;
    const entered = new Promise(resolve => { began = resolve; });
    local.get = async () => {
        local.get = get;
        const pending = get();
        began();
        await waiting;
        return pending;
    };
    b.saved.scope = 'all';
    const first = b.changed({ scope: {} });
    await entered;
    b.saved.scope = 'matched';
    b.saved.optional = ['shop'];
    const second = b.changed({ scope: {}, optional: {} });
    resume();
    await Promise.all([first, second]);
    assert.deepEqual(b.scripts[0].matches, [...basic, '*://shop.example/*'].sort());
    assert.equal(b.errors.length, 1);
});

test('更新被拒绝时保留原规则，下次启动重新同步，不重复加载未改变的范围', async () => {
    const b = browser();
    await b.start();
    const api = b.chrome.scripting;
    const update = api.updateContentScripts;
    b.saved.optional = ['books'];
    api.updateContentScripts = async () => { throw Error('写入失败'); };
    await b.changed({ optional: {} });
    assert.deepEqual(b.scripts[0].matches, basic);
    assert.equal(b.scans, 1);
    assert.equal(b.errors.length, 1);
    api.updateContentScripts = update;
    await b.start();
    assert.deepEqual(b.scripts[0].matches, [...basic, '*://book.example/*'].sort());
    assert.equal(b.scans, 2);
    b.scripts[0].matches.reverse();
    await b.start();
    assert.equal(b.scans, 2);
});

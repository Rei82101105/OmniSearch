const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');

const source = readFileSync(join(__dirname, '../extension/storage.js'), 'utf8');
const keys = { theme: 'ui_theme', groups: 'search_groups', backups: 'local_backups', order: 'engine_order' };
const tick = () => new Promise(resolve => setImmediate(resolve));

function mockStorage() {
    const values = { ui_theme: 'auto', search_groups: [{ ids: ['bing'] }], local_backups: [1] };
    const listeners = new Set();
    const reads = [], writes = [];
    function update(patch, area = 'local') {
        const changes = {};
        for (const [key, value] of Object.entries(patch)) {
            changes[key] = { oldValue: values[key], newValue: value };
            if (area === 'local') values[key] = value;
        }
        for (const listener of listeners) listener(structuredClone(changes), area);
    }
    const local = {
        async get(names) {
            reads.push(names);
            return structuredClone(Object.fromEntries(names.filter(k => k in values).map(k => [k, values[k]])));
        },
        async set(patch) {
            writes.push(structuredClone(patch));
            update(patch);
        }
    };
    const onChanged = { addListener: f => listeners.add(f), removeListener: f => listeners.delete(f) };
    const chrome = { storage: { local, onChanged } };
    async function boot(isManager) {
        const messages = [];
        const api = await vm.runInNewContext(`(async () => {
            'use strict';
            ${source}
            return { read, write, flushSettings, subscribeSettings };
        })()`, { keys, isManager, hasManagementTools:isManager, chrome, structuredClone, notify: msg => messages.push(msg), console });
        return { api, messages };
    }
    return { boot, reads, writes, local, update, values, listeners };
}

async function run() {
    const store = mockStorage();
    const { api: page } = await store.boot(false);
    const { api: manager } = await store.boot(true);
    assert(!store.reads[0].includes(keys.backups));
    assert(store.reads[1].includes(keys.backups));
    assert.deepEqual(page.read('backups', []), []);
    assert.throws(() => page.write('backups', []));
    assert.deepEqual(manager.read('backups', []), [1]);
    const events = [], echoes = [];
    const stop = page.subscribeSettings(names => events.push([...names]));
    manager.subscribeSettings(names => echoes.push([...names]));
    const groups = manager.read('groups', []);
    groups[0].ids.push('baidu');
    assert.deepEqual(manager.read('groups', []), [{ ids: ['bing'] }]);
    manager.write('groups', groups);
    groups[0].ids.push('google');
    manager.write('theme', 'light');
    manager.write('theme', 'dark');
    manager.write('backups', [2]);
    assert.equal(manager.read('theme'), 'dark');
    assert.equal(page.read('theme'), 'auto');
    assert.equal(store.writes.length, 0);
    assert.equal(await manager.flushSettings(), true);
    assert.deepEqual(store.writes, [{ search_groups: [{ ids: ['bing', 'baidu'] }], ui_theme: 'dark', local_backups: [2] }]);
    assert.deepEqual(events, [['groups', 'theme']]);
    assert.deepEqual(echoes, []);
    assert.deepEqual(page.read('backups', []), []);
    store.update({ ui_theme: 'light' }, 'sync');
    store.update({ ui_theme: 'dark', unrelated: 'ignored' });
    assert.equal(events.length, 1);
    store.update({ ui_theme: undefined });
    assert.equal(page.read('theme', 'default'), 'default');
    stop();
    store.update({ ui_theme: 'auto' });
    assert.equal(events.length, 2);
    console.log('PASS isolated reads, batched writes, remote notifications and deletion');

    const race = mockStorage();
    const { api } = await race.boot(false);
    const changes = [];
    api.subscribeSettings(names => changes.push([...names]));
    const finish = [];
    race.local.set = patch => new Promise(resolve => finish.push(() => {
        race.update(patch);
        resolve();
    }));
    api.write('theme', 'dark');
    await tick();
    api.write('theme', 'light');
    await tick();
    assert.equal(finish.length, 1);
    finish.shift()();
    await tick();
    assert.equal(api.read('theme'), 'light');
    finish.shift()();
    assert.equal(await api.flushSettings(), true);
    assert.deepEqual(changes, []);
    assert.equal(race.values.ui_theme, 'light');
    race.local.set = async patch => {
        race.update(patch);
        race.update({ ui_theme: 'auto' });
    };
    api.write('theme', 'dark');
    await api.flushSettings();
    assert.equal(api.read('theme'), 'auto');
    assert.deepEqual(changes, [['theme']]);
    console.log('PASS overlapping writes, no echo and concurrent remote changes');

    const late = mockStorage();
    const get = late.local.get;
    late.local.get = async names => {
        const stale = await get(names);
        late.update({ ui_theme: 'light' });
        return stale;
    };
    const { api: rapid } = await late.boot(false);
    assert.equal(rapid.read('theme'), 'light');
    const pending = [], refresh = [];
    late.local.set = async patch => { pending.push(patch); };
    rapid.subscribeSettings(names => refresh.push([...names]));
    for (const theme of ['dark', 'light']) {
        rapid.write('theme', theme);
        await rapid.flushSettings();
    }
    for (const patch of pending) {
        late.update(patch);
        assert.equal(rapid.read('theme'), 'light');
    }
    rapid.write('groups', [{ name: '测试', ids: ['bing'] }]);
    await rapid.flushSettings();
    late.update({search_groups: [{ ids: ['bing'], name: '测试' }]});
    assert.deepEqual(refresh, []);
    late.update({ui_theme: 'auto'});
    assert.deepEqual(refresh, [['theme']]);
    console.log('PASS startup race, delayed echoes and reordered object keys');

    const overlap = mockStorage();
    const { api: queued } = await overlap.boot(true);
    let rejectWrite;
    const save = overlap.local.set;
    overlap.local.set = () => new Promise((resolve, reject) => { rejectWrite = reject; });
    queued.write('theme', 'light');
    queued.write('groups', []);
    await tick();
    queued.write('theme', 'dark');
    overlap.update({ search_groups: [{ ids: ['google'] }] });
    overlap.local.set = save;
    rejectWrite(Error('quota exceeded'));
    assert.equal(await queued.flushSettings(), false);
    assert.deepEqual(queued.read('groups'), [{ ids: ['google'] }]);
    assert.equal(queued.read('theme'), 'dark');
    assert.equal(overlap.values.ui_theme, 'dark');
    console.log('PASS failed batch preserves newer edits and remote state');

    const full = mockStorage();
    const { api: editor, messages } = await full.boot(true);
    const original = full.local.set;
    full.local.set = async () => { throw Error('quota exceeded'); };
    editor.write('backups', [2]);
    editor.write('groups', []);
    assert.equal(await editor.flushSettings(), false);
    assert.deepEqual(editor.read('backups'), [1]);
    assert.deepEqual(editor.read('groups'), [{ ids: ['bing'] }]);
    assert.equal(messages.length, 1);
    full.local.set = original;
    editor.write('groups', []);
    assert.equal(await editor.flushSettings(), true);
    assert.deepEqual(full.values.search_groups, []);
    full.local.get = full.local.set = () => { throw Error('Extension context invalidated'); };
    editor.write('theme', 'dark');
    assert.equal(await editor.flushSettings(), false);
    assert.equal(editor.read('theme'), 'auto');
    assert.equal(messages.length, 2);
    const invalid = await full.boot(false);
    assert.equal(invalid.api, undefined);
    assert.equal(invalid.messages.length, 1);
    console.log('PASS quota rollback, retry and extension reload');
}

run().catch(error => { console.error(error); process.exitCode = 1; });

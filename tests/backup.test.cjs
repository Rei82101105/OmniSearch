const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const saved = {};
let failKey;
const env = {
    URL, position: null, catalog:require('../tools/platforms.cjs'),
    flushSettings: async () => true,
    get: (key, fallback) => structuredClone(saved[key] ?? fallback),
    set: (key, value) => {
        if (failKey === key) throw Error('full');
        saved[key] = structuredClone(value);
    },
    notify() {}, showPage() {}
};
const src = ['routes', 'builtins', 'recommendations', 'engines', 'model', 'backup']
    .map(name => readFileSync(join(__dirname, '../src', name + '.js'), 'utf8')).join('\n');
vm.runInNewContext(src + `
    const read = (key, fallback) => get(keys[key], fallback);
    const write = (key, value) => set(keys[key], value);
`, env);
env.reloadSettings = () => { env.position = saved.omnisearch_switcher_pos; };
const { backupConfig, currentBackup, backupNow, sharedBackup, mergeBackup, applyBackup } = env;
const group = { id: 'g_shop', name: '购物', ids: ['baidu', 'ec_1'], presetId: 'shopping', shortcut: 'Alt+G' };
const custom = { id: 'ec_1', name: '商店', url: 'https://shop.test/%s', icon: 'data:image/png;base64,AA==' };
const old = backupConfig({ version: '2.1', engines: [custom], order: ['gone', 'ec_1'] });
assert.equal(old.version, '4.0');
assert.equal(old.groups.length, 0);
assert.equal(old.limit, '5');
assert.equal(old.pinRecommendations, false);
assert.equal(old.plans.length, 0);
assert.deepEqual([...old.order], ['ec_1']);
assert.equal(old.engines[0].icon, custom.icon);
const external = backupConfig({version:'3.3', engines:[{...custom,icon:'https://icons.example.com/x.png'}]});
assert.equal(external.engines[0].icon, '');
const legacy = backupConfig({ version: '3.3', engines: [], enabledOptional: ['bewlycat'], hidden: ['baidu'] });
assert.deepEqual([...legacy.enabledOptional], ['bewlycat']);
const renamed = backupConfig({ version:'3.3', engines:[{...custom,id:'github'}],
    order:['github','google'], hidden:['github'] });
assert.notEqual(renamed.engines[0].id, 'github');
assert.equal(renamed.order[0], renamed.engines[0].id);
assert.equal(renamed.hidden[0], renamed.engines[0].id);
const plan = { id:'plan_demo', name:'调研', category:'专题', icon:'book', ids:['ec_1'],
    groups:[{name:'资料库', icon:'layers', ids:['google','ec_1']}] };
const full = backupConfig({
    version: '4.0', engines: [custom], groups: [group], plans: [plan], position: { side: 'left', center: .4 },
    theme: 'dark', scope: 'all', rightGap: 'gap8', newTab: true, pinRecommendations: true, limit: 'off', backups: ['never']
});
assert.equal(full.groups[0].shortcut, 'Alt+G');
assert.deepEqual(structuredClone(full.plans), [plan]);
assert.equal(full.position.center, .4);
assert(!('backups' in full));
assert.deepEqual(backupConfig(full), full);
for (const fields of [
    { version: '5' }, { version: ['4'] }, { engines: null }, { engines: [custom, custom] }, { type: 'other' },
    { engines: [{ ...custom, id: 'baidu' }] }, { engines: [{ ...custom, url: 'invalid' }] },
    ...['javascript:alert(%s)', 'https://user:password@example.com/?s=%s', 'https://%s.com/', 'https://*.example.com/?q=%s']
        .map(url => ({ engines: [{ ...custom, url }] })),
    { hidden: ['ec_1', 'baidu', 'google', 'bing', 'bilibili'] }, { order: ['unknown'] }, { hidden: [{}] },
    { plans:null }, { plans:[plan,plan] },
    ...[{name:' '},{category:'全部'},{id:'daily'},{icon:'invalid'},{ids:['missing']},
        {ids:[],groups:[]},{groups:[...plan.groups,...plan.groups]},
        {groups:[{...plan.groups[0],ids:['missing']}]}].map(change => ({plans:[{...plan,...change}]})),
    { pinRecommendations: 'false' }, { quickOrder: 'invalid' }, { theme: '__proto__' }, { limit: 5 }, { newTab: 'yes' }, { position: { side: 'left', center: 9 } },
    { groups: [group, group] }, { groups: [group, { ...group, id: 'g_other' }] },
    ...[{ onRail: 'true' }, { thumbnail:'https://example.org/icon.png' }, { ids: [] }, { ids: ['a'] }, { ids: ['baidu', 'baidu'] }, { name: ' ' },
        { id: 'bad' }, { icon: '__proto__' }, { shortcut: 'Alt+1' }, { presetId: 'unknown' }]
        .map(override => ({ groups: [{ ...group, ...override }] }))
]) assert.throws(() => backupConfig({ ...full, ...fields }));
console.log('PASS legacy migration, settings, references and malformed files');

const other = { id: 'ec_2', name: '私用', url: 'https://private.test/?q=%s' };
const outgoing = sharedBackup({ ...full, engines: [custom, other],
    groups: [...full.groups, { ...group, id: 'g_private', ids: ['ec_2'] }] }, new Set(['g_shop']));
assert.equal(outgoing.groups.length, 1);
assert(!('plans' in outgoing));
assert(!JSON.stringify(outgoing).includes('private'));
assert(!('shortcut' in outgoing.groups[0] || 'icon' in outgoing.engines[0] || 'theme' in outgoing));
assert.throws(() => backupConfig({ ...outgoing, engines: [custom, other] }));
const incoming = backupConfig(outgoing);
const same = mergeBackup(full, incoming);
assert.equal(same.engines.length, 1);
assert.equal(same.groups[1].shortcut, '');
assert.notEqual(same.groups[1].name, group.name);
assert.notEqual(same.groups[1].id, group.id);
const collision = mergeBackup({ ...full, engines: [{ ...other, id: 'ec_1' }] }, incoming);
assert.equal(collision.groups[0].ids[1], 'ec_1');
assert.notEqual(collision.groups[1].ids[1], 'ec_1');
assert.equal(collision.groups[1].ids[1], collision.engines[1].id);
assert(collision.hidden.includes(collision.engines[1].id));
assert.equal(full.groups.length, 1);
assert.equal(full.hidden.length, 0);
console.log('PASS selective sharing, URL reuse and collision-safe merge');

test('备份上限、写入失败回退与恢复',async () => {
    for (let i = 0; i < 7; i++) assert(backupNow('备份' + i));
    assert.equal(saved.omnisearch_backups.length, 5);
    assert.equal(saved.omnisearch_backups[0].label, '备份6');
    assert(!('backups' in saved.omnisearch_backups[0].data));
    const before = currentBackup();
    failKey = 'omnisearch_backups';
    assert.equal(backupNow(), false);
    await applyBackup(full);
    assert.deepEqual(currentBackup(), before);
    failKey = 'omnisearch_theme';
    await applyBackup(full);
    assert.deepEqual(currentBackup(), before);
    failKey = null;
    await applyBackup(full);
    assert.deepEqual(saved.omnisearch_groups, structuredClone(full.groups));
    assert.equal(saved.omnisearch_limit, 'off');
    assert.equal(saved.omnisearch_pin_recommendations, true);
    assert.deepEqual(saved.omnisearch_backups[0].data, structuredClone(before));
    assert.deepEqual(currentBackup(), full);
    await applyBackup(saved.omnisearch_backups[0].data, true);
    assert.deepEqual(currentBackup(), before);
    await applyBackup(incoming);
    assert.equal(saved.omnisearch_groups.length, 1);
    assert.equal(saved.omnisearch_custom_engines.length, 1);
    assert.deepEqual([...env.visibleEngines().map(e => e.id)], ['baidu', 'google', 'bing', 'bilibili']);
    assert.equal(saved.omnisearch_limit, '5');
    console.log('PASS bounded backups, write failures and recovery');
});

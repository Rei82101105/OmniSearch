const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = readFileSync(join(__dirname,'../extension/actions.js'),'utf8');
const sender = {id:'extension',frameId:0,documentId:'doc',url:'https://www.baidu.com/s',
    tab:{id:12,index:2,windowId:8}};

function worker() {
    const calls = [];
    let listen;
    const chrome = {
        runtime:{id:sender.id,onMessage:{addListener:fn => listen=fn}},
        action:{onClicked:{addListener() {}}},
        scripting:{executeScript:code => calls.push(structuredClone(code))},
        tabs:{create:async tab => {
            if (tab.url === 'https://unavailable.example/') throw Error('tab closed');
            calls.push(structuredClone(tab));
        }}
    };
    vm.runInNewContext(source,{chrome,URL});
    function send(message, overrides) {
        return new Promise(resolve => {
            if (!listen(message,{...sender,...overrides},resolve)) resolve(null);
        });
    }
    return {send,calls};
}

test('只允许本扩展顶层网页请求加载固定侧栏，导航后不能误注入其他文档',async () => {
    const {send,calls} = worker();
    const payload = {type:'mount',files:['other.js'],tabId:123};
    assert.equal(await send(payload,{id:'other'}),null);
    assert.equal(await send(payload,{frameId:2}),null);
    assert.equal((await send(payload,{url:'chrome://settings'})).ok,false);
    assert.equal((await send(payload)).ok,true);
    assert.deepEqual(calls,[{target:{tabId:12,documentIds:['doc']},files:['content.js']}]);
});

test('全组校验搜索地址后才开标签，去重并报告部分失败',async () => {
    const {send,calls} = worker();
    const ok = 'https://example.org/';
    for (const bad of ['javascript:void(0)','file:///tmp/test','https://user:pass@example.com/','invalid']) {
        assert.equal((await send({type:'openTabs',urls:[ok,bad]})).ok,false);
    }
    assert.equal(calls.length,0);
    const last = 'https://example.com/search?q=C%2B%2B';
    const result = await send({type:'openTabs',urls:[ok,ok,'https://unavailable.example/',last]});
    assert.equal(result.failed,1);
    assert.equal(result.count,3);
    assert.deepEqual(calls,[{url:ok,active:false,index:3,windowId:8},{url:last,active:false,index:4,windowId:8}]);
});

// 管理中心、侧栏、触发规则和测试都从同一份平台清单构建。
const { readFileSync, readdirSync } = require('node:fs');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');
const src = join(__dirname,'../src');
const base = runInNewContext(readFileSync(join(src,'catalog.js'),'utf8')+'\ncatalog');
const dir = join(src,'platforms');
const additions = readdirSync(dir).filter(file => file.endsWith('.json')).sort()
    .flatMap(file => JSON.parse(readFileSync(join(dir,file),'utf8')));

module.exports = [...base, ...additions];

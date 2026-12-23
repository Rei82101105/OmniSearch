// 只使用 Node 内置模块。输出目录可直接作为未打包的扩展加载。
const { readFileSync, writeFileSync, mkdirSync, readdirSync } = require('node:fs');
const { join, dirname } = require('node:path');
const { Script } = require('node:vm');

const output = join(__dirname, 'dist', 'OmniSearch');
const check = process.argv.includes('--check');
const files = new Set();
function emit(file, content) {
    const path = join(output, file);
    files.add(file);
    if (file.endsWith('.js')) new Script(content, {filename:file});
    if (check) {
        if (!readFileSync(path).equals(Buffer.from(content))) throw Error('请重新构建 ' + file);
    } else {
        mkdirSync(dirname(path), {recursive:true});
        writeFileSync(path,content);
    }
}
function read(file) {
    return readFileSync(join(__dirname,file),'utf8').replace(/\r\n/g,'\n').trimEnd();
}
const src = name => read('src/'+name+'.js');
const ext = name => read('extension/'+name+'.js');
const manifest = JSON.parse(read('extension/manifest.json'));
emit('manifest.json', JSON.stringify(manifest,null,2)+'\n');
emit('options.html',read('extension/options.html')+'\n');
emit('icon-license.txt',read('src/icon-license.txt')+'\n');
for (const file of Object.values(manifest.icons)) emit(file,readFileSync(join(__dirname,'extension',file)));

const routes = src('routes');
const logos = require('./assets/sites.json');
const backplates = new Set(require('./assets/dark-theme-backplates.json'));
const platforms = require('./tools/platforms.cjs').map(item => {
    const file = logos[item.id]?.file;
    if (!file || !/^[\w-]+\.(png|jpg|ico)$/.test(file)) throw Error('缺少站点图标 '+item.id);
    emit('sites/'+file,readFileSync(join(__dirname,'assets/sites',file)));
    return {...item,logoFile:file,backplate:backplates.has(item.id) || undefined};
});
const templates = Object.fromEntries(platforms.map(({id,url}) => [id,url]));
const sidebarPlatforms = platforms.map(({id,name,url,color,mark,ink,logoFile,backplate}) => ({id,name,url,color,mark,ink,logoFile,backplate}));
function bundle(file, parts, async = false) {
    emit(file, [async ? '(async () => {' : '(() => {', "    'use strict';", ...parts, '})();',''].join('\n'));
}
bundle('worker.js',[routes,'    const catalog = '+JSON.stringify(platforms.map(({id,url}) => ({id,url})))+';',
    ext('worker'),ext('actions')]);
bundle('gate.js',[routes,'    const templates = '+JSON.stringify(templates)+';',ext('gate')]);

function buildUI(manager) {
    const css = manager ? ['base','manager','groups','plans','backup'] : ['base'];
    const styles = css.map(name => read('src/'+name+'.css')).join('\n');
    const pages = ['helpers','manager','group-history','filters','library','presets','plans','groups','preferences','backup'];
    const parts = [
        manager ? '' : '    if (globalThis.omniSidebar || window !== top) return;\n    globalThis.omniSidebar = true;',
        '    const hasManagementTools = '+manager+';',
        ...(manager ? [] : ['    const initialPage = null;']),
        '    const isManager = !!initialPage;',
        "    const overlay = isManager && location.protocol !== 'chrome-extension:';",
        routes, ext('storage'), ext('client'), src('builtins'),
        '    const catalog = '+JSON.stringify(manager ? platforms : sidebarPlatforms)+';',
        src('engines'), src('model'), '    const styles = '+JSON.stringify(styles)+';',
        src('sidebar'), src('quick'),
        ...(manager ? [src('recommendations'),...pages.map(src)] : [ext('content')]),
        src('events')
    ];
    if (manager) {
        bundle('options.js', ['    async function startManager(initialPage) {', ...parts, '    }', ext('manager')]);
    } else bundle('content.js',parts,true);
}
buildUI(false);
buildUI(true);
for (const file of readdirSync(output,{recursive:true,withFileTypes:true})) {
    const path = join(file.parentPath ?? file.path,file.name).slice(output.length+1).replaceAll('\\','/');
    if (!file.isDirectory() && !files.has(path)) throw Error('请检查输出目录中的额外文件 '+path);
}
console.log('OmniSearch '+manifest.version+(check ? ' 已校验 ' : ' 已构建 ')+output);

// 手动维护内置图标。构建、安装、用户搜索时均不会运行此工具。
// 只使用仓库公开的域名，禁止传入搜索词、用户自定义引擎和用户配置。
const fs = require('node:fs');
const { join } = require('node:path');
const root = join(__dirname,'..');
const dir = join(root,'assets/sites');
const index = join(root,'assets/sites.json');
fs.mkdirSync(dir,{recursive:true});
const sources = fs.existsSync(index) ? JSON.parse(fs.readFileSync(index)) : {};
const engines = require('./platforms.cjs');
const domains = {
    taobao:'www.taobao.com', jd:'www.jd.com', tmall:'www.tmall.com', smzdm:'www.smzdm.com',
    doubanbook:'book.douban.com', doubanmovie:'movie.douban.com', weibo:'weibo.com', weixin:'weixin.qq.com',
    hackernews:'news.ycombinator.com', iqiyi:'www.iqiyi.com', youku:'www.youku.com', gitee:'gitee.com',
    csdn:'www.csdn.net', cnblogs:'www.cnblogs.com',cnki:'www.cnki.net', mgtv:'www.mgtv.com',
    googlemaps:'maps.google.com', yandexmaps:'maps.yandex.com', bingmaps:'maps.bing.com',
    kongfz:'www.kongfz.com', suning:'www.suning.com', rakuten:'www.rakuten.co.jp',
    dangdang:'www.dangdang.com', daum:'www.daum.net', seznam:'www.seznam.cz', naver:'www.naver.com',
    ieee:'www.ieee.org', rosdocs:'www.ros.org'
};
const official = {
    camerawiki:'https://camera-wiki.org/skins/camera/fork-alpha.png',
    zbmath:'https://www.zentralblatt-math.org/favicon.ico',
    euctr:'https://www.ema.europa.eu/themes/custom/ema_theme/favicon.ico',
    zephyr:'https://docs.zephyrproject.org/latest/_static/favicon.png',
    rosdocs:'https://docs.ros.org/en/rolling/_static/favicon.ico',
    qtdocs:'https://d33sqmjvzgs8hq.cloudfront.net/wp-content/themes/oneqt/assets/images/favicon-32x32.png',
    engineeringse:'https://engineering.stackexchange.com/Content/Sites/engineering/Img/favicon.ico?v=9968a7430b85',
    dongchedi:'https://p6-dcd.byteimg.com/img/tos-cn-i-dcdx/4fbb15493036489f950935fa4d86dd8e~tplv-dcdx-default:0:0.png',
    bangumi:'https://bgm.tv/img/favicon.ico',
    medlineplus:'https://medlineplus.gov/images/touch-icon.png',
    xiachufang:'https://s.chuimg.com/pic/mobile/72x72.png',
    tmall:'https://img.alicdn.com/tfs/TB1XlF3RpXXXXc6XXXXXXXXXXXX-16-16.png'
};
function format(bytes) {
    if (bytes.length < 100 || bytes.length > 65536) return;
    if (bytes.subarray(0,8).toString('hex') === '89504e470d0a1a0a') return 'png';
    if (bytes.readUInt16BE(0) === 0xffd8) return 'jpg';
    if (bytes.readUInt32LE(0) === 65536) return 'ico';
}
async function getIcon(id, domain, cached) {
    const url = cached
        ? 'https://www.google.com/s2/favicons?'+(id==='iplant'?'domain_url=https://':'domain=')+domain+'&sz=64'
        : official[id] || 'https://'+domain+'/favicon.ico';
    const r = await fetch(url,{signal:AbortSignal.timeout(8000),redirect:cached?'follow':'error'});
    const origin = cached ? r.headers.get('content-location') : url;
    if (!r.ok || !origin || !/^https?:\/\//i.test(origin) || +r.headers.get('content-length') > 65536) {
        await r.body?.cancel();
        return;
    }
    const bytes = Buffer.from(await r.arrayBuffer());
    const type = format(bytes);
    if (!type) return;
    const file = id+'.'+type;
    fs.writeFileSync(join(dir,file),bytes);
    sources[id] = {file,origin,via:cached?'Google favicon cache':'direct'};
}
const queue = engines.filter(e=>(!sources[e.id] || (official[e.id] && sources[e.id].origin !== official[e.id])) &&
    /^[a-z][a-z0-9_-]*$/.test(e.id));
const failed = [];
async function next() {
    while (queue.length) {
        const {id,url} = queue.shift();
        const host = new URL(url).hostname;
        for (const domain of new Set([domains[id] || host, host])) {
            for (const cached of official[id] ? [false,true] : [true,false]) {
                try { await getIcon(id,domain,cached); } catch (e) { console.warn(id,e.message); }
                if (sources[id]) break;
            }
            if (sources[id]) break;
        }
        if (!sources[id]) failed.push(id);
        if (queue.length && queue.length % 30 === 0) console.log('remaining',queue.length,'saved',Object.keys(sources).length);
    }
}
Promise.all(Array.from({length:10},next)).then(()=>{
    const sorted = Object.fromEntries(Object.entries(sources).sort(([a],[b])=>a.localeCompare(b)));
    fs.writeFileSync(index,JSON.stringify(sorted,null,2)+'\n');
    console.log('missing',failed);
});

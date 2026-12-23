// 后台只执行固定的本地脚本，消息不能指定文件、目标标签或任意扩展页面。
async function showManager(target, page) {
    const [frame] = await chrome.scripting.executeScript({target, files:['options.js']});
    // 脚本加载期间若网页发生跳转，不能把弹层打开在新文档里。
    const [opened] = await chrome.scripting.executeScript({
        target:{tabId:target.tabId, documentIds:[frame.documentId]},
        func:page => globalThis.omniOpenManager(page),
        args:[page]
    });
    if (!opened?.result) throw Error('管理中心无法打开');
}

chrome.action.onClicked.addListener(async tab => {
    try {
        await showManager({tabId:tab.id}, 'favorites');
    } catch {
        // 浏览器内部页不允许注入，也不要因此把用户带到另一个标签。
        await chrome.action.setTitle({tabId:tab.id,title:'当前页无法显示管理中心，请在普通网页重试'});
        await chrome.action.setBadgeText({tabId:tab.id,text:'!'});
    }
});

async function dispatch(message, sender) {
    const tab = sender.tab;
    if (message.type === 'mount' || message.type === 'settings') {
        if (!/^https?:/.test(sender.url) || !sender.documentId) throw Error('无效网页');
        const target = {tabId:tab.id, documentIds:[sender.documentId]};
        if (message.type === 'mount') await chrome.scripting.executeScript({target, files:['content.js']});
        else await showManager(target, message.page === 'groups' ? 'groups' : 'favorites');
        return {ok:true};
    }
    if (!Array.isArray(message.urls) || !message.urls.length ||
        (message.active && message.urls.length !== 1)) throw Error('无效搜索');
    const urls = new Set(message.urls.map(value => {
        const url = new URL(value);
        if (!/^https?:$/.test(url.protocol) || url.username || url.password) throw Error('无效搜索网址');
        return url.href;
    }));
    let failed = 0, index = tab.index + 1;
    for (const url of urls) {
        try {
            await chrome.tabs.create({url, index, windowId:tab.windowId, active:message.active === true});
            index++;
        } catch { failed++; }
    }
    return {ok:true, failed, count:urls.size};
}

chrome.runtime.onMessage.addListener((message, sender, reply) => {
    if (sender.id !== chrome.runtime.id || !sender.tab || sender.frameId !== 0 ||
        !['mount','settings','openTabs'].includes(message?.type)) return;
    dispatch(message, sender).then(reply, () => reply({ok:false}));
    return true;
});

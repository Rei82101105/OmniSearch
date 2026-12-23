// 后台只执行固定的本地脚本，消息不能指定文件、目标标签或任意扩展页面。
chrome.action.onClicked.addListener(() => chrome.runtime.openOptionsPage());

async function dispatch(message, sender) {
    const tab = sender.tab;
    if (message.type === 'mount') {
        if (!/^https?:/.test(sender.url) || !sender.documentId) throw Error('无效网页');
        await chrome.scripting.executeScript({
            target:{tabId:tab.id, documentIds:[sender.documentId]}, files:['content.js']
        });
        return {ok:true};
    }
    if (message.type === 'settings') {
        if (message.page === 'groups') {
            await chrome.tabs.create({url:chrome.runtime.getURL('options.html#groups'), windowId:tab.windowId});
        } else await chrome.runtime.openOptionsPage();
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

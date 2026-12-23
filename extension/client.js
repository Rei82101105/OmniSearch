    async function requestAction(message) {
        try {
            const response = await chrome.runtime.sendMessage(message);
            if (response?.ok) return response;
        } catch { /* 扩展重载后，旧页面需要刷新。 */ }
        notify('操作失败，请刷新页面后重试');
    }

    async function openTabs(urls, active) {
        const result = await requestAction({type:'openTabs', urls, active});
        if (!result) return;
        if (result.failed) notify(result.failed + ' 个页面未能打开');
        else if (!active) notify('已发起 ' + result.count + ' 个搜索');
    }

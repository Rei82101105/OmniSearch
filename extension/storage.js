    // 网页无需加载历史快照和个人方案。先监听，再读取，避免启动时漏掉管理页的更改。
    const storageNames = new Map(Object.entries(keys)
        .filter(([key]) => hasManagementTools || !['backups','plans'].includes(key)).map(([key, id]) => [id, key]));
    const settingsListeners = new Set();
    const delayedSettings = new Map();
    let storedSettings = {}, savingSettings = {}, queuedSettings = {};
    let settingsTask = null;

    function onStorageError() {
        const message = '无法读写设置，请刷新页面或检查扩展存储空间';
        try { notify(message); }
        catch {
            // 启动失败时提示组件尚未初始化，不向普通网页写入内容。
            if (isManager && typeof document !== 'undefined' && document.body) document.body.append(message);
            else console.warn('OmniSearch', message);
        }
    }

    function subscribeSettings(listener) {
        settingsListeners.add(listener);
        return () => settingsListeners.delete(listener);
    }

    function settingsChanged(names) {
        if (!names.length) return;
        for (const listener of settingsListeners) {
            try { listener(names); }
            catch (error) { console.error('OmniSearch 设置刷新失败', error); }
        }
    }

    function sameSetting(a, b) {
        if (a === b) return true;
        if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
        const fields = Object.keys(a);
        return fields.length === Object.keys(b).length &&
            fields.every(k => Object.hasOwn(b, k) && sameSetting(a[k], b[k]));
    }

    function receiveSettings(changes, area) {
        if (area !== 'local') return;
        const names = [];
        for (const id of Object.keys(changes)) {
            if (!storageNames.has(id)) continue;
            const value = changes[id].newValue;
            // 两次 set 均已完成而第一次的事件刚到时，不能用旧值覆盖新值。
            const echoes = delayedSettings.get(id);
            if (echoes) {
                const local = sameSetting(echoes.shift(), value);
                if (!local || !echoes.length) delayedSettings.delete(id);
                if (local) continue;
            }
            const previous = storedSettings[id];
            storedSettings[id] = value;
            // 本地事件可能先于 set 完成。确认后让后续远程更新生效，保留更新的本地操作。
            if (Object.hasOwn(savingSettings, id)) {
                if (sameSetting(savingSettings[id], value)) delete savingSettings[id];
                continue;
            }
            if (!Object.hasOwn(queuedSettings, id) && !sameSetting(previous, value)) names.push(storageNames.get(id));
        }
        settingsChanged(names);
    }

    try {
        chrome.storage.onChanged.addListener(receiveSettings);
        const initial = await chrome.storage.local.get([...storageNames.keys()]);
        storedSettings = { ...initial, ...storedSettings };
    } catch {
        try { chrome.storage.onChanged.removeListener(receiveSettings); } catch { /* 扩展已重载 */ }
        onStorageError();
        return;
    }

    function cloneSetting(value) {
        return value && typeof value === 'object' ? structuredClone(value) : value;
    }

    function read(key, fallback) {
        const id = keys[key];
        if (!storageNames.has(id)) return cloneSetting(fallback);
        const value = Object.hasOwn(queuedSettings, id) ? queuedSettings[id] :
            Object.hasOwn(savingSettings, id) ? savingSettings[id] : storedSettings[id];
        return cloneSetting(value === undefined ? fallback : value);
    }

    function write(key, value) {
        const id = keys[key];
        if (!storageNames.has(id)) throw Error('无效的设置项');
        queuedSettings[id] = cloneSetting(value);
        settingsTask ??= Promise.resolve().then(saveSettings);
    }

    // 一次操作的备份和配置在同一个补丁内提交。上一批未完成时只收集下一批。
    async function saveSettings() {
        let success = true;
        while (Object.keys(queuedSettings).length) {
            savingSettings = queuedSettings;
            queuedSettings = {};
            try {
                await chrome.storage.local.set({ ...savingSettings });
                for (const [id, value] of Object.entries(savingSettings)) {
                    if (sameSetting(value, storedSettings[id])) continue;
                    const echoes = delayedSettings.get(id) || [];
                    echoes.push(value);
                    delayedSettings.set(id, echoes);
                    storedSettings[id] = value;
                }
                savingSettings = {};
            } catch {
                success = false;
                const reverted = Object.keys(savingSettings).filter(id => !Object.hasOwn(queuedSettings, id));
                savingSettings = {};
                settingsChanged(reverted.map(id => storageNames.get(id)));
                onStorageError();
            }
        }
        settingsTask = null;
        return success;
    }

    async function flushSettings() {
        return settingsTask ?? true;
    }

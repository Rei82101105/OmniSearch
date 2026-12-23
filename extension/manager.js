    // 网页中的入口只存在于扩展隔离环境。并发点击共享同一轮初始化。
    if (location.protocol === 'chrome-extension:') {
        startManager('favorites');
    } else {
        globalThis.omniOpenManager ??= async page => {
            if (globalThis.omniManager) return globalThis.omniManager;
            const pending = startManager(page);
            globalThis.omniManager = pending;
            try {
                const opened = await pending;
                if (!opened) delete globalThis.omniManager;
                return opened;
            } catch (error) {
                delete globalThis.omniManager;
                throw error;
            }
        };
    }

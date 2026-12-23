"""在一个独立浏览器中执行所有搜索、配置和布局检查。"""
import sys

from playwright.sync_api import sync_playwright

import bilibili_search
import group_workflows
import management
import plans
import preview

if __name__ == "__main__":
    with sync_playwright() as pw:
        for channel in sys.argv[1:] or ['chromium']:
            browser = pw.chromium.launch(channel=channel if channel != 'chromium' else None)
            print(channel, browser.version)
            try:
                management.run(browser)
                group_workflows.run(browser)
                plans.run(browser)
                bilibili_search.run(browser)
                preview.inspect(browser, None, False)
            finally:
                browser.close()

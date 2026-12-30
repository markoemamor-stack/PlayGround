const { chromium } = require('playwright');

async function main() {
  const url = process.argv[2];
  const outDir = process.argv[3];
  const fs = require('fs');
  fs.mkdirSync(outDir, { recursive: true });

  let browser;
  try {
    browser = await chromium.launch({
      headless: true,
      executablePath: '/usr/bin/chromium',
      args: ['--no-sandbox', '--disable-gpu']
    });

    for (const cfg of [
      { name: 'final-desktop', width: 1440, height: 900, mobile: false },
      { name: 'final-mobile', width: 390, height: 844, mobile: true }
    ]) {
      const context = await browser.newContext({
        viewport: { width: cfg.width, height: cfg.height },
        isMobile: cfg.mobile,
        hasTouch: cfg.mobile,
        deviceScaleFactor: 1
      });
      const page = await context.newPage();
      const consoleErrors = [];
      const pageErrors = [];
      const failedRequests = [];

      page.on('console', message => {
        if (message.type() === 'error') consoleErrors.push(message.text() + ' [' + message.location().url + ']');
      });
      page.on('pageerror', error => pageErrors.push(error.message));
      page.on('requestfailed', request => failedRequests.push(`${request.url()} :: ${request.failure()?.errorText}`));

      let response;
      try {
        response = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
      } catch (error) {
        await context.close();
        throw Object.assign(new Error(`navigation infrastructure failure: ${error.message}`), { temporary: true });
      }

      if (!response || response.status() >= 400) {
        await context.close();
        throw Object.assign(new Error(`navigation HTTP failure: ${response?.status() ?? 'no response'}`), { temporary: true });
      }

      await page.waitForTimeout(2500);
      await page.screenshot({ path: `${outDir}/${cfg.name}.png`, fullPage: true });

      const loaded = await page.evaluate(() => ({
        title: document.title,
        readyState: document.readyState,
        bodyText: document.body?.innerText?.length || 0,
        canvasCount: document.querySelectorAll('canvas').length,
        loadingHidden: document.querySelector('#loading')?.classList.contains('hide') || false
      }));

      console.log(JSON.stringify({ view: cfg.name, status: response.status(), loaded, consoleErrors, pageErrors, failedRequests }));

      if (loaded.readyState !== 'complete' || loaded.bodyText < 20 || loaded.canvasCount < 1) {
        await context.close();
        throw new Error(`render defect in ${cfg.name}: ${JSON.stringify(loaded)}`);
      }

      if (pageErrors.length || consoleErrors.length || failedRequests.length) {
        await context.close();
        throw new Error(`render defect in ${cfg.name}: console/page/network errors`);
      }

      await context.close();
    }

    await browser.close();
  } catch (error) {
    if (browser) await browser.close().catch(() => {});
    if (error.temporary) {
      console.error(error.message);
      process.exit(75);
    }
    console.error(error.stack || error.message);
    process.exit(1);
  }
}

main();

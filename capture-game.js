const { chromium } = require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-gpu']});
 for(const cfg of [{name:'desktop',w:1280,h:720,mobile:false},{name:'mobile',w:390,h:844,mobile:true}]){
  const context=await browser.newContext({viewport:{width:cfg.w,height:cfg.h},isMobile:cfg.mobile,hasTouch:cfg.mobile,deviceScaleFactor:1});
  const page=await context.newPage();
  const errors=[]; page.on('console',m=>{if(m.type()==='error') errors.push(m.text())}); page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:4173/index.html',{waitUntil:'networkidle'});
  await page.waitForTimeout(1200);
  await page.screenshot({path:`/tmp/astra-${cfg.name}.png`,fullPage:true});
  console.log(cfg.name, 'title=',await page.title(),'errors=',JSON.stringify(errors));
  await context.close();
 }
 await browser.close();
})();

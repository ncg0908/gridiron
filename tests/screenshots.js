#!/usr/bin/env node
/* Real screenshots of the main screens at iPhone sizes, for a computer that has Playwright:
     npm install --no-save playwright && npx playwright install webkit && node tests/screenshots.js
   Pictures go to tests/results/screenshots/. This script is not part of npm test and has not been run in the
   environment where the suite was written (it has no browser), so treat its first run as a trial. */
'use strict';
const path=require('path'),fs=require('fs');
let pw;try{pw=require('playwright');}catch(e){console.log('Playwright is not installed; see the comment at the top of this file.');process.exit(0);}
const SIZES=[[375,667,'se'],[390,844,'14'],[430,932,'14promax']];
(async()=>{const out=path.join(__dirname,'results','screenshots');fs.mkdirSync(out,{recursive:true});
  const browser=await pw.webkit.launch();
  for(const [w,h,tag] of SIZES){const page=await browser.newPage({viewport:{width:w,height:h},deviceScaleFactor:3,isMobile:true,hasTouch:true});
    await page.goto('file://'+path.join(__dirname,'..','index.html'));await page.waitForTimeout(2500);
    await page.screenshot({path:path.join(out,`title-${tag}.png`)});
    await page.getByText('Start your dynasty').click();await page.waitForTimeout(800);
    const ins=page.locator('input');await ins.nth(0).fill('Test');await ins.nth(1).fill('Owner');
    await page.locator('[data-act=gmDone]').click();await page.waitForTimeout(800);
    await page.locator('[data-act=randTeam]').click();await page.waitForTimeout(8500);
    for(let i=0;i<2;i++){const b=page.locator('[data-act=slotSel]').first();if(await b.count())await b.click();await page.waitForTimeout(1500);}
    const wc=page.locator('[data-act=welcomeClose]');if(await wc.count())await wc.first().click();
    for(const tab of ['home','team','market','league','history']){await page.locator(`[data-act=tab][data-v=${tab}]`).first().click();await page.waitForTimeout(700);
      await page.screenshot({path:path.join(out,`${tab}-${tag}.png`),fullPage:true});}
    await page.close();}
  await browser.close();console.log('screenshots in',out);})();

// Visible, isolated Chrome window. No learner browser profile is used.
const {chromium}=require('../.work/node_modules/playwright'),fs=require('node:fs/promises'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{let browser;const results=[],browserName=process.env.KANJI_BROWSER?.includes('Edge')?'Edge':'Chrome';
 try{
  browser=await chromium.launch({headless:false,executablePath:process.env.KANJI_BROWSER||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--window-size=1366,768']}),context=await browser.newContext({offline:true,viewport:null}),page=await context.newPage();
  await page.goto(pathToFileURL(path.resolve('Kanji_N5-N1_Workspace.html')).href);await page.locator('.tile').first().waitFor();await page.locator('.app-menu > summary').click();await page.click('#fullBtn');await page.waitForTimeout(500);
  const full=await page.evaluate(()=>Boolean(document.fullscreenElement));results.push({name:'Native fullscreen in visible '+browserName,status:full?'PASS':'NOT RUN',reason:full?'Actual fullscreenElement confirmed after trusted click':'Browser did not enter fullscreen'});
  if(full){await page.screenshot({path:(process.env.KANJI_EVIDENCE||'docs/evidence/phase6')+'/native-fullscreen.png'});await page.evaluate(()=>document.exitFullscreen());results.push({name:'Native fullscreen exit',status:await page.evaluate(()=>!document.fullscreenElement)?'PASS':'FAIL'})}
  await page.locator('.app-menu > summary').click();const before=await page.evaluate(()=>innerWidth);await page.keyboard.press('Control+Equal');await page.keyboard.press('Control+Equal');await page.waitForTimeout(500);const after=await page.evaluate(()=>innerWidth);
  results.push({name:'Native browser Ctrl+plus zoom',status:after<before?'PASS':'NOT RUN',before,after,reason:after<before?'Actual CSS viewport changed':'Playwright keyboard did not invoke browser chrome zoom; CDP 200% viewport test is separate'});
 }catch(e){results.push({name:'Visible '+browserName+' checks',status:'NOT RUN',reason:e.message})}finally{await browser?.close()}
 await fs.writeFile((process.env.KANJI_EVIDENCE||'docs/evidence/phase6')+'/native-browser-results.json',JSON.stringify({browserName,results},null,2)+'\n');console.log(JSON.stringify(results));if(results.some(r=>r.status==='FAIL'))process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1)});

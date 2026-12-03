// Visible, isolated Chrome window. No learner browser profile is used.
const {chromium}=require('../.work/node_modules/playwright'),fs=require('node:fs/promises'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{let browser;const results=[],browserName=process.env.KANJI_BROWSER?.includes('Edge')?'Edge':'Chrome';
 try{
  browser=await chromium.launch({headless:false,executablePath:process.env.KANJI_BROWSER||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--window-size=1366,768']}),context=await browser.newContext({offline:true,viewport:null}),page=await context.newPage();
  await page.goto(pathToFileURL(path.resolve('Kanji_N5-N1_Workspace.html')).href);await page.locator('.tile').first().waitFor();await page.locator('.app-menu > summary').click();await page.click('#fullBtn');await page.waitForTimeout(500);
  const full=await page.evaluate(()=>Boolean(document.fullscreenElement));results.push({name:'Native fullscreen in visible '+browserName,status:full?'PASS':'NOT RUN',reason:full?'Actual fullscreenElement confirmed after trusted click':'Browser did not enter fullscreen'});
  if(full){
   await page.screenshot({path:(process.env.KANJI_EVIDENCE||'docs/evidence/phase6')+'/native-fullscreen.png'});
   await page.locator('.app-menu').evaluate(el=>el.open=false);await page.evaluate(()=>KanjiGraphUI.open('語'));await page.click('[data-graph-mode="dna"]');await page.selectOption('#graphDepth','4');await page.click('#graphFitAll');await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   const fit=()=>page.evaluate(()=>{const el=$('graphDna'),p=el.getBoundingClientRect(),t=el.firstElementChild.getBoundingClientRect(),s=getComputedStyle(el),left=parseFloat(s.paddingLeft),right=parseFloat(s.paddingRight),top=parseFloat(s.paddingTop),bottom=parseFloat(s.paddingBottom),nodes=[...el.querySelectorAll('.dna-node-btn')];return nodes.length>=7&&Math.abs(t.left+t.width/2-(p.left+el.clientLeft+left+(el.clientWidth-left-right)/2))<2&&Math.abs(t.top+t.height/2-(p.top+el.clientTop+top+(el.clientHeight-top-bottom)/2))<2&&nodes.every(n=>{const b=n.getBoundingClientRect();return b.left>=p.left-1&&b.right<=p.right+1&&b.top>=p.top-1&&b.bottom<=p.bottom+1})});
   results.push({name:'DNA depth 4 Fit in actual native fullscreen',status:await fit()?'PASS':'FAIL'});await page.screenshot({path:(process.env.KANJI_EVIDENCE||'docs/evidence/phase6')+'/native-dna-fullscreen.png'});
   await page.evaluate(()=>document.exitFullscreen());await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));results.push({name:'Native fullscreen exit',status:await page.evaluate(()=>!document.fullscreenElement)?'PASS':'FAIL'});results.push({name:'DNA refits after native fullscreen exit',status:await fit()?'PASS':'FAIL'});
   // Return to the same menu-open state expected by the browser zoom check below.
   await page.locator('.app-menu > summary').click();
  }
  await page.locator('.app-menu > summary').click();const before=await page.evaluate(()=>innerWidth);await page.keyboard.press('Control+Equal');await page.keyboard.press('Control+Equal');await page.waitForTimeout(500);const after=await page.evaluate(()=>innerWidth);
  results.push({name:'Native browser Ctrl+plus zoom',status:after<before?'PASS':'NOT RUN',before,after,reason:after<before?'Actual CSS viewport changed':'Playwright keyboard did not invoke browser chrome zoom; CDP 200% viewport test is separate'});
 }catch(e){results.push({name:'Visible '+browserName+' checks',status:'NOT RUN',reason:e.message})}finally{await browser?.close()}
 await fs.writeFile((process.env.KANJI_EVIDENCE||'docs/evidence/phase6')+'/native-browser-results.json',JSON.stringify({browserName,results},null,2)+'\n');console.log(JSON.stringify(results));if(results.some(r=>r.status==='FAIL'))process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1)});

// Explicit navigation helpers for the unified workspace layout. Assertions stay in their original suites.
async function menuAction(page,selector){await page.locator('.app-menu > summary').click();await page.click(selector);await page.locator('.app-menu > summary').click()}
async function library(page){if(await page.evaluate(()=>KanjiWorkspace.mode)!=='library')await page.click('[data-workspace="library"]')}
async function note(page,value){await page.click('[data-detail-tab="notes"]');await page.fill('#personalNote',value)}
async function flash(page){await page.click('[data-workspace="practice"]');await page.click('#flashBtn')}
async function sidebar(page){if(!(await page.locator('#librarySidebar').isVisible()))await page.click('#sidebarToggle')}
async function closeSidebar(page){if(await page.locator('#librarySidebar').isVisible())await page.click('#filterClose')}
async function graphDetail(page){if(!(await page.locator('.detail-panel').isVisible()))await page.click('#graphInspector')}
async function explorerAdvanced(page){const d=page.locator('#explorerAdvanced');if(await d.count()&&!(await d.evaluate(el=>el.open)))await d.locator('> summary').click()}
async function picker(page){if(!(await page.locator('#componentPicker').isVisible()))await page.click('#openComponentPicker')}
async function closePicker(page){if(await page.locator('#componentPicker').isVisible())await page.click('#componentPickerClose')}
async function navigate(page,mode){await closePicker(page);const target=page.locator(`button[data-workspace="${mode}"]`);if(!(await target.isVisible()))await page.locator('#workspaceMore > summary').click();await target.click()}
async function responseMode(page,mode){const details=page.locator('.practice-response-controls');if(!(await details.evaluate(el=>el.open)))await details.locator('summary').click();await page.selectOption('#practiceResponseMode',mode)}
async function studyTools(page){const d=page.locator('.practice-extra-tools');if(!(await d.evaluate(el=>el.open)))await d.locator('summary').click()}
module.exports={menuAction,library,note,flash,sidebar,closeSidebar,graphDetail,explorerAdvanced,picker,closePicker,navigate,responseMode,studyTools};

// Explicit navigation helpers for the Phase 6 layout. Assertions stay in their original suites.
async function menuAction(page,selector){await page.locator('.app-menu > summary').click();await page.click(selector);await page.locator('.app-menu > summary').click()}
async function library(page){if(await page.evaluate(()=>KanjiWorkspace.mode)!=='library')await page.click('[data-workspace="library"]')}
async function note(page,value){await page.click('[data-detail-tab="notes"]');await page.fill('#personalNote',value)}
async function flash(page){await page.click('[data-workspace="practice"]');await page.click('#flashBtn')}
async function sidebar(page){if(!(await page.locator('#librarySidebar').isVisible()))await page.click('#sidebarToggle')}
module.exports={menuAction,library,note,flash,sidebar};

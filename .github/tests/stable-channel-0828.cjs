// Drives the installed application's renderer on a disposable Windows runner.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const crypto=require('node:crypto');
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function run(){
  const profile=path.join(process.env.APPDATA,'OvaronProjects');
  let port;
  for(let i=0;i<180&&!port;i++){
    try{port=Number((await fs.readFile(path.join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0]);}catch{}
    if(!port)await sleep(250);
  }
  assert.ok(port>0,'Packaged app must open its local test endpoint');
  const browser=await chromium.connectOverCDP('http://127.0.0.1:'+port);
  const context=browser.contexts()[0];
  const page=context.pages().find(p=>p.url().startsWith('projects://app/'))||await context.waitForEvent('page',{predicate:p=>p.url().startsWith('projects://app/')});
  await page.waitForSelector('html[data-ready=true][data-app-version="0.8.28"]');
  assert.equal(await page.title(),'Protocols');
  const close=page.getByRole('button',{name:'Stäng guiden'});
  if(await close.isVisible())await close.click();
  await page.getByRole('button',{name:'Inställningar',exact:true}).click();
  await page.locator('[data-settings-category="updates"]').click();
  const settings=page.locator('[data-update-settings]');
  assert.match(await settings.innerText(),/Installerad version: 0\.8\.28/);
  assert.equal(await settings.locator('[data-updates-automatic]').isChecked(),true);
  assert.equal(await settings.locator('[data-updates-automatic]').isEnabled(),true);
  assert.ok(await settings.getByRole('button',{name:'Sök efter uppdateringar'}).isVisible());
  const status=await page.evaluate(()=>projectsAPI.updateStatus());
  assert.equal(status.currentVersion,'0.8.28');
  assert.notEqual(status.phase,'disabled');
  console.log('PASS installed normal Protocols 0.8.28 window, OvaronProjects, stable update controls enabled and automatic checked.');
}
run().then(()=>process.exit(0),e=>{console.error(e.message);process.exit(1);});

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
  await page.waitForSelector('html[data-ready=true][data-app-version="0.8.24"]');
  assert.equal(await page.title(),'Protocols');
  const close=page.getByRole('button',{name:'Stäng guiden'});
  if(await close.isVisible())await close.click();
  await page.getByRole('button',{name:'Inställningar',exact:true}).click();
  await page.locator('[data-settings-category="updates"]').click();
  const settings=page.locator('[data-update-settings]');
  assert.match(await settings.innerText(),/Installerad version: 0\.8\.24/);
  await settings.getByRole('button',{name:'Sök efter uppdateringar'}).click();
  const install=settings.getByRole('button',{name:'Starta om och uppdatera'});
  let lastMessage;
  for(let i=0;i<150;i++){
    const message=await settings.getByRole('status').textContent();
    if(message!==lastMessage){console.log('Update status:',message);lastMessage=message;}
    if(await install.isVisible())break;
    if(/senare|senaste versionen|publicerad ännu/.test(message)){
      const feed=await fetch('https://api.github.com/repos/allbinbjurstrom/protocols-releases/releases/latest',{headers:{'User-Agent':'Protocols-updater'}});
      console.log('Unauthenticated public API:',feed.status,'quota remaining:',feed.headers.get('x-ratelimit-remaining'));
      if(feed.ok)console.log('Latest from runner:',(await feed.json()).tag_name);
      throw new Error('0.8.24 reported: '+message);
    }
    await sleep(2000);
  }
  assert.ok(await install.isVisible(),'Restart button missing. Last app message: '+lastMessage);
  assert.match(await page.locator('[data-update-banner]').innerText(),/0\.8\.25/);
  const dir=path.join(profile,'updates');
  const pending=JSON.parse(await fs.readFile(path.join(dir,'pending.json'),'utf8'));
  const manifest=JSON.parse(pending.raw);
  const asset=manifest.files['win32-x64'];
  assert.equal(manifest.channel,'stable');assert.equal(manifest.version,'0.8.25');
  assert.equal(asset.name,'Protocols-0.8.25-Windows-x64-Setup.exe');
  assert.equal(asset.sha256,'87a783ffc442bb2d633a31370ac9c731db0a953b0e28888f865be52d019d1da8');
  const bytes=await fs.readFile(path.join(dir,asset.name));
  assert.equal(bytes.length,asset.size);
  assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),asset.sha256);
  console.log('PASS 0.8.24 settings found and downloaded signed stable 0.8.25, SHA-256 '+asset.sha256);
  await install.click({noWaitAfter:true});
  console.log('Clicked Starta om och uppdatera');
}
run().then(()=>process.exit(0),e=>{console.error(e.message);process.exit(1);});


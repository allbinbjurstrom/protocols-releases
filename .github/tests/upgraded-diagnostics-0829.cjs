const assert=require('node:assert/strict');
const fs=require('node:fs/promises'),path=require('node:path');
const {spawn}=require('node:child_process');
const root=path.join(require('node:os').tmpdir(),'Protocols-Field34-'+require('node:crypto').randomBytes(16).toString('hex')),exe=process.argv[2];
assert.match(path.basename(root),/^Protocols-Field34-[a-f0-9]{32}$/);
assert.equal(path.basename(exe),'Protocols.exe');
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function main(){
 const profile=path.join(root,'installed-profile'),manual=path.join(root,'manual');
 await fs.mkdir(manual,{recursive:true});
 await fs.mkdir(path.join(root,'Kundexempel 3'));await fs.mkdir(path.join(root,'Excel'));
 await fs.writeFile(path.join(root,'Kundexempel 3','PRIVATE.url'),'[InternetShortcut]\r\nURL=https://example.invalid/PRIVATE');
 await fs.writeFile(path.join(root,'Kundexempel 3','PRIVATE2.url'),'[InternetShortcut]\\r\\nURL=https://example.invalid/PRIVATE2?token=CANARY');
 const child=spawn(exe,['--diagnostic','--diagnostic-manual','--diagnostic-headless','--diagnostic-dir='+profile,'--inspect=127.0.0.1:0'],{windowsHide:true,stdio:['ignore','ignore','pipe']});
 let endpoint='',stderr='',closed=false;
 child.once('exit',()=>{closed=true;});
 child.stderr.on('data',data=>{stderr=(stderr+data).slice(-6000);endpoint||=stderr.match(/Debugger listening on (ws:\/\/127\.0\.0\.1:\d+\/[a-f0-9-]+)/i)?.[1]||'';});
 let socket;
 try{
  for(let i=0;!endpoint&&!closed&&i<200;i++)await delay(100);
  assert.ok(endpoint,'Installed app did not open local test inspector: '+stderr.slice(-500));
  socket=new WebSocket(endpoint);
  await new Promise((ok,fail)=>{socket.onopen=ok;socket.onerror=fail;});
  let id=0;const pending=new Map();
  socket.onmessage=({data})=>{const message=JSON.parse(data);if(pending.has(message.id)){pending.get(message.id)(message);pending.delete(message.id);}};
  async function evaluate(expression){
   const key=++id;
   const reply=await new Promise(ok=>{pending.set(key,ok);socket.send(JSON.stringify({id:key,method:'Runtime.evaluate',params:{expression,awaitPromise:true,returnByValue:true}}));});
   if(reply.error||reply.result.exceptionDetails)throw Error(JSON.stringify(reply.error||reply.result.exceptionDetails));
   return reply.result.result.value;
  }
  await evaluate("globalThis.nativeTestElectron=process.getBuiltinModule('node:module').createRequire(process.resourcesPath+'/app.asar/src/main.cjs')('electron');true");
  for(let i=0;i<200;i++){if(await evaluate('nativeTestElectron.BrowserWindow.getAllWindows().length>0'))break;await delay(100);}
  const js=code=>evaluate('nativeTestElectron.BrowserWindow.getAllWindows()[0].webContents.executeJavaScript('+JSON.stringify(code)+')');
  async function wait(code){for(let i=0;i<500;i++){if(await js(code))return;await delay(100);}throw Error('Timed out: '+code+'; '+await js('document.querySelector("#protocols-setup-studio")?.innerText'));}
  const click=selector=>js('document.querySelector('+JSON.stringify(selector)+').click()');
  const idle='document.querySelector("#protocols-setup-studio").dataset.processing==="false"';
  await wait('document.documentElement.dataset.ready==="true"');
  assert.equal(await js('document.documentElement.dataset.appVersion'),'0.8.29');
  assert.equal(await evaluate('nativeTestElectron.app.isPackaged'),true);
  assert.equal(await evaluate('nativeTestElectron.app.getPath("userData")'),profile);
  const remoteCount=await evaluate(`globalThis.remoteRequests=0;const wc=nativeTestElectron.BrowserWindow.getAllWindows()[0].webContents;
    wc.debugger.attach('1.3');wc.debugger.on('message',(_,m,p)=>{if(m==='Network.requestWillBeSent'&&/^https?:/.test(p.request.url))globalThis.remoteRequests++;});wc.debugger.sendCommand('Network.enable').then(()=>globalThis.remoteRequests)`);
  assert.equal(remoteCount,0);
  // Automate only the OS pickers; renderer buttons, IPC, main-process policy, COM and file writes are real.
  await evaluate('globalThis.realSaveFixtureDialog=nativeTestElectron.dialog.showSaveDialog.bind(nativeTestElectron.dialog);true');
  const source=path.join(root,'Kundexempel 3'),output=path.join(root,'Excel');
  async function select(kind,target){await evaluate('nativeTestElectron.dialog.showOpenDialog=async()=>({canceled:false,filePaths:['+JSON.stringify(target)+']});true');await click('[data-pick='+kind+']');await wait(idle);}
  await select('source',source);await click('[data-next]');await select('output',output);await click('[data-next]');await wait(idle);
  assert.match(await js('document.querySelector("[data-setup-error]").textContent'),/Ingen checklista/);
  const title=await js('document.querySelector("[data-local-diagnostics] summary").textContent');
  assert.match(title,/Lokal diagnostik/);
  assert.equal(await js('document.querySelector("[data-diag-view]").hidden'),true);
  await click('[data-local-diagnostics] summary');
  await click('[data-diag-run]');await wait(idle);
  await click('[data-diag-view]');await wait('!document.querySelector("[data-diag-preview]").hidden');
  const bytes=await js('document.querySelector("[data-diag-preview]").textContent');
  const report=JSON.parse(bytes);
  assert.equal(report.app,'0.8.29');assert.equal(report.channel,'stable');
  assert.equal(report.events.at(-1).result,'empty');
  assert.doesNotMatch(bytes,/PRIVATE|example.invalid|https?:|@/i);
  const pane='[data-diag-dialog]';
  assert.ok(await js('document.querySelector("[data-diag-dialog]").matches(":modal")'));
  const summary=await js('document.querySelector("[data-diag-cards]").innerText');
  assert.match(summary,/Källa 1/);assert.match(summary,/Källa 2/);
  assert.doesNotMatch(summary+bytes,/Kundexempel|PRIVATE|CANARY|example.invalid|https?:|@/i);
  const initialSize=await js('parseFloat(getComputedStyle(document.querySelector(".diag-body")).fontSize)');
  await js('var zoom=document.querySelector("[data-diag-zoom]");zoom.value="2";zoom.dispatchEvent(new Event("change"))');
  assert.equal(await js('parseFloat(getComputedStyle(document.querySelector(".diag-body")).fontSize)'),initialSize*2);
  assert.ok(await js('var pane=document.querySelector("[data-diag-dialog]");pane.scrollWidth <= pane.clientWidth+1'));
  await click('[data-diag-copy]');await wait('document.querySelector("[data-diag-status]").textContent.includes("kopierades")');
  assert.equal(await evaluate('nativeTestElectron.clipboard.readText()'),bytes);
  await js('zoom.value="1.25";zoom.dispatchEvent(new Event("change"))');
  await evaluate('nativeTestElectron.BrowserWindow.getAllWindows()[0].showInactive();true');
  await delay(350);
  const image=await evaluate('nativeTestElectron.BrowserWindow.getAllWindows()[0].webContents.capturePage().then(image=>image.toPNG().toString("base64"))');
  assert.ok(image.length>3000);
  await fs.writeFile(path.join(process.env.RUNNER_TEMP||root,'diagnostik-0829.png'),Buffer.from(image,'base64'));
  await click('[data-diag-close]');await wait('!document.querySelector("[data-diag-dialog]").open');
  await click('[data-diag-discard]');await wait('document.querySelector("[data-diag-view]").hidden');
  console.log('PASS upgraded installed Protocols 0.8.29, guide showed Lokal diagnostik after failed review, explicit run produced stable report');
  await evaluate('setTimeout(()=>nativeTestElectron.app.quit(),200);true');
 }finally{socket?.close();for(let i=0;!closed&&i<30;i++)await delay(100);if(!closed)child.kill();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});

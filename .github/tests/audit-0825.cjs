const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const asar=require(require.resolve('@electron/asar',{paths:[process.cwd()]}));
const [file,reference]=process.argv.slice(2);
function list(archive){
 return asar.listPackage(archive).map(x=>x.replaceAll('\\','/').replace(/^\//,'')).filter(x=>!asar.statFile(archive,path.normalize(x)).files).sort();
}
const entries=list(file);
const meta=JSON.parse(asar.extractFile(file,'package.json'));
assert.equal(meta.version,'0.8.25');
assert.equal(meta.productName,'Protocols');
assert.ok(!meta.protocolsPreview&&!meta.build);
const allowedAssets=new Set(['assets/projects.ico','assets/projects.icns','assets/projects.png','assets/projects-logo-green.png']);
let product=0;
for(const name of entries){
 if(/^(src|renderer)\//.test(name)||allowedAssets.has(name)){
  assert.ok(asar.extractFile(file,path.normalize(name)).equals(fs.readFileSync(name)),name);
  if(!name.startsWith('assets/'))product++;
 }else assert.ok(name==='package.json'||name.startsWith('node_modules/'),name);
}
assert.equal(product,104);
let same=0;
if(reference){
 assert.deepEqual(entries,list(reference));
 for(const name of entries.filter(n=>n!=='package.json')){
  assert.ok(asar.extractFile(file,path.normalize(name)).equals(asar.extractFile(reference,path.normalize(name))),name);
  same++;
 }
}
console.log(JSON.stringify({version:meta.version,productFiles:product,packageEntries:entries.length,identicalToRcExceptMetadata:same}));


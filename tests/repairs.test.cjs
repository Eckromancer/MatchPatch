const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const html=fs.readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8');
const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
function app(){
  const elements=new Map(),timers=new Map();let nextTimer=1;
  const make=()=>({style:{},children:[],attributes:{},parentElement:{},classList:{add(){},remove(){}},textContent:'',value:'',disabled:false,srcObject:null,readyState:3,videoWidth:640,videoHeight:480,clientWidth:430,clientHeight:800,
    appendChild(x){this.children.push(x);},setAttribute(k,v){this.attributes[k]=v;},focus(){this.focused=true;},querySelector(){return make();},getBoundingClientRect(){return {width:430,height:800};},async play(){},showModal(){this.open=true;},close(){this.open=false;}});
  const get=id=>{if(!elements.has(id))elements.set(id,make());return elements.get(id);};
  const memory=new Map();
  const ctx={MatchPatchColor:require('../color-math.js'),localStorage:{getItem:k=>memory.get(k)||null,setItem:(k,v)=>memory.set(k,v)},document:{getElementById:get,querySelector:()=>null,querySelectorAll:()=>[],createElement:make,addEventListener(){}},navigator:{userAgent:'Chrome'},window:{removeEventListener(){},addEventListener(){}},console,requestAnimationFrame:()=>1,cancelAnimationFrame(){},setTimeout:fn=>{const id=nextTimer++;timers.set(id,fn);return id;},clearTimeout:id=>timers.delete(id),setInterval:fn=>{const id=nextTimer++;timers.set(id,fn);return id;},clearInterval:id=>timers.delete(id)};
  vm.createContext(ctx);vm.runInContext(script,ctx);
  return {ctx,get,timers,run:code=>vm.runInContext(code,ctx)};
}
test('ranking rejects far catalog colors, unstable samples, clipping and incomplete captures',()=>{
  const a=app();
  assert.equal(a.run('assessCapture(Array(10).fill({r:255,g:0,b:0}),findMatches({r:255,g:0,b:0})).reliable'),false);
  assert.equal(a.run('assessCapture(Array.from({length:10},(_,i)=>({r:i%2?100:240,g:i%2?100:240,b:i%2?100:240})),findMatches({r:170,g:170,b:170})).reliable'),false);
  assert.equal(a.run('assessCapture(Array(10).fill({r:0,g:0,b:0}),findMatches({r:0,g:0,b:0})).reliable'),false);
  assert.equal(a.run('assessCapture(Array(10).fill({r:255,g:255,b:255}),findMatches({r:255,g:255,b:255})).reliable'),false);
  assert.equal(a.run('assessCapture(Array(7).fill({r:245,g:243,b:236}),findMatches({r:245,g:243,b:236})).reliable'),false);
  assert.equal(a.run('assessCapture([],[]).reliable'),false);
  assert.equal(a.run('assessCapture(Array(10).fill({r:245,g:243,b:236}),findMatches({r:245,g:243,b:236})).reliable'),true);
});
test('visible center sample maps through cover cropping in portrait and landscape',()=>{
  const a=app();
  for(const [fw,fh,vw,vh] of [[1920,1080,430,800],[1080,1920,800,430],[640,480,640,480]]){
    const r=a.ctx.sampleRect(fw,fh,vw,vh),scale=Math.max(vw/fw,vh/fh);
    assert.ok(Math.abs(r.x+r.width/2-fw/2)<1e-9);
    assert.ok(Math.abs(r.y+r.height/2-fh/2)<1e-9);
    assert.ok(Math.abs(r.width*scale-vw*.2)<1e-9);
    assert.ok(Math.abs(r.height*scale-vh*.2)<1e-9);
  }
});
test('unsupported, rejected and ignored locks never report success; verified readback does',async()=>{
  const a=app();
  assert.equal((await a.ctx.verifyCameraLocks({})).whiteBalance,false);
  const settings={colorTemperature:5000,exposureTime:100,whiteBalanceMode:'continuous',exposureMode:'continuous'};
  const track={getCapabilities:()=>({whiteBalanceMode:['manual'],exposureMode:['manual'],colorTemperature:{},exposureTime:{}}),getSettings:()=>({...settings}),applyConstraints:async()=>{throw Error('rejected');}};
  assert.equal((await a.ctx.verifyCameraLocks(track)).whiteBalance,false);
  track.applyConstraints=async()=>{};
  assert.equal((await a.ctx.verifyCameraLocks(track)).exposure,false);
  track.applyConstraints=async c=>Object.assign(settings,c.advanced[0]);
  const locks=await a.ctx.verifyCameraLocks(track);assert.equal(locks.whiteBalance,true);assert.equal(locks.exposure,true);
  settings.colorTemperature=undefined;
  assert.equal((await a.ctx.verifyCameraLocks(track)).whiteBalance,false);
});
test('capture is guarded until camera ready and stabilization completes',()=>{
  const a=app();a.ctx.captureNow();assert.equal(a.timers.size,0);
  a.run('cameraReady=true');a.ctx.captureNow();assert.equal(a.timers.size,0);
  a.run('captureReady=true');a.ctx.captureNow();assert.equal(a.run('counting'),true);
  assert.equal(a.get('shutter-btn').disabled,true);assert.equal(a.timers.size,1);
});
test('reset cancels stabilization, countdown and analysis timers and releases both streams',()=>{
  const a=app();let stopped=0;
  a.ctx.fakeStream={getTracks:()=>[{stop(){stopped++;}}]};
  a.run('stream=fakeStream;arStream=fakeStream;cameraReady=true;captureReady=true');
  a.ctx.captureNow();a.ctx.resetApp();
  assert.equal(a.timers.size,0);assert.equal(stopped,2);assert.equal(a.run('currentScreen'),'intro');
  a.run('cameraReady=true');a.ctx.handleTap();assert.equal(a.timers.size,1);a.ctx.resetApp();assert.equal(a.timers.size,0);
  a.ctx.finishCapture();assert.equal(a.timers.size,4);a.ctx.resetApp();assert.equal(a.timers.size,0);
});
test('late getUserMedia response after reset is stopped without reopening camera',async()=>{
  const a=app();let resolve,stopped=0;
  a.ctx.navigator.mediaDevices={getUserMedia:()=>new Promise(r=>resolve=r)};
  const opening=a.ctx.startCamera();a.ctx.resetApp();resolve({getTracks:()=>[{stop(){stopped++;}}]});await opening;
  assert.equal(stopped,1);assert.equal(a.run('currentScreen'),'intro');assert.equal(a.run('cameraReady'),false);
});
test('reset during asynchronous camera locking prevents stale UI changes',async()=>{
  const a=app();let resolve;
  a.ctx.navigator.mediaDevices={getUserMedia:async()=>({getTracks:()=>[{stop(){}}]})};
  a.run('cameraReady=true');a.ctx.handleTap();
  a.ctx.verifyCameraLocks=()=>new Promise(r=>resolve=r);
  const continuation=[...a.timers.values()][0]();
  a.ctx.resetApp();resolve({whiteBalance:true,exposure:true});await continuation;
  assert.equal(a.run('captureReady'),false);assert.equal(a.run('currentScreen'),'intro');
  assert.notEqual(a.get('wb-badge').textContent,'LOCKS VERIFIED');
});
test('late AR camera response after reset releases its acquired tracks',async()=>{
  const a=app();let resolve,stopped=0;
  a.ctx.navigator.mediaDevices={getUserMedia:()=>new Promise(r=>resolve=r)};
  a.run('arMatches=findMatches({r:245,g:243,b:236})');
  const opening=a.ctx.startAR();a.ctx.resetApp();
  resolve({getTracks:()=>[{stop(){stopped++;}}]});await opening;
  assert.equal(stopped,1);assert.equal(a.run('currentScreen'),'intro');
});
test('camera errors are differentiated and expose retry without enabling shutter',async()=>{
  for(const name of ['NotAllowedError','NotFoundError','NotReadableError','OverconstrainedError','NotSupportedError','UnknownError']){
    const a=app();a.ctx.navigator.mediaDevices={getUserMedia:async()=>{throw {name};}};
    await a.ctx.startCamera();
    assert.equal(a.get('camera-recovery').hidden,false);assert.equal(a.get('shutter-btn').disabled,true);assert.ok(a.get('cam-status-title').textContent.length);
    assert.equal(a.get('cam-status-sub').textContent.includes('Safari'),false);
  }
});
test('results create three populated candidates, omit percentages and use unknown finish',()=>{
  const a=app();a.ctx.drawPerlin=()=>1;
  a.run('const c={r:245,g:243,b:236};showResult({color:c,hex:toHex(c),hsl:toHsl(c),matches:findMatches(c),samples:10,sampleReadings:Array(10).fill(c)})');
  const cards=a.get('matches').children;
  assert.equal(cards.length,3);assert.ok(cards.every(c=>c.children.length===3));
  assert.equal(a.get('r-sheen').textContent,'Finish unknown');
  assert.equal(cards[0].children[2].textContent,'Selected');assert.equal(a.get('preview-btn').disabled,false);
  a.run('const red={r:255,g:0,b:0};showResult({color:red,hex:toHex(red),hsl:toHsl(red),matches:findMatches(red),samples:10,sampleReadings:Array(10).fill(red)})');
  assert.match(a.get('capture-quality').textContent,/Unreliable match/);assert.equal(a.get('preview-btn').disabled,true);assert.equal(a.get('order-btn').disabled,true);
});
test('known code normalizes separators, skips camera and carries a supplied finish',()=>{
  const a=app();a.ctx.drawPerlin=()=>1;
  a.get('known-brand').value='Sherwin-Williams';a.get('known-code').value='sw7036';a.get('known-finish').value='Eggshell';
  a.ctx.submitKnownPaint({preventDefault(){}});
  assert.equal(a.run('lastResult.kind'),'known');assert.equal(a.run('arMatches[0].num'),'SW 7036');
  assert.equal(a.get('r-sheen').textContent,'Eggshell (user supplied)');assert.equal(a.timers.size,0);
  assert.match(a.get('capture-quality').textContent,/no camera matching/);
});
test('unknown paint codes retain identity without inventing a swatch or nearest color',()=>{
  const a=app();a.ctx.drawPerlin=()=>1;
  a.get('known-brand').value='Benjamin Moore';a.get('known-code').value='CUSTOM-999';a.get('known-finish').value='unknown';
  a.ctx.submitKnownPaint({preventDefault(){}});
  assert.equal(a.run('lastResult.color'),null);assert.equal(a.get('preview-btn').disabled,true);
  assert.equal(a.run('arMatches[0].num'),'CUSTOM-999');assert.equal(a.run('arMatches.length'),1);
  assert.equal(a.get('r-hex').textContent,'—');
});
test('brand and evidence filters distinguish empty catalog coverage from a poor physical match',()=>{
  const a=app();a.ctx.setBrand('Benjamin Moore');
  assert.equal(a.run('findMatches({r:245,g:243,b:236}).length'),0);
  assert.match(a.ctx.coverageText(),/No manufacturer-sourced/);
  a.ctx.setVerifiedOnly(false);const found=a.run('findMatches({r:245,g:243,b:236})');
  assert.ok(found.length>0);assert.ok(found.every(p=>p.brand==='Benjamin Moore'&&!p.digitalVerified));
  a.ctx.setBrand('Sherwin-Williams');a.ctx.setVerifiedOnly(true);
  assert.equal(a.run('catalogPool().length'),12);assert.ok(a.run('catalogPool().every(p=>p.source&&p.dataVersion&&p.reviewedAt)'));
});
test('physical sample checks save per reference, material, finish, light and observed result; blocked storage is explicit',()=>{
  const a=app();a.ctx.drawPerlin=()=>1;
  a.get('known-brand').value='Sherwin-Williams';a.get('known-code').value='CUSTOM-999';a.get('known-finish').value='unknown';
  a.ctx.submitKnownPaint({preventDefault(){}});
  a.get('sample-finish').value='Matte';a.get('sample-material').value='Actual patch material';a.get('sample-lighting').value='Warm indoor light';a.get('sample-outcome').value='Finish mismatch';
  a.ctx.saveSampleCheck({preventDefault(){}});
  const stored=JSON.parse(a.ctx.localStorage.getItem('matchpatch.sampleChecks.v1'));
  assert.equal(stored[0].material,'Actual patch material');assert.equal(stored[0].finish,'Matte');assert.equal(stored[0].lighting,'Warm indoor light');assert.equal(stored[0].outcome,'Finish mismatch');
  a.ctx.localStorage.setItem=()=>{throw Error('quota');};a.ctx.saveSampleCheck({preventDefault(){}});
  assert.match(a.get('sample-save-status').textContent,/only for this session/);
});
test('camera sample and paint reference remain separate preview sources',()=>{
  const a=app();a.ctx.drawPerlin=()=>1;
  a.run('const target={r:245,g:243,b:236};showResult({color:target,hex:toHex(target),hsl:toHsl(target),matches:findMatches(target),samples:10,sampleReadings:Array(10).fill(target)})');
  a.ctx.changePreviewSource('capture');assert.equal(a.run('previewSource'),'capture');assert.match(a.get('ar-selected-name').textContent,/captured camera color/);
  a.ctx.changePreviewSource('candidate');assert.match(a.get('ar-selected-name').textContent,/screen reference/);
  assert.equal(a.run('lastResult.color.r'),245);
});
test('keyboard placement moves and bounds patch; both demo actions use the same honest dialog',()=>{
  const a=app();a.run('patchX=100;patchY=100');a.get('ar-canvas').width=430;a.get('ar-canvas').height=800;
  let prevented=false;a.ctx.handleARKey({key:'ArrowRight',preventDefault(){prevented=true;}});
  assert.equal(a.run('patchX'),112);assert.equal(prevented,true);
  a.ctx.movePatch(-10000,10000);assert.equal(a.run('patchX'),0);assert.equal(a.run('patchY'),800);
  a.ctx.handleARKey({key:'Home',preventDefault(){}});assert.equal(a.run('patchX'),215);
  a.run('arMatches=findMatches({r:245,g:243,b:236})');a.ctx.confirmOrder();assert.equal(a.get('demo-dialog').open,true);
  assert.match(a.get('demo-selection').textContent,/Finish unknown/);
  assert.equal((html.match(/onclick="confirmOrder\(\)"/g)||[]).length,2);
  assert.doesNotMatch(html,/Order confirmed!|manufactured and shipped|maximum-scale|user-scalable|sheenName|s-conf/);
});

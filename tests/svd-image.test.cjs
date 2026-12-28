const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const math=require('../js/svd-image-math.js');
const dir=path.join(__dirname,'../assets/svd-image');
const arrayBuffer=name=>Uint8Array.from(fs.readFileSync(path.join(dir,name))).buffer;
const original=new Uint8Array(arrayBuffer('pixels.bin')),data=math.decodeParts(Array.from({length:8},(_,i)=>arrayBuffer('factors-'+i+'.bin')),480,320);
assert.equal(original.length,480*320);
assert.equal(data.rank,320);
const recon=math.makeReconstructor(data),norm=v=>Math.sqrt(v.reduce((s,x)=>s+x*x,0));
const close=(a,b,tol)=>assert.ok(Math.abs(a-b)<=tol,JSON.stringify([a,b,tol]));
close(norm(original),Math.sqrt(data.tail[0]),.02);
for(const k of [0,1,5,15,30,60,120,191,192,320,100,1,0,320]){
  const p=recon.setRank(k),metrics=math.rankMetrics(data,k);
  const err=Math.sqrt(p.reduce((s,v,i)=>s+(v-original[i])**2,0));
  close(metrics.error,err,.025);
  assert.equal(metrics.stored,801*k);assert.equal(metrics.original,153600);
  assert.equal(metrics.breakEven,191);
  if(k)close(metrics.ratio,153600/(801*k),1e-10);
  if(k===320){assert.ok(p.every((v,i)=>Math.round(v)===original[i]));assert.equal(metrics.error,0);assert.equal(metrics.energy,1);}
}
for(let k=1;k<=320;k++){assert.ok(data.tail[k]<=data.tail[k-1]);assert.ok(data.singular[k-1]>=0);}
assert.equal(math.rankMetrics(data,0).ratio,Infinity);assert.ok(math.rankMetrics(data,191).ratio>1);assert.ok(math.rankMetrics(data,192).ratio<1);
assert.throws(()=>math.rankMetrics(data,321));assert.throws(()=>math.decodeParts([new ArrayBuffer(9)],480,320));
console.log('Passed full-resolution SVD, all 320 singular values, exact rounded reconstruction, compression boundary, Frobenius errors and incremental rank updates.');

const {messages,get}=require('../js/i18n.js');
global.window={SVDImageMath:math,I18N:{get}};
global.fetch=async url=>({ok:true,arrayBuffer:async()=>arrayBuffer(url.split('/').pop().split('?')[0])});
let frames=[];global.requestAnimationFrame=fn=>{frames.push(fn);return frames.length;};
const flush=()=>{const work=frames;frames=[];work.forEach(fn=>fn());};
require('../js/demos/svd-image.js');
class Element{
  constructor(){this.attrs={};this.events={};this.textContent='';this.innerHTML='';this.value='';this.checked=false;}
  setAttribute(k,v){this.attrs[k]=String(v);}
  addEventListener(k,fn){this.events[k]=fn;}
  getContext(){return {createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData:image=>{this.image=image;}};}
  createSVGPoint(){return {x:0,y:0,matrixTransform(){return {x:this.x,y:this.y};}};}
  getScreenCTM(){return {inverse(){return {};}};}
}
function mount(state={},lang='de'){
  const items=new Map(),ensure=id=>{if(!items.has(id))items.set(id,new Element());return items.get(id);};
  const root={querySelector:id=>{assert.ok(items.has(id.slice(1)),id);return ensure(id.slice(1));}};
  Object.defineProperty(root,'innerHTML',{set(v){this.markup=v;for(const m of v.matchAll(/<[^>]*\bid="([^"]+)"[^>]*>/g)){const e=ensure(m[1]);e.value=m[0].match(/\bvalue="([^"]+)"/)?.[1]||'';e.checked=/\schecked(?:\s|>)/.test(m[0]);}}});
  window.Demos.svdImage(root,messages[lang],state);
  return {root,ensure,click:id=>{ensure(id).events.click();flush();},range:k=>{ensure('tsvd-rank').value=k;ensure('tsvd-rank').events.input();flush();}};
}
(async()=>{
  const state={};let h=mount(state);
  await new Promise(resolve=>setImmediate(resolve));flush();
  assert.match(h.root.markup,/Bildkomprimierung/);assert.equal(state.k,15);
  assert.equal(h.ensure('tsvd-content').hidden,false);
  assert.equal(h.ensure('tsvd-rank').disabled,false);
  assert.equal(h.ensure('tsvd-original').image.data.length,480*320*4);
  assert.match(h.ensure('tsvd-error-chart').innerHTML,/polyline/);
  h.click('tsvd-preset-320');assert.equal(state.k,320);
  assert.equal(h.ensure('tsvd-frob').textContent,'0');
  assert.deepEqual(h.ensure('tsvd-original').image.data,h.ensure('tsvd-reconstructed').image.data);
  h.range(0);assert.equal(h.ensure('tsvd-factor').textContent,'∞');
  assert.equal(h.ensure('tsvd-reconstructed').image.data[0],0);
  h.click('tsvd-preset-191');assert.equal(state.k,191);
  assert.equal(h.ensure('tsvd-compression-note').textContent,messages.de.tsvdBelow);
  h.range(192);assert.equal(h.ensure('tsvd-compression-note').textContent,messages.de.tsvdAbove);
  h.ensure('tsvd-residual').checked=true;h.ensure('tsvd-residual').events.change();flush();assert.equal(h.ensure('tsvd-residual-figure').hidden,false);
  assert.equal(h.ensure('tsvd-residual-image').image.data.length,480*320*4);
  h.ensure('tsvd-error-chart').events.pointerdown({button:0,clientX:242,clientY:80});flush();assert.equal(state.k,160);
  h=mount(state,'en');await new Promise(resolve=>setImmediate(resolve));flush();
  assert.equal(state.k,160);assert.equal(h.ensure('tsvd-residual').checked,true);assert.match(h.root.markup,/Image compression/);
  for(const id of ['tsvd-error-chart','tsvd-spectrum'])assert.doesNotMatch(h.ensure(id).innerHTML,/NaN|Infinity/);
  console.log('Passed asynchronous asset loading, presets, rank slider, exact pixels at full rank, error image, chart click, and language-state retention.');
})().catch(e=>{console.error(e);process.exitCode=1;});

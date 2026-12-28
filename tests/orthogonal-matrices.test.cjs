const assert=require('node:assert/strict');
const LA=require('../js/linalg.js');
const {orthogonalMatrix2,orthogonality2,vectorPairMetrics,apply,det}=LA;
const close=(a,b,tol=1e-9)=>assert.ok(Math.abs(a-b)<=tol,JSON.stringify([a,b]));
const compare=(a,b)=>{a.lengths.forEach((x,i)=>close(x,b.lengths[i]));for(const k of ['inner','angle','distance','area'])close(a[k],b[k]);};
let seed=184;
const random=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/2**32;};
for(let i=0;i<1200;i++)for(const sign of [1,-1]){
  const theta=(random()*2-1)*Math.PI*2,M=orthogonalMatrix2(theta,sign);
  const check=orthogonality2(M);assert.equal(check.orthogonal,true);assert.equal(check.kind,sign===1?'rotation':'reflection');
  close(det(M),sign);assert.ok(check.error<1e-12);
  assert.equal(orthogonality2(M.map(r=>r.map(x=>Number(x.toFixed(12))))).orthogonal,true);
  const u=[random()*4-2,random()*4-2],v=[random()*4-2,random()*4-2];
  compare(vectorPairMetrics(u,v),vectorPairMetrics(apply(M,u),apply(M,v)));
  if(sign===-1){const axis=[Math.cos(theta/2),Math.sin(theta/2)];apply(M,axis).forEach((x,j)=>close(x,axis[j]));}
}
const shear=[[1,1],[0,1]],zero=[[0,0],[0,0]];
assert.equal(orthogonality2(shear).determinant,1);assert.equal(orthogonality2(shear).orthogonal,false);
assert.deepEqual(orthogonality2(shear).gram,[[1,1],[1,2]]);
assert.equal(orthogonality2(zero).orthogonal,false);
assert.equal(vectorPairMetrics([0,0],[1,0]).angle,null);
close(vectorPairMetrics([1,0],[0,1]).angle,90);
close(vectorPairMetrics([1,0],[-1,0]).angle,180);
close(vectorPairMetrics([1e-30,0],[0,1e-30]).angle,90);
const before=vectorPairMetrics([1,0],[0,1]),after=vectorPairMetrics(apply(shear,[1,0]),apply(shear,[0,1]));
assert.equal(before.area,after.area);assert.notEqual(before.angle,after.angle);
console.log('Passed 2,400 orthogonal matrices, both branches, reflection axes, all geometric invariants, rounding, shear and zero-vector cases.');

const {messages,get}=require('../js/i18n.js');
global.window={LA,I18N:{get}};
require('../js/demos/orthogonal-matrices.js');
class Element{
  constructor(id){this.id=id;this.attrs={};this.events={};this.innerHTML='';this.textContent='';this.value='';this.hidden=true;}
  setAttribute(k,v){this.attrs[k]=String(v);}
  addEventListener(k,fn){this.events[k]=fn;}
  set value(v){this._value=String(v);}get value(){return this._value;}
  get valueAsNumber(){return this.value===''?NaN:Number(this.value);}
  createSVGPoint(){return {x:0,y:0,matrixTransform(){return {x:this.x,y:this.y};}};}
  getScreenCTM(){return {inverse(){return {};}};}
  setPointerCapture(id){this.captured=id;}
}
function harness(){
  const items=new Map(),ensure=id=>{if(!items.has(id))items.set(id,new Element(id));return items.get(id);};
  const root={querySelector:id=>ensure(id.slice(1))};
  Object.defineProperty(root,'innerHTML',{set(v){
    this.markup=v;
    for(const m of v.matchAll(/<input [^>]*id="([^"]+)"[^>]*>/g))ensure(m[1]).value=m[0].match(/value="([^"]+)"/)?.[1]||'';
  }});
  return {root,ensure};
}
const state={};let h=harness();window.Demos.orthogonalMatrices(h.root,messages.de,state);
assert.match(h.root.markup,/Zufällige orthogonale Matrix/);
assert.match(h.root.markup,/−sin θ/);assert.match(h.root.markup,/−cos θ/);
assert.equal(h.ensure('ortho-status').attrs['data-orthogonal'],'true');
for(const k of ['length1','length2','angle','dot','distance','area'])assert.equal(h.ensure('ortho-'+k+'-status').attrs['data-match'],'same');
assert.match(h.ensure('ortho-original').innerHTML,/data-vector="0"/);
assert.match(h.ensure('ortho-image').innerHTML,/data-unit-image="true"/);
assert.match(h.ensure('ortho-image').innerHTML,/data-parallelogram="true"/);
assert.doesNotMatch(h.ensure('ortho-image').innerHTML,/NaN|Infinity/);
h.ensure('ortho-shear').events.click();
assert.equal(h.ensure('ortho-status').attrs['data-orthogonal'],'false');
assert.equal(h.ensure('ortho-area-status').attrs['data-match'],'same');
assert.equal(h.ensure('ortho-angle-status').attrs['data-match'],'changed');
assert.equal(h.ensure('ortho-det').textContent,'det A = 1');
h.ensure('ortho-a11').value='';h.ensure('ortho-a11').events.input();
assert.equal(h.ensure('ortho-error').hidden,false);assert.deepEqual(state.matrix,shear);
const oldRandom=Math.random;
for(const sign of [1,-1]){
  let i=0;Math.random=()=>i++===0?.125:sign===1?.1:.9;
  h.ensure('ortho-random').events.click();assert.equal(h.ensure('ortho-status').attrs['data-orthogonal'],'true');
  assert.equal(Math.sign(det(state.matrix)),sign);assert.equal(h.ensure('ortho-axis-key').hidden,sign===1);
  if(sign===-1){assert.match(h.ensure('ortho-image').innerHTML,/data-reflection-axis/);assert.match(h.ensure('ortho-kind-note').textContent,/22.5/);}
}
Math.random=oldRandom;
assert.doesNotMatch(h.root.markup,/ortho-v00|ortho-v01|ortho-v10|ortho-v11/);
h.ensure('ortho-angle0').value='90';h.ensure('ortho-angle0').events.input();
h.ensure('ortho-angle1').value='180';h.ensure('ortho-angle1').events.input();
assert.deepEqual(state.vectors,[[0,1],[-1,0]]);
state.vectors.forEach(v=>close(LA.norm(v),1));
assert.equal(h.ensure('ortho-length1-before').textContent,'1');
assert.equal(h.ensure('ortho-length2-before').textContent,'1');
h.ensure('ortho-reset').events.click();assert.deepEqual(state.angles,[15,78]);
const svg=h.ensure('ortho-original'),handle=svg.innerHTML.match(/data-vector="0" cx="([^"]+)" cy="([^"]+)"/);
const x=Number(handle[1]),y=Number(handle[2]);
svg.events.pointerdown({button:0,pointerId:5,clientX:x,clientY:y,preventDefault(){}});
assert.equal(svg.captured,5);
svg.events.pointermove({pointerId:5,clientX:x-15,clientY:y+10});
assert.notEqual(state.angles[0],15);
state.vectors.forEach(v=>close(LA.norm(v),1));
svg.events.pointerup({pointerId:5});
const saved=JSON.stringify(state);
h=harness();window.Demos.orthogonalMatrices(h.root,messages.en,state);
assert.match(h.root.markup,/Random orthogonal matrix/);
assert.equal(JSON.stringify(state),saved);
assert.equal(h.ensure('ortho-status').textContent,'Orthogonal');
assert.equal(h.ensure('ortho-angle-status').textContent,'Preserved');
for(const id of ['ortho-a11','ortho-a12','ortho-a21','ortho-a22']){h.ensure(id).value='0';h.ensure(id).events.input();}
assert.equal(h.ensure('ortho-angle-status').attrs['data-match'],'undefined');
assert.equal(h.ensure('ortho-status').attrs['data-orthogonal'],'false');
assert.doesNotMatch(h.ensure('ortho-image').innerHTML,/NaN|Infinity/);
console.log('Passed arbitrary matrix entry, random rotations/reflections, formulas, shear comparison, drag and sliders, undefined angle and bilingual state.');

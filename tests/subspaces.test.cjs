const assert=require('node:assert/strict');
const {fundamentalSpaces,apply,transpose,norm}=require('../js/linalg.js');
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
const close=(a,b,tol=1e-10)=>assert.ok(Math.abs(a-b)<=tol,`${a} != ${b}`);
function check(A,rank){
  const s=fundamentalSpaces(A);
  if(rank!==undefined)assert.equal(s.rank,rank);
  assert.equal(s.kernel.length+s.image.length,2);
  assert.equal(s.image.length,s.rowSpace.length);
  assert.equal(s.leftNullSpace.length,s.kernel.length);
  for(const basis of [s.kernel,s.image,s.rowSpace,s.leftNullSpace]){
    for(const v of basis)close(norm(v),1);
    if(basis.length===2)close(dot(...basis),0);
  }
  const tol=2e-10*Math.max(1,s.singularValues[0]);
  for(const v of s.kernel)assert.ok(norm(apply(A,v))<=tol);
  for(const v of s.leftNullSpace)assert.ok(norm(apply(transpose(A),v))<=tol);
  for(const u of s.kernel)for(const v of s.rowSpace)close(dot(u,v),0);
  for(const u of s.image)for(const v of s.leftNullSpace)close(dot(u,v),0);
  // Every column is in the image, every row is in the row space (numerical tolerance).
  for(const col of transpose(A))for(const v of s.leftNullSpace)assert.ok(Math.abs(dot(col,v))<=tol);
  for(const row of A)for(const v of s.kernel)assert.ok(Math.abs(dot(row,v))<=tol);
}
const cases=[[[[0,0],[0,0]],0],[[[1,0],[0,1]],2],[[[2,1],[-1,-.5]],1],[[[0,0],[2,1]],1],[[[0,4],[0,0]],1],[[[-2,1],[3,-4]],2],[[[1,0],[0,1e-12]],1],[[[1,0],[0,1e-8]],2]];
cases.forEach(([a,r])=>check(a,r));
let seed=13;const random=()=>{seed=(1664525*seed+1013904223)>>>0;return ((seed/2**32)*2-1)*10;};
for(let i=0;i<1000;i++){
  const a=[random(),random()],b=[random(),random()];
  check([a,b],2);
  check(a.map(x=>b.map(y=>x*y)),1);
}
console.log('Passed 2,008 fundamental-subspace cases, including basis orthogonality, membership and rank–nullity.');

// DOM harness (event logic and SVG markup; not a browser-rendering test).
const {messages,get}=require('../js/i18n.js');
global.window={LA:require('../js/linalg.js'),I18N:{get}};
require('../js/demos/subspaces.js');
class Element{
  constructor(id){this.id=id;this.attrs={};this.events={};this.innerHTML='';this.textContent='';this.value='';this.checked=false;this.hidden=true;}
  setAttribute(k,v){this.attrs[k]=v;}
  addEventListener(k,fn){this.events[k]=fn;}
  set value(v){this._value=String(v);}
  get value(){return this._value;}
  get valueAsNumber(){return this.value===''?NaN:Number(this.value);}
}
function harness(){
  const items=new Map(),buttons=Array.from({length:6},()=>new Element('preset'));
  const ensure=id=>{if(!items.has(id))items.set(id,new Element(id));return items.get(id);};
  const root={querySelector:id=>ensure(id.slice(1)),querySelectorAll:()=>buttons};
  Object.defineProperty(root,'innerHTML',{set(v){
    this.markup=v;
    for(const m of v.matchAll(/<input [^>]*id="([^"]+)"[^>]*>/g)){
      const e=ensure(m[1]);e.value=m[0].match(/value="([^"]+)"/)?.[1]||'';e.checked=/\schecked(?:\s|>)/.test(m[0]);
    }
  }});
  return {root,ensure,buttons};
}
const state={};let h=harness();
window.Demos.subspaces(h.root,messages.de,state);
assert.match(h.root.markup,/Bild und Kern einer linearen Abbildung/);
assert.equal(h.ensure('rank-equation').textContent,'2 = 1 + 1');
assert.match(h.ensure('domain-summary').innerHTML,/Kern/);
assert.doesNotMatch(h.ensure('domain-summary').innerHTML,/Zeilenraum/);
h.ensure('show-row').checked=true;h.ensure('show-row').events.change();
h.ensure('show-left').checked=true;h.ensure('show-left').events.change();
assert.match(h.ensure('domain-summary').innerHTML,/Zeilenraum/);
assert.match(h.ensure('domain-summary').innerHTML,/R\(A\) = C\(Aᵀ\)/);
assert.match(h.ensure('domain-summary').innerHTML,/N\(A\) = ker\(A\)/);
assert.match(h.ensure('codomain-summary').innerHTML,/Linker Nullraum/);
assert.match(h.ensure('codomain-summary').innerHTML,/LN\(A\) = ker\(Aᵀ\)/);
assert.match(h.ensure('codomain-summary').innerHTML,/C\(A\) = im\(A\)/);
assert.match(h.ensure('domain-plot').innerHTML,/stroke-dasharray/);
assert.equal(h.ensure('domain-orth').hidden,false);
h.buttons[4].events.click();
assert.equal(h.ensure('rank-equation').textContent,'2 = 2 + 0');
assert.match(h.ensure('domain-plot').innerHTML,/fill-opacity=".19"/);
assert.match(h.ensure('codomain-plot').innerHTML,/r="6"/);
h.buttons[1].events.click();
assert.equal(h.ensure('rank-equation').textContent,'2 = 0 + 2');
assert.match(h.ensure('domain-summary').innerHTML,/Nullvektorraums/);
h.ensure('a11').value='';h.ensure('a11').events.input();
assert.equal(h.ensure('input-error').hidden,false);
assert.deepEqual(state.matrix,[[1,0],[0,1]]);
h.ensure('a11').value='3';h.ensure('a11').events.input();
assert.equal(h.ensure('input-error').hidden,true);
assert.deepEqual(state.matrix,[[3,0],[0,1]]);
h=harness();window.Demos.subspaces(h.root,messages.en,state);
assert.equal(h.ensure('a11').value,'3');
assert.equal(h.ensure('show-row').checked,true);
assert.equal(h.ensure('show-left').checked,true);
assert.match(h.ensure('domain-summary').innerHTML,/Row space/);
assert.match(h.ensure('codomain-summary').innerHTML,/Left null space/);
h.ensure('show-row').checked=false;h.ensure('show-row').events.change();
assert.doesNotMatch(h.ensure('domain-summary').innerHTML,/Row space/);
assert.match(h.ensure('codomain-summary').innerHTML,/Left null space/);
console.log('Passed German/English subspace controls, independent toggles, rank cases, validation and state retention.');

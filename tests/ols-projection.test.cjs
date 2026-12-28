const assert=require('node:assert/strict');
const LA=require('../js/linalg.js'),{olsProjection3:solve}=LA;
const close=(a,b,tol=1e-9)=>assert.ok(Math.abs(a-b)<=tol,JSON.stringify([a,b]));
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const norm=v=>Math.hypot(...v);
let seed=73;const random=()=>{seed=(1664525*seed+1013904223)>>>0;return 10*seed/2**32-5;};
for(let j=0;j<2500;j++){
  const y=[random(),random(),random()],beta=[random(),random()],r=solve(y,beta),fit=solve(y,r.optimum);
  close(r.loss,r.minLoss+r.excess);close(r.loss,norm(r.residual)**2);
  close(dot(r.normalResidual,[1,1,1]),0);close(dot(r.normalResidual,[0,1,2]),0);close(dot(r.normalResidual,r.inPlane),0);
  close(r.products[0],r.rhs[0]-r.lhs[0]);close(r.products[1],r.rhs[1]-r.lhs[1]);
  close(r.projection[0]-2*r.projection[1]+r.projection[2],0);
  assert.equal(fit.optimal,true);close(fit.loss,r.minLoss);close(fit.excess,0);
  // Compare with explicit hat matrix (1, -2, 1) is the normal of C(X).
  const normal=[1,-2,1];
  r.projection.forEach((v,i)=>close(v,y[i]-dot(y,normal)*normal[i]/6));
}
assert.deepEqual(solve([-1,1,3],[0,0]).optimum,[-1,2]);
assert.equal(solve([-1,1,3],[-1,2]).loss,0);
assert.equal(solve([0,0,0],[0,0]).optimal,true);
assert.throws(()=>solve([1,2],[1,2]));
console.log('Passed 2,500 OLS problems, projection, normal equations, Pythagoras, zero residual and exact fits.');
const {messages,get}=require('../js/i18n.js');global.window={LA,I18N:{get}};
require('../js/demos/ols-projection.js');
class Element{
  constructor(){this.attrs={};this.events={};this.textContent='';this.innerHTML='';this.value='';this.checked=false;this.style={};}
  setAttribute(k,v){this.attrs[k]=String(v);}
  addEventListener(k,fn){this.events[k]=fn;}
  createSVGPoint(){return {x:0,y:0,matrixTransform(){return {x:this.x,y:this.y};}};}
  getScreenCTM(){return {inverse(){return {};}};}
  setPointerCapture(){}
}
function harness(state={},language='de'){
  const items=new Map(),ensure=id=>{if(!items.has(id))items.set(id,new Element());return items.get(id);};
  const root={querySelector:id=>{assert.ok(items.has(id.slice(1)),id);return ensure(id.slice(1));}};
  Object.defineProperty(root,'innerHTML',{set(v){this.markup=v;for(const m of v.matchAll(/<[^>]*\bid="([^"]+)"[^>]*>/g)){const e=ensure(m[1]);e.value=m[0].match(/\bvalue="([^"]+)"/)?.[1]||'';e.checked=/\schecked(?:\s|>)/.test(m[0]);}}});
  window.Demos.olsProjection(root,messages[language],state);
  return {root,ensure,click:id=>ensure(id).events.click(),input:(id,v)=>{ensure(id).value=String(v);ensure(id).events.input();},toggle:(id,v)=>{ensure(id).checked=v;ensure(id).events.change();},read:id=>ensure(id).textContent};
}
const state={};let h=harness(state);
assert.match(h.root.markup,/Lineare Regression als Projektion auf den Spaltenraum/);
assert.equal(h.ensure('ols-condition').attrs['data-optimal'],'false');
assert.equal(h.ensure('ols-compare-detail').hidden,true);
assert.match(h.ensure('ols-space').innerHTML,/data-plane="true"/);
assert.match(h.ensure('ols-data').innerHTML,/data-observation="2"/);
const pointer=(x,y)=>({button:0,pointerId:1,clientX:x,clientY:y,preventDefault(){}});
const l=h.ensure('ols-data'),r=h.ensure('ols-space');
const pt=l.innerHTML.match(/cx="([^"]+)" cy="([^"]+)"[^>]*data-observation="1"/);
l.events.pointerdown(pointer(+pt[1],+pt[2]));l.events.pointermove(pointer(+pt[1],+pt[2]+20));l.events.pointerup(pointer(0,0));
assert.ok(state.y[1]<4);assert.equal(state.y[0],1);assert.equal(state.y[2],2);
const oldYaw=state.yaw,oldSpace=r.innerHTML;
r.events.pointerdown(pointer(100,100));r.events.pointermove(pointer(150,125));r.events.pointerup(pointer(150,125));
assert.notEqual(state.yaw,oldYaw);assert.notEqual(r.innerHTML,oldSpace);
h.input('ols-q',2);h.input('ols-m',-1);h.toggle('ols-compare',true);assert.equal(h.ensure('ols-compare-detail').hidden,false);assert.match(r.innerHTML,/Hy/);
h.click('ols-fit');assert.equal(h.ensure('ols-condition').attrs['data-optimal'],'true');assert.equal(h.read('ols-dot0'),'0');assert.equal(h.read('ols-dot1'),'0');assert.equal(h.read('ols-pyth-extra'),'0');assert.equal(h.read('ols-loss'),h.read('ols-pyth-min'));
h.input('ols-y2',-4);assert.equal(h.ensure('ols-condition').attrs['data-optimal'],'false');
h.click('ols-perfect');h.click('ols-fit');assert.deepEqual(state.beta,[-1,2]);assert.equal(h.read('ols-loss'),'0');assert.match(r.innerHTML,/y = ŷ/);
for(const ang of [-180,-90,0,90,180])for(const elev of [-80,0,80]){h.input('ols-yaw',ang);h.input('ols-elev',elev);assert.doesNotMatch(r.innerHTML,/NaN|Infinity/);}
h=harness(state,'en');assert.match(h.root.markup,/Linear regression as projection onto the column space/);assert.equal(h.read('ols-status'),'Yes');assert.equal(h.ensure('ols-compare').checked,true);
h.click('ols-reset');assert.deepEqual(state.y,[1,4,2]);assert.equal(state.yaw,25);assert.equal(h.ensure('ols-compare').checked,false);
console.log('Passed sliders, point dragging, camera orbit, OLS button, exact fit, comparison, language retention and reset.');

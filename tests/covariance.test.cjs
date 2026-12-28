const assert=require('node:assert/strict');
const LA=require('../js/linalg.js');
const {covariance2:stats,covarianceEigen2:eigen,standardize2,coordinates2:coords,correlatedCloud2:cloud,dot,apply}=LA;
const close=(a,b,tol=1e-9)=>assert.ok(Math.abs(a-b)<=tol,JSON.stringify([a,b]));
assert.deepEqual(stats([[1,2],[3,4]]).cov,[[2,2],[2,2]]);
assert.equal(stats(Array.from({length:20},()=>[.1,2])).r,null);
assert.equal(standardize2([[.1,2],[.1,3]]).constant,true);
assert.equal(eigen([[1,0],[0,1]]).equal,true);
assert.equal(eigen([[0,0],[0,0]]).shares[0],null);
for(let i=0;i<=200;i++){
  const r=-1+i/100,ps=cloud(r,40),base=stats(ps);
  close(base.r,r);base.sd.forEach(s=>close(s,1));base.mean.forEach(s=>close(s,0));
  for(const factor of [.25,1,3,5]){
    const scaled=ps.map(([x,y])=>[x,y*factor]),st=stats(scaled),eg=eigen(st.cov);
    close(st.r,r);close(st.cov[0][1],r*factor);
    const standard=stats(standardize2(scaled).points);close(standard.cov[0][0],1);close(standard.cov[1][1],1);close(standard.r,r);
    close(dot(...eg.basis),0);eg.basis.forEach((v,j)=>{close(dot(v,v),1);apply(st.cov,v).forEach((x,k)=>close(x,eg.values[j]*v[k]));});
    assert.ok(eg.values[0]>=eg.values[1]-1e-10);
    const w=coords(st.centered,eg.theta),diagonal=stats(w).cov;
    close(diagonal[0][1],0);close(diagonal[0][0],eg.values[0]);close(diagonal[1][1],eg.values[1]);
    close(w.reduce((sum,p)=>sum+p[1]*p[1],0)/w.length,eg.values[1]*(w.length-1)/w.length);
    for(const angle of [0,.3,1,2,3]){const rotated=stats(coords(st.centered,angle));eigen(rotated.cov).values.forEach((v,j)=>close(v,eg.values[j]));assert.ok(rotated.cov[0][0]<=eg.values[0]+1e-9);}
  }
}
console.log('Passed 804 covariance/PCA data cases, exact correlations, scaling, eigenpairs, rotation invariance, standardization and minimum reconstruction error.');

const {messages,get}=require('../js/i18n.js');
global.window={LA,I18N:{get}};
require('../js/demos/covariance.js');
class Element{
  constructor(){this.attrs={};this.events={};this.textContent='';this.innerHTML='';this.value='';this.checked=false;}
  setAttribute(k,v){this.attrs[k]=String(v);}
  addEventListener(k,fn){this.events[k]=fn;}
  createSVGPoint(){return {x:0,y:0,matrixTransform(){return {x:this.x,y:this.y};}};}
  getScreenCTM(){return {inverse(){return {};}};}
  setPointerCapture(){}
}
function harness(demo,state={},language='de'){
  const items=new Map(),ensure=id=>{if(!items.has(id))items.set(id,new Element());return items.get(id);};
  const root={querySelector:id=>{assert.ok(items.has(id.slice(1)),id);return ensure(id.slice(1));}};
  Object.defineProperty(root,'innerHTML',{set(v){this.markup=v;for(const m of v.matchAll(/<[^>]*\bid="([^"]+)"[^>]*>/g)){const e=ensure(m[1]);e.value=m[0].match(/\bvalue="([^"]+)"/)?.[1]||'';e.checked=/\schecked(?:\s|>)/.test(m[0]);}}});
  window.Demos[demo](root,messages[language],state);
  return {root,ensure,click:id=>ensure(id).events.click(),input:(id,v)=>{ensure(id).value=String(v);ensure(id).events.input();},toggle:(id,v)=>{ensure(id).checked=v;ensure(id).events.change();},read:id=>ensure(id).textContent};
}
const cstate={};let c=harness('covariance',cstate);
assert.equal(cstate.points.length,20);assert.equal(c.read('cov-n'),'n = 20');
c.click('cov-data1');assert.equal(cstate.source,1);assert.match(c.read('cov-r'),/^−/);
const svg=c.ensure('cov-plot');
const handle=svg.innerHTML.match(/cx="([^"]+)" cy="([^"]+)"[^>]*data-point="0"/);
const pointer=(x,y)=>({button:0,pointerId:1,clientX:x,clientY:y,preventDefault(){}});
svg.events.pointerdown(pointer(+handle[1],+handle[2]));
svg.events.pointermove(pointer(+handle[1]+12,+handle[2]+10));svg.events.pointerup(pointer(0,0));assert.equal(cstate.source,-1);
c.click('cov-delete');assert.equal(cstate.points.length,19);c.click('cov-reset');assert.equal(cstate.source,1);assert.equal(cstate.points.length,20);
svg.events.pointerdown(pointer(58,31));svg.events.pointerup(pointer(58,31));assert.equal(cstate.points.length,21);
c.input('cov-rho',.8);assert.equal(c.read('cov-r'),'0.8');assert.equal(c.read('cov-c'),'0.8');c.input('cov-scale',3);assert.equal(c.read('cov-r'),'0.8');assert.equal(c.read('cov-c'),'2.4');
const saved=c.ensure('cov-plot').innerHTML;c=harness('covariance',cstate,'en');assert.equal(c.ensure('cov-plot').innerHTML,saved);assert.match(c.root.markup,/Correlation and covariance/i);
let e=harness('covarianceEigenvectors');const start=[e.read('ce-l1'),e.read('ce-l2')];e.input('ce-angle',57);assert.deepEqual([e.read('ce-l1'),e.read('ce-l2')],start);e.input('ce-stretch',0);assert.equal(e.read('ce-l2'),'0');assert.equal(e.read('ce-dot'),'0');e.click('ce-synthetic');assert.equal(e.read('ce-l1'),'1');assert.equal(e.read('ce-l2'),'1');assert.equal(e.read('ce-case'),messages.de.ceEqual);
const pstate={};let p=harness('pca',pstate);
p.input('pca-angle',0);assert.notEqual(p.read('pca-cov'),'0');p.toggle('pca-reduce',true);const err0=Number(p.read('pca-error'));p.click('pca-optimal');assert.equal(p.read('pca-cov'),'0');assert.ok(Number(p.read('pca-error'))<err0);assert.equal(p.read('pca-status'),messages.de.pcaOptimalNote);assert.match(p.ensure('pca-original').innerHTML,/#ba7900/);
p.input('pca-rho',1);p.toggle('pca-standard',true);p.click('pca-optimal');assert.equal(p.read('pca-retained'),'100.0 %');assert.equal(p.read('pca-error'),'0');
p.input('pca-scale',5);p.click('pca-optimal');assert.equal(p.read('pca-cov'),'0');assert.equal(p.read('pca-retained'),'100.0 %');
p=harness('pca',pstate,'en');assert.equal(p.ensure('pca-standard').checked,true);assert.equal(p.ensure('pca-reduce').checked,true);assert.equal(p.read('pca-error'),'0');
for(const id of ['pca-original','pca-rotated','pca-curve'])assert.doesNotMatch(p.ensure(id).innerHTML,/NaN|Infinity/);
console.log('Passed point dragging, adding/deleting/resetting, dataset presets, sliders, exact PCA button, reduction, degenerate cases and language-state retention.');

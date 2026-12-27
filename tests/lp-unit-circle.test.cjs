const assert=require('node:assert/strict');
const {lpMeasure,lpUnitBoundary}=require('../js/linalg.js');
const close=(a,b,tol=1e-11)=>assert.ok(Math.abs(a-b)<=tol,`${a} != ${b}`);
for(let i=0;i<=198;i++){
  const p=(2+i)/20,points=lpUnitBoundary(p);
  assert.equal(points.length,721);
  for(const v of points){close(lpMeasure(v,p),1);assert.ok(v.every(x=>Math.abs(x)<=1+1e-12));}
  assert.deepEqual(points[0],[1,0]);assert.deepEqual(points[180],[0,1]);assert.deepEqual(points[360],[-1,0]);assert.deepEqual(points[540],[0,-1]);
  const sum=lpMeasure([1,1],p),mid=lpMeasure([.5,.5],p);
  if(p<1){assert.ok(sum>2);assert.ok(mid>1);}
  else {assert.ok(sum<=2);assert.ok(mid<=1);}
  close(lpMeasure([0,0],p),0);
}
assert.deepEqual(lpUnitBoundary(Infinity),[[1,1],[-1,1],[-1,-1],[1,-1],[1,1]]);
assert.equal(lpMeasure([-.4,1],Infinity),1);
assert.equal(lpMeasure([1,1],.5),4);
assert.equal(lpMeasure([1,1],1),2);
close(lpMeasure([1,1],2),Math.SQRT2);
assert.throws(()=>lpMeasure([1,1],0),RangeError);assert.throws(()=>lpUnitBoundary(0),RangeError);
console.log('Passed all 199 finite slider values and the infinity limit (143,479 finite boundary samples).');

const {messages,get}=require('../js/i18n.js');global.window={LA:require('../js/linalg.js'),I18N:{get}};
require('../js/demos/lp-unit-circle.js');
class Element{
  constructor(id){this.id=id;this.attrs={};this.events={};this.innerHTML='';this.textContent='';this.value='';this.checked=false;this.hidden=true;this.style={};}
  setAttribute(k,v){this.attrs[k]=v;}
  addEventListener(k,fn){this.events[k]=fn;}
  set value(v){this._value=String(v);}get value(){return this._value;}
}
function harness(){
  const items=new Map(),buttons=Array.from({length:5},()=>new Element('preset'));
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
const state={};let h=harness();window.Demos.lpUnitCircle(h.root,messages.de,state);
assert.equal(h.ensure('lp-p-value').textContent,'2');assert.equal(h.ensure('lp-status').attrs['data-valid'],'true');
assert.match(h.ensure('lp-plot').innerHTML,/data-lp="unit-boundary"/);
assert.match(h.ensure('lp-plot').innerHTML,/data-lp="chord"/);
h.buttons[0].events.click();assert.equal(state.p,.5);
assert.equal(h.ensure('lp-status').textContent,'Keine Norm');
assert.equal(h.ensure('lp-triangle-result').textContent,'4 > 2');
assert.equal(h.ensure('lp-midpoint').textContent,'‖(½, ½)‖ₚ = 2');
assert.match(h.ensure('lp-plot').innerHTML,/#c21a78/);
h.buttons[1].events.click();assert.equal(h.ensure('lp-triangle-result').textContent,'2 = 2');
assert.equal(h.ensure('lp-status').attrs['data-valid'],'true');
h.ensure('lp-p').value='0';h.ensure('lp-p').events.input();assert.equal(state.p,.1);
h.ensure('lp-p').value='198';h.ensure('lp-p').events.input();assert.equal(state.p,10);
h.ensure('lp-p').value='199';h.ensure('lp-p').events.input();assert.equal(state.p,Infinity);
assert.equal(h.ensure('lp-p-value').textContent,'∞');assert.match(h.ensure('lp-formula').innerHTML,/max/);
assert.equal(h.ensure('lp-triangle-result').textContent,'1 < 2');
h.ensure('lp-reference').checked=false;h.ensure('lp-reference').events.change();
h.ensure('lp-chord').checked=false;h.ensure('lp-chord').events.change();
assert.doesNotMatch(h.ensure('lp-plot').innerHTML,/data-lp="reference"/);
assert.doesNotMatch(h.ensure('lp-plot').innerHTML,/data-lp="chord"/);
h=harness();window.Demos.lpUnitCircle(h.root,messages.en,state);
assert.equal(h.ensure('lp-p-value').textContent,'∞');assert.equal(h.ensure('lp-reference').checked,false);
assert.equal(h.ensure('lp-chord').checked,false);assert.equal(h.ensure('lp-status').textContent,'Valid vector norm');
h.buttons[0].events.click();assert.equal(h.ensure('lp-status').textContent,'Not a norm');
console.log('Passed p slider, preset, triangle inequality, plot toggles, ∞ endpoint and bilingual state checks.');

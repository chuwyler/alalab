const assert=require('node:assert/strict');
const {spectralNorm2,apply,norm,eigen2,transpose,multiply}=require('../js/linalg.js');
function close(a,b,tol=1e-10){assert.ok(Math.abs(a-b)<=tol,`${a} != ${b}`);}
function check(A,expected){
  const s=spectralNorm2(A),scale=Math.max(1,s.value);
  if(expected!==undefined)close(s.value,expected);
  close(norm(s.maximizer),1);
  close(norm(s.image),s.value,1e-10*scale);
  assert.deepEqual(s.gram,multiply(transpose(A),A));
  const eig=eigen2(s.gram);
  close(eig.values[0].re,s.muMax,1e-9*scale*scale);
  close(s.muMax,s.value*s.value,1e-10*scale*scale);
  for(let i=0;i<48;i++){
    const a=i*Math.PI/24,v=[Math.cos(a),Math.sin(a)];
    assert.ok(norm(apply(A,v))<=s.value+1e-10*scale);
  }
  return s;
}
const cases=[
  [[[3,0],[0,1]],3],[[[0,-1],[1,0]],1],[[[-1,0],[0,1]],1],[[[0,0],[0,0]],0],
  [[[1,0],[0,0]],1],[[[.6,0],[0,.3]],.6],[[[1,1],[0,1]],(1+Math.sqrt(5))/2],
  [[[2,1],[0,1]],undefined],[[[0,2],[0,0]],2],[[[1,1],[1,1]],2]
];
cases.forEach(([A,value])=>check(A,value));
assert.equal(spectralNorm2([[0,-1],[1,0]]).allDirections,true);
assert.equal(spectralNorm2([[0,0],[0,0]]).allDirections,true);
assert.equal(spectralNorm2([[1,0],[0,0]]).minimum,0);
let seed=100;const random=()=>{seed=(1664525*seed+1013904223)>>>0;return ((seed/2**32)*2-1)*100;};
for(let i=0;i<2500;i++)check([[random(),random()],[random(),random()]]);
console.log('Passed 2,510 spectral-norm cases, including verification of maximizing vectors and 120,480 sampled directions.');

const {messages,get}=require('../js/i18n.js');
global.window={LA:require('../js/linalg.js'),I18N:{get}};
require('../js/demos/spectral-norm.js');
class Element{
  constructor(id){this.id=id;this.attrs={};this.events={};this.innerHTML='';this.textContent='';this.value='';this.checked=false;this.hidden=true;this.style={};}
  setAttribute(k,v){this.attrs[k]=v;}
  addEventListener(k,fn){this.events[k]=fn;}
  set value(v){this._value=String(v);}get value(){return this._value;}
  get valueAsNumber(){return this.value===''?NaN:Number(this.value);}
  createSVGPoint(){return {x:0,y:0,matrixTransform(){return {x:this.x,y:this.y};}};}
  getScreenCTM(){return {inverse(){return {};}};}
  setPointerCapture(id){this.captured=id;}
}
function harness(){
  const items=new Map(),buttons=Array.from({length:8},()=>new Element('preset'));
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
const state={};let h=harness();window.Demos.spectralNorm(h.root,messages.de,state);
assert.match(h.root.markup,/Spektralnorm/);
const plot=h.ensure('spectral-plot');
assert.match(plot.innerHTML,/data-spectral="ellipse"/);
assert.match(plot.innerHTML,/data-spectral="max-axis"/);
assert.match(plot.innerHTML,/data-spectral="max-input"/);
assert.match(plot.innerHTML,/data-spectral="max-image"/);
assert.equal(h.ensure('spectral-probe-controls').hidden,true);
h.buttons[1].events.click();
assert.equal(h.ensure('spectral-value').textContent,'3');
assert.equal(h.ensure('spectral-mu').textContent,'9');
assert.equal(h.ensure('spectral-max-x').textContent,'(1, 0)');
h.ensure('spectral-explore').checked=true;h.ensure('spectral-explore').events.change();
assert.match(plot.innerHTML,/data-spectral="probe-image"/);
h.ensure('spectral-angle').value='90';h.ensure('spectral-angle').events.input();
assert.equal(h.ensure('spectral-current').textContent,'1');
assert.equal(h.ensure('spectral-ratio').textContent,'33.3 %');
h.ensure('spectral-jump').events.click();
assert.equal(h.ensure('spectral-current').textContent,'3');
assert.equal(h.ensure('spectral-ratio').textContent,'100 %');
plot.events.pointerdown({button:0,pointerId:1,clientX:170,clientY:100,preventDefault(){}});
assert.equal(state.angle,90);
plot.events.pointermove({pointerId:1,clientX:240,clientY:170});assert.equal(state.angle,0);
plot.events.pointerup({pointerId:1});
h.buttons[6].events.click();assert.match(h.ensure('spectral-case').textContent,/Strecke/);
h.buttons[7].events.click();assert.equal(h.ensure('spectral-value').textContent,'0');
assert.match(plot.innerHTML,/data-spectral="zero"/);
assert.doesNotMatch(plot.innerHTML,/data-spectral="max-axis"/);
assert.equal(h.ensure('spectral-ratio').textContent,'—');
h.buttons[3].events.click();assert.match(h.ensure('spectral-case').textContent,/Alle Einheitsvektoren/);
h.ensure('a11').value='';h.ensure('a11').events.input();
assert.equal(h.ensure('input-error').hidden,false);
h=harness();window.Demos.spectralNorm(h.root,messages.en,state);
assert.match(h.root.markup,/Spectral norm/);
assert.equal(h.ensure('spectral-explore').checked,true);
assert.equal(h.ensure('spectral-angle').value,'0');
assert.match(h.ensure('spectral-case').textContent,/All unit vectors/);
console.log('Passed spectral-norm plot, presets, numerical readout, slider, drag events and bilingual state preservation.');

const assert=require('node:assert/strict');
const {eigen2,eigenProbe,apply,norm,det}=require('../js/linalg.js');
const close=(a,b,tol=1e-9)=>assert.ok(Math.abs(a-b)<=tol,`${a} != ${b}`);
function check(A,kind){
  const e=eigen2(A),scale=Math.max(1,...A.flat().map(Math.abs));
  if(kind)assert.equal(e.kind,kind);
  assert.equal(e.values.reduce((s,v)=>s+v.m,0),2);
  const expanded=e.values.flatMap(v=>Array(v.m).fill(v));
  close(expanded[0].re+expanded[1].re,A[0][0]+A[1][1],1e-9*scale);
  close(expanded[0].im+expanded[1].im,0,1e-9*scale);
  close(expanded[0].re*expanded[1].re-expanded[0].im*expanded[1].im,det(A),1e-9*scale*scale);
  for(const v of e.values){
    if(v.im){assert.equal(v.d,1);assert.equal(v.basis.length,0);continue;}
    assert.equal(v.basis.length,v.d);assert.ok(v.d<=v.m);
    for(const u of v.basis){
      close(norm(u),1);
      const w=apply(A,u),res=norm(w.map((x,i)=>x-v.re*u[i]));
      assert.ok(res<1e-9*scale,`residual ${res} for ${JSON.stringify(A)}`);
      assert.equal(eigenProbe(A,u).isEigen,true);
    }
  }
  return e;
}
const examples=[
  [[[1,1],[-2,4]],"distinct"],[[[3,0],[0,1]],"distinct"],[[[2,1],[1,2]],"distinct"],
  [[[1,1],[0,1]],"repeated"],[[[-1,0],[0,1]],"distinct"],[[[0,-1],[1,0]],"complex"],
  [[[1,0],[0,0]],"distinct"],[[[2,0],[0,2]],"scalar"],[[[0,0],[0,0]],"scalar"],
  [[[2,0],[1,2]],"repeated"],[[[1,0],[0,1e-12]],"distinct"],[[[0,1e-12],[-1e-12,0]],"complex"],
  [[[1,1e-12],[0,1]],"repeated"],[[[0,1],[1,0]],"distinct"]
];
examples.forEach(([a,k])=>check(a,k));
assert.deepEqual(eigen2([[1,1],[-2,4]]).values.map(v=>v.re),[3,2]);
assert.equal(eigen2([[1,1],[0,1]]).values[0].d,1);
assert.equal(eigen2([[2,0],[0,2]]).values[0].d,2);
assert.equal(eigenProbe([[0,-1],[1,0]],[1,0]).isEigen,false);
assert.equal(eigenProbe([[0,0],[0,0]],[1,0]).zero,true);
assert.equal(eigenProbe([[0,0],[0,0]],[0,0]).isEigen,false);
assert.equal(eigenProbe([[-1,0],[0,1]],[1,0]).angle,180);
assert.equal(eigenProbe([[1,0],[0,0]],[0,1]).lambda,0);
assert.equal(eigenProbe([[1,0],[0,1e-9]],[0,1]).zero,false);
let seed=131;
const random=()=>{seed=(1664525*seed+1013904223)>>>0;return ((seed/2**32)*2-1)*20;};
for(let i=0;i<3000;i++)check([[random(),random()],[random(),random()]]);
console.log('Passed 3,014 eigenproblem cases and special-case probe checks.');

const {messages,get}=require('../js/i18n.js');global.window={LA:require('../js/linalg.js'),I18N:{get}};
require('../js/demos/eigenvectors.js');
// Minimal DOM harness for controls, state, SVG and pointer-angle event logic.
class Element{
  constructor(id){this.id=id;this.attrs={};this.events={};this.innerHTML='';this.textContent='';this.value='';this.checked=false;this.hidden=true;this.children=new Map();}
  setAttribute(k,v){this.attrs[k]=String(v);}
  querySelector(selector){if(!this.children.has(selector))this.children.set(selector,new Element(selector));return this.children.get(selector);}
  addEventListener(k,fn){this.events[k]=fn;}
  set value(v){this._value=String(v);}get value(){return this._value;}
  get valueAsNumber(){return this.value===''?NaN:Number(this.value);}
  createSVGPoint(){return {x:0,y:0,matrixTransform(){return {x:this.x,y:this.y};}};}
  getScreenCTM(){return {inverse(){return {};}};}
  setPointerCapture(id){this.captured=id;}
}
function harness(){
  const items=new Map(),buttons=Array.from({length:9},()=>new Element('preset'));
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
let h=harness();const state={};window.Demos.eigenvectors(h.root,messages.de,state);
assert.match(h.root.markup,/Eigenwerte und Eigenvektoren/);
assert.match(h.ensure('eigen-results').innerHTML,/λ = 3/);
assert.doesNotMatch(h.root.markup,/split-fields|split-wrap|original-field|transformed-field|Getrennte Diagramme anzeigen/);
assert.match(h.root.markup,/Pfeillängen normieren/);
assert.equal(h.ensure("normalize-arrows").checked,false);
assert.equal(state.normalized,false);
assert.match(h.root.markup,/vom Ursprung zu diesem Punkt/);
assert.match(h.ensure("field-scale-note").textContent,/Ein längerer blauer Pfeil/);
const overlay=h.ensure('overlay-field').innerHTML;
assert.match(overlay,/data-field="original"/);
assert.match(overlay,/data-field="transformed"/);
assert.match(overlay,/#c21a78/);
assert.match(overlay,/#468ac6/);
assert.match(overlay,/data-eigenspace="line"/);
assert.match(h.root.markup,/<mover accent="true"><mi>v<\/mi><mo>→<\/mo><\/mover>/);
const fieldSvg=h.ensure('overlay-field'),tip=fieldSvg.querySelector('[data-eigen-tooltip]');
assert.match(overlay,/<g data-eigen-tooltip visibility="hidden" pointer-events="none"/);
assert.match(overlay,/<line[^>]*data-eigenspace="line"[^>]*opacity="\.3"/);
assert.doesNotMatch(overlay,/<title>|<text[^>]*data-eigen-factor=/);
const hover=(svg,x,y,event='pointermove')=>svg.events[event]({clientX:x,clientY:y,pointerId:99});
const label=svg=>svg.querySelector('[data-eigen-tooltip]').attrs['data-tooltip-text'];
for(const e of eigen2(state.matrix).values){
  const [x,y]=e.basis[0];
  // All points on the line, including gaps in the dash pattern, trigger immediately.
  for(const a of [-95,-43,17,69]){
    hover(fieldSvg,160+a*x,160-a*y);
    assert.equal(tip.attrs.visibility,'visible');
    assert.equal(label(fieldSvg),'Jeder Vektor bleibt parallel zu sich und wird um den Faktor '+Number(e.re.toPrecision(5))+' verlängert.');
    assert.match(tip.querySelector('text').innerHTML,/<tspan/);
  }
  hover(fieldSvg,160+45*x+3*y,160-45*y+3*x);
  assert.equal(tip.attrs.visibility,'visible');
}
hover(fieldSvg,160,160);assert.match(label(fieldSvg),/λ = 3:.*Faktor 3/);assert.match(label(fieldSvg),/λ = 2:.*Faktor 2/);
hover(fieldSvg,40,160);assert.equal(tip.attrs.visibility,'hidden');
hover(fieldSvg,160,160,'pointerenter');assert.equal(tip.attrs.visibility,'visible');
fieldSvg.events.pointerleave();assert.equal(tip.attrs.visibility,'hidden');
// The first pair has the exact same tail coordinates.
const tails=[...overlay.matchAll(/data-field="(?:original|transformed)"[^>]*><line x1="([^"]+)" y1="([^"]+)"/g)];
assert.deepEqual(tails[0].slice(1),tails[1].slice(1));
// A common scale preserves length ratios; normalization makes them equal.
const arrows=svg=>[...svg.matchAll(/data-field="(original|transformed)"[^>]*><line x1="([^"]+)" y1="([^"]+)" x2="([^"]+)" y2="([^"]+)" stroke="([^"]+)" stroke-width="([^"]+)"/g)];
function checkField(svg,A,normalized,step=1){
  const entries=arrows(svg);assert.ok(entries.length);
  let common,maxLength=0;
  for(const [_,kind,x1,y1,x2,y2,color,width] of entries){
    const dx=Number(x2)-Number(x1),dy=Number(y1)-Number(y2),len=Math.hypot(dx,dy);
    const v=[(Number(x1)-160)/(130/3),(160-Number(y1))/(130/3)];
    const w=kind==='original'?v:apply(A,v);
    close(dx/len,w[0]/norm(w));close(dy/len,w[1]/norm(w));
    maxLength=Math.max(maxLength,len);
    if(normalized)close(len,(130/3)*step);
    else {if(common===undefined)common=len/norm(w);close(len/norm(w),common);}
    assert.equal(width,'0.85');
  }
  close(maxLength,(130/3)*step);
  assert.doesNotMatch(svg,/<circle/);
  assert.doesNotMatch(svg,/<line[^>]*stroke="#(?:c21a78|468ac6)"[^>]*stroke-dasharray/);
}
checkField(overlay,state.matrix,false);
assert.equal(h.ensure('dense-field').checked,false);
h.ensure('dense-field').checked=true;h.ensure('dense-field').events.change();
assert.equal(state.dense,true);
assert.match(h.ensure('field-scale-note').textContent,/0,5 Koordinateneinheiten/);
checkField(h.ensure('overlay-field').innerHTML,state.matrix,false,.5);
const denseTails=arrows(h.ensure('overlay-field').innerHTML).filter(m=>m[1]==='original').map(m=>[Number(m[2]),Number(m[3])]);
for(let x=-2.5;x<=2.5;x+=.5)for(let y=-2.5;y<=2.5;y+=.5){
  if(x||y)assert.ok(denseTails.some(([px,py])=>Math.hypot(px-(160+x*(130/3)),py-(160-y*(130/3)))<1e-8));
}
h.ensure('normalize-arrows').checked=true;h.ensure('normalize-arrows').events.change();
checkField(h.ensure('overlay-field').innerHTML,state.matrix,true,.5);
h.ensure('dense-field').checked=false;h.ensure('dense-field').events.change();
h.ensure('normalize-arrows').checked=false;h.ensure('normalize-arrows').events.change();
h.ensure("normalize-arrows").checked=true;h.ensure("normalize-arrows").events.change();
assert.equal(state.normalized,true);
assert.match(h.ensure("field-scale-note").textContent,/Verglichen wird nur die Richtung/);
checkField(h.ensure("overlay-field").innerHTML,state.matrix,true);
h.ensure("normalize-arrows").checked=false;h.ensure("normalize-arrows").events.change();
checkField(h.ensure("overlay-field").innerHTML,state.matrix,false);
h.ensure('eigen-results').events.click({target:{closest:()=>({dataset:{eigen:"0"}})}});
assert.equal(h.ensure('probe-status').attrs['data-eigen'],'true');
assert.match(h.ensure('probe-status').innerHTML,/Eigenvektor gefunden/);
h.ensure('show-eigen').checked=false;h.ensure('show-eigen').events.change();
assert.doesNotMatch(h.ensure('overlay-field').innerHTML,/data-eigenspace/);
hover(fieldSvg,160,160);assert.equal(tip.attrs.visibility,'hidden');
assert.match(h.ensure('eigen-results').innerHTML,/Blende die Eigenräume ein/);
h.buttons[5].events.click();assert.match(h.ensure('eigen-case').textContent,/komplex konjugiert/);
assert.match(h.ensure('eigen-results').innerHTML,/1i/);
checkField(h.ensure('overlay-field').innerHTML,state.matrix,false);
h.buttons[6].events.click();h.ensure('vector-angle').value='90';h.ensure('vector-angle').events.input();
assert.match(h.ensure('probe-status').innerHTML,/Eigenwert 0/);
assert.equal(h.ensure('probe-length-v').textContent,'1');assert.equal(h.ensure('probe-length-av').textContent,'0');
assert.doesNotMatch(h.ensure('eigen-probe').innerHTML,/<circle[^>]*(fill|stroke)="#468ac6"/);
const svg=h.ensure('eigen-probe');
svg.events.pointerdown({button:0,pointerId:1,clientX:220,clientY:160,preventDefault(){}});
assert.equal(svg.captured,1);assert.equal(state.angle,0);
svg.events.pointermove({pointerId:1,clientX:160,clientY:90});
assert.equal(state.angle,90);
svg.events.pointerup({pointerId:1});
svg.events.pointermove({pointerId:1,clientX:80,clientY:160});
assert.equal(state.angle,90);
h.buttons[7].events.click();assert.match(h.ensure('eigen-case').textContent,/Jeder Vektor/);
h.ensure('a11').value='';h.ensure('a11').events.input();assert.equal(h.ensure('input-error').hidden,false);
assert.deepEqual(state.matrix,[[2,0],[0,2]]);
assert.equal(h.ensure('probe-length-av').textContent,'2');
assert.match(h.ensure('eigen-probe').innerHTML,/stroke="#468ac6" stroke-width="1.2"/);
assert.match(h.ensure('eigen-probe').innerHTML,/stroke="#c21a78" stroke-width="1.2"/);
assert.doesNotMatch(h.ensure('eigen-probe').innerHTML,/<line[^>]*stroke="#(?:c21a78|468ac6)"[^>]*stroke-dasharray/);
checkField(h.ensure('overlay-field').innerHTML,state.matrix,false);
// Normalization persists across language changes, but separate plots never return.
state.normalized=true;state.split=true;state.dense=true;
h=harness();window.Demos.eigenvectors(h.root,messages.en,state);
assert.match(h.root.markup,/Eigenvalues and eigenvectors/);
assert.equal(h.ensure('show-eigen').checked,false);
assert.doesNotMatch(h.root.markup,/split-fields|split-wrap|Show separate plots/);
assert.match(h.root.markup,/Normalize arrow lengths/);
assert.match(h.root.markup,/Higher vector density/);
assert.equal(h.ensure('dense-field').checked,true);
assert.equal(h.ensure("normalize-arrows").checked,true);
assert.match(h.root.markup,/from the origin to that point/);
assert.match(h.ensure('field-scale-note').textContent,/Only the directions, not the lengths/);
checkField(h.ensure('overlay-field').innerHTML,state.matrix,true,.5);
assert.equal(h.ensure('vector-angle').value,'90');
assert.match(h.ensure('eigen-case').textContent,/Every nonzero vector/);
h.ensure('show-eigen').checked=true;h.ensure('show-eigen').events.change();
const restoredSvg=h.ensure('overlay-field');
hover(restoredSvg,70,85);assert.equal(label(restoredSvg),'Every vector remains parallel to itself and is stretched by a factor of 2.');
h.buttons[4].events.click();
hover(restoredSvg,220,160);assert.match(label(restoredSvg),/retains its length and reverses its orientation/);
hover(restoredSvg,160,220);assert.match(label(restoredSvg),/remains unchanged/);
h.buttons[6].events.click();
hover(restoredSvg,160,220);assert.match(label(restoredSvg),/mapped to the zero vector/);
h.buttons[8].events.click();
hover(restoredSvg,70,85);assert.match(label(restoredSvg),/mapped to the zero vector/);
checkField(restoredSvg.innerHTML,state.matrix,true,.5);
h.ensure('normalize-arrows').checked=false;h.ensure('normalize-arrows').events.change();
checkField(restoredSvg.innerHTML,state.matrix,false,.5);
// Positive and negative fractional eigenvalues correctly describe shortening;
 // a negative eigenvalue also reverses orientation.
h.ensure('a11').value='0.5';h.ensure('a22').value='-0.25';h.ensure('a11').events.input();
hover(restoredSvg,220,160);assert.match(label(restoredSvg),/shortened to 0.5 times its length/);
hover(restoredSvg,160,220);assert.match(label(restoredSvg),/shortened to 0.25 times its length, and reverses its orientation/);
h.ensure('a22').value='-3';h.ensure('a22').events.input();
hover(restoredSvg,160,220);assert.match(label(restoredSvg),/stretched by a factor of 3, and reverses its orientation/);
h.buttons[5].events.click();hover(restoredSvg,160,160);
assert.equal(restoredSvg.querySelector('[data-eigen-tooltip]').attrs.visibility,'hidden');
console.log('Passed immediate eigenspace pointer hover, half-unit sampling and proportional scaling, both normalization modes, bilingual explanation, special-case presets, slider, drag events and state retention.');

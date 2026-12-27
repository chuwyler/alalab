const assert=require('node:assert/strict');
const {messages,get}=require('../js/i18n.js');
assert.deepEqual(Object.keys(messages.de).sort(),Object.keys(messages.en).sort());
assert.equal(get('unknown'),messages.de);
assert.equal(messages.de.presets.length,7);
assert.equal(messages.en.presets.length,7);
assert.deepEqual(messages.de.chapterTitles,["Eigenvektoren","Orthogonale Matrizen","Anwendung: Kovarianz in Daten","Von Matrizen erzeugte Vektorräume","Anwendung: Lineare Regression","Basistransformationen","Normen, Distanzen und Ähnlichkeitsmasse","Anwendung: Recommender-Systeme","Singulärwertzerlegung"]);
assert.equal(messages.en.chapterTitles.length,9);
assert.equal(messages.de.rankNullity,"Rangsatz");
global.window={LA:require('../js/linalg.js'),I18N:{get}};
require('../js/demos/svd.js');
// Minimal DOM harness for event/state and markup checks, not visual testing.
class Element {
  constructor(id){this.id=id;this.attrs={};this.events={};this.innerHTML='';this.textContent='';this.value='';this.checked=false;this.hidden=true;}
  setAttribute(k,v){this.attrs[k]=v;}
  addEventListener(k,fn){this.events[k]=fn;}
  set value(v){this._value=String(v);}
  get value(){return this._value;}
  get valueAsNumber(){return this.value===''?NaN:Number(this.value);}
}
function harness(){
  const items=new Map(),buttons=Array.from({length:7},()=>new Element('preset'));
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
const state={};
let h=harness();window.Demos.svd(h.root,messages.de,state);
assert.match(h.root.markup,/Singulärwertzerlegung/);
assert.match(h.ensure('readout').innerHTML,/Numerischer Rang = <strong>2/);
assert.match(h.ensure('original').innerHTML,/#73b5ef/);
assert.match(h.ensure('original').innerHTML,/#c21a78/);
assert.match(h.ensure('original').innerHTML,/#ba7900/);
h.buttons[5].events.click();
assert.match(h.ensure('readout').innerHTML,/Numerischer Rang = <strong>1/);
h.ensure('a11').value='3.25';h.ensure('a11').events.input();
assert.deepEqual(state.matrix,[[3.25,1],[0,0]]);
h.ensure('shared-scale').checked=false;h.ensure('shared-scale').events.change();
assert.equal(state.shared,false);
const previousPlot=h.ensure('final').innerHTML;
h=harness();window.Demos.svd(h.root,messages.en,state);
assert.match(h.root.markup,/Singular value decomposition/);
assert.equal(h.ensure('a11').value,'3.25');
assert.equal(h.ensure('shared-scale').checked,false);
assert.match(h.ensure('readout').innerHTML,/Numerical rank = <strong>1/);
assert.equal(h.ensure('final').innerHTML,previousPlot);
h.buttons[6].events.click();
assert.match(h.ensure('readout').innerHTML,/Numerical rank = <strong>0/);
h.ensure('a11').value='';h.ensure('a11').events.input();
assert.equal(h.ensure('input-error').hidden,false);
assert.deepEqual(state.matrix,[[0,0],[0,0]]);
console.log('Passed bilingual UI markup, preset, validation, state persistence and identical plot checks.');

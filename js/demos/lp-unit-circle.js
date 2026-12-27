/* Chapter 7: ℓp unit circles, including p<1 and the exact ∞ limit. */
(function(){
  "use strict";
  const {lpMeasure,lpUnitBoundary}=window.LA;
  const presets=[.5,1,2,4,Infinity],blue="#468ac6",pink="#c21a78",gold="#ba7900";
  // Positions 0…198 cover p=.10…10.00 in .05 steps; the final stop is ∞.
  const MAX=199;
  const sliderP=i=>i>=MAX?Infinity:(2+Math.max(0,Math.min(198,Math.round(i))))/20;
  const sliderIndex=p=>p===Infinity?MAX:Math.max(0,Math.min(198,Math.round(p*20-2)));
  const fmt=x=>Number(x.toPrecision(5)).toString().replace(/-/g,"−");
  const label=p=>p===Infinity?"∞":fmt(p);
  const line=(a,b,stroke,width=1,extra="")=>`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${stroke}" stroke-width="${width}" ${extra}/>`;
  function plot(svg,p,reference,chord,t){
    const center=170,scale=110,pt=v=>[center+scale*v[0],center-scale*v[1]];
    const text=(x,y,s)=>`<text x="${x}" y="${y}" font-size="11" text-anchor="middle" fill="#748696" font-family="Arial,sans-serif">${s}</text>`;
    let g='<rect x="32" y="32" width="276" height="276" fill="#fbfcfe" stroke="#dce4eb"/>';
    for(const n of [-1,-.5,.5,1]){
      const [x,y]=pt([n,n]);g+=line([x,32],[x,308],"#e1e8ef")+line([32,y],[308,y],"#e1e8ef");
      g+=text(x,324,fmt(n))+text(19,y+4,fmt(n));
    }
    g+=line([32,170],[308,170],"#9baebe",1.3)+line([170,32],[170,308],"#9baebe",1.3);
    g+=text(321,174,"x₁")+text(182,23,"x₂")+text(159,184,"0");
    if(reference)g+=`<circle data-lp="reference" cx="170" cy="170" r="${scale}" fill="none" stroke="#748696" stroke-width="1.6" stroke-dasharray="6 4"/>`;
    const points=lpUnitBoundary(p).map(pt),d=points.map((v,i)=>(i?"L":"M")+v.map(x=>x.toFixed(4)).join(" ")).join(" ")+"Z";
    const color=p<1?pink:blue;
    g+=`<path data-lp="unit-boundary" d="${d}" fill="${color}" fill-opacity=".18" stroke="${color}" stroke-width="2.7" stroke-linejoin="round"/>`;
    if(chord){
      const a=pt([1,0]),b=pt([0,1]),mid=pt([.5,.5]);
      g+=`<g data-lp="chord">${line(a,b,gold,2.6,'stroke-dasharray="6 4"')}<circle cx="${a[0]}" cy="${a[1]}" r="4" fill="${gold}" stroke="white" stroke-width="1"/><circle cx="${b[0]}" cy="${b[1]}" r="4" fill="${gold}" stroke="white" stroke-width="1"/><circle data-lp="midpoint" cx="${mid[0]}" cy="${mid[1]}" r="5" fill="${gold}" stroke="white" stroke-width="1.5"/></g>`;
      g+=text(a[0]+13,a[1]-11,"e₁")+text(b[0]+13,b[1]-9,"e₂");
    }
    g+='<circle cx="170" cy="170" r="2" fill="#263f54"/>';
    svg.innerHTML=g;svg.setAttribute("aria-label",`${t.lpBoundary}, p = ${label(p)}. ${p<1?t.lpInvalid:t.lpValid}`);
  }
  function mount(root,t,state={}){
    t=t||window.I18N.get("de");
    let p=state.p>0?state.p:2;
    root.innerHTML=`<h1>${t.lpTitle}</h1><p class="intro">${t.lpIntro}</p>
      <section class="card lp-parameter-card"><div class="lp-parameter-heading"><div><h2>${t.lpParameter}</h2><div class="lp-p-value math">p = <strong id="lp-p-value"></strong></div></div><div id="lp-status" class="lp-status" role="status"></div></div>
      <label class="skip-label" for="lp-p">${t.lpSliderLabel}</label><input id="lp-p" type="range" min="0" max="${MAX}" step="1" value="${sliderIndex(p)}" aria-valuetext="${label(p)}"><div class="lp-slider-ends"><span>0.1</span><span>10 / ∞</span></div>
      <div class="presets lp-presets">${presets.map((v,i)=>`<button class="preset" type="button" data-preset="${i}" aria-pressed="false">${t.lpPresets[i]}</button>`).join("")}</div></section>
      <section class="card diagram-card"><div class="diagram-head"><div><h2>${t.lpShapeTitle}</h2><p>${t.lpShapeNote}</p></div></div>
      <div class="space-options"><label class="toggle"><input id="lp-reference" type="checkbox" ${state.reference!==false?"checked":""}> ${t.lpShowReference}</label><label class="toggle"><input id="lp-chord" type="checkbox" ${state.chord!==false?"checked":""}> ${t.lpShowChord}</label></div>
      <div class="lp-layout"><div class="lp-plot-wrap"><svg id="lp-plot" viewBox="0 0 340 340" role="img"></svg><div class="legend lp-legend"><span><i class="lp-boundary-key" id="lp-color-key"></i>${t.lpBoundary}</span><span id="lp-reference-key"><i class="lp-reference-key"></i>${t.lpReference}</span><span id="lp-chord-key"><i class="eigen-space-key" style="--key-color:${gold}"></i>${t.lpChord}</span></div></div>
      <div class="lp-details"><div id="lp-formula" class="lp-formula math"></div><p id="lp-shape-explanation" class="insight"></p><div class="lp-triangle"><h3>${t.lpTriangle}</h3><p>${t.lpTriangleIntro}</p><div class="math lp-triangle-formula">‖e₁ + e₂‖ₚ ≤ ‖e₁‖ₚ + ‖e₂‖ₚ</div><div class="lp-triangle-result math" id="lp-triangle-result"></div><p id="lp-triangle-explanation"></p><div class="lp-midpoint"><span>${t.lpMidpoint}</span><strong class="math" id="lp-midpoint"></strong><p id="lp-midpoint-explanation"></p></div></div></div></div>
      <p class="note">${t.lpZeroNote}</p></section>`;
    const $=id=>root.querySelector("#"+id),buttons=[...root.querySelectorAll("[data-preset]")];
    function render(){
      state.p=p;state.reference=$("lp-reference").checked;state.chord=$("lp-chord").checked;
      const valid=p>=1,sum=lpMeasure([1,1],p),mid=lpMeasure([.5,.5],p);
      $("lp-p").value=sliderIndex(p);$("lp-p").setAttribute("aria-valuetext","p = "+label(p));
      $("lp-p-value").textContent=label(p);
      $("lp-status").textContent=valid?t.lpValid:t.lpInvalid;$("lp-status").setAttribute("data-valid",String(valid));
      $("lp-formula").innerHTML=p===Infinity?"‖x‖∞ = max(|x₁|, |x₂|)<div>max(|x₁|, |x₂|) = 1</div>":`‖x‖ₚ = (|x₁|<sup>${label(p)}</sup> + |x₂|<sup>${label(p)}</sup>)<sup>1/p</sup><div>|x₁|<sup>${label(p)}</sup> + |x₂|<sup>${label(p)}</sup> = 1</div>`;
      $("lp-shape-explanation").textContent=p===Infinity?t.lpMaxShape:p<1?t.lpLow:p===1?t.lpManhattan:p===2?t.lpEuclidean:p<2?t.lpOneToTwo:t.lpBetween;
      $("lp-triangle-result").textContent=`${fmt(sum)} ${p===1?"=":valid?"<":">"} 2`;
      $("lp-triangle-result").setAttribute("data-valid",String(valid));$("lp-triangle-explanation").textContent=valid?t.lpTriangleHolds:t.lpTriangleFails;
      $("lp-midpoint").textContent="‖(½, ½)‖ₚ = "+fmt(mid);$("lp-midpoint-explanation").textContent=valid?t.lpMidInside:t.lpMidOutside;
      $("lp-color-key").style.background=valid?blue:pink;
      $("lp-reference-key").hidden=!state.reference;$("lp-chord-key").hidden=!state.chord;
      $("lp-midpoint-explanation").setAttribute("data-valid",String(valid));
      buttons.forEach((b,i)=>b.setAttribute("aria-pressed",String(p===presets[i])));
      plot($("lp-plot"),p,state.reference,state.chord,t);
    }
    $("lp-p").addEventListener("input",()=>{p=sliderP(Number($("lp-p").value));render();});
    $("lp-reference").addEventListener("change",render);$("lp-chord").addEventListener("change",render);
    buttons.forEach((b,i)=>b.addEventListener("click",()=>{p=presets[i];render();}));
    render();
  }
  window.Demos=window.Demos||{};window.Demos.lpUnitCircle=mount;
})();

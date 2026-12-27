/* Chapter 7: spectral norm as the maximal length of the image of a unit vector. */
(function(){
  "use strict";
  const {apply,norm,spectralNorm2,clean}=window.LA;
  const presets=[[[2,1],[0,1]],[[3,0],[0,1]],[[1,1],[0,1]],[[0,-1],[1,0]],[[-1,0],[0,1]],[[.6,0],[0,.3]],[[1,0],[0,0]],[[0,0],[0,0]]];
  const pink="#c21a78",blue="#468ac6",gold="#ba7900",navy="#245c93";
  const fmt=x=>Number(x.toPrecision(5)).toString().replace(/-/g,"−");
  const vec=v=>"("+v.map(fmt).join(", ")+")";
  const angleOf=v=>((Math.atan2(v[1],v[0])*180/Math.PI)%360+360)%360;
  const unit=angle=>[Math.cos(angle*Math.PI/180),Math.sin(angle*Math.PI/180)].map(clean);
  const line=(a,b,c,w=1,extra="")=>`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${c}" stroke-width="${w}" ${extra}/>`;
  function arrow(start,end,color,width,outline=false){
    const dx=end[0]-start[0],dy=end[1]-start[1],l=Math.hypot(dx,dy);
    if(l<1e-6)return `<circle cx="${start[0]}" cy="${start[1]}" r="5" fill="${color}" stroke="white" stroke-width="1"/>`;
    const ux=dx/l,uy=dy/l,h=Math.min(10,l*.65),w=h*.5,b=[end[0]-h*ux,end[1]-h*uy];
    return line(start,end,color,width,outline?'stroke-dasharray="5 3" stroke-linecap="round"':'stroke-linecap="round"')+
      `<path d="M${[b[0]-w*uy,b[1]+w*ux].join(" ")} L${end.join(" ")} L${[b[0]+w*uy,b[1]-w*ux].join(" ")}${outline?"":" Z"}" fill="${outline?"none":color}" stroke="${color}" stroke-width="${outline?1.8:.6}" stroke-linejoin="round"/>`;
  }
  function plot(svg,A,info,angle,explore,t){
    const center=170,half=138,extent=Math.max(1,info.value)*1.17,k=half/extent,p=v=>[center+k*v[0],center-k*v[1]],origin=p([0,0]);
    const text=(x,y,s)=>`<text x="${x}" y="${y}" font-size="11" text-anchor="middle" fill="#748696" font-family="Arial,sans-serif">${s}</text>`;
    let g='<rect x="32" y="32" width="276" height="276" fill="#fbfcfe" stroke="#dce4eb"/>';
    const target=extent/3,base=10**Math.floor(Math.log10(target)),step=([1,2,5,10].find(n=>n*base>=target)||10)*base;
    for(let i=-Math.floor(extent/step);i<=Math.floor(extent/step);i++){
      if(!i)continue;const n=i*step,[x,y]=p([n,n]);g+=line([x,32],[x,308],"#e1e8ef")+line([32,y],[308,y],"#e1e8ef");g+=text(x,324,fmt(n))+text(19,y+4,fmt(n));
    }
    g+=line([32,170],[308,170],"#9baebe",1.3)+line([170,32],[170,308],"#9baebe",1.3);
    g+=text(321,174,"x₁")+text(182,23,"x₂")+text(159,184,"0");
    // Exact image of the circle, sampled densely; rank-deficient cases reduce to a segment or point.
    const points=Array.from({length:181},(_,i)=>{const a=i*2*Math.PI/180;return p(apply(A,[Math.cos(a),Math.sin(a)]));});
    const path=points.map((v,i)=>(i?"L":"M")+v.map(n=>n.toFixed(3)).join(" ")).join(" ")+"Z";
    g+=`<path data-spectral="ellipse" d="${path}" fill="#73b5ef" fill-opacity=".27" stroke="${blue}" stroke-width="2.1" stroke-linejoin="round"/>`;
    if(info.value===0)g+=`<circle data-spectral="zero" cx="170" cy="170" r="6" fill="${blue}"/>`;
    g+=`<circle data-spectral="unit" cx="170" cy="170" r="${k}" fill="none" stroke="${pink}" stroke-width="1.6" stroke-dasharray="5 4"/>`;
    // Gold line marks the longest diameter, and the gold arrow its positive semiaxis.
    if(info.value>0)g+=`<g data-spectral="max-axis">${line(p(info.image.map(x=>-x)),p(info.image),gold,2,'stroke-dasharray="6 4"')}</g>`;
    g+=`<g data-spectral="max-input">${arrow(origin,p(info.maximizer),pink,2.2,true)}</g>`;
    g+=`<g data-spectral="max-image">${arrow(origin,p(info.image),gold,3.7)}</g>`;
    const x=unit(angle),image=apply(A,x),length=norm(image);
    if(explore){
      g+=`<g data-spectral="probe-image">${arrow(origin,p(image),navy,2.4)}</g><g data-spectral="probe-input">${arrow(origin,p(x),pink,1.8)}</g>`;
      const tip=p(x);g+=`<circle cx="${tip[0]}" cy="${tip[1]}" r="7" fill="${pink}" stroke="white" stroke-width="2"/>`;
    }
    g+='<circle cx="170" cy="170" r="2" fill="#263f54"/>';
    svg.innerHTML=g;svg.setAttribute("aria-label",`${t.spectralGeometry}. ${t.spectralDefinition}: ${fmt(info.value)}. ${t.spectralMaxInput}: ${vec(info.maximizer)}. ${t.spectralMaxImage}: ${vec(info.image)}`);
    return {x,image,length};
  }
  const matrixHTML=M=>'<span class="matrix-bracket"><span class="matrix-values">'+M.flat().map(x=>'<span>'+fmt(x)+'</span>').join('')+'</span></span>';
  function mount(root,t,state={}){
    t=t||window.I18N.get("de");
    let current=state.matrix||presets[0],angle=Number.isFinite(state.angle)?state.angle:30,info;
    root.innerHTML=`<h1>${t.spectralTitle}</h1><p class="intro">${t.spectralIntro}</p>
      <section class="card input-card" aria-label="${t.controls}"><div class="input-main"><div><h2>${t.input}</h2><div class="subtle">${t.edit}</div></div><span class="math">A =</span><div class="matrix-bracket"><div class="matrix-inputs">${["a11","a12","a21","a22"].map((id,i)=>`<input type="number" id="${id}" aria-label="${t.row} ${Math.floor(i/2)+1}, ${t.column} ${i%2+1}" min="-100" max="100" step="0.1" inputmode="decimal" value="${current.flat()[i]}">`).join("")}</div></div></div><div class="preset-area"><span class="preset-label">${t.preset}</span><div class="presets">${presets.map((m,i)=>`<button class="preset" type="button" data-preset="${i}" aria-pressed="false">${t.spectralPresets[i]}</button>`).join("")}</div></div><div id="input-error" class="error" role="status" hidden>${t.error}</div></section>
      <section class="card diagram-card spectral-card"><div class="diagram-head"><div><h2>${t.spectralGeometry}</h2><p>${t.spectralGeometryNote}</p></div><label class="toggle"><input id="spectral-explore" type="checkbox" ${state.explore?"checked":""}> ${t.spectralExplore}</label></div>
      <div class="spectral-layout"><div class="spectral-plot-wrap"><svg id="spectral-plot" viewBox="0 0 340 340" role="img"></svg><div class="legend spectral-legend"><span><i class="spectral-circle-key"></i>${t.spectralUnit}</span><span><i class="disk"></i>${t.spectralEllipse}</span><span><i class="eigen-original-key" style="--key-color:${pink}"></i>${t.spectralMaxInput}</span><span><i style="background:${gold}"></i>${t.spectralMaxImage} · ${t.spectralMaxAxis}</span><span id="spectral-probe-legend" hidden><i style="background:${navy}"></i>${t.spectralCurrent}</span><span id="spectral-probe-input-legend" hidden><i style="background:${pink}"></i>${t.spectralCurrentInput}</span></div></div>
      <div class="spectral-metrics"><div class="spectral-max"><div>${t.spectralDefinition}</div><span class="math">‖A‖₂ = <strong id="spectral-value"></strong></span><div class="spectral-formula math">max<sub>‖x‖₂ = 1</sub> ‖Ax‖₂</div></div><dl class="probe-readout"><div><dt>${t.spectralMaxInput}</dt><dd id="spectral-max-x" class="math"></dd></div><div><dt>${t.spectralMaxImage}</dt><dd id="spectral-max-ax" class="math"></dd></div></dl><p id="spectral-case" class="insight"></p><p id="spectral-stretch" class="note"></p>
      <div id="spectral-probe-controls" class="spectral-probe-controls" hidden><p class="note">${t.spectralExploreNote}</p><label for="spectral-angle">${t.vectorAngle} <strong id="spectral-angle-value"></strong></label><input id="spectral-angle" type="range" min="0" max="360" step="any" value="${angle}"><dl class="probe-readout"><div><dt>x</dt><dd id="spectral-x" class="math"></dd></div><div><dt>Ax</dt><dd id="spectral-ax" class="math"></dd></div><div><dt>${t.spectralCurrentLength}</dt><dd id="spectral-current" class="math"></dd></div></dl><div class="spectral-ratio"><span>${t.spectralShare}</span><strong id="spectral-ratio"></strong></div><div class="spectral-meter" role="presentation"><div id="spectral-bar"></div></div><button type="button" id="spectral-jump" class="preset">${t.spectralMaxButton}</button></div></div></div></section>
      <section class="card matrix-card"><div class="matrix-head"><h2>${t.spectralGram}</h2><span class="math">‖A‖₂ = √μₘₐₓ = σ₁</span></div><div class="spectral-gram"><div><span class="math">AᵀA = </span><span id="spectral-gram"></span></div><div><div class="subtle">${t.spectralEigen}</div><div class="math">μₘₐₓ = <strong id="spectral-mu"></strong></div></div><div><div class="subtle">${t.spectralSigma}</div><div class="math">σ₁ = <strong id="spectral-sigma"></strong></div></div></div><p class="note">${t.spectralRounded}</p></section>`;
    const $=id=>root.querySelector("#"+id),inputs=["a11","a12","a21","a22"].map($),buttons=[...root.querySelectorAll("[data-preset]")],svg=$("spectral-plot");
    function probe(){
      state.angle=angle;
      const {x,image,length}=plot(svg,current,info,angle,state.explore,t),ratio=info.value>0?Math.min(1,length/info.value):null;
      $("spectral-angle").value=angle;$("spectral-angle-value").textContent=Number(angle.toFixed(1))+"°";
      $("spectral-x").textContent=vec(x);$("spectral-ax").textContent=vec(image);$("spectral-current").textContent=fmt(length);
      $("spectral-ratio").textContent=ratio===null?"—":Number((ratio*100).toFixed(1))+" %";
      $("spectral-bar").style.width=(ratio===null?0:100*ratio)+"%";
    }
    function render(){
      state.matrix=current;state.explore=$("spectral-explore").checked;
      info=spectralNorm2(current);
      $("spectral-value").textContent=fmt(info.value);$("spectral-max-x").textContent=vec(info.maximizer);$("spectral-max-ax").textContent=vec(info.image);
      $("spectral-gram").innerHTML=matrixHTML(info.gram);$("spectral-mu").textContent=fmt(info.muMax);$("spectral-sigma").textContent=fmt(info.value);
      $("spectral-case").textContent=info.value===0?t.spectralZero:info.allDirections?t.spectralEqual:info.minimum===0?t.spectralSingular:t.spectralGeneral;
      $("spectral-stretch").textContent=Math.abs(info.value-1)<1e-12?t.spectralNoChange:info.value<1?t.spectralContraction:t.spectralStretch;
      $("spectral-probe-controls").hidden=!state.explore;$("spectral-probe-legend").hidden=!state.explore;$("spectral-probe-input-legend").hidden=!state.explore;svg.setAttribute("data-explore",String(state.explore));
      buttons.forEach((b,i)=>b.setAttribute("aria-pressed",String(current.flat().every((x,k)=>x===presets[i].flat()[k]))));
      probe();
    }
    function read(){
      const valid=inputs.map(el=>el.value.trim()!==""&&Number.isFinite(el.valueAsNumber)&&Math.abs(el.valueAsNumber)<=100);
      inputs.forEach((el,i)=>el.setAttribute("aria-invalid",String(!valid[i])));$("input-error").hidden=valid.every(Boolean);
      if(!valid.every(Boolean))return;const v=inputs.map(el=>el.valueAsNumber);current=[v.slice(0,2),v.slice(2,4)];render();
    }
    inputs.forEach(el=>el.addEventListener("input",read));buttons.forEach((b,i)=>b.addEventListener("click",()=>{inputs.forEach((el,k)=>el.value=presets[i].flat()[k]);read();}));
    $("spectral-explore").addEventListener("change",render);
    $("spectral-angle").addEventListener("input",()=>{angle=Number($("spectral-angle").value);probe();});
    $("spectral-jump").addEventListener("click",()=>{angle=angleOf(info.maximizer);probe();});
    let pointer=null;
    function drag(event){const point=svg.createSVGPoint();point.x=event.clientX;point.y=event.clientY;const ctm=svg.getScreenCTM();if(!ctm)return;const q=point.matrixTransform(ctm.inverse()),v=[q.x-170,170-q.y];if(norm(v)<2)return;angle=angleOf(v);probe();}
    svg.addEventListener("pointerdown",event=>{if(!state.explore||event.button!==0||pointer!==null)return;pointer=event.pointerId;svg.setPointerCapture(pointer);drag(event);event.preventDefault();});
    svg.addEventListener("pointermove",event=>{if(event.pointerId===pointer)drag(event);});
    const end=event=>{if(event.pointerId===pointer)pointer=null;};svg.addEventListener("pointerup",end);svg.addEventListener("pointercancel",end);svg.addEventListener("lostpointercapture",end);
    render();
  }
  window.Demos=window.Demos||{};window.Demos.spectralNorm=mount;
})();

/* Chapter 1: real eigendirections, vector fields and an interactive unit vector. */
(function(){
  "use strict";
  const {apply,norm,svd2,eigen2,eigenProbe}=window.LA;
  const presets=[[[1,1],[-2,4]],[[3,0],[0,1]],[[2,1],[1,2]],[[1,1],[0,1]],[[-1,0],[0,1]],[[0,-1],[1,0]],[[1,0],[0,0]],[[2,0],[0,2]],[[0,0],[0,0]]];
  const colors=["#ba7900","#245c93"],blue="#468ac6",inputColor="#c21a78";
  const fmt=x=>Number(x.toPrecision(5)).toString().replace(/-/g,"−");
  const vector=v=>"("+v.map(fmt).join(", ")+")";
  const degrees=r=>((r*180/Math.PI)%360+360)%360;
  const unit=angle=>[Math.cos(angle*Math.PI/180),Math.sin(angle*Math.PI/180)].map(window.LA.clean);
  const cross=(a,b)=>a[0]*b[1]-a[1]*b[0];
  const line=(a,b,stroke,width=1,extra="")=>`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${stroke}" stroke-width="${width}" ${extra}/>`;
  const text=(x,y,s)=>`<text x="${x}" y="${y}" text-anchor="middle" fill="#748696" font-size="11" font-family="Arial,sans-serif">${s}</text>`;
  function arrow(start,dx,dy,color,width=1.8,zeroRadius=2.2,outline=false){
    const len=Math.hypot(dx,dy),end=[start[0]+dx,start[1]+dy];
    if(len<1e-7)return `<circle cx="${start[0]}" cy="${start[1]}" r="${zeroRadius}" fill="${outline?"none":color}" stroke="${color}" stroke-width="${outline?1.3:0}"/>`;
    const ux=dx/len,uy=dy/len,h=Math.min(width===3?10:6,len*.6),w=h*.55,base=[end[0]-h*ux,end[1]-h*uy];
    return line(start,end,color,width,outline?'stroke-linecap="round" stroke-dasharray="2.6 2"':'stroke-linecap="round"')+`<path d="M${[base[0]-w*uy,base[1]+w*ux].join(" ")} L${end.join(" ")} L${[base[0]+w*uy,base[1]-w*ux].join(" ")}${outline?"":" Z"}" fill="${outline?"none":color}" stroke="${color}" stroke-width="${outline?1.4:0}" stroke-linejoin="round"/>`;
  }
  function grid(extent){
    const center=160,half=130,k=half/extent,p=v=>[center+k*v[0],center-k*v[1]];
    let grid='<rect x="30" y="30" width="260" height="260" fill="#fbfcfe" stroke="#dce4eb"/>';
    const target=extent/3,base=10**Math.floor(Math.log10(target)),step=([1,2,5,10].find(x=>x*base>=target)||10)*base;
    for(let j=-Math.floor(extent/step);j<=Math.floor(extent/step);j++){
      if(!j)continue;const n=j*step,[x,y]=p([n,n]);
      grid+=line([x,30],[x,290],"#e1e8ef")+line([30,y],[290,y],"#e1e8ef");
      grid+=text(x,305,fmt(n))+text(17,y+4,fmt(n));
    }
    grid+=line([30,160],[290,160],"#9baebe",1.3)+line([160,30],[160,290],"#9baebe",1.3);
    grid+=text(302,164,"x₁")+text(171,21,"x₂")+text(150,174,"0");
    return {p,k,grid};
  }
  function eigenspaceLayers(info,show,extent,p){
    if(!show||info.kind==="complex")return "";
    if(info.kind==="scalar")return `<rect data-eigenspace="plane" x="30" y="30" width="260" height="260" fill="${colors[0]}" fill-opacity=".08" stroke="${colors[0]}" stroke-dasharray="5 4" stroke-width="1.7"/>`;
    return info.values.map((e,i)=>{
      const v=e.basis[0],m=extent/Math.max(Math.abs(v[0]),Math.abs(v[1]));
      return line(p(v.map(x=>-m*x)),p(v.map(x=>m*x)),colors[i],1.8,'data-eigenspace="line" stroke-dasharray="6 4" opacity=".85"');
    }).join("");
  }
  function samples(info,show){
    const points=[];for(let x=-2;x<=2;x++)for(let y=-2;y<=2;y++)points.push([x,y]);
    if(show&&info.kind!=="complex"&&info.kind!=="scalar"){
      for(const e of info.values)for(const a of [-2.2,-1.1,1.1,2.2]){
        const v=e.basis[0].map(x=>x*a);
        if(!points.some(q=>norm([q[0]-v[0],q[1]-v[1]])<.29))points.push(v);
      }
    }
    return points;
  }
  // F(v)=Av is a vector field: both vectors are drawn with their tail at v.
  // The shared length scale allows meaningful comparisons of their magnitudes.
  function field(svg,A,info,show,normalized,mode,points,common,t){
    const extent=3,{p,grid:g}=grid(extent);
    let out=g+eigenspaceLayers(info,show,extent,p);
    for(const v of points){
      const start=p(v);
      const draw=(w,original,overlay)=>{
        const n=norm(w),display=normalized?(n?w.map(x=>19*(x/n)):[0,0]):w.map(x=>23*x/common);
        const color=original?inputColor:blue;
        return `<g data-field="${original?"original":"transformed"}">`+
          arrow(start,display[0],-display[1],color,original?(overlay?1.5:1.9):2.6,original&&overlay?3.2:2.4,original&&overlay)+"</g>";
      };
      if(mode!=="original")out+=draw(apply(A,v),false,mode==="overlay");
      if(mode!=="transformed")out+=draw(v,true,mode==="overlay");
    }
    svg.innerHTML=out;
    svg.setAttribute("aria-label",mode==="overlay"?t.overlayField:mode==="original"?t.originalField:t.transformedField);
  }
  function drawProbe(svg,A,angle,info,show,extent,t){
    const v=unit(angle),probe=eigenProbe(A,v),w=probe.image,{p,k,grid:g}=grid(extent),origin=p([0,0]),tip=p(v);
    let out=g+eigenspaceLayers(info,show,extent,p);
    out+=`<circle cx="160" cy="160" r="${k}" fill="none" stroke="#a4b6c6" stroke-dasharray="3 3"/>`;
    out+=arrow(origin,w[0]*k,-w[1]*k,blue,3,6);
    // A narrower original arrow remains visible when v and Av overlap.
    out+=arrow(origin,v[0]*k,-v[1]*k,inputColor,2.1,3);
    out+=`<circle cx="${tip[0]}" cy="${tip[1]}" r="8" fill="${inputColor}" stroke="white" stroke-width="2"/><circle cx="160" cy="160" r="2" fill="#263f54"/>`;
    svg.innerHTML=out;
    svg.setAttribute("aria-label",`${t.probeOriginal} ${vector(v)}; ${t.probeImage} ${vector(w)}`);
    return {v,probe};
  }
  function complexLabel(e){
    if(!e.im)return fmt(e.re);
    const im=fmt(Math.abs(e.im));return `${fmt(e.re)} ${e.im<0?"−":"+"} ${im}i`;
  }
  function polynomial(info){
    const signed=(x,suffix="")=>x===0?"":(x<0?" − ":" + ")+fmt(Math.abs(x))+suffix;
    return "pₐ(λ) = λ²"+signed(-info.trace,"λ")+signed(info.determinant);
  }
  function resultHTML(info,show,t){
    return info.values.map((e,i)=>{
      const complex=e.im!==0,basis=complex?t.complexBasis:show?"{ "+e.basis.map(vector).join(", ")+" }":t.eigenHidden;
      const button=show&&!complex&&e.basis.length===1?`<button class="preset eigen-jump" type="button" data-eigen="${i}">${t.jumpEigen} λ = ${complexLabel(e)}</button>`:"";
      return `<section class="eigen-result" style="--eigen-color:${show&&!complex?colors[i]:'#748696'}"><h3><span>${t.eigenvalue}</span> <span class="math">λ = ${complexLabel(e)}</span></h3><dl><div><dt>${t.algebraic}</dt><dd>${e.m}</dd></div><div><dt>${t.geometric}</dt><dd>${e.d} ${complex?t.overComplex:""}</dd></div></dl><div class="eigen-basis"><strong>${t.eigenbasis}</strong><div class="${show&&!complex?"math":""}">${basis}</div></div>${button}</section>`;
    }).join("");
  }
  function mount(root,t,state={}){
    t=t||window.I18N.get("de");
    let current=state.matrix||presets[0],angle=Number.isFinite(state.angle)?state.angle:25,info,extent=3;
    root.innerHTML=`<h1>${t.eigenTitle}</h1><p class="intro">${t.eigenIntro}</p>
    <section class="card input-card" aria-label="${t.controls}"><div class="input-main"><div><h2>${t.input}</h2><div class="subtle">${t.edit}</div></div><span class="math">A =</span><div class="matrix-bracket"><div class="matrix-inputs">${["a11","a12","a21","a22"].map((id,i)=>`<input type="number" id="${id}" aria-label="${t.row} ${Math.floor(i/2)+1}, ${t.column} ${i%2+1}" min="-100" max="100" step="0.1" inputmode="decimal" value="${current.flat()[i]}">`).join("")}</div></div></div>
    <div class="preset-area"><span class="preset-label">${t.preset}</span><div class="presets">${presets.map((m,i)=>`<button class="preset" type="button" data-preset="${i}" aria-pressed="false">${t.eigenPresets[i]}</button>`).join("")}</div></div><div id="input-error" class="error" role="status" hidden>${t.error}</div></section>
    <section class="card diagram-card"><div class="diagram-head"><div><h2>${t.fieldTitle}</h2><p>${t.fieldIntro}</p></div></div><div class="space-options"><label class="toggle"><input id="show-eigen" type="checkbox" ${state.show!==false?"checked":""}> ${t.showEigen}</label><label class="toggle"><input id="normalize-arrows" type="checkbox" ${state.normalized?"checked":""}> ${t.unitArrows}</label><label class="toggle"><input id="split-fields" type="checkbox" ${state.split?"checked":""}> ${t.splitFields}</label></div>
    <section class="stage space-stage eigen-overlay" id="overlay-wrap"><h3>${t.overlayField}</h3><svg id="overlay-field" viewBox="0 0 320 320" role="img"></svg></section><div class="space-grid eigen-fields" id="split-wrap" hidden><section class="stage space-stage"><h3>${t.originalField}</h3><svg id="original-field" viewBox="0 0 320 320" role="img"></svg></section><section class="stage space-stage"><h3>${t.transformedField}</h3><svg id="transformed-field" viewBox="0 0 320 320" role="img"></svg></section></div><div class="legend" id="field-legend"></div><p id="field-note" class="note"></p></section>
    <section class="card matrix-card eigen-probe-card"><div class="matrix-head"><h2>${t.probeTitle}</h2><span class="math">Av = λv</span></div><p class="intro">${t.probeIntro}</p><div class="eigen-probe-layout"><div class="probe-plot-wrap"><svg id="eigen-probe" viewBox="0 0 320 320" role="img"></svg><div class="legend"><span><i style="background:${inputColor}"></i>${t.probeOriginal}</span><span><i style="background:${blue}"></i>${t.probeImage}</span></div></div><div class="probe-controls"><label for="vector-angle">${t.vectorAngle} <strong id="angle-value"></strong></label><input id="vector-angle" type="range" min="0" max="360" step="any" value="${angle}"><dl class="probe-readout"><div><dt>v</dt><dd id="probe-v" class="math"></dd></div><div><dt>Av</dt><dd id="probe-av" class="math"></dd></div><div><dt>${t.imageAngle}</dt><dd id="probe-angle"></dd></div></dl><div id="probe-status" class="probe-status" role="status"></div></div></div></section>
    <section class="card matrix-card"><div class="matrix-head"><h2>${t.eigenSpectrum}</h2><span class="math">Eλ = ker(A − λI)</span></div><div class="subtle">${t.eigenPolynomial}</div><p id="eigen-polynomial" class="math eigen-polynomial"></p><div class="eigen-results" id="eigen-results"></div><p id="eigen-case" class="insight"></p><p class="note">${t.eigenTolerance}</p></section>`;
    const $=id=>root.querySelector("#"+id),inputs=["a11","a12","a21","a22"].map($),buttons=[...root.querySelectorAll("[data-preset]")],probeSvg=$("eigen-probe");
    function updateProbe(){
      state.angle=angle;
      const {v,probe}=drawProbe(probeSvg,current,angle,info,state.show,extent,t);
      $("vector-angle").value=angle;$("angle-value").textContent=Number(angle.toFixed(1))+"°";
      $("probe-v").textContent=vector(v);$("probe-av").textContent=vector(probe.image);
      $("probe-angle").textContent=probe.angle===null?t.noAngle:Number(probe.angle.toFixed(2))+"°";
      const status=$("probe-status");status.setAttribute("data-eigen",String(probe.isEigen));
      if(probe.isEigen){
        const meaning=probe.zero?t.eigenZero:probe.lambda<0?t.eigenOpposite:t.eigenPositive;
        status.innerHTML=`<strong>${t.eigenFound}</strong><div class="math">Av ≈ ${fmt(probe.lambda)} v</div><p>${meaning}</p><small>${t.eigenApprox}</small>`;
      }else status.innerHTML=`<strong>${t.eigenNotFound}</strong>`;
    }
    function render(){
      state.matrix=current;state.show=$("show-eigen").checked;state.normalized=$("normalize-arrows").checked;state.split=$("split-fields").checked;
      info=eigen2(current);extent=Math.max(1,svd2(current).singularValues[0])*1.15;
      const points=samples(info,state.show),common=Math.max(1,...points.map(norm),...points.map(v=>norm(apply(current,v))));
      $("overlay-wrap").hidden=state.split;$("split-wrap").hidden=!state.split;
      field($("overlay-field"),current,info,state.show,state.normalized,"overlay",points,common,t);
      field($("original-field"),current,info,state.show,state.normalized,"original",points,common,t);
      field($("transformed-field"),current,info,state.show,state.normalized,"transformed",points,common,t);
      const keys=state.show&&info.kind!=="complex"?info.values.map((e,i)=>`<span><i class="eigen-space-key" style="--key-color:${colors[i]}"></i>λ = ${complexLabel(e)}</span>`).join(""):"";
      $("field-legend").innerHTML=`<span><i class="eigen-original-key" style="--key-color:${inputColor}"></i>${t.probeOriginal}</span><span><i style="background:${blue}"></i>${t.probeImage}</span><span><i class="eigen-dot" style="background:${blue}"></i>${t.eigenZeroLegend}</span>`+keys+(state.show&&info.kind!=="complex"?`<span>${info.kind==="scalar"?t.eigenPlaneLegend:t.eigenLineLegend}</span>`:"");
      $("field-note").textContent=state.normalized?t.fieldUnit:t.fieldLength;
      $("eigen-polynomial").textContent=polynomial(info);$("eigen-results").innerHTML=resultHTML(info,state.show,t);
      $("eigen-case").textContent=t[{complex:"eigenComplex",scalar:"eigenScalar",repeated:"eigenRepeated",distinct:"eigenDistinct"}[info.kind]];
      buttons.forEach((b,i)=>b.setAttribute("aria-pressed",String(current.flat().every((x,k)=>x===presets[i].flat()[k]))));
      updateProbe();
    }
    function read(){
      const valid=inputs.map(el=>el.value.trim()!==""&&Number.isFinite(el.valueAsNumber)&&Math.abs(el.valueAsNumber)<=100);
      inputs.forEach((el,i)=>el.setAttribute("aria-invalid",String(!valid[i])));$("input-error").hidden=valid.every(Boolean);
      if(!valid.every(Boolean))return;const v=inputs.map(el=>el.valueAsNumber);current=[v.slice(0,2),v.slice(2,4)];render();
    }
    inputs.forEach(el=>el.addEventListener("input",read));buttons.forEach((button,i)=>button.addEventListener("click",()=>{inputs.forEach((el,k)=>el.value=presets[i].flat()[k]);read();}));
    $("show-eigen").addEventListener("change",render);$("normalize-arrows").addEventListener("change",render);$("split-fields").addEventListener("change",render);
    $("vector-angle").addEventListener("input",()=>{angle=Number($("vector-angle").value);updateProbe();});
    $("eigen-results").addEventListener("click",event=>{
      const b=event.target.closest("[data-eigen]");if(!b)return;
      const v=info.values[Number(b.dataset.eigen)].basis[0];angle=degrees(Math.atan2(v[1],v[0]));updateProbe();
    });
    let pointer=null;
    function pointerAngle(event){
      const p=probeSvg.createSVGPoint();p.x=event.clientX;p.y=event.clientY;const ctm=probeSvg.getScreenCTM();if(!ctm)return;
      const q=p.matrixTransform(ctm.inverse()),dx=q.x-160,dy=160-q.y;
      if(Math.hypot(dx,dy)<2)return;angle=degrees(Math.atan2(dy,dx));updateProbe();
    }
    probeSvg.addEventListener("pointerdown",event=>{if(event.button!==0||pointer!==null)return;pointer=event.pointerId;probeSvg.setPointerCapture(pointer);pointerAngle(event);event.preventDefault();});
    probeSvg.addEventListener("pointermove",event=>{if(event.pointerId===pointer)pointerAngle(event);});
    const end=event=>{if(event.pointerId===pointer)pointer=null;};
    probeSvg.addEventListener("pointerup",end);probeSvg.addEventListener("pointercancel",end);probeSvg.addEventListener("lostpointercapture",end);
    render();
  }
  window.Demos=window.Demos||{};window.Demos.eigenvectors=mount;
})();

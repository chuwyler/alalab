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
  // Native MathML renders the same over-arrow as KaTeX's \vec{v}, without a network dependency.
  const vecV='<math class="vector-symbol"><mover accent="true"><mi>v</mi><mo>→</mo></mover></math>';
  const notation=s=>s.replace(/(^|[^A-Za-z])((?:A|λ)?v)(?=$|[^A-Za-z])/g,(_,before,expr)=>before+expr.slice(0,-1)+vecV);
  const line=(a,b,stroke,width=1,extra="")=>`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${stroke}" stroke-width="${width}" ${extra}/>`;
  const text=(x,y,s)=>`<text x="${x}" y="${y}" text-anchor="middle" fill="#748696" font-size="11" font-family="Arial,sans-serif">${s}</text>`;
  function arrow(start,dx,dy,color,width=.85,dashed=false){
    const len=Math.hypot(dx,dy),end=[start[0]+dx,start[1]+dy];
    // A zero vector has no arrowhead or endpoint marker.
    if(len<1e-12)return "";
    const ux=dx/len,uy=dy/len,h=Math.min(width*6.4,len*.48),w=h*.55,base=[end[0]-h*ux,end[1]-h*uy];
    return line(start,end,color,width,dashed?'stroke-dasharray="3.5 2.3"':'')+
      `<path d="M${[base[0]-w*uy,base[1]+w*ux].join(" ")} L${end.join(" ")} L${[base[0]+w*uy,base[1]-w*ux].join(" ")}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linejoin="round"/>`;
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
  function eigenAt(info,v){
    const n=norm(v);
    if(!n||info.kind==="complex")return null;
    if(info.kind==="scalar")return {e:info.values[0],i:0};
    let best=null,error=Infinity;
    info.values.forEach((e,i)=>{
      const r=Math.abs(cross(v,e.basis[0]))/n;
      if(r<=1e-8&&r<error){best={e,i};error=r;}
    });
    return best;
  }
  function samples(info,show){
    const points=[];for(let x=-2;x<=2;x++)for(let y=-2;y<=2;y++)points.push([x,y]);
    if(show&&info.kind!=="complex"&&info.kind!=="scalar"){
      // Ensure genuinely on-line samples even when a nearby grid point is not an eigenvector.
      for(const [i,e] of info.values.entries())for(const a of [-2.2,-1.1,1.1,2.2]){
        const v=e.basis[0].map(x=>x*a);
        const near=points.findIndex(q=>norm([q[0]-v[0],q[1]-v[1]])<.29);
        if(near<0)points.push(v);
        else if(eigenAt(info,points[near])?.i!==i){
          if(eigenAt(info,points[near]))points.push(v);
          else points[near]=v;
        }
      }
    }
    return points;
  }
  // Place labels next to the common arrow tail, perpendicular to the eigendirection.
  // A compact white halo keeps text readable over grid and eigenspace guides.
  function factorLabels(pairs){
    const boxes=[],out=[];
    for(const {start,v,match} of pairs){
      if(!match)continue;
      const label="× "+fmt(match.e.re),n=norm(v),ux=v[0]/n,uy=-v[1]/n;
      const w=label.length*4.9+4,h=11;
      const options=[[ -uy,ux],[uy,-ux],[-ux,-uy],[ux,uy]];
      const candidates=[];
      for(const distance of [10,16,22,28])for(const [dx,dy] of options){
        const x=Math.max(7+w/2,Math.min(313-w/2,start[0]+dx*(distance+Math.abs(dx)*w/2)));
        const y=Math.max(12,Math.min(288,start[1]+dy*distance));
        const box={x,y,left:x-w/2,right:x+w/2,top:y-h/2,bottom:y+h/2};
        const overlap=boxes.reduce((sum,b)=>sum+Math.max(0,Math.min(b.right,box.right)-Math.max(b.left,box.left))*Math.max(0,Math.min(b.bottom,box.bottom)-Math.max(b.top,box.top)),0);
        const arrowPenalty=pairs.reduce((sum,pair)=>{
          const tail=pair.start;
          for(const delta of pair.deltas){
            const end=[tail[0]+delta[0],tail[1]+delta[1]];
            // Sample the arrow segment to avoid placing labels directly on it.
            for(const t of [0,.25,.5,.75,1]){
              const a=tail[0]+t*(end[0]-tail[0]),b=tail[1]+t*(end[1]-tail[1]);
              if(a>=box.left&&a<=box.right&&b>=box.top&&b<=box.bottom)sum+=3;
            }
          }
          return sum;
        },0);
        candidates.push({box,score:overlap*10+arrowPenalty+distance*.12});
      }
      candidates.sort((a,b)=>a.score-b.score);
      const {box}=candidates[0];boxes.push(box);
      out.push(`<text data-eigen-factor="${match.e.re}" x="${box.x}" y="${box.y}" text-anchor="middle" dominant-baseline="central" font-size="8.5" font-weight="600" font-family="Arial,sans-serif" fill="${match.i===0?"#855400":"#245c93"}" stroke="#fbfcfe" stroke-width="2" paint-order="stroke" stroke-linejoin="round">${label}</text>`);
    }
    return out.join("");
  }
  // A shared scale preserves the ratio of lengths; normalization compares directions only.
  function field(svg,A,info,show,normalized,points,t){
    const extent=3,{p,grid:g}=grid(extent);
    const images=points.map(v=>apply(A,v));
    const sharedScale=32/Math.max(1,...points.map(norm),...images.map(norm));
    let out=g+eigenspaceLayers(info,show,extent,p);
    const pairs=[];
    for(let i=0;i<points.length;i++){
      const v=points[i],start=p(v),deltas=[];
      const draw=(w,original)=>{
        const n=norm(w),scale=normalized?(n?22/n:0):sharedScale;
        const display=w.map(x=>scale*x),color=original?inputColor:blue;
        deltas.push([display[0],-display[1]]);
        return `<g data-field="${original?"original":"transformed"}">`+
          arrow(start,display[0],-display[1],color,.85,original)+"</g>";
      };
      out+=draw(images[i],false);
      out+=draw(v,true);
      pairs.push({start,v,deltas,match:show?eigenAt(info,v):null});
    }
    svg.innerHTML=out+factorLabels(pairs);
    svg.setAttribute("aria-label",t.overlayField);
  }
  function drawProbe(svg,A,angle,info,show,extent,t){
    const v=unit(angle),probe=eigenProbe(A,v),w=probe.image,{p,k,grid:g}=grid(extent),origin=p([0,0]),tip=p(v);
    let out=g+eigenspaceLayers(info,show,extent,p);
    out+=`<circle cx="160" cy="160" r="${k}" fill="none" stroke="#a4b6c6" stroke-dasharray="3 3"/>`;
    out+=arrow(origin,w[0]*k,-w[1]*k,blue,1.2);
    // The dashed magenta shaft leaves the blue arrow visible when they overlap.
    out+=arrow(origin,v[0]*k,-v[1]*k,inputColor,1.2,true);
    out+=`<circle cx="${tip[0]}" cy="${tip[1]}" r="6" fill="none" stroke="${inputColor}" stroke-width="2"/><circle cx="160" cy="160" r="2" fill="#263f54"/>`;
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
    root.innerHTML=`<h1>${t.eigenTitle}</h1><p class="intro">${notation(t.eigenIntro)}</p>
    <section class="card input-card" aria-label="${t.controls}"><div class="input-main"><div><h2>${t.input}</h2><div class="subtle">${t.edit}</div></div><span class="math">A =</span><div class="matrix-bracket"><div class="matrix-inputs">${["a11","a12","a21","a22"].map((id,i)=>`<input type="number" id="${id}" aria-label="${t.row} ${Math.floor(i/2)+1}, ${t.column} ${i%2+1}" min="-100" max="100" step="0.1" inputmode="decimal" value="${current.flat()[i]}">`).join("")}</div></div></div>
    <div class="preset-area"><span class="preset-label">${t.preset}</span><div class="presets">${presets.map((m,i)=>`<button class="preset" type="button" data-preset="${i}" aria-pressed="false">${t.eigenPresets[i]}</button>`).join("")}</div></div><div id="input-error" class="error" role="status" hidden>${t.error}</div></section>
    <section class="card diagram-card"><div class="diagram-head"><div><h2>${t.fieldTitle}</h2><p>${notation(t.fieldIntro)}</p></div></div><div class="space-options"><label class="toggle"><input id="show-eigen" type="checkbox" ${state.show!==false?"checked":""}> ${t.showEigen}</label><label class="toggle"><input id="normalize-arrows" type="checkbox" ${state.normalized===true?"checked":""}> ${t.unitArrows}</label></div>
    <p class="eigen-field-explanation"><span id="field-scale-note"></span> ${notation(t.fieldEigenNote)}</p>
    <section class="stage space-stage eigen-overlay" id="overlay-wrap"><h3>${notation(t.overlayField)}</h3><svg id="overlay-field" viewBox="0 0 320 320" role="img"></svg></section><div class="legend" id="field-legend"></div></section>
    <section class="card matrix-card eigen-probe-card"><div class="matrix-head"><h2>${t.probeTitle}</h2><span class="math">${notation("Av = λv")}</span></div><p class="intro">${notation(t.probeIntro)}</p><div class="eigen-probe-layout"><div class="probe-plot-wrap"><svg id="eigen-probe" viewBox="0 0 320 320" role="img"></svg><div class="legend"><span><i class="eigen-original-key" style="--key-color:${inputColor}"></i>${notation(t.probeOriginal)}</span><span><i style="background:${blue}"></i>${notation(t.probeImage)}</span></div></div><div class="probe-controls"><label for="vector-angle">${notation(t.vectorAngle)} <strong id="angle-value"></strong></label><input id="vector-angle" type="range" min="0" max="360" step="any" value="${angle}"><dl class="probe-readout"><div><dt>${vecV}</dt><dd id="probe-v" class="math"></dd></div><div><dt>A${vecV}</dt><dd id="probe-av" class="math"></dd></div><div><dt>${notation(t.imageAngle)}</dt><dd id="probe-angle"></dd></div><div><dt>${notation(t.lengthComparison)}</dt><dd class="math"><span id="probe-length-v" style="color:${inputColor}"></span> → <span id="probe-length-av" style="color:${blue}"></span></dd></div></dl><div id="probe-status" class="probe-status" role="status"></div></div></div></section>
    <section class="card matrix-card"><div class="matrix-head"><h2>${t.eigenSpectrum}</h2><span class="math">Eλ = ker(A − λI)</span></div><div class="subtle">${t.eigenPolynomial}</div><p id="eigen-polynomial" class="math eigen-polynomial"></p><div class="eigen-results" id="eigen-results"></div><p id="eigen-case" class="insight"></p><p class="note">${t.eigenTolerance}</p></section>`;
    const $=id=>root.querySelector("#"+id),inputs=["a11","a12","a21","a22"].map($),buttons=[...root.querySelectorAll("[data-preset]")],probeSvg=$("eigen-probe");
    function updateProbe(){
      state.angle=angle;
      const {v,probe}=drawProbe(probeSvg,current,angle,info,state.show,extent,t);
      $("vector-angle").value=angle;$("angle-value").textContent=Number(angle.toFixed(1))+"°";
      $("probe-v").textContent=vector(v);$("probe-av").textContent=vector(probe.image);
      $("probe-length-v").textContent=fmt(norm(v));$("probe-length-av").textContent=fmt(norm(probe.image));
      $("probe-angle").textContent=probe.angle===null?t.noAngle:Number(probe.angle.toFixed(2))+"°";
      const status=$("probe-status");status.setAttribute("data-eigen",String(probe.isEigen));
      if(probe.isEigen){
        const meaning=probe.zero?t.eigenZero:probe.lambda<0?t.eigenOpposite:t.eigenPositive;
        status.innerHTML=`<strong>${t.eigenFound}</strong><div class="math">${notation("Av ≈ "+fmt(probe.lambda)+" v")}</div><p>${meaning}</p><small>${notation(t.eigenApprox)}</small>`;
      }else status.innerHTML=`<strong>${notation(t.eigenNotFound)}</strong>`;
    }
    function render(){
      state.matrix=current;state.show=$("show-eigen").checked;state.normalized=$("normalize-arrows").checked;
      info=eigen2(current);extent=Math.max(1,svd2(current).singularValues[0])*1.15;
      field($("overlay-field"),current,info,state.show,state.normalized,samples(info,state.show),t);
      $("field-scale-note").textContent=state.normalized?t.fieldUnit:t.fieldLength;
      const keys=state.show&&info.kind!=="complex"?info.values.map((e,i)=>`<span><i class="eigen-space-key" style="--key-color:${colors[i]}"></i>λ = ${complexLabel(e)}</span>`).join(""):"";
      $("field-legend").innerHTML=`<span><i class="eigen-original-key" style="--key-color:${inputColor}"></i>${notation(t.probeOriginal)}</span><span><i style="background:${blue}"></i>${notation(t.probeImage)}</span>`+keys+(state.show&&info.kind!=="complex"?`<span>${info.kind==="scalar"?t.eigenPlaneLegend:t.eigenLineLegend}</span>`:"");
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
    $("show-eigen").addEventListener("change",render);$("normalize-arrows").addEventListener("change",render);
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

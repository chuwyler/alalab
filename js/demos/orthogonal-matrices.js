/* Chapter 2: orthogonality, the two branches of O(2), and geometric invariants. */
(function(){
  "use strict";
  const {apply,orthogonalMatrix2,orthogonality2,vectorPairMetrics,svd2,norm}=window.LA;
  const pink="#c21a78",blue="#468ac6",gold="#ba7900",initialAngles=[15,78];
  const initialMatrix=[[.8,-.6],[.6,.8]],shear=[[1,1],[0,1]],tau=2*Math.PI,tolerance=1e-10;
  const fmt=x=>x===null?"—":Number((Math.abs(x)<1e-12?0:x).toPrecision(5)).toString().replace(/-/g,"−");
  const angleOf=v=>norm(v)>0?((Math.atan2(v[1],v[0])*180/Math.PI+360)%360):0;
  const unit=angle=>[Math.cos(angle*Math.PI/180),Math.sin(angle*Math.PI/180)].map(window.LA.clean);
  const vec=v=>"("+v.map(fmt).join(", ")+")";
  const mathV=i=>`<math class="vector-symbol"><msub><mover accent="true"><mi>v</mi><mo>→</mo></mover><mn>${i+1}</mn></msub></math>`;
  const vectorLabel=(i,image=false)=>(image?"A":"")+mathV(i);
  const point=(v,k)=>[180+k*v[0],180-k*v[1]];
  const line=(a,b,color,width=1,extra="")=>`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${color}" stroke-width="${width}" ${extra}/>`;
  const label=(x,y,s,color="#687781",extra="")=>`<text x="${x}" y="${y}" text-anchor="middle" font-size="10" fill="${color}" font-family="Arial,sans-serif" ${extra}>${s}</text>`;
  const polygon=(pts,color,opacity,extra="")=>`<polygon points="${pts.map(p=>p.join(",")).join(" ")}" fill="${color}" fill-opacity="${opacity}" stroke="${color}" stroke-width="1.5" ${extra}/>`;
  function arrow(a,b,color){
    const dx=b[0]-a[0],dy=b[1]-a[1],n=Math.hypot(dx,dy);
    if(n<1e-10)return "";
    const ux=dx/n,uy=dy/n,h=Math.min(8,n*.46),w=h*.48,c=[b[0]-h*ux,b[1]-h*uy];
    return line(a,b,color,2.4)+`<path d="M${c[0]-w*uy} ${c[1]+w*ux} L${b.join(" ")} L${c[0]+w*uy} ${c[1]-w*ux}" fill="none" stroke="${color}" stroke-width="2.4" stroke-linejoin="round"/>`;
  }
  function coordinateGrid(extent,k){
    let out='<rect x="25" y="25" width="310" height="310" fill="#fbfcfe" stroke="#dce4eb"/>';
    const target=extent/3,base=10**Math.floor(Math.log10(target)),step=[1,2,5,10].find(n=>n*base>=target)*base;
    for(let j=-Math.floor(extent/step);j<=Math.floor(extent/step);j++){
      if(!j)continue;
      const n=j*step,[x,y]=point([n,n],k);
      out+=line([x,25],[x,335],"#e3e9ef")+line([25,y],[335,y],"#e3e9ef");
      out+=label(x,349,fmt(n))+label(13,y+3,fmt(n));
    }
    out+=line([25,180],[335,180],"#9baebe",1.2)+line([180,25],[180,335],"#9baebe",1.2);
    return out+label(346,184,"x₁")+label(190,17,"x₂")+label(171,193,"0");
  }
  function angleArc(a,b,k,color){
    if(!norm(a)||!norm(b))return "";
    const start=Math.atan2(a[1],a[0]),end=Math.atan2(b[1],b[0]),delta=((end-start+3*Math.PI)%tau)-Math.PI;
    const r=Math.min(norm(a),norm(b))*.28;
    if(r*k<3||Math.abs(delta)<1e-7)return "";
    const pts=Array.from({length:33},(_,i)=>point([r*Math.cos(start+delta*i/32),r*Math.sin(start+delta*i/32)],k));
    return `<polyline points="${pts.map(p=>p.join(",")).join(" ")}" fill="none" stroke="${color}" stroke-width="1.5" opacity=".85"/>`;
  }
  function plot(svg,A,vectors,extent,image,t,info){
    const k=155/extent,p=v=>point(v,k),transform=image?v=>apply(A,v):v=>v;
    const [u,v]=vectors.map(transform),color=image?blue:pink,origin=p([0,0]);
    let out=coordinateGrid(extent,k);
    // The image of a small Cartesian grid makes even det=1 shears visible.
    for(let j=-2;j<=2;j++){
      const n=j/2;
      out+=line(p(transform([n,-1])),p(transform([n,1])),color,j===0?1.5:.8,'opacity=".30"');
      out+=line(p(transform([-1,n])),p(transform([1,n])),color,j===0?1.5:.8,'opacity=".30"');
    }
    if(image&&info.kind==="reflection"){
      const alpha=info.theta/2,dir=[Math.cos(alpha),Math.sin(alpha)],m=extent/Math.max(Math.abs(dir[0]),Math.abs(dir[1]));
      out+=line(p(dir.map(x=>-m*x)),p(dir.map(x=>m*x)),gold,5,'opacity=".20" data-reflection-axis="true"');
    }
    const circle=Array.from({length:180},(_,i)=>p(transform([Math.cos(i*tau/180),Math.sin(i*tau/180)])));
    out+=polygon(circle,color,.07,'data-unit-image="true"');
    out+=polygon([origin,p(u),p([u[0]+v[0],u[1]+v[1]]),p(v)],blue,.055,'stroke-dasharray="3 3" data-parallelogram="true"');
    out+=line(p(u),p(v),"#607480",1.4,'stroke-dasharray="4 4" data-distance="true"');
    out+=angleArc(u,v,k,"#607480");
    [u,v].forEach((w,i)=>{
      const tip=p(w),c=i===0?pink:gold;
      out+=arrow(origin,tip,c);
      if(!image)out+=`<circle data-vector="${i}" cx="${tip[0]}" cy="${tip[1]}" r="6" stroke="${c}" stroke-width="2" fill="white" cursor="grab"/>`;
      const dx=tip[0]-180,dy=tip[1]-180,n=Math.hypot(dx,dy),sx=n>0?dx/n:1,sy=n>0?dy/n:0;
      const lx=Math.max(32,Math.min(328,tip[0]+9*sx+(i===0?-5:5))),ly=Math.max(35,Math.min(328,tip[1]+9*sy+(i===0?-8:9)));
      out+=label(lx,ly,(image?"A":"")+"v"+(i===0?"₁":"₂"),c,'font-weight="700" paint-order="stroke" stroke="#fbfcfe" stroke-width="2"');
    });
    svg.innerHTML=out;
    svg.setAttribute("aria-label",(image?t.orthoImage:t.orthoOriginal)+": "+vec(u)+"; "+vec(v));
  }
  const matrixHTML=M=>`<span class="matrix-bracket"><span class="matrix-values">${M.flat().map(x=>`<span>${typeof x==="number"?fmt(x):x}</span>`).join("")}</span></span>`;
  const approxEqual=(a,b)=>a!==null&&b!==null&&Math.abs(a-b)<=1e-8*Math.max(1,Math.abs(a),Math.abs(b));
  function mount(root,t,state={}){
    t=t||window.I18N.get("de");
    let A=state.matrix||initialMatrix.map(row=>row.slice()),angles=(state.angles||state.vectors?.map(angleOf)||initialAngles).slice(),vectors=angles.map(unit),info,extent,drag=null;
    const inputIds=["ortho-a11","ortho-a12","ortho-a21","ortho-a22"];
    const metrics=[
      ["length1",`${t.orthoLength} ${mathV(0)}`,m=>m.lengths[0],""],
      ["length2",`${t.orthoLength} ${mathV(1)}`,m=>m.lengths[1],""],
      ["angle",t.orthoAngle,m=>m.angle,"°"],["dot",t.orthoDot,m=>m.inner,""],
      ["distance",t.orthoDistance,m=>m.distance,""],["area",t.orthoArea,m=>m.area,""]
    ];
    root.innerHTML=`<h1>${t.orthoTitle}</h1><p class="intro">${t.orthoIntro}</p>
      <section class="card input-card ortho-input" aria-label="${t.controls}">
       <div class="input-main"><div><h2>${t.input}</h2><div class="subtle">${t.edit}</div></div><span class="math">A =</span><div class="matrix-bracket"><div class="matrix-inputs">${inputIds.map((id,i)=>`<input type="number" id="${id}" aria-label="${t.row} ${Math.floor(i/2)+1}, ${t.column} ${i%2+1}" min="-100" max="100" step="any" inputmode="decimal" value="${A.flat()[i]}">`).join("")}</div></div></div>
       <div class="ortho-actions"><button type="button" class="preset ortho-random" id="ortho-random">${t.orthoRandom}</button><button type="button" class="preset" id="ortho-shear">${t.orthoShear}</button><p class="subtle">${t.orthoRandomNote}</p></div><div class="error" role="status" id="ortho-error" hidden>${t.error}</div>
      </section>
      <section class="card diagram-card ortho-check">
       <div class="diagram-head"><div><h2>${t.orthoCheck}</h2><p>${t.orthoCheckIntro}</p></div><div id="ortho-status" class="ortho-status" role="status"></div></div>
       <div class="ortho-check-grid"><div><div class="subtle">AᵀA</div><div class="ortho-matrix-line math"><span id="ortho-gram"></span><span id="ortho-equals"></span><span>${matrixHTML([[1,0],[0,1]])}</span></div></div>
        <div><div class="subtle">${t.orthoColumns}</div><dl class="probe-readout"><div><dt>‖A e₁‖</dt><dd id="ortho-col1"></dd></div><div><dt>‖A e₂‖</dt><dd id="ortho-col2"></dd></div><div><dt>(A e₁)ᵀ (A e₂)</dt><dd id="ortho-col-dot"></dd></div></dl></div>
        <div><div class="subtle">${t.orthoDet}</div><div id="ortho-det" class="math ortho-det"></div><div id="ortho-kind" class="ortho-kind"></div><p id="ortho-kind-note" class="note"></p></div>
       </div><p class="note">${t.orthoTolerance} <span class="math" id="ortho-deviation"></span></p>
      </section>
      <section class="card matrix-card ortho-geometry">
       <div class="matrix-head"><h2>${t.orthoGeometry}</h2><span class="math">${t.orthoSharedScale}</span></div><p class="intro">${t.orthoDrag}</p>
       <div class="ortho-plot-grid"><section class="stage ortho-stage"><h3>${t.orthoOriginal}</h3><svg id="ortho-original" viewBox="0 0 360 360" role="img"></svg></section><section class="stage ortho-stage"><h3>${t.orthoImage}</h3><svg id="ortho-image" viewBox="0 0 360 360" role="img"></svg></section></div>
       <div class="legend ortho-legend"><span><i style="background:${pink}"></i>${mathV(0)}, ${vectorLabel(0,true)}</span><span><i style="background:${gold}"></i>${mathV(1)}, ${vectorLabel(1,true)}</span><span><i class="ortho-distance-key"></i>${t.orthoDistance}</span><span><i class="disk"></i>${t.orthoUnit}</span><span id="ortho-axis-key" hidden><i class="ortho-axis-key"></i>${t.orthoAxis}</span></div>
       <div class="ortho-vector-controls">${angles.map((a,i)=>`<div class="ortho-vector-control" style="--vector-color:${i?gold:pink}"><h3>${mathV(i)} <span class="subtle" id="ortho-vector${i}"></span></h3><label for="ortho-angle${i}">${t.orthoDirection}<input type="range" min="0" max="360" step=".1" id="ortho-angle${i}" value="${a}"><span id="ortho-angle${i}-value">${fmt(a)}°</span></label></div>`).join("")}<button id="ortho-reset" class="preset" type="button">${t.orthoReset}</button></div>
       <div class="ortho-table-wrap"><table class="ortho-table"><thead><tr><th>${t.orthoProperty}</th><th>${t.orthoBefore}</th><th>${t.orthoAfter}</th><th>${t.orthoPreservation}</th></tr></thead><tbody>${metrics.map(([key,name])=>`<tr><th scope="row">${name}</th><td id="ortho-${key}-before"></td><td id="ortho-${key}-after"></td><td id="ortho-${key}-status" class="ortho-metric-status"></td></tr>`).join("")}</tbody></table></div><p class="note">${t.orthoMetricNote}</p>
      </section>
      <section class="card matrix-card"><div class="matrix-head"><h2>${t.orthoBranches}</h2><span class="math">O(2)</span></div><div class="ortho-formula-grid"><div><h3>${t.orthoRotation}</h3><div class="math">A₁(θ) = ${matrixHTML([["cos θ","−sin θ"],["sin θ","cos θ"]])}</div></div><div><h3>${t.orthoReflection}</h3><div class="math">A₂(θ) = ${matrixHTML([["cos θ","sin θ"],["sin θ","−cos θ"]])}</div></div></div><p class="note">${t.orthoBranchNote}</p></section>`;
    const $=id=>root.querySelector("#"+id),inputs=inputIds.map($),original=$("ortho-original"),image=$("ortho-image");
    function updateVectors(){
      vectors=angles.map(unit);
      state.angles=angles.slice();
      state.vectors=vectors.map(v=>v.slice());
      plot(original,A,vectors,extent,false,t,info);plot(image,A,vectors,extent,true,t,info);
      const before=vectorPairMetrics(...vectors),after=vectorPairMetrics(...vectors.map(v=>apply(A,v)));
      for(const [key,_,get,suffix] of metrics){
        const a=get(before),b=get(after),status=$("ortho-"+key+"-status");
        $("ortho-"+key+"-before").textContent=fmt(a)+(a===null?"":suffix);
        $("ortho-"+key+"-after").textContent=fmt(b)+(b===null?"":suffix);
        const type=a===null||b===null?"undefined":approxEqual(a,b)?"same":"changed";
        status.setAttribute("data-match",type);status.textContent=t[{same:"orthoSame",changed:"orthoChanged",undefined:"orthoUndefined"}[type]];
      }
      vectors.forEach((v,i)=>{
        $("ortho-vector"+i).textContent=vec(v);
        $("ortho-angle"+i).value=angles[i];$("ortho-angle"+i+"-value").textContent=fmt(angles[i])+"°";
      });
    }
    function render(){
      state.matrix=A.map(r=>r.slice());
      info=orthogonality2(A,tolerance);
      // Fixed shared scale for every direction, including the parallelogram sum.
      extent=2.15*Math.max(1,svd2(A).singularValues[0]);
      const status=$("ortho-status");status.setAttribute("data-orthogonal",String(info.orthogonal));status.textContent=info.orthogonal?t.orthoYes:t.orthoNo;
      $("ortho-deviation").textContent="max |(AᵀA − I)ᵢⱼ| = "+(info.error===0?"0":info.error.toExponential(2));
      $("ortho-gram").innerHTML=matrixHTML(info.gram);$("ortho-equals").textContent=info.orthogonal?"≈":"≠";
      $("ortho-col1").textContent=fmt(info.columnLengths[0]);$("ortho-col2").textContent=fmt(info.columnLengths[1]);$("ortho-col-dot").textContent=fmt(info.columnDot);
      $("ortho-det").textContent="det A = "+fmt(info.determinant);
      $("ortho-kind").textContent=t[{rotation:"orthoRotation",reflection:"orthoReflection",general:"orthoGeneral"}[info.kind]];
      $("ortho-kind-note").textContent=info.kind==="rotation"?t.orthoRotationAngle.replace("{angle}",fmt(info.theta*180/Math.PI)):info.kind==="reflection"?t.orthoReflectionAngle.replace("{angle}",fmt(info.theta*90/Math.PI)):t.orthoNotEnough;
      $("ortho-axis-key").hidden=info.kind!=="reflection";
      updateVectors();
    }
    function read(){
      const valid=inputs.map(el=>el.value.trim()!==""&&Number.isFinite(el.valueAsNumber)&&Math.abs(el.valueAsNumber)<=100);
      inputs.forEach((el,i)=>el.setAttribute("aria-invalid",String(!valid[i])));$("ortho-error").hidden=valid.every(Boolean);
      if(!valid.every(Boolean))return;
      const v=inputs.map(el=>el.valueAsNumber);A=[v.slice(0,2),v.slice(2,4)];render();
    }
    function setMatrix(M){inputs.forEach((el,i)=>el.value=M.flat()[i]);read();}
    inputs.forEach(el=>el.addEventListener("input",read));
    $("ortho-random").addEventListener("click",()=>setMatrix(orthogonalMatrix2(Math.random()*tau,Math.random()<.5?1:-1).map(row=>row.map(x=>Number(x.toFixed(12))))));
    $("ortho-shear").addEventListener("click",()=>setMatrix(shear));
    $("ortho-reset").addEventListener("click",()=>{angles=initialAngles.slice();updateVectors();});
    angles.forEach((_,i)=>$("ortho-angle"+i).addEventListener("input",()=>{angles[i]=Number($("ortho-angle"+i).value);updateVectors();}));
    function coord(event){
      const ctm=original.getScreenCTM();if(!ctm)return null;const p=original.createSVGPoint();p.x=event.clientX;p.y=event.clientY;return p.matrixTransform(ctm.inverse());
    }
    function move(event){
      const q=coord(event);if(!q||!drag)return;
      const d=[q.x-180,180-q.y];if(Math.hypot(...d)<2)return;
      angles[drag.index]=Math.round(angleOf(d)*10)/10;
      updateVectors();
    }
    original.addEventListener("pointerdown",event=>{
      if(event.button!==0||drag)return;
      const q=coord(event);if(!q)return;
      const k=155/extent,dist=v=>Math.hypot(q.x-point(v,k)[0],q.y-point(v,k)[1]);
      const distances=vectors.map(dist),index=distances[0]<=distances[1]?0:1;
      if(distances[index]>15)return;
      drag={index,id:event.pointerId};original.setPointerCapture(event.pointerId);move(event);event.preventDefault();
    });
    original.addEventListener("pointermove",event=>{if(drag&&drag.id===event.pointerId)move(event);});
    const end=event=>{if(drag&&drag.id===event.pointerId){drag=null;updateVectors();}};
    ["pointerup","pointercancel","lostpointercapture"].forEach(name=>original.addEventListener(name,end));
    render();
  }
  window.Demos=window.Demos||{};window.Demos.orthogonalMatrices=mount;
})();

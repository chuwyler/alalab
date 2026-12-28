/* Chapter 9 – a true truncated SVD of the supplied grayscale image. */
(function(){
  "use strict";
  const {decodeParts,rankMetrics,makeReconstructor}=window.SVDImageMath;
  const m=480,n=320,r=320,blue="#2466a8",pink="#c21a78",gold="#ba7900",green="#287a50";
  const version="20261228-svd-image";
  let dataPromise;
  function loadData(){
    if(!dataPromise)dataPromise=Promise.all(["pixels.bin",...Array.from({length:8},(_,i)=>"factors-"+i+".bin")].map(async name=>{
      const res=await fetch("assets/svd-image/"+name+"?v="+version);if(!res.ok)throw Error("Image data unavailable");return res.arrayBuffer();
    })).then(([original,...parts])=>{
      if(original.byteLength!==m*n)throw Error("Invalid image dimensions");
      return {...decodeParts(parts,m,n),original:new Uint8Array(original)};
    }).catch(err=>{dataPromise=null;throw err;});
    return dataPromise;
  }
  const line=(x1,y1,x2,y2,c,w=1,extra="")=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${w}" ${extra}/>`;
  const text=(x,y,s,extra="")=>`<text x="${x}" y="${y}" font-size="11" font-family="Arial,sans-serif" fill="#657587" ${extra}>${s}</text>`;
  const circle=(x,y,c,r=4)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="white" stroke-width="1.1"/>`;
  const pct=x=>(100*x).toFixed(2)+" %";
  const fmt=x=>Number(x.toPrecision(4)).toLocaleString("de-CH",{maximumFractionDigits:4});
  const int=x=>x.toLocaleString("de-CH");
  const canvas=(id,label)=>`<canvas id="${id}" width="${n}" height="${m}" role="img" aria-label="${label}"></canvas>`;
  function paint(cv,values,other=null){
    const ctx=cv.getContext("2d"),image=ctx.createImageData(n,m),buf=image.data;
    for(let i=0;i<values.length;i++){
      const v=other?Math.abs(values[i]-other[i])*4:values[i];
      buf[4*i]=buf[4*i+1]=buf[4*i+2]=v;buf[4*i+3]=255;
    }
    ctx.putImageData(image,0,0);
  }
  function chart(svg,data,k,kind,t){
    const W=440,H=209,L=64,R=420,T=16,B=164,metric=rankMetrics(data,k),isError=kind==="error",first=isError?0:1;
    const x=i=>L+(R-L)*(i-first)/(r-first),max=Math.sqrt(data.tail[0]);
    const logs=Array.from(data.singular,s=>Math.log10(Math.max(s,1e-12))),lo=Math.floor(Math.min(...logs)),hi=Math.ceil(Math.max(...logs)),span=Math.max(1,hi-lo);
    const value=i=>isError?Math.sqrt(data.tail[i]):logs[i-1];
    const y=v=>isError?B-(B-T)*v/(max||1):B-(B-T)*(v-lo)/span;
    let out=`<rect x="${L}" y="${T}" width="${R-L}" height="${B-T}" fill="#fbfcfe" stroke="#dce4eb"/>`;
    const ticks=isError?[0,.25,.5,.75,1].map(v=>[v*max,fmt(v*max)]):Array.from({length:span+1},(_,i)=>[lo+i,"10"+String(lo+i).split("").map(c=>({"-":"⁻","0":"⁰","1":"¹","2":"²","3":"³","4":"⁴","5":"⁵","6":"⁶","7":"⁷","8":"⁸","9":"⁹"})[c]).join("")]);
    for(const [v,label] of ticks){const q=y(v);out+=line(L,q,R,q,"#e1e8ef",.8)+text(L-9,q+4,label,'text-anchor="end"');}
    for(const i of (isError?[0,80,160,240,320]:[1,80,160,240,320])){const q=x(i);out+=line(q,T,q,B,"#e1e8ef",.8)+text(q,B+18,i,'text-anchor="middle"');}
    const points=Array.from({length:r-first+1},(_,j)=>{const i=j+first;return [x(i),y(value(i))].join(",");}).join(" ");
    if(isError){
      const b=x(metric.breakEven);
      out+=`<rect x="${L}" y="${T}" width="${b-L}" height="${B-T}" fill="${green}" opacity=".055"/>`+line(b,T,b,B,green,1.3,'stroke-dasharray="4 3"');
    }else if(k>0){
      const end=x(k);out+=`<rect x="${L}" y="${T}" width="${Math.max(0,end-L)}" height="${B-T}" fill="${blue}" opacity=".09"/>`;
    }
    out+=`<polyline points="${points}" fill="none" stroke="${isError?pink:blue}" stroke-width="2" stroke-linejoin="round"/>`;
    if(k>=first){const cx=x(k),cy=y(value(k));out+=line(cx,T,cx,B,gold,1.5,'stroke-dasharray="4 3"')+circle(cx,cy,gold,4.7);}
    out+=text((L+R)/2,H-5,isError?"k":"i",'text-anchor="middle"')+text(L,T-5,isError?"‖X − Xₖ‖F":"σᵢ");
    svg.innerHTML=out;svg.setAttribute("aria-label",(isError?t.tsvdErrorCurve:t.tsvdSpectrum)+": k = "+k+(isError?", "+fmt(metric.error):k?", σ = "+fmt(data.singular[k-1]):""));
  }
  function svdImage(root,t,state={}){
    t=t||window.I18N.get("de");
    let k=state.k??15,showResidual=state.residual??false,data=null,reconstructor=null,frame=null;
    root.innerHTML=`<h1>${t.tsvdTitle}</h1><p class="intro">${t.tsvdIntro}</p>
      <section class="card input-card tsvd-input"><div class="tsvd-rank-control"><div class="tsvd-rank-head"><label for="tsvd-rank">${t.tsvdRank}</label><strong id="tsvd-k">k = ${k} / ${r}</strong></div><input id="tsvd-rank" type="range" min="0" max="${r}" step="1" value="${k}" disabled><div class="tsvd-rank-labels"><span>0</span><span>${r}</span></div></div><div class="tsvd-actions"><div class="cov-data-buttons">${[1,5,15,30,60,120,191,320].map(i=>`<button type="button" class="preset" data-rank="${i}" id="tsvd-preset-${i}" disabled>${i===191?t.tsvdBreakEvenPreset:i===320?t.tsvdFull:"k = "+i}</button>`).join("")}</div><label class="toggle"><input id="tsvd-residual" type="checkbox" ${showResidual?"checked":""}> ${t.tsvdResidualToggle}</label></div></section>
      <div id="tsvd-loading" class="tsvd-loading" role="status">${t.tsvdLoading}</div><div id="tsvd-error" class="tsvd-loading" hidden role="alert">${t.tsvdLoadError} <button class="preset" id="tsvd-retry" type="button">${t.tsvdRetry}</button></div>
      <section class="card diagram-card" id="tsvd-content" hidden><div class="diagram-head"><div><h2>${t.tsvdComparison}</h2><p>${t.tsvdComparisonNote}</p></div></div>
      <div class="tsvd-images" id="tsvd-images"><figure><figcaption>${t.tsvdOriginal} · 480 × 320</figcaption>${canvas("tsvd-original",t.tsvdOriginal)}</figure><figure><figcaption id="tsvd-reconstructed-title"></figcaption>${canvas("tsvd-reconstructed",t.tsvdReconstruction)}</figure><figure id="tsvd-residual-figure" hidden><figcaption>${t.tsvdResidual}</figcaption>${canvas("tsvd-residual-image",t.tsvdResidual)}<p class="subtle">${t.tsvdResidualNote}</p></figure></div>
      <div class="tsvd-metrics"><div class="cov-stat"><span>${t.tsvdCompression}</span><strong id="tsvd-factor"></strong><small id="tsvd-savings"></small></div><div class="cov-stat" style="--cov-accent:${pink}"><span>${t.tsvdFrob}</span><strong id="tsvd-frob"></strong><small id="tsvd-relative"></small></div><div class="cov-stat" style="--cov-accent:${green}"><span>${t.tsvdEnergy}</span><strong id="tsvd-energy"></strong><small>‖Xₖ‖²F / ‖X‖²F</small></div></div>
      <div class="tsvd-explanation"><div><h3>${t.tsvdStorage}</h3><p class="math">480 · 320 = <strong>153’600</strong></p><div class="tsvd-storage-count"><span>Uₖ + Σₖ + Vₖᵀ</span><strong id="tsvd-stored"></strong></div><p class="math">k(480 + 320 + 1) = 801k</p><p class="math">${t.tsvdCompression} = 153’600 / (801k)</p><p class="note" id="tsvd-compression-note"></p><p class="note">${t.tsvdStorageNote}</p></div><div><h3>${t.tsvdFormulaTitle}</h3><p class="math">Xₖ = Uₖ Σₖ Vₖᵀ = Σᵢ₌₁ᵏ σᵢ uᵢ vᵢᵀ</p><p class="math">‖X − Xₖ‖F = √(Σᵢ₌ₖ₊₁ʳ σᵢ²)</p><p class="note">${t.tsvdFormulaNote}</p><p class="note">${t.tsvdEnergyNote}</p></div></div></section>
      <section class="card diagram-card tsvd-charts" id="tsvd-plots" hidden><div class="diagram-head"><div><h2>${t.tsvdCharts}</h2><p>${t.tsvdChartNote}</p></div></div><div class="tsvd-chart-grid"><section><h3>${t.tsvdErrorCurve}</h3><svg viewBox="0 0 440 209" id="tsvd-error-chart" role="img"></svg><p class="subtle">${t.tsvdBoundaryNote}</p></section><section><h3>${t.tsvdSpectrum}</h3><svg viewBox="0 0 440 209" id="tsvd-spectrum" role="img"></svg><p class="subtle">${t.tsvdSpectrumNote}</p></section></div></section>`;
    const $=id=>root.querySelector("#"+id),range=$("tsvd-rank"),alive=()=>root.querySelector("#tsvd-rank")===range;
    const presets=[1,5,15,30,60,120,191,320];
    function renderPixels(){
      frame=null;if(!alive()||!data)return;
      const pixels=reconstructor.setRank(k);paint($("tsvd-reconstructed"),pixels);
      if(showResidual)paint($("tsvd-residual-image"),data.original,pixels);
    }
    function update(){
      if(!data||!alive())return;
      state.k=k;state.residual=showResidual;range.value=k;$("tsvd-k").textContent="k = "+k+" / "+r;
      const a=rankMetrics(data,k);
      $("tsvd-reconstructed-title").textContent=t.tsvdReconstruction+" · k = "+k;
      $("tsvd-factor").textContent=k===0?"∞":a.ratio.toFixed(2)+"×";
      $("tsvd-savings").textContent=(a.savings>=0?t.tsvdSaved:t.tsvdOverhead).replace("{percent}",pct(Math.abs(a.savings)));
      $("tsvd-frob").textContent=fmt(a.error);$("tsvd-relative").textContent=t.tsvdRel.replace("{percent}",pct(a.relative));
      $("tsvd-energy").textContent=pct(a.energy);$("tsvd-stored").textContent=int(a.stored);
      $("tsvd-compression-note").textContent=k===0?t.tsvdZero:k<=a.breakEven?t.tsvdBelow:t.tsvdAbove;
      $("tsvd-residual-figure").hidden=!showResidual;$("tsvd-images").setAttribute("data-residual",String(showResidual));
      presets.forEach(i=>$("tsvd-preset-"+i).setAttribute("aria-pressed",String(i===k)));
      chart($("tsvd-error-chart"),data,k,"error",t);chart($("tsvd-spectrum"),data,k,"spectrum",t);
      if(frame===null)frame=requestAnimationFrame(renderPixels);
    }
    function choose(value){k=Math.max(0,Math.min(r,Math.round(value)));update();}
    range.addEventListener("input",()=>choose(Number(range.value)));
    presets.forEach(i=>$("tsvd-preset-"+i).addEventListener("click",()=>choose(i)));
    $("tsvd-residual").addEventListener("change",()=>{showResidual=$("tsvd-residual").checked;state.residual=showResidual;update();});
    for(const id of ["tsvd-error-chart","tsvd-spectrum"]){
      const svg=$(id);svg.addEventListener("pointerdown",ev=>{
        if(!data||ev.button!==0)return;const tm=svg.getScreenCTM();if(!tm)return;const q=svg.createSVGPoint();q.x=ev.clientX;q.y=ev.clientY;const p=q.matrixTransform(tm.inverse());
        if(p.x<64||p.x>420||p.y<16||p.y>164)return;
        const min=id==="tsvd-spectrum"?1:0;choose(min+(r-min)*(p.x-64)/356);
      });
    }
    async function start(){
      $("tsvd-loading").hidden=false;$("tsvd-error").hidden=true;
      try{const loaded=await loadData();if(!alive())return;data=loaded;reconstructor=makeReconstructor(data);
        paint($("tsvd-original"),data.original);$("tsvd-loading").hidden=true;$("tsvd-content").hidden=false;$("tsvd-plots").hidden=false;
        range.disabled=false;presets.forEach(i=>$("tsvd-preset-"+i).disabled=false);update();
      }catch(e){if(!alive())return;$("tsvd-error").hidden=false;$("tsvd-loading").hidden=true;}
    }
    $("tsvd-retry").addEventListener("click",start);start();
  }
  window.Demos=window.Demos||{};window.Demos.svdImage=svdImage;
})();

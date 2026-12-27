/* Chapter 4: the four fundamental subspaces of a real 2×2 matrix. */
(function(){
  "use strict";
  const {fundamentalSpaces,det}=window.LA;
  const presets=[[[2,1],[-1,-.5]],[[1,0],[0,1]],[[-1,0],[0,1]],[[1,1],[0,1]],[[0,0],[0,0]],[[0,0],[2,1]]];
  const specs={
    kernel:{symbol:"N(A) = ker(A)",key:"kernelName",color:"#c21a78",fill:"#c21a78",secondary:false},
    image:{symbol:"C(A) = im(A)",key:"imageName",color:"#2466a8",fill:"#73b5ef",secondary:false},
    rowSpace:{symbol:"R(A) = C(Aᵀ)",key:"rowName",color:"#ba7900",fill:"#ba7900",secondary:true},
    leftNullSpace:{symbol:"LN(A) = ker(Aᵀ)",key:"leftName",color:"#245c93",fill:"#245c93",secondary:true}
  };
  const fmt=x=>Number(x.toPrecision(4)).toString().replace("-","−");
  const vector=v=>"("+v.map(fmt).join(", ")+")";
  function plot(svg,entries,t){
    const min=30,max=290,center=160,scale=130/3;
    const p=v=>[center+v[0]*scale,center-v[1]*scale];
    const line=(a,b,color,width=1,more="")=>`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${color}" stroke-width="${width}" ${more}/>`;
    const label=(x,y,s,anchor="middle")=>`<text x="${x}" y="${y}" font-size="11" fill="#748696" font-family="Arial,sans-serif" text-anchor="${anchor}">${s}</text>`;
    let g=`<rect x="${min}" y="${min}" width="260" height="260" fill="#fbfcfe" stroke="#dce4eb"/>`;
    // Draw planes underneath the grid, so points and lines remain visible on top.
    for(const {basis,spec} of entries)if(basis.length===2)g+=`<rect x="${min}" y="${min}" width="260" height="260" fill="${spec.fill}" fill-opacity=".19" stroke="${spec.color}" stroke-width="2" ${spec.secondary?'stroke-dasharray="6 4"':""}/>`;
    for(let i=-3;i<=3;i++){
      const x=p([i,0])[0],y=p([0,i])[1];
      if(i!==0){g+=line([x,min],[x,max],"#e1e8ef")+line([min,y],[max,y],"#e1e8ef");g+=label(x,306,fmt(i))+label(22,y+4,fmt(i),"end");}
    }
    g+=line([min,center],[max,center],"#9baebe",1.3)+line([center,min],[center,max],"#9baebe",1.3);
    g+=label(302,center+4,svg.id==="codomain-plot"?"y₁":"x₁")+label(center+12,22,svg.id==="codomain-plot"?"y₂":"x₂")+label(center-9,center+13,"0");
    for(const {basis,spec} of entries){
      if(basis.length===1){
        const v=basis[0],m=3/Math.max(Math.abs(v[0]),Math.abs(v[1]));
        g+=line(p(v.map(x=>-m*x)),p(v.map(x=>m*x)),spec.color,3,spec.secondary?'stroke-dasharray="7 5"':'');
      }
    }
    // Basis arrows start at zero and have length one in the common coordinate system.
    for(const {basis,spec} of entries){
      for(const v of basis){
        const end=p(v),dx=end[0]-center,dy=end[1]-center,l=Math.hypot(dx,dy);
        const ux=dx/l,uy=dy/l,h=9,w=4.5,base=[end[0]-h*ux,end[1]-h*uy];
        g+=line([center,center],end,"#fff",5)+line([center,center],end,spec.color,2.5);
        g+=`<path d="M${end.join(" ")} L${[base[0]-w*uy,base[1]+w*ux].join(" ")} L${[base[0]+w*uy,base[1]-w*ux].join(" ")} Z" fill="${spec.color}" stroke="#fff" stroke-width=".6"/>`;
      }
    }
    for(const {basis,spec} of entries)if(basis.length===0)g+=`<circle cx="${center}" cy="${center}" r="6" fill="${spec.color}" stroke="#fff" stroke-width="1.5"/>`;
    svg.innerHTML=g;
    svg.setAttribute("aria-label",entries.map(({basis,spec})=>`${t[spec.key]}, ${t.spaceDimension} ${basis.length}, ${[t.pointSpace,t.lineSpace,t.planeSpace][basis.length]}`).join(". "));
  }
  function summary(basis,spec,t){
    const shape=[t.pointSpace,t.lineSpace,t.planeSpace][basis.length];
    const basisText=basis.length?"{ "+basis.map(vector).join(", ")+" }":t.zeroBasis;
    return `<div class="space-summary" style="--space-color:${spec.color}"><div class="space-summary-head"><strong>${t[spec.key]} <span class="math">${spec.symbol}</span></strong><span class="space-dim">${t.spaceDimension}: ${basis.length}</span></div><div class="space-shape">${shape}</div><div class="space-basis"><span>${t.spaceBasis}: </span><span class="math">${basisText}</span></div></div>`;
  }
  function mount(root,t,state={}){
    t=t||window.I18N.get("de");
    let current=state.matrix||presets[0];
    root.innerHTML=`<h1>${t.subspacesTitle}</h1><p class="intro">${t.subspacesIntro}</p>
      <section class="card input-card" aria-label="${t.controls}"><div class="input-main"><div><h2>${t.input}</h2><div class="subtle">${t.edit}</div></div><span class="math">A =</span><div class="matrix-bracket"><div class="matrix-inputs">${["a11","a12","a21","a22"].map((id,i)=>`<input type="number" id="${id}" aria-label="${t.row} ${Math.floor(i/2)+1}, ${t.column} ${i%2+1}" min="-100" max="100" step="0.1" inputmode="decimal" value="${current.flat()[i]}">`).join("")}</div></div></div>
      <div class="preset-area"><span class="preset-label">${t.preset}</span><div class="presets">${presets.map((m,i)=>`<button class="preset" type="button" data-preset="${i}" aria-pressed="false">${t.spacePresets[i]}</button>`).join("")}</div></div><div id="input-error" class="error" role="status" hidden>${t.error}</div></section>
      <section class="card diagram-card spaces-card"><div class="diagram-head"><div><h2>${t.spaceGeometry}</h2><p>${t.spaceGeometryNote}</p></div></div>
      <div class="space-options"><label class="toggle"><input id="show-row" type="checkbox" ${state.row?"checked":""}> ${t.showRow}</label><label class="toggle"><input id="show-left" type="checkbox" ${state.left?"checked":""}> ${t.showLeft}</label></div>
      <div class="space-grid">
        <section class="stage space-stage"><h3>${t.domain}</h3><div class="stage-note">${t.domainNote}</div><svg id="domain-plot" viewBox="0 0 320 320" role="img"></svg><div id="domain-summary" class="space-summaries"></div><p id="domain-orth" class="space-orth" hidden>${t.domainOrth}</p></section>
        <section class="stage space-stage"><h3>${t.codomain}</h3><div class="stage-note">${t.codomainNote}</div><svg id="codomain-plot" viewBox="0 0 320 320" role="img"></svg><div id="codomain-summary" class="space-summaries"></div><p id="codomain-orth" class="space-orth" hidden>${t.codomainOrth}</p></section>
      </div><p class="note">${t.spaceLegend}</p></section>
      <section class="card matrix-card"><div class="matrix-head"><h2>${t.rankNullity}</h2><span class="math">dim(V) = dim(ker(f)) + dim(im(f))</span></div><div id="rank-equation" class="space-equation math"></div><p class="insight">${t.rankNullityNote}</p><div id="space-readout" class="readout"></div><p id="space-insight" class="insight"></p><p class="note">${t.subspaceTol}</p></section>`;
    const $=id=>root.querySelector("#"+id),inputs=["a11","a12","a21","a22"].map($),buttons=[...root.querySelectorAll("[data-preset]")];
    function render(){
      const spaces=fundamentalSpaces(current),r=spaces.rank;
      state.matrix=current;state.row=$("show-row").checked;state.left=$("show-left").checked;
      const entries=keys=>keys.map(key=>({basis:spaces[key],spec:specs[key]}));
      const domain=entries(state.row?["kernel","rowSpace"]:["kernel"]),codomain=entries(state.left?["image","leftNullSpace"]:["image"]);
      plot($("domain-plot"),domain,t);plot($("codomain-plot"),codomain,t);
      $("domain-summary").innerHTML=domain.map(({basis,spec})=>summary(basis,spec,t)).join("");
      $("codomain-summary").innerHTML=codomain.map(({basis,spec})=>summary(basis,spec,t)).join("");
      $("domain-orth").hidden=!state.row;$("codomain-orth").hidden=!state.left;
      $("rank-equation").textContent=`2 = ${2-r} + ${r}`;
      $("space-readout").innerHTML=`<span>${t.rank} = <strong>${r}</strong></span><span>det(A) = <strong>${fmt(det(current))}</strong></span>`;
      $("space-insight").textContent=[t.spaceRankZero,t.spaceRankOne,t.spaceRankTwo][r];
      buttons.forEach((b,i)=>b.setAttribute("aria-pressed",String(current.flat().every((x,k)=>x===presets[i].flat()[k]))));
    }
    function read(){
      const valid=inputs.map(el=>el.value.trim()!==""&&Number.isFinite(el.valueAsNumber)&&Math.abs(el.valueAsNumber)<=100);
      inputs.forEach((el,i)=>el.setAttribute("aria-invalid",String(!valid[i])));
      $("input-error").hidden=valid.every(Boolean);
      if(!valid.every(Boolean))return;
      const v=inputs.map(el=>el.valueAsNumber);current=[v.slice(0,2),v.slice(2,4)];render();
    }
    inputs.forEach(el=>el.addEventListener("input",read));
    buttons.forEach((button,i)=>button.addEventListener("click",()=>{inputs.forEach((el,k)=>el.value=presets[i].flat()[k]);read();}));
    $("show-row").addEventListener("change",render);$("show-left").addEventListener("change",render);
    render();
  }
  window.Demos=window.Demos||{};
  window.Demos.subspaces=mount;
})();

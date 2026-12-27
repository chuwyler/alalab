(function(){
  "use strict";
  const {identity, apply, multiply, det, svd2}=window.LA;
  const presets=[
    {name:"Example", A:[[2,1],[1,1]]},
    {name:"Identity", A:[[1,0],[0,1]]},
    {name:"Rotation", A:[[0,-1],[1,0]]},
    {name:"Shear", A:[[1,1],[0,1]]},
    {name:"Reflection", A:[[-1,0],[0,1]]},
    {name:"Rank one", A:[[2,1],[0,0]]},
    {name:"Zero", A:[[0,0],[0,0]]}
  ];
  const fmt=x=>Number(x.toPrecision(4)).toString().replace("-","−");
  const matrixHTML=M=>'<span class="matrix-bracket"><span class="matrix-values">'+M.flat().map(x=>'<span>'+fmt(x)+'</span>').join('')+'</span></span>';
  const arrow=(label, direction)=>{
    let path,box,cls;
    if(direction==="down"){path="M7.5 1V40 M2 34L7.5 40L13 34";box="0 0 15 42";cls="vertical";}
    else if(direction==="up"){path="M7.5 41V2 M2 8L7.5 2L13 8";box="0 0 15 42";cls="vertical up";}
    else{path="M3 10H76 M68 3L76 10L68 17";box="0 0 80 20";cls="";}
    return '<div class="arrow '+cls+'" aria-hidden="true"><span>'+label+'</span><svg viewBox="'+box+'"><path d="'+path+'" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></div>';
  };
  const stage=(id,title,note)=>'<section class="stage"><h3>'+title+'</h3><div class="stage-note">'+note+'</div><svg id="'+id+'" viewBox="0 0 300 230" role="img" aria-label="'+title+' coordinate plot"></svg></section>';
  const factor=(id,label,name)=>'<div class="factor"><span class="math">'+label+'</span><div id="'+id+'"></div><div class="factor-label">'+name+'</div></div>';
  function chart(svg,M,extent,axes,t){
    const CX=150,CY=111,K=94/extent;
    const point=v=>[CX+K*v[0],CY-K*v[1]];
    const line=(p,q,stroke,width=1,extra="")=>'<line x1="'+p[0]+'" y1="'+p[1]+'" x2="'+q[0]+'" y2="'+q[1]+'" stroke="'+stroke+'" stroke-width="'+width+'" '+extra+'/>';
    const text=(p,s,fill="#748696",anchor="middle")=>'<text x="'+p[0]+'" y="'+p[1]+'" fill="'+fill+'" font-size="10" font-family="system-ui,sans-serif" text-anchor="'+anchor+'">'+s+'</text>';
    const raw=extent/2, pow=10**Math.floor(Math.log10(raw)), step=([1,2,5,10].find(n=>n*pow>=raw)||10)*pow;
    let g="";
    for(let i=-Math.floor(extent/step);i<=Math.floor(extent/step);i++){
      if(i===0)continue;
      const t=i*step,x=point([t,0])[0],y=point([0,t])[1];
      g+=line([x,17],[x,205],"#e1e8ef")+line([56,y],[244,y],"#e1e8ef");
      g+=text([x,224],fmt(t))+text([49,y+3],fmt(t),"#748696","end");
    }
    g+=line([56,CY],[244,CY],"#9baebe",1.2)+line([CX,17],[CX,205],"#9baebe",1.2);
    g+=text([252,CY+4],"x")+text([CX+9,13],"y");
    // Both the disk and its basis vectors use precisely the same cumulative matrix.
    const samples=Array.from({length:145},(_,i)=>{const t=2*Math.PI*i/144;return point(apply(M,[Math.cos(t),Math.sin(t)]));});
    const path=samples.map((v,i)=>(i?"L":"M")+v.map(x=>x.toFixed(3)).join(" ")).join(" ")+"Z";
    g+='<path d="'+path+'" fill="#73b5ef" fill-opacity=".45" stroke="#468ac6" stroke-width="1.7" stroke-linejoin="round"/>';
    if(axes){
      axes.forEach((axis,i)=>{
        const p=point(axis),q=point(axis.map(x=>-x));
        if(Math.hypot(p[0]-CX,p[1]-CY)>2){
          g+=line(q,p,"#245c93",1.5,'stroke-dasharray="5 3"');
          const vx=p[0]-CX,vy=p[1]-CY,l=Math.hypot(vx,vy);
          const pos=[p[0]+10*vx/l,p[1]+10*vy/l-3];
          g+=text([Math.max(12,Math.min(288,pos[0])),Math.max(10,Math.min(220,pos[1]))],"σ"+(i===0?"₁":"₂"),"#245c93");
        }
      });
    }
    function vector(v,color,label){
      const p=point(v),dx=p[0]-CX,dy=p[1]-CY,len=Math.hypot(dx,dy);
      if(len<1.5)return '<circle cx="'+CX+'" cy="'+CY+'" r="3.5" fill="none" stroke="'+color+'" stroke-width="2"/>';
      const ux=dx/len,uy=dy/len,head=Math.min(8,len*.65),w=head*.50;
      const base=[p[0]-head*ux,p[1]-head*uy];
      let out=line([CX,CY],p,color,2.5,'stroke-linecap="round"');
      out+='<path d="M'+p.join(" ")+' L'+[base[0]-w*uy,base[1]+w*ux].join(" ")+' L'+[base[0]+w*uy,base[1]-w*ux].join(" ")+' Z" fill="'+color+'"/>';
      return out;
    }
    g+=vector(apply(M,[1,0]),"#c21a78","e₁")+vector(apply(M,[0,1]),"#ba7900","e₂");
    g+='<circle cx="'+CX+'" cy="'+CY+'" r="2" fill="#263f54"/>';
    svg.innerHTML=g;
    svg.setAttribute("aria-label",({original:t.start,rotated:t.reorient,scaled:t.stretch,final:t.final}[svg.id])+" – "+t.plot+". "+t.transformed1+": "+apply(M,[1,0]).map(fmt).join(", ")+". "+t.transformed2+": "+apply(M,[0,1]).map(fmt).join(", ")+".");
  }
  function mount(root,t,state={}){
    t=t||window.I18N.get("de");
    const initial=state.matrix||presets[0].A;
    root.innerHTML=`<h1>${t.title}</h1><p class="intro">${t.intro}</p>
      <section class="card input-card" aria-label="${t.controls}"><div class="input-main"><div><h2>${t.input}</h2><div class="subtle">${t.edit}</div></div><span class="math">A =</span><div class="matrix-bracket"><div class="matrix-inputs">${["a11","a12","a21","a22"].map((id,i)=>`<input type="number" id="${id}" aria-label="${t.row} ${Math.floor(i/2)+1}, ${t.column} ${i%2+1}" min="-100" max="100" step="0.1" inputmode="decimal" value="${initial.flat()[i]}">`).join("")}</div></div></div>
      <div class="preset-area"><span class="preset-label">${t.preset}</span><div class="presets">${presets.map((p,i)=>`<button class="preset" type="button" data-preset="${i}" aria-pressed="false">${t.presets[i]}</button>`).join("")}</div></div><div id="input-error" class="error" role="status" hidden>${t.error}</div></section>
      <section class="card diagram-card"><div class="diagram-head"><div><h2>${t.geometry}</h2><p>${t.compare}</p></div><label class="toggle"><input type="checkbox" id="shared-scale" ${state.shared!==false?"checked":""}> ${t.shared}</label></div>
      <div class="diagram">${stage("original",t.start,t.unit)}${arrow("A","right")}${stage("final",t.final,t.finalNote)}${arrow("Vᵀ","down")}<div></div>${arrow("U","up")}${stage("rotated",t.reorient,"Vᵀ · x")}${arrow("Σ","right")}${stage("scaled",t.stretch,"Σ · Vᵀ · x")}</div>
      <div class="legend"><span><i class="disk"></i> ${t.disk}</span><span><i style="background:#c21a78"></i> ${t.image1}</span><span><i style="background:#ba7900"></i> ${t.image2}</span><span><i style="background:#245c93"></i> ${t.axes}</span></div><p class="note" id="scale-note"></p></section>
      <section class="card matrix-card"><div class="matrix-head"><h2>${t.factorization}</h2><span class="math">A = U Σ Vᵀ</span></div><div class="matrix-equation">${factor("mat-A","A",t.original)}<span class="op">=</span>${factor("mat-U","U",t.orthogonal)}<span class="op">·</span>${factor("mat-S","Σ",t.diagonal)}<span class="op">·</span>${factor("mat-VT","Vᵀ",t.orthogonal)}</div><div class="readout" id="readout"></div><p class="insight" id="insight"></p><p class="note">${t.rounding}</p></section>`;
    const $=id=>root.querySelector("#"+id);
    const inputs=["a11","a12","a21","a22"].map($);
    const buttons=[...root.querySelectorAll("[data-preset]")];
    let current=initial;
    function render(){
      const {U,S,VT,singularValues:[s1,s2]}=svd2(current);
      const afterScale=multiply(S,VT);
      const shared=$("shared-scale").checked, extent=Math.max(1,s1)*1.14;
      const fit=m=>shared?extent:Math.max(1,svd2(m).singularValues[0])*1.14;
      chart($("original"),identity(),fit(identity()),null,t);
      chart($("rotated"),VT,fit(VT),null,t);
      chart($("scaled"),afterScale,fit(afterScale),[[s1,0],[0,s2]],t);
      chart($("final"),current,fit(current),[apply(U,[s1,0]),apply(U,[0,s2])],t);
      $("scale-note").textContent=shared?t.sharedNote:t.independentNote; state.matrix=current; state.shared=shared;
      for(const [id,M] of [["mat-A",current],["mat-U",U.map(row=>row.map(window.LA.clean))],["mat-S",S],["mat-VT",VT.map(row=>row.map(window.LA.clean))]])$(id).innerHTML=matrixHTML(M);
      const rank=s1===0?0:s2<=s1*1e-10?1:2;
      $("readout").innerHTML='<span>σ₁ = <strong>'+fmt(s1)+'</strong></span><span>σ₂ = <strong>'+fmt(s2)+'</strong></span><span>det(A) = <strong>'+fmt(det(current))+'</strong></span><span>'+t.rank+' = <strong>'+rank+'</strong></span>';
      $("insight").textContent=rank===0?t.rank0:rank===1?t.rank1:det(current)<0?t.reflection:t.general;
      buttons.forEach((b,i)=>b.setAttribute("aria-pressed",String(current.flat().every((x,k)=>x===presets[i].A.flat()[k]))));
    }
    function read(){
      const valid=inputs.map(el=>el.value.trim()!==""&&Number.isFinite(el.valueAsNumber)&&Math.abs(el.valueAsNumber)<=100);
      inputs.forEach((el,i)=>el.setAttribute("aria-invalid",String(!valid[i])));
      $("input-error").hidden=valid.every(Boolean);
      if(!valid.every(Boolean))return;
      const values=inputs.map(el=>el.valueAsNumber);
      current=[values.slice(0,2),values.slice(2,4)];render();
    }
    inputs.forEach(el=>el.addEventListener("input",read));
    buttons.forEach((button,i)=>button.addEventListener("click",()=>{inputs.forEach((el,k)=>el.value=presets[i].A.flat()[k]);read();}));
    $("shared-scale").addEventListener("change",render);
    render();
  }
  window.Demos=window.Demos||{};
  window.Demos.svd=mount;
})();

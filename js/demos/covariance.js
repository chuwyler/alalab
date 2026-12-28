/* Chapter 3: datasets from Table 3.1 of the lecture notes. */
(function(){
  "use strict";
  const datasets=[[[0.51,0.87],[0.77,0.11],[0.87,0.3],[0.01,0.47],[0.31,0.67],[0.96,0.26],[0.51,0.7],[0.32,0.66],[0.54,0.18],[0.22,0.32],[0.81,0.89],[0.34,0.08],[0.54,0.75],[0.01,0.06],[0.67,0.73],[0.21,0.74],[0.93,0.41],[0.37,0.99],[0.75,0.45],[0.76,0.19]],[[0.51,-1.08],[0.77,-2.01],[0.87,-2.03],[0.01,0.19],[0.31,-0.37],[0.96,-1.6],[0.51,-1.16],[0.32,-0.89],[0.54,-0.85],[0.22,-0.22],[0.81,-1.61],[0.34,-0.68],[0.54,-1.42],[0.01,-0.07],[0.67,-1.01],[0.21,-0.65],[0.93,-1.98],[0.37,-0.78],[0.75,-1.58],[0.76,-1.97]],[[0.08,0.1],[0.78,0.78],[0.44,0.45],[0.72,0.66],[0.98,1.05],[0.54,0.55],[0.5,0.48],[0.07,0.15],[0.27,0.27],[0.5,0.44],[0.68,0.66],[0.8,0.71],[0.38,0.42],[0.07,0.05],[0.29,0.26],[0.91,0.95],[0.21,0.14],[0.45,0.47],[0.93,0.85],[0.02,-0.01]]];
  const {covariance2:stats,covarianceEigen2:eigen,coordinates2:coords,standardize2,correlatedCloud2:cloud,dot}=window.LA;
  const blue="#468ac6",pink="#c21a78",gold="#ba7900",red="#b63842",green="#287a50",tau=2*Math.PI;
  const copy=ps=>ps.map(p=>p.slice()),rad=a=>a*Math.PI/180,deg=a=>((a*180/Math.PI)%180+180)%180;
  const fmt=x=>x===null||!Number.isFinite(x)?"—":Math.abs(x)<1e-12?"0":Number(x.toPrecision(4)).toString().replace(/-/g,"−");
  const percent=x=>x===null?"—":(100*x).toFixed(1)+" %";
  const mat=M=>`<span class="matrix-bracket"><span class="matrix-values">${M.flat().map(x=>`<span>${fmt(x)}</span>`).join("")}</span></span>`;
  const matrixBox=(id,name)=>`<div class="cov-matrix"><div class="subtle">${name}</div><div class="math" id="${id}"></div></div>`;
  const dataButtons=(t,prefix,extra=false)=>`<div class="cov-data-buttons" role="group" aria-label="${t.covDataset}">${t.covPresets.map((s,i)=>`<button class="preset" type="button" id="${prefix}-data${i}">${s}</button>`).join("")}${extra?`<button class="preset" type="button" id="${prefix}-synthetic">${t.covSynthetic}</button>`:""}</div>`;
  const controls=(id,title,min,max,step,value)=>`<label class="cov-control" for="${id}"><span>${title} <strong id="${id}-value"></strong></span><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${value}"></label>`;
  const plotSVG=(id)=>`<svg id="${id}" viewBox="0 0 400 360" role="img"></svg>`;
  const title=(t,key,intro)=>`<h1>${t[key]}</h1><p class="intro">${t[intro]}</p>`;
  const pointScale=(ps,center=[0,0],fixed=null)=>{
    const span=Math.max(...ps.flatMap(p=>[Math.abs(p[0]-center[0]),Math.abs(p[1]-center[1])]),.1);
    const extent=fixed??span*1.17,k=143/extent;
    return {extent,k,center,p:v=>[200+k*(v[0]-center[0]),173-k*(v[1]-center[1])],un:p=>[center[0]+(p.x-200)/k,center[1]+(173-p.y)/k]};
  };
  const line=(a,b,c,w=1,extra="")=>`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${c}" stroke-width="${w}" ${extra}/>`;
  const txt=(x,y,s,c="#657587",extra="")=>`<text x="${x}" y="${y}" fill="${c}" font-size="10" font-family="Arial,sans-serif" ${extra.includes("text-anchor=")?"":'text-anchor="middle"'} ${extra}>${s}</text>`;
  const circle=(xy,r,color,opacity=1,extra="")=>`<circle cx="${xy[0]}" cy="${xy[1]}" r="${r}" fill="${color}" fill-opacity="${opacity}" ${extra}/>`;
  function grid(g,xLabel="x",yLabel="y"){
    const {extent,k,center,p}=g;
    let s='<rect x="57" y="30" width="286" height="286" fill="#fbfcfe" stroke="#dce4eb"/>';
    const raw=extent/3,base=10**Math.floor(Math.log10(raw)),step=([1,2,5,10].find(n=>n*base>=raw)||10)*base;
    for(let j=0;j<2;j++){
      const lo=Math.ceil((center[j]-extent)/step-1e-9),hi=Math.floor((center[j]+extent)/step+1e-9);
      for(let i=lo;i<=hi;i++){
        const n=i*step,q=p(j===0?[n,center[1]]:[center[0],n]),dark=i===0;
        s+=j===0?line([q[0],30],[q[0],316],dark?"#9baebe":"#e1e8ef",dark?1.2:.8)+txt(q[0],331,fmt(n)):
          line([57,q[1]],[343,q[1]],dark?"#9baebe":"#e1e8ef",dark?1.2:.8)+txt(49,q[1]+3,fmt(n),"#657587",'text-anchor="end"');
      }
    }
    return s+txt(353,331,xLabel)+txt(47,22,yLabel);
  }
  const arrow=(from,to,color)=>{
    const dx=to[0]-from[0],dy=to[1]-from[1],n=Math.hypot(dx,dy);if(n<1e-8)return "";
    const ux=dx/n,uy=dy/n,h=Math.min(8,.45*n),w=h*.45,x=to[0]-h*ux,y=to[1]-h*uy;
    return line(from,to,color,2.3)+`<path d="M${x-w*uy} ${y+w*ux} L${to.join(" ")} L${x+w*uy} ${y-w*ux}" fill="none" stroke="${color}" stroke-width="2.3" stroke-linejoin="round"/>`;
  };
  const plus=(a,b)=>[a[0]+b[0],a[1]+b[1]],times=(v,s)=>v.map(x=>x*s);
  function axis(g,center,v,color,width=2,opacity=.6){
    const {p,extent}=g,m=extent/Math.max(Math.abs(v[0]),Math.abs(v[1]));
    // Graphs using these axes are centered on the same center.
    return line(p(plus(center,times(v,-m))),p(plus(center,times(v,m))),color,width,`opacity="${opacity}"`);
  }
  const covarianceAxes=(g,center,eg)=>{
    const {p}=g,cs=[red,green];
    let s="";
    for(let i=0;i<2;i++){
      const v=eg.basis[i],length=Math.sqrt(eg.values[i]),tip=p(plus(center,times(v,length)));
      s+=axis(g,center,v,cs[i],3,.25)+arrow(p(center),tip,cs[i]);
      const labelPoint=p(plus(center,times(v,Math.min(g.extent*.96,Math.max(length,g.extent*.18)))));
      s+=txt(labelPoint[0]+(i?7:0),labelPoint[1]-8,i?"v₂":"v₁",cs[i],'font-weight="700"');
    }
    return s;
  };
  function ellipse(g,center,eg){
    const p=Array.from({length:120},(_,i)=>{
      const a=i*tau/120;
      return g.p(plus(center,plus(times(eg.basis[0],Math.sqrt(eg.values[0])*Math.cos(a)),times(eg.basis[1],Math.sqrt(eg.values[1])*Math.sin(a)))));
    });
    return `<polygon data-cov-ellipse="true" points="${p.map(x=>x.join(",")).join(" ")}" fill="${blue}" fill-opacity=".1" stroke="${blue}" stroke-width="1.7"/>`;
  }
  function svgPoint(svg,event){
    const m=svg.getScreenCTM();if(!m)return null;
    const p=svg.createSVGPoint();p.x=event.clientX;p.y=event.clientY;return p.matrixTransform(m.inverse());
  }
  const press=(el,on)=>el.setAttribute("aria-pressed",String(on));
  const listenData=($,prefix,fn)=>datasets.forEach((_,i)=>$(prefix+"-data"+i).addEventListener("click",()=>fn(i)));
  function covariance(root,t,state={}){
    t=t||window.I18N.get("de");
    let source=state.source??2,baseSource=state.baseSource??(source>=0?source:2),points=copy(state.points||datasets[2]),scale=state.scale??1,rho=state.rho??.8,selected=Math.min(state.selected??0,points.length-1),g,drag=null;
    root.innerHTML=title(t,"covTitle","covIntro")+
      `<section class="card input-card cov-input"><div><h2>${t.covDataset}</h2>${dataButtons(t,"cov",true)}<p class="subtle">${t.covSource}</p></div><div class="cov-input-controls">${controls("cov-rho",t.covTarget,-1,1,.05,rho)}${controls("cov-scale",t.covScale,.25,3,.05,scale)}</div></section>
      <section class="card diagram-card"><div class="diagram-head"><div><h2>${t.covScatter}</h2><p>${t.covEdit}</p></div><div class="cov-point-actions"><button class="preset" type="button" id="cov-delete">${t.covDelete}</button><button class="preset" type="button" id="cov-reset">${t.covReset}</button></div></div>
       <div class="cov-layout"><div class="cov-plot-wrap">${plotSVG("cov-plot")}<div class="legend cov-legend"><span><i style="background:${blue}"></i>${t.covPositive}</span><span><i style="background:${pink}"></i>${t.covNegative}</span><span><i style="background:#82919c"></i>${t.covZero}</span></div></div>
        <div class="cov-readouts"><div class="cov-stat-pair"><div class="cov-stat"><span>${t.covCovariance}</span><strong id="cov-c"></strong></div><div class="cov-stat"><span>${t.covCorrelation}</span><strong id="cov-r"></strong></div></div>
        <div class="cov-selected"><h3>${t.covSelected} <span id="cov-point-index"></span></h3><div class="math" id="cov-point"></div><dl class="probe-readout"><div><dt>xᵢ − x̄</dt><dd id="cov-dx"></dd></div><div><dt>yᵢ − ȳ</dt><dd id="cov-dy"></dd></div><div><dt>(xᵢ − x̄)(yᵢ − ȳ)</dt><dd id="cov-product"></dd></div><div><dt>${t.covContribution}</dt><dd id="cov-contribution"></dd></div></dl><p class="note" id="cov-sign"></p></div>
        <div class="cov-scale-note"><strong>${t.covScalingTitle}</strong><p id="cov-scale-note"></p></div></div></div>
       <div class="cov-matrices">${matrixBox("cov-matrix","C · "+t.covCovariance)}${matrixBox("cov-corr","R · "+t.covCorrelation)}<div class="cov-matrix"><div class="subtle">${t.covMean}</div><div class="math" id="cov-mean"></div><div class="subtle" id="cov-n"></div></div></div><p class="note">${t.covFormula}</p></section>`;
    const $=id=>root.querySelector("#"+id),svg=$("cov-plot");
    const scaled=()=>points.map(p=>[p[0],p[1]*scale]);
    function render(){
      const ps=scaled(),st=stats(ps),base=stats(points);
      state.source=source;state.baseSource=baseSource;state.points=copy(points);state.scale=scale;state.rho=rho;state.selected=selected;
      if(!drag)g=pointScale(ps,st.mean);
      const {p}=g,[mx,my]=st.mean,sel=ps[selected],prod=st.centered[selected][0]*st.centered[selected][1];
      let out=grid(g);
      // Mean axes split the dataset into positive and negative covariance contributions.
      const corner=p([mx,my]),a=p([mx,sel[1]]),b=p([sel[0],my]),q=p(sel),c=prod>=0?blue:pink;
      out+=line([57,corner[1]],[343,corner[1]],gold,1.5,'stroke-dasharray="5 4"')+line([corner[0],30],[corner[0],316],gold,1.5,'stroke-dasharray="5 4"');
      out+=`<rect x="${Math.min(corner[0],q[0])}" y="${Math.min(corner[1],q[1])}" width="${Math.abs(q[0]-corner[0])}" height="${Math.abs(q[1]-corner[1])}" fill="${c}" opacity=".15"/>`;
      out+=line(a,q,c,1.3,'stroke-dasharray="3 2"')+line(b,q,c,1.3,'stroke-dasharray="3 2"')+circle(corner,3.5,gold)+txt(corner[0]+10,corner[1]-8,"(x̄, ȳ)",gold);
      ps.forEach((v,i)=>{
        const [dx,dy]=st.centered[i],contribution=dx*dy,color=contribution>1e-12?blue:contribution< -1e-12?pink:"#82919c";
        out+=circle(p(v),i===selected?5.5:3.9,color,.9,`data-point="${i}" stroke="${i===selected?"#171717":"white"}" stroke-width="${i===selected?1.8:.8}" cursor="grab"`);
      });
      svg.innerHTML=out;svg.setAttribute("aria-label",t.covScatter+": "+fmt(st.r));
      $("cov-c").textContent=fmt(st.cov[0][1]);$("cov-r").textContent=fmt(st.r);
      $("cov-point-index").textContent=(selected+1)+"/"+ps.length;$("cov-point").textContent="("+sel.map(fmt).join(", ")+")";
      $("cov-dx").textContent=fmt(st.centered[selected][0]);$("cov-dy").textContent=fmt(st.centered[selected][1]);$("cov-product").textContent=fmt(prod);$("cov-contribution").textContent=fmt(prod/(ps.length-1));
      $("cov-sign").textContent=t[prod>1e-12?"covPlusNote":prod< -1e-12?"covMinusNote":"covZeroNote"];
      $("cov-scale-note").textContent=t.covScaleNote.replace("{before}",fmt(base.cov[0][1])).replace("{after}",fmt(st.cov[0][1])).replace("{r}",fmt(st.r));
      $("cov-matrix").innerHTML=mat(st.cov);$("cov-corr").innerHTML=mat(st.correlation);$("cov-mean").textContent="("+st.mean.map(fmt).join(", ")+")";$("cov-n").textContent="n = "+ps.length;
      $("cov-rho").value=rho;$("cov-rho-value").textContent=fmt(rho);$("cov-scale").value=scale;$("cov-scale-value").textContent=fmt(scale)+"×";
      $("cov-delete").disabled=ps.length<=2;datasets.forEach((_,i)=>press($("cov-data"+i),source===i));press($("cov-synthetic"),source===3);
    }
    function choose(i){source=i;baseSource=i;points=copy(i===3?cloud(rho,40):datasets[i]);scale=1;selected=0;render();}
    listenData($,"cov",choose);$("cov-synthetic").addEventListener("click",()=>choose(3));
    $("cov-rho").addEventListener("input",()=>{rho=Number($("cov-rho").value);source=3;baseSource=3;points=cloud(rho,40);selected=0;render();});
    $("cov-scale").addEventListener("input",()=>{scale=Number($("cov-scale").value);render();});
    $("cov-delete").addEventListener("click",()=>{if(points.length<=2)return;points.splice(selected,1);selected=Math.min(selected,points.length-1);source=-1;render();});
    $("cov-reset").addEventListener("click",()=>choose(baseSource));
    const inPlot=q=>q&&q.x>=57&&q.x<=343&&q.y>=30&&q.y<=316;
    function move(event){
      const q=svgPoint(svg,event);if(!q||!drag)return;
      const v=g.un({x:Math.max(57,Math.min(343,q.x)),y:Math.max(30,Math.min(316,q.y))});
      points[selected]=[v[0],v[1]/scale];source=-1;render();
    }
    svg.addEventListener("pointerdown",event=>{
      if(event.button!==0||drag)return;
      const q=svgPoint(svg,event);if(!inPlot(q))return;
      const ps=scaled(),dist=ps.map(v=>{const p=g.p(v);return Math.hypot(p[0]-q.x,p[1]-q.y);}),nearest=dist.indexOf(Math.min(...dist));
      if(dist[nearest]<10)selected=nearest;
      else {if(points.length>=100)return;const v=g.un(q);points.push([v[0],v[1]/scale]);selected=points.length-1;source=-1;}
      drag={id:event.pointerId,x:q.x,y:q.y};svg.setPointerCapture(event.pointerId);render();event.preventDefault();
    });
    svg.addEventListener("pointermove",event=>{if(drag&&drag.id===event.pointerId){const q=svgPoint(svg,event);if(q&&Math.hypot(q.x-drag.x,q.y-drag.y)>1)move(event);}});
    const end=event=>{if(drag&&drag.id===event.pointerId){drag=null;render();}};
    ["pointerup","pointercancel","lostpointercapture"].forEach(name=>svg.addEventListener(name,end));render();
  }
  function covarianceEigenvectors(root,t,state={}){
    t=t||window.I18N.get("de");
    let source=state.source??2,angle=state.angle??0,stretch=state.stretch??1;
    root.innerHTML=title(t,"covEigenTitle","covEigenIntro")+
      `<section class="card input-card cov-input"><div><h2>${t.covDataset}</h2>${dataButtons(t,"ce",true)}<p class="subtle">${t.covSource}</p></div><div class="cov-input-controls">${controls("ce-angle",t.ceRotation,-90,90,1,angle)}${controls("ce-stretch",t.ceStretch,0,15,.05,stretch)}</div></section>
       <section class="card diagram-card"><div class="diagram-head"><div><h2>${t.ceGeometry}</h2><p>${t.ceGeometryNote}</p></div></div><div class="cov-layout"><div class="cov-plot-wrap">${plotSVG("ce-plot")}<div class="legend cov-legend"><span><i style="background:${red}"></i>v₁</span><span><i style="background:${green}"></i>v₂</span><span><i class="disk"></i>${t.ceEllipse}</span></div></div><div class="cov-readouts"><div class="cov-stat-pair"><div class="cov-stat" style="--cov-accent:${red}"><span>λ₁</span><strong id="ce-l1"></strong><small id="ce-s1"></small></div><div class="cov-stat" style="--cov-accent:${green}"><span>λ₂</span><strong id="ce-l2"></strong><small id="ce-s2"></small></div></div><div class="cov-variance" id="ce-bar" role="img"></div><div class="cov-selected"><h3>${t.ceDirections}</h3><dl class="probe-readout"><div><dt>v₁</dt><dd id="ce-v1"></dd></div><div><dt>v₂</dt><dd id="ce-v2"></dd></div><div><dt>v₁ᵀ v₂</dt><dd id="ce-dot"></dd></div></dl><p id="ce-case" class="note"></p></div></div></div><div class="cov-matrices">${matrixBox("ce-c","C")}${matrixBox("ce-v","V = (v₁, v₂)")}${matrixBox("ce-d","VᵀCV")}</div><p class="note">${t.ceNote}</p></section>`;
    const $=id=>root.querySelector("#"+id),svg=$("ce-plot");
    function render(){
      const base=stats(source===3?cloud(0,40):datasets[source]),eg0=eigen(base.cov),theta=rad(angle),c=Math.cos(theta),s=Math.sin(theta);
      // Stretch only the original minor eigendirection; rotate the entire centered cloud.
      const ps=base.centered.map(p=>{
        const q=plus(times(eg0.basis[0],dot(p,eg0.basis[0])),times(eg0.basis[1],stretch*dot(p,eg0.basis[1])));
        return [c*q[0]-s*q[1],s*q[0]+c*q[1]];
      });
      const st=stats(ps),eg=eigen(st.cov),g=pointScale(ps,[0,0],Math.max(.1,...ps.map(p=>Math.hypot(...p)))*1.15);
      state.source=source;state.angle=angle;state.stretch=stretch;
      let out=grid(g,"x₁","x₂")+ellipse(g,[0,0],eg);
      ps.forEach(v=>out+=circle(g.p(v),3.4,blue,.76));out+=covarianceAxes(g,[0,0],eg);
      svg.innerHTML=out;svg.setAttribute("aria-label",t.ceGeometry+": "+eg.values.map(fmt).join(", "));
      eg.values.forEach((v,i)=>{$("ce-l"+(i+1)).textContent=fmt(v);$("ce-s"+(i+1)).textContent=percent(eg.shares[i]);$("ce-v"+(i+1)).textContent="("+eg.basis[i].map(fmt).join(", ")+")";});
      $("ce-dot").textContent=fmt(dot(...eg.basis));$("ce-bar").innerHTML=varianceBar(eg.shares,t);
      $("ce-case").textContent=eg.total===0?t.ceZero:eg.equal?t.ceEqual:eg.values[1]<=eg.total*1e-10?t.ceRankOne:t.ceDistinct;
      $("ce-c").innerHTML=mat(st.cov);$("ce-v").innerHTML=mat([[eg.basis[0][0],eg.basis[1][0]],[eg.basis[0][1],eg.basis[1][1]]]);$("ce-d").innerHTML=mat(stats(coords(ps,eg.theta)).cov);
      $("ce-angle").value=angle;$("ce-angle-value").textContent=angle+"°";$("ce-stretch").value=stretch;$("ce-stretch-value").textContent=fmt(stretch)+"×";
      datasets.forEach((_,i)=>press($("ce-data"+i),source===i));press($("ce-synthetic"),source===3);
    }
    function choose(i){source=i;angle=0;stretch=1;render();}
    listenData($,"ce",choose);$("ce-synthetic").addEventListener("click",()=>choose(3));
    $("ce-angle").addEventListener("input",()=>{angle=Number($("ce-angle").value);render();});
    $("ce-stretch").addEventListener("input",()=>{stretch=Number($("ce-stretch").value);render();});render();
  }
  function varianceBar(shares,t){
    if(shares[0]===null)return `<p class="note">${t.ceZero}</p>`;
    return `<div class="cov-variance-bar" aria-label="${t.pcaExplained}: ${shares.map(percent).join(" / ")}"><span style="width:${shares[0]*100}%;background:${red}"></span><span style="width:${shares[1]*100}%;background:${green}"></span></div><div class="cov-variance-labels"><span style="color:${red}">1 · ${percent(shares[0])}</span><span style="color:${green}">2 · ${percent(shares[1])}</span></div>`;
  }
  function varianceCurve(svg,C,angle,eg,t){
    const left=41,right=378,top=16,bottom=126,scale=Math.max(eg.total,1e-12);
    const f=a=>{const u=[Math.cos(rad(a)),Math.sin(rad(a))];return dot(u,window.LA.apply(C,u));};
    const p=(a,v)=>[left+(right-left)*a/180,bottom-(bottom-top)*v/scale];
    let out='<rect x="41" y="16" width="337" height="110" fill="#fbfcfe" stroke="#dce4eb"/>';
    for(const a of [0,45,90,135,180]){const x=p(a,0)[0];out+=line([x,top],[x,bottom],"#e3e9ef")+txt(x,142,a+"°");}
    for(const fraction of [0,.5,1]){const y=p(0,scale*fraction)[1];out+=line([left,y],[right,y],"#e3e9ef")+txt(35,y+3,fmt(scale*fraction),"#657587",'text-anchor="end"');}
    const pts=Array.from({length:181},(_,i)=>p(i,f(i)));
    out+=`<polyline points="${pts.map(q=>q.join(",")).join(" ")}" fill="none" stroke="${red}" stroke-width="1.9"/>`;
    const opt=p(0,eg.values[0])[1],q=p(angle,f(angle));
    out+=line([left,opt],[right,opt],green,1.2,'stroke-dasharray="4 3" opacity=".8"');
    out+=line([q[0],q[1]],[q[0],bottom],gold,1.5)+circle(q,4.2,gold,1,'stroke="white" stroke-width="1"');
    svg.innerHTML=out;svg.setAttribute("aria-label",t.pcaCurve+": "+t.pcaCurveCurrent+" "+fmt(f(angle))+"; "+t.pcaCurveMax+" "+fmt(eg.values[0]));
  }
  function pca(root,t,state={}){
    t=t||window.I18N.get("de");
    let source=state.source??2,angle=state.angle??0,standard=state.standard??false,reduced=state.reduced??false,scale=state.scale??1,rho=state.rho??.8;
    root.innerHTML=title(t,"pcaTitle","pcaIntro")+
      `<section class="card input-card cov-input"><div><h2>${t.covDataset}</h2>${dataButtons(t,"pca",true)}<p class="subtle">${t.covSource}</p></div><div class="cov-input-controls">${controls("pca-rho",t.covTarget,-1,1,.05,rho)}${controls("pca-scale",t.covScale,.25,5,.05,scale)}<label class="toggle"><input id="pca-standard" type="checkbox" ${standard?"checked":""}> ${t.pcaStandard}</label></div></section>
       <section class="card diagram-card"><div class="diagram-head"><div><h2>${t.pcaBasis}</h2><p>${t.pcaBasisNote}</p></div><div class="pca-basis-controls">${controls("pca-angle",t.pcaAngle,0,180,"any",angle)}<button class="preset cov-primary" id="pca-optimal" type="button">${t.pcaOptimal}</button></div></div>
       <div class="pca-plot-grid"><section class="stage cov-stage"><h3>${t.pcaOriginal}</h3>${plotSVG("pca-original")}</section><section class="stage cov-stage"><h3>${t.pcaRotated}</h3>${plotSVG("pca-rotated")}</section></div><div class="legend cov-legend"><span><i style="background:${red}"></i>v₁ / x′</span><span><i style="background:${green}"></i>v₂ / y′</span><span><i style="background:${blue}"></i>${t.pcaObservations}</span><span id="pca-projection-key" hidden><i style="background:${gold}"></i>${t.pcaProjection}</span></div>
       <div class="cov-matrices">${matrixBox("pca-c","C")}${matrixBox("pca-v","V")}${matrixBox("pca-d","C′ = VᵀCV")}</div>
       <div class="pca-readouts"><div><h3>${t.pcaExplained}</h3><div class="cov-variance" id="pca-bar"></div><p id="pca-status" class="note"></p></div><div class="cov-stat-pair"><div class="cov-stat"><span>${t.pcaFirstVariance}</span><strong id="pca-var1"></strong></div><div class="cov-stat"><span>${t.pcaRemainingCov}</span><strong id="pca-cov"></strong></div></div></div><div class="pca-curve"><h3>${t.pcaCurve}</h3><svg id="pca-curve" viewBox="0 0 400 154" role="img"></svg><div class="legend cov-legend"><span><i style="background:${gold}"></i>${t.pcaCurveCurrent}</span><span><i style="background:${green}"></i>${t.pcaCurveMax}</span></div></div></section>
       <section class="card matrix-card"><div class="matrix-head"><h2>${t.pcaReduce}</h2><label class="toggle"><input id="pca-reduce" type="checkbox" ${reduced?"checked":""}> ${t.pcaKeepOne}</label></div><p>${t.pcaReduceNote}</p><div id="pca-reduction" ${reduced?"":"hidden"}><div class="cov-stat-pair pca-reduction-stat"><div class="cov-stat"><span>${t.pcaRetained}</span><strong id="pca-retained"></strong></div><div class="cov-stat"><span>${t.pcaRmse}</span><strong id="pca-error"></strong></div></div><p class="note" id="pca-loss"></p></div><p class="note" id="pca-standard-note"></p></section>`;
    const $=id=>root.querySelector("#"+id),left=$("pca-original"),right=$("pca-rotated");
    function activeData(){
      const base=source===3?cloud(rho,40):datasets[source],scaled=base.map(p=>[p[0],p[1]*scale]);
      return standard?standardize2(scaled):{points:stats(scaled).centered,constant:false};
    }
    function render(){
      const {points:ps,constant}=activeData(),st=stats(ps),eg=eigen(st.cov),theta=rad(angle),c=Math.cos(theta),s=Math.sin(theta),u=[c,s],v=[-s,c],wp=coords(ps,theta),after=stats(wp);
      const extent=Math.max(.1,...ps.map(p=>Math.hypot(...p)))*1.15;
      const g=pointScale(ps,[0,0],extent),h=pointScale(wp,[0,0],extent),shares=[after.cov[0][0],after.cov[1][1]].map(x=>eg.total>0?Math.max(0,Math.min(1,x/eg.total)):null);
      let a=grid(g,"x₁","x₂")+axis(g,[0,0],u,red,3,.45)+axis(g,[0,0],v,green,3,.45);
      const len=extent*.75;a+=arrow(g.p([0,0]),g.p(times(u,len)),red)+arrow(g.p([0,0]),g.p(times(v,len)),green);
      a+=txt(...g.p(times(u,len*1.12)),"v₁",red)+txt(...g.p(times(v,len*1.12)),"v₂",green);
      let b=grid(h,"x′","y′")+line(h.p([-extent,0]),h.p([extent,0]),red,3,'opacity=".38"')+line(h.p([0,-extent]),h.p([0,extent]),green,3,'opacity=".38"');
      ps.forEach((p,i)=>{
        if(reduced){
          const projection=times(u,wp[i][0]),q=[wp[i][0],0];
          a+=line(g.p(p),g.p(projection),gold,1,'opacity=".65"')+circle(g.p(projection),3,gold,.9);
          b+=line(h.p(wp[i]),h.p(q),gold,1,'opacity=".65"')+circle(h.p(q),3,gold,.9);
        }
        a+=circle(g.p(p),3.4,blue,reduced?.4:.8);b+=circle(h.p(wp[i]),3.4,blue,reduced?.4:.8);
      });
      left.innerHTML=a;right.innerHTML=b;left.setAttribute("aria-label",t.pcaOriginal);right.setAttribute("aria-label",t.pcaRotated);
      state.source=source;state.angle=angle;state.standard=standard;state.reduced=reduced;state.scale=scale;state.rho=rho;
      $("pca-c").innerHTML=mat(st.cov);$("pca-v").innerHTML=mat([[c,-s],[s,c]]);$("pca-d").innerHTML=mat(after.cov);
      varianceCurve($("pca-curve"),st.cov,angle,eg,t);$("pca-bar").innerHTML=varianceBar(shares,t);$("pca-var1").textContent=fmt(after.cov[0][0]);$("pca-cov").textContent=fmt(after.cov[0][1]);
      const optimal=Math.abs(eg.values[0]-after.cov[0][0])<=1e-8*Math.max(eg.total,1e-12)&&Math.abs(after.cov[0][1])<=1e-8*Math.max(eg.total,1e-12);
      $("pca-status").textContent=eg.total===0?t.ceZero:eg.equal?t.ceEqual:optimal?t.pcaOptimalNote:t.pcaTryNote;
      $("pca-angle").value=angle;$("pca-angle-value").textContent=fmt(angle)+"°";
      $("pca-rho").value=rho;$("pca-rho-value").textContent=fmt(rho);$("pca-scale").value=scale;$("pca-scale-value").textContent=fmt(scale)+"×";
      $("pca-projection-key").hidden=!reduced;$("pca-reduction").hidden=!reduced;
      $("pca-retained").textContent=percent(shares[0]);$("pca-error").textContent=fmt(Math.sqrt(wp.reduce((sum,p)=>sum+p[1]*p[1],0)/wp.length));
      $("pca-loss").textContent=t.pcaLoss.replace("{variance}",percent(shares[1])).replace("{opt}",percent(eg.shares[0]));
      $("pca-standard-note").textContent=standard?(constant?t.pcaConstant:t.pcaStandardNote):t.pcaUnitsNote;
      datasets.forEach((_,i)=>press($("pca-data"+i),source===i));press($("pca-synthetic"),source===3);
    }
    function choose(i){source=i;angle=0;scale=1;render();}
    listenData($,"pca",choose);$("pca-synthetic").addEventListener("click",()=>choose(3));
    $("pca-rho").addEventListener("input",()=>{rho=Number($("pca-rho").value);source=3;render();});
    $("pca-scale").addEventListener("input",()=>{scale=Number($("pca-scale").value);render();});
    $("pca-standard").addEventListener("change",()=>{standard=$("pca-standard").checked;render();});
    $("pca-reduce").addEventListener("change",()=>{reduced=$("pca-reduce").checked;render();});
    $("pca-angle").addEventListener("input",()=>{angle=Number($("pca-angle").value);render();});
    $("pca-optimal").addEventListener("click",()=>{angle=deg(eigen(stats(activeData().points).cov).theta);render();});render();
  }
  window.Demos=window.Demos||{};Object.assign(window.Demos,{covariance,covarianceEigenvectors,pca});
})();

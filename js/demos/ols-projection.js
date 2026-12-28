/* Chapter 5 – simple linear regression as orthogonal projection in R^3. */
(function(){
  "use strict";
  const {olsProjection3:solve}=window.LA;
  const blue="#2466a8",pink="#c21a78",gold="#ba7900",red="#b63842",green="#287a50",grey="#7c8994";
  const e=[1,1,1].map(x=>x/Math.sqrt(3)),f=[-1,0,1].map(x=>x/Math.sqrt(2)),n=[1,-2,1].map(x=>x/Math.sqrt(6)),zero=[0,0,0];
  const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),mul=(v,k)=>v.map(x=>x*k),add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>add(a,mul(b,-1)),norm=v=>Math.hypot(...v),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const fmt=x=>Math.abs(x)<1e-10?"0":Number(x.toPrecision(4)).toString().replace(/-/g,"−");
  const vec=v=>"("+v.map(fmt).join(", ")+")ᵀ";
  const line=(a,b,c,w=1,extra="")=>`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${c}" stroke-width="${w}" ${extra}/>`;
  const text=(p,s,c="#657587",extra="")=>`<text x="${p[0]}" y="${p[1]}" fill="${c}" font-family="Arial,sans-serif" font-size="11" paint-order="stroke" stroke="white" stroke-width="2.8" stroke-linejoin="round" ${extra}>${s}</text>`;
  const circle=(p,r,c,extra="")=>`<circle cx="${p[0]}" cy="${p[1]}" r="${r}" fill="${c}" ${extra}/>`;
  const poly=(ps,c,extra="")=>`<polygon points="${ps.map(p=>p.join(",")).join(" ")}" fill="${c}" ${extra}/>`;
  function arrow(a,b,c,w=2.4,extra=""){
    const d=sub(b,a),l=norm(d);if(l<1)return "";
    const u=mul(d,1/l),v=[-u[1],u[0]],h=Math.min(8,l*.4),base=add(b,mul(u,-h));
    return line(a,b,c,w,extra)+poly([b,add(base,mul(v,h*.45)),add(base,mul(v,-h*.45))],c,extra);
  }
  const slider=(id,label,a,b,value)=>`<label class="cov-control" for="${id}"><span>${label}<strong id="${id}-value"></strong></span><input type="range" id="${id}" min="${a}" max="${b}" step="any" value="${value}"></label>`;
  const legend=(c,label)=>`<span><i style="background:${c}"></i>${label}</span>`;
  const matrix=(M)=>`<span class="matrix-bracket"><span class="ols-matrix" style="grid-template-columns:repeat(${M[0].length},minmax(24px,auto))">${M.flat().map(x=>`<span>${fmt(x)}</span>`).join("")}</span></span>`;
  const point=(svg,event)=>{const m=svg.getScreenCTM();if(!m)return null;const p=svg.createSVGPoint();p.x=event.clientX;p.y=event.clientY;return p.matrixTransform(m.inverse());};
  function olsProjection(root,t,state={}){
    t=t||window.I18N.get("de");
    const initial=[1,4,2],initialBeta=[.5,1];
    let y=(state.y||initial).slice(),beta=(state.beta||initialBeta).slice(),yaw=state.yaw??25,elev=state.elev??28,compare=state.compare??false,drag=null,orbit=null,extent=5;
    root.innerHTML=`<h1>${t.olsTitle}</h1><p class="intro">${t.olsIntro}</p>
      <section class="card input-card ols-input"><div><h2>${t.olsParameters}</h2><p class="subtle">${t.olsParamHelp}</p><div class="ols-controls">${slider("ols-q",t.olsIntercept,-7,7,beta[0])}${slider("ols-m",t.olsSlope,-5,5,beta[1])}</div></div><div class="ols-actions"><button class="preset cov-primary" id="ols-fit" type="button">${t.olsFit}</button><button class="preset" id="ols-perfect" type="button">${t.olsPerfect}</button><button class="preset" id="ols-reset" type="button">${t.olsReset}</button><label class="toggle"><input id="ols-compare" type="checkbox" ${compare?"checked":""}> ${t.olsCompare}</label></div></section>
      <section class="card diagram-card"><div class="diagram-head"><div><h2>${t.olsPerspectives}</h2><p>${t.olsLinkNote}</p></div></div>
        <div class="ols-plot-grid"><section class="stage ols-stage"><h3>${t.olsData}</h3><p class="subtle">${t.olsDrag}</p><svg id="ols-data" viewBox="0 0 400 350" role="img"></svg><div class="ols-y-controls">${[0,1,2].map(i=>slider("ols-y"+i,"y"+["₁","₂","₃"][i],-5,5,y[i])).join("")}</div></section>
        <section class="stage ols-stage"><h3>${t.olsSpace}</h3><p class="subtle">${t.olsOrbit}</p><svg id="ols-space" viewBox="0 0 400 350" role="img"></svg><div class="ols-orbit-controls">${slider("ols-yaw",t.olsAzimuth,-180,180,yaw)}${slider("ols-elev",t.olsElevation,-80,80,elev)}<button id="ols-camera" class="preset" type="button">${t.olsCamera}</button></div></section></div>
        <div class="legend cov-legend">${legend(pink,t.olsObserved)}${legend(blue,t.olsPrediction)}${legend(gold,t.olsResidual)}${legend(red,t.olsPlane)}<span id="ols-opt-key" hidden><i style="background:${green}"></i>${t.olsOptProjection}</span></div>
        <div class="ols-metrics"><div class="cov-stat"><span>${t.olsLoss}</span><strong id="ols-loss"></strong><small>‖y − ŷ‖²₂</small></div><div class="cov-stat" style="--cov-accent:${gold}"><span>${t.olsDistance}</span><strong id="ols-dist"></strong><small>‖y − ŷ‖₂</small></div><div class="cov-stat" id="ols-condition"><span>${t.olsOrthogonal}</span><strong id="ols-status"></strong><small id="ols-status-note"></small></div></div>
      </section>
      <section class="card matrix-card ols-algebra"><div class="matrix-head"><h2>${t.olsNormal}</h2></div><p>${t.olsNormalIntro}</p>
        <div class="ols-equation"><div>${matrix([[1,0],[1,1],[1,2]])}<small>X</small></div><div id="ols-beta"></div><span> = </span><div id="ols-yhat"></div><span class="ols-equation-sep">→</span><div id="ols-y"></div><span> − </span><div id="ols-yhat2"></div><span> = </span><div id="ols-r"></div></div>
        <div class="ols-products"><div class="ols-product" id="ols-product0"><span>1·r₁ + 1·r₂ + 1·r₃</span><strong id="ols-dot0"></strong><small>⟨x₁, r⟩</small></div><div class="ols-product" id="ols-product1"><span>0·r₁ + 1·r₂ + 2·r₃</span><strong id="ols-dot1"></strong><small>⟨x₂, r⟩</small></div></div>
        <p class="ols-normal-eq math">Xᵀ(y − Xβ) = 0 &nbsp; ⇔ &nbsp; XᵀXβ = Xᵀy</p><div class="ols-normal-values math"><span>XᵀXβ = <strong id="ols-lhs"></strong></span><span>Xᵀy = <strong id="ols-rhs"></strong></span></div><p id="ols-kernel" class="note"></p>
        <div id="ols-compare-detail" hidden><h3>${t.olsPythagoras}</h3><p>${t.olsPythNote}</p><div class="ols-loss-sum"><div><small>${t.olsLoss}</small><strong id="ols-pyth-total"></strong></div><span>=</span><div><small>${t.olsMinLoss}</small><strong id="ols-pyth-min"></strong></div><span>+</span><div><small>${t.olsExtraLoss}</small><strong id="ols-pyth-extra"></strong></div></div><div class="ols-loss-bar"><span id="ols-loss-min"></span><span id="ols-loss-extra"></span></div><p class="math">‖y − Xβ‖²₂ = ‖y − H y‖²₂ + ‖H y − Xβ‖²₂</p><p class="note">${t.olsHatNote} H = X(XᵀX)⁻¹Xᵀ.</p></div>
      </section>`;
    const $=id=>root.querySelector("#"+id),left=$("ols-data"),right=$("ols-space");
    function drawData(r){
      if(!drag)extent=Math.max(5.5,...y.map(Math.abs),...r.prediction.map(Math.abs),...(compare?r.projection.map(Math.abs):[]))*1.12;
      const p=(x,z)=>[58+(x+.3)*284/2.6,162-z*133/extent],u=event=>extent*(162-event.y)/133;
      let out='<rect x="58" y="29" width="284" height="266" fill="#fbfcfe" stroke="#dce4eb"/>';
      const step=extent<=7?1:extent<=14?2:5;
      for(let z=Math.ceil(-extent/step)*step;z<=extent;z+=step){const q=p(0,z)[1];out+=line([58,q],[342,q],z===0?"#8799a9":"#e1e8ef",z===0?1.3:.8)+text([49,q+4],fmt(z),grey,'text-anchor="end"');}
      for(let x=0;x<=2;x++){const q=p(x,0)[0];out+=line([q,29],[q,295],"#e1e8ef")+text([q,310],String(x),grey,'text-anchor="middle"');}
      out+=text([350,310],"x")+text([48,21],"y");
      out+='<defs><clipPath id="ols-clip"><rect x="58" y="29" width="284" height="266"/></clipPath></defs><g clip-path="url(#ols-clip)">';
      if(compare&&!r.optimal)out+=line(p(-.3,r.optimum[0]-.3*r.optimum[1]),p(2.3,r.optimum[0]+2.3*r.optimum[1]),green,2,'stroke-dasharray="5 4"');
      out+=line(p(-.3,beta[0]-.3*beta[1]),p(2.3,beta[0]+2.3*beta[1]),blue,2.5);
      y.forEach((z,i)=>{
        const a=p(i,z),b=p(i,r.prediction[i]);out+=line(b,a,gold,2.6);
        out+=circle(b,4,blue,'stroke="white" stroke-width="1"')+circle(a,6,pink,`data-observation="${i}" stroke="white" stroke-width="1.5" cursor="ns-resize"`);
        if(Math.abs(a[1]-b[1])>17)out+=text([a[0]+9,(a[1]+b[1])/2+3],"r"+["₁","₂","₃"][i],gold,'font-weight="700"');
        out+=text([a[0]+8,a[1]-8],"y"+["₁","₂","₃"][i],pink,'font-weight="700"');
      });left.innerHTML=out+"</g>";return {p,u};
    }
    function drawSpace(r){
      const rad=a=>a*Math.PI/180,az=rad(yaw),el=rad(elev),c=Math.cos(az),s=Math.sin(az),ce=Math.cos(el),se=Math.sin(el);
      const plane=(a,b)=>add(mul(e,a),mul(f,b)),all=[y,r.prediction,r.projection,[1,1,1],[0,1,2]];
      const span=Math.max(2.8,...all.map(v=>Math.max(Math.abs(dot(v,e)),Math.abs(dot(v,f)))))*1.16;
      const radius=Math.max(Math.SQRT2*span,...all.map(norm)),k=146/radius;
      const p=v=>{const a=dot(v,e),b=dot(v,f),d=dot(v,n),h=c*a+s*b,z=-s*a+c*b;return [200+k*h,169+k*(se*z-ce*d)];};
      const origin=p(zero),corners=[plane(-span,-span),plane(span,-span),plane(span,span),plane(-span,span)].map(p);
      let out=poly(corners,red,'fill-opacity=".105" stroke="#b63842" stroke-opacity=".5" stroke-width="1.1" data-plane="true"');
      for(const i of [-.5,0,.5]){out+=line(p(plane(i*span,-span)),p(plane(i*span,span)),red,.85,'opacity=".20"')+line(p(plane(-span,i*span)),p(plane(span,i*span)),red,.85,'opacity=".20"');}
      for(let i=0;i<3;i++){const v=zero.slice();v[i]=radius*.85;out+=line(p(mul(v,-.6)),p(v),grey,1,'opacity=".48"')+arrow(origin,p(v),grey,1,'opacity=".7"')+text(add(p(v),[5,-5]),["y₁","y₂","y₃"][i],grey);}
      out+=text(add(corners[0],[7,-7]),"C(X)",red,'font-weight="700"');
      // Draw the actual columns, not an orthogonal replacement basis.
      for(const [i,v] of [[0,[1,1,1]],[1,[0,1,2]]]){const q=p(v);out+=arrow(origin,q,red,1.65,'opacity=".68"')+text(add(q,i===0?[-13,12]:[4,-7]),i===0?"x₁":"x₂",red);}
      const a=p(y),b=p(r.prediction),h=p(r.projection);
      if(compare&&!r.optimal){
        out+=arrow(origin,h,green,2,'opacity=".85"')+line(h,a,green,2,'stroke-dasharray="4 3"')+line(b,h,green,2,'stroke-dasharray="4 3"')+circle(h,4,green)+text(add(h,[7,13]),"Hy",green,'font-weight="700"');
      }
      out+=arrow(origin,b,blue,2.7)+arrow(origin,a,pink,2.7)+arrow(b,a,gold,2.8);
      if(norm(r.residual)>1e-8)out+=text(add(mul(add(a,b),.5),[8,-7]),"r",gold,'font-weight="700"');
      if((compare||r.optimal)&&norm(r.normalResidual)>1e-8){
        const side=norm(r.inPlane)>1e-8?mul(r.inPlane,-1/norm(r.inPlane)):f,normal=mul(r.normalResidual,1/norm(r.normalResidual)),l=Math.min(span*.12,norm(r.normalResidual)*.38);
        const q=add(r.projection,mul(side,l)),w=add(q,mul(normal,l)),z=add(r.projection,mul(normal,l));out+=line(p(q),p(w),green,1.5)+line(p(w),p(z),green,1.5);
      }
      out+=circle(origin,3,"#303a43")+text(add(origin,[-12,14]),"O","#303a43");
      if(norm(r.residual)<1e-8){out+=circle(b,5,blue,'stroke="#c21a78" stroke-width="2"')+text(add(a,[7,-9]),"y = ŷ",pink,'font-weight="700"');}
      else {out+=circle(a,4,pink)+circle(b,4,blue)+text(add(a,[7,-9]),"y",pink,'font-weight="700"')+text(add(b,[7,15]),"ŷ = Xβ",blue,'font-weight="700"');}
      right.innerHTML=out;
    }
    let dataMap;
    function render(){
      const r=solve(y,beta);state.y=y.slice();state.beta=beta.slice();state.yaw=yaw;state.elev=elev;state.compare=compare;
      dataMap=drawData(r);drawSpace(r);
      left.setAttribute("aria-label",t.olsData+": "+vec(y));right.setAttribute("aria-label",t.olsSpace+": "+vec(r.prediction));
      for(const [id,val] of [["ols-q",beta[0]],["ols-m",beta[1]],...y.map((v,i)=>["ols-y"+i,v]),["ols-yaw",yaw],["ols-elev",elev]]){$(id).value=val;$(id+"-value").textContent=fmt(val)+(id==="ols-yaw"||id==="ols-elev"?"°":"");}
      $("ols-loss").textContent=fmt(r.loss);$("ols-dist").textContent=fmt(Math.sqrt(r.loss));$("ols-condition").setAttribute("data-optimal",String(r.optimal));
      $("ols-status").textContent=r.optimal?t.olsYes:t.olsNo;$("ols-status-note").textContent=r.optimal?t.olsOptimalNote:t.olsTryNote;
      for(const [id,v,label] of [["ols-beta",beta,"β = (q, m)ᵀ"],["ols-yhat",r.prediction,"ŷ"],["ols-y",y,"y"],["ols-yhat2",r.prediction,"ŷ"],["ols-r",r.residual,"r"]])$(id).innerHTML=matrix(v.map(x=>[x]))+`<small>${label}</small>`;
      r.products.forEach((v,i)=>{$("ols-dot"+i).textContent=fmt(v);$("ols-product"+i).setAttribute("data-zero",String(Math.abs(v)<=1e-9*Math.max(1,norm(y),norm(r.prediction))));});
      $("ols-lhs").textContent=vec(r.lhs);$("ols-rhs").textContent=vec(r.rhs);$("ols-kernel").textContent=r.optimal?t.olsKernelYes:t.olsKernelNo;
      $("ols-opt-key").hidden=!compare;$("ols-compare-detail").hidden=!compare;$("ols-compare").checked=compare;
      $("ols-pyth-total").textContent=fmt(r.loss);$("ols-pyth-min").textContent=fmt(r.minLoss);$("ols-pyth-extra").textContent=fmt(r.excess);
      $("ols-loss-min").style.width=(r.loss>1e-16?clamp(100*r.minLoss/r.loss,0,100):0)+"%";$("ols-loss-extra").style.width=(r.loss>1e-16?clamp(100*r.excess/r.loss,0,100):0)+"%";
    }
    const on=(id,event,fn)=>$(id).addEventListener(event,fn);
    for(const [i,id] of ["ols-q","ols-m"].entries())on(id,"input",()=>{beta[i]=Number($(id).value);render();});
    for(let i=0;i<3;i++)on("ols-y"+i,"input",()=>{y[i]=Number($("ols-y"+i).value);render();});
    on("ols-yaw","input",()=>{yaw=Number($("ols-yaw").value);render();});on("ols-elev","input",()=>{elev=Number($("ols-elev").value);render();});
    on("ols-fit","click",()=>{beta=solve(y,beta).optimum;compare=true;render();});
    on("ols-perfect","click",()=>{y=[-1,1,3];render();});
    on("ols-reset","click",()=>{y=initial.slice();beta=initialBeta.slice();compare=false;yaw=25;elev=28;render();});
    on("ols-camera","click",()=>{yaw=25;elev=28;render();});on("ols-compare","change",()=>{compare=$("ols-compare").checked;render();});
    left.addEventListener("pointerdown",ev=>{if(ev.button!==0)return;const q=point(left,ev);if(!q)return;const d=y.map((v,i)=>norm(sub(dataMap.p(i,v),[q.x,q.y]))),idx=d.indexOf(Math.min(...d));if(d[idx]>15)return;drag={id:ev.pointerId,idx};left.setPointerCapture(ev.pointerId);ev.preventDefault();});
    left.addEventListener("pointermove",ev=>{if(!drag||drag.id!==ev.pointerId)return;const q=point(left,ev);if(!q)return;y[drag.idx]=clamp(Math.round(dataMap.u(q)*100)/100,-5,5);render();});
    right.addEventListener("pointerdown",ev=>{if(ev.button!==0)return;const q=point(right,ev);if(!q)return;orbit={id:ev.pointerId,x:q.x,y:q.y,yaw,elev};right.setPointerCapture(ev.pointerId);ev.preventDefault();});
    right.addEventListener("pointermove",ev=>{if(!orbit||orbit.id!==ev.pointerId)return;const q=point(right,ev);if(!q)return;yaw=((orbit.yaw+(q.x-orbit.x)*.65+540)%360+360)%360-180;elev=clamp(orbit.elev+(q.y-orbit.y)*.45,-80,80);render();});
    for(const name of ["pointerup","pointercancel","lostpointercapture"]){left.addEventListener(name,ev=>{if(drag?.id===ev.pointerId){drag=null;render();}});right.addEventListener(name,ev=>{if(orbit?.id===ev.pointerId)orbit=null;});}
    render();
  }
  window.Demos=window.Demos||{};window.Demos.olsProjection=olsProjection;
})();

/* Dependency-free real 2×2 linear algebra. Matrices are arrays of rows. */
(function (root) {
  "use strict";
  const identity = () => [[1,0],[0,1]];
  const transpose = M => [[M[0][0], M[1][0]], [M[0][1], M[1][1]]];
  const apply = (M, v) => [M[0][0]*v[0]+M[0][1]*v[1], M[1][0]*v[0]+M[1][1]*v[1]];
  const multiply = (A,B) => transpose(transpose(B).map(v=>apply(A,v)));
  const det = M => M[0][0]*M[1][1]-M[0][1]*M[1][0];
  const norm = v => Math.hypot(...v);
  const clean = x => Math.abs(x)<1e-13 ? 0 : x;
  const dot = (u,v) => u[0]*v[0]+u[1]*v[1];
  const cross = (u,v) => u[0]*v[1]-u[1]*v[0];
  // Chapter 2, equation (2.15): the two branches of O(2).
  function orthogonalMatrix2(theta,sign=1){
    if(!Number.isFinite(theta)||![1,-1].includes(sign))throw new RangeError("Expected finite angle and sign ±1");
    const c=clean(Math.cos(theta)),s=clean(Math.sin(theta));
    return sign===1?[[c,-s],[s,c]]:[[c,s],[s,-c]];
  }
  function orthogonality2(A,tolerance=1e-10){
    const gram=multiply(transpose(A),A),determinant=det(A);
    const error=Math.max(...gram.flatMap((row,i)=>row.map((x,j)=>Math.abs(x-(i===j?1:0)))));
    const orthogonal=error<=tolerance;
    const kind=orthogonal?(determinant>0?"rotation":"reflection"):"general";
    const theta=orthogonal?((Math.atan2(A[1][0],A[0][0])+2*Math.PI)%(2*Math.PI)):null;
    return {gram,determinant,error,orthogonal,kind,theta,columnLengths:[Math.hypot(A[0][0],A[1][0]),Math.hypot(A[0][1],A[1][1])],columnDot:gram[0][1]};
  }
  function vectorPairMetrics(u,v){
    const lengths=[norm(u),norm(v)],inner=dot(u,v),area=Math.abs(cross(u,v));
    const unit=lengths.every(x=>x>0)?[u.map(x=>x/lengths[0]),v.map(x=>x/lengths[1])]:null;
    const angle=unit?Math.atan2(Math.abs(cross(...unit)),dot(...unit))*180/Math.PI:null;
    return {lengths,inner,angle,distance:norm([u[0]-v[0],u[1]-v[1]]),area};
  }
  function svd2(A) {
    if (!A.every(row=>row.length===2 && row.every(Number.isFinite)) || A.length!==2) throw new TypeError("Expected a finite real 2×2 matrix");
    const scale = Math.max(...A.flat().map(Math.abs));
    if (scale===0) return {U:identity(), S:[[0,0],[0,0]], VT:identity(), singularValues:[0,0]};
    const B = A.map(row=>row.map(x=>x/scale));
    const [[a,b],[c,d]]=B;
    // Principal eigenvector of BᵀB; atan2 also covers aligned and repeated cases.
    const theta=0.5*Math.atan2(2*(a*b+c*d),a*a+c*c-b*b-d*d);
    const v1=[Math.cos(theta),Math.sin(theta)], v2=[-v1[1],v1[0]];
    const w=apply(B,v1), s1=norm(w);
    const u1=w.map(x=>x/s1);
    // Use a perpendicular second column to enforce orthogonality, with sign
    // chosen from the determinant. This handles reflections and rank deficiency.
    const determinant=det(B);
    const sign=determinant<0?-1:1;
    const u2=[-sign*u1[1],sign*u1[0]];
    const s2=Math.min(s1,Math.abs(determinant)/s1);
    const singularValues=[s1*scale,s2*scale];
    return {U:transpose([u1,u2]),S:[[singularValues[0],0],[0,singularValues[1]]],VT:[v1,v2],singularValues};
  }
  // Numerical fundamental subspaces, using the same relative cutoff as the SVD demo.
  function fundamentalSpaces(A, relativeTolerance=1e-10) {
    const {U,VT,singularValues:[s1,s2]}=svd2(A);
    const rank=s1===0?0:s2<=relativeTolerance*s1?1:2;
    const unit=v=>v.map(clean);
    const basis=(dim,v)=>dim===2?identity():dim===1?[unit(v)]:[];
    const [u1,u2]=transpose(U),[v1,v2]=VT;
    return {rank, kernel:basis(2-rank,v2), image:basis(rank,u1),
      rowSpace:basis(rank,v1), leftNullSpace:basis(2-rank,u2), singularValues:[s1,s2]};
  }
  // Real 2×2 eigenproblem. Complex conjugates are returned without real bases.
  function eigen2(A) {
    const scale=Math.max(...A.flat().map(Math.abs));
    if(scale===0)return {kind:"scalar",trace:0,determinant:0,values:[{re:0,im:0,m:2,d:2,basis:identity()}]};
    const [[a,b],[c,d]]=A.map(row=>row.map(x=>x/scale));
    const tr=a+d, determinant=a*d-b*c, delta=a-d;
    const discriminant=delta*delta+4*b*c;
    const discTol=32*Number.EPSILON*(delta*delta+Math.abs(4*b*c));
    const base={trace:tr*scale,determinant:det(A)};
    function real(re,m,scalar=false){
      let basis;
      if(scalar)basis=identity();
      else {
        // The perpendicular to the larger row of A−λI spans its 1D nullspace.
        const r1=[a-re,b],r2=[c,d-re],r=norm(r1)>=norm(r2)?r1:r2;
        const n=norm(r);
        const v=n===0?[1,0]:[-r[1]/n,r[0]/n];
        if(v[0]<0||(v[0]===0&&v[1]<0)){v[0]*=-1;v[1]*=-1;}
        basis=[v.map(clean)];
      }
      return {re:re*scale,im:0,m,d:basis.length,basis};
    }
    if(discriminant < -discTol){
      const re=tr*scale/2,im=Math.sqrt(-discriminant)*scale/2;
      return {...base,kind:"complex",values:[{re,im,m:1,d:1,basis:[]},{re,im:-im,m:1,d:1,basis:[]}]};
    }
    if(Math.abs(discriminant)<=discTol){
      const scalar=a===d&&b===0&&c===0;
      return {...base,kind:scalar?"scalar":"repeated",values:[real(tr/2,2,scalar)]};
    }
    // Use the larger-magnitude root and product relation to avoid cancellation.
    const q=(tr+(tr>=0?1:-1)*Math.sqrt(discriminant))/2;
    const other=q===0?(tr-q):determinant/q;
    return {...base,kind:"distinct",values:[q,other].sort((x,y)=>y-x).map(x=>real(x,1))};
  }
  // Scale-independent collinearity check for a nonzero vector.
  function eigenProbe(A,v,tolerance=1e-8){
    const length=norm(v);
    if(length===0)return {image:[0,0],lambda:null,isEigen:false,zero:true,angle:null};
    const image=apply(A,v),out=norm(image),scale=Math.max(...A.flat().map(Math.abs));
    const unit=v.map(x=>x/length);
    const projection=unit[0]*image[0]+unit[1]*image[1];
    const cross=unit[0]*image[1]-unit[1]*image[0];
    const floor=64*Number.EPSILON*scale*length;
    const zero=out<=floor;
    return {image,lambda:projection/length,isEigen:Math.abs(cross)<=tolerance*out+floor,
      zero,angle:zero?null:Math.atan2(Math.abs(cross),projection)*180/Math.PI};
  }
  // ||A||₂ = max_{||x||₂=1} ||Ax||₂ = sqrt(µ_max(AᵀA)).
  function spectralNorm2(A){
    const {VT,singularValues:[s1,s2]}=svd2(A);
    const allDirections=s1===0||Math.abs(s1-s2)<=64*Number.EPSILON*s1;
    const maximizer=allDirections?[1,0]:VT[0].map(clean);
    return {value:s1,minimum:s2,muMax:s1*s1,muMin:s2*s2,gram:multiply(transpose(A),A),
      maximizer,image:apply(A,maximizer),allDirections};
  }
  // The ℓp expression is a norm only for p≥1, including the ∞ limit.
  function lpMeasure(v,p){
    if(!(p>0))throw new RangeError("p must be positive");
    const max=Math.max(...v.map(Math.abs),0);
    if(max===0||p===Infinity)return max;
    return max*Math.pow(v.reduce((sum,x)=>sum+Math.pow(Math.abs(x)/max,p),0),1/p);
  }
  function lpUnitBoundary(p,segments=720){
    if(!(p>0))throw new RangeError("p must be positive");
    if(p===Infinity)return [[1,1],[-1,1],[-1,-1],[1,-1],[1,1]];
    // Power parameterization resolves the sharp cusps for p<1.
    // Radial parameterization resolves the rounded square for p>2.
    const count=Math.max(4,Math.ceil(segments/4)*4);
    return Array.from({length:count+1},(_,i)=>{
      const theta=i*2*Math.PI/count;
      const v=[Math.cos(theta),Math.sin(theta)].map(clean);
      if(p<=2)return v.map(x=>Math.sign(x)*Math.pow(Math.abs(x),2/p));
      const r=1/lpMeasure(v,p);return v.map(x=>x*r);
    });
  }
  // Chapter 3: empirical covariance with denominator n−1 (script eq. 3.15).
  function covariance2(points){
    if(points.length<2)throw new RangeError("At least two observations required");
    const n=points.length,origin=points[0],offset=[0,0];
    for(const p of points){offset[0]+=(p[0]-origin[0])/n;offset[1]+=(p[1]-origin[1])/n;}
    const mean=[origin[0]+offset[0],origin[1]+offset[1]];
    const centered=points.map(p=>[p[0]-mean[0],p[1]-mean[1]]);
    const a=centered.reduce((s,p)=>s+p[0]*p[0],0)/(n-1);
    const b=centered.reduce((s,p)=>s+p[0]*p[1],0)/(n-1);
    const d=centered.reduce((s,p)=>s+p[1]*p[1],0)/(n-1);
    const sd=[Math.sqrt(a),Math.sqrt(d)],r=sd.every(x=>x>0)?Math.max(-1,Math.min(1,b/(sd[0]*sd[1]))):null;
    return {mean,centered,cov:[[a,b],[b,d]],sd,r,correlation:[[sd[0]>0?1:null,r],[r,sd[1]>0?1:null]]};
  }
  function covarianceEigen2(C){
    const [[a,b],[,d]]=C;
    const theta=.5*Math.atan2(2*b,a-d);
    const v1=[Math.cos(theta),Math.sin(theta)],v2=[-v1[1],v1[0]];
    const values=[v1,v2].map(v=>Math.max(0,dot(v,apply(C,v))));
    const total=a+d,equal=Math.abs(values[0]-values[1])<=1e-10*Math.max(total,Number.MIN_VALUE);
    return {theta,basis:[v1,v2],values,total,equal,shares:values.map(x=>total>0?x/total:null)};
  }
  const coordinates2=(points,theta)=>{
    const c=Math.cos(theta),s=Math.sin(theta);
    return points.map(p=>[c*p[0]+s*p[1],-s*p[0]+c*p[1]]);
  };
  function standardize2(points){
    const {centered,sd}=covariance2(points);
    return {points:centered.map(p=>p.map((x,i)=>sd[i]>0?x/sd[i]:0)),constant:sd.some(x=>x===0)};
  }
  function correlatedCloud2(r,n=40){
    if(!Number.isFinite(r)||Math.abs(r)>1||!Number.isInteger(n)||n<3)throw new RangeError("Invalid correlation or sample size");
    // Fixed Gaussian-like samples, centered and orthonormalized for an exact empirical target r.
    let seed=13571;const random=()=>{seed=(1664525*seed+1013904223)>>>0;return (seed+.5)/2**32;};
    const raw=Array.from({length:n},()=>{const mag=Math.sqrt(-2*Math.log(random())),a=2*Math.PI*random();return [mag*Math.cos(a),mag*Math.sin(a)];});
    const {centered,sd}=covariance2(raw);
    const x=centered.map(p=>p[0]/sd[0]),z=centered.map(p=>p[1]);
    const beta=x.reduce((sum,v,i)=>sum+v*z[i],0)/(n-1);
    const orth=z.map((v,i)=>v-beta*x[i]),sigma=Math.sqrt(orth.reduce((sum,v)=>sum+v*v,0)/(n-1));
    return x.map((v,i)=>[v,r*v+Math.sqrt(Math.max(0,1-r*r))*orth[i]/sigma]);
  }
  // Chapter 5: three observations at x = 0, 1, 2, with intercept q and slope m.
  function olsProjection3(y,beta){
    if(y.length!==3||beta.length!==2||![...y,...beta].every(Number.isFinite))throw new RangeError("Expected three observations and two parameters");
    const [q,m]=beta,mean=(y[0]+y[1]+y[2])/3,slope=(y[2]-y[0])/2;
    const optimum=[mean-slope,slope],predict=([a,b])=>[a,a+b,a+2*b];
    const prediction=predict(beta),projection=predict(optimum),sub=(a,b)=>a.map((v,i)=>v-b[i]);
    const residual=sub(y,prediction),normalResidual=sub(y,projection),inPlane=sub(projection,prediction);
    const square=v=>v.reduce((s,x)=>s+x*x,0),products=[residual.reduce((s,x)=>s+x,0),residual[1]+2*residual[2]];
    const rhs=[y.reduce((s,x)=>s+x,0),y[1]+2*y[2]],lhs=[3*q+3*m,3*q+5*m];
    const loss=square(residual),minLoss=square(normalResidual),excess=square(inPlane);
    return {prediction,projection,optimum,residual,normalResidual,inPlane,products,rhs,lhs,loss,minLoss,excess,optimal:Math.hypot(...products)<=1e-9*Math.max(1,Math.hypot(...y),Math.hypot(...prediction))};
  }
  const api={olsProjection3,covariance2,covarianceEigen2,coordinates2,standardize2,correlatedCloud2,identity,transpose,apply,multiply,det,norm,clean,dot,cross,orthogonalMatrix2,orthogonality2,vectorPairMetrics,svd2,fundamentalSpaces,eigen2,eigenProbe,spectralNorm2,lpMeasure,lpUnitBoundary};
  if (typeof module!=="undefined" && module.exports) module.exports=api;
  else root.LA=api;
})(typeof globalThis!=="undefined"?globalThis:this);

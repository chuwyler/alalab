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
  const api={identity,transpose,apply,multiply,det,norm,clean,svd2,fundamentalSpaces,eigen2,eigenProbe,spectralNorm2};
  if (typeof module!=="undefined" && module.exports) module.exports=api;
  else root.LA=api;
})(typeof globalThis!=="undefined"?globalThis:this);

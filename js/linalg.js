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
  const api={identity,transpose,apply,multiply,det,norm,clean,svd2,fundamentalSpaces};
  if (typeof module!=="undefined" && module.exports) module.exports=api;
  else root.LA=api;
})(typeof globalThis!=="undefined"?globalThis:this);

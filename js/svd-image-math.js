/* Static-image SVD data format and rank-k reconstruction. */
(function(root){
  "use strict";
  function decodeParts(parts,m,n){
    const stride=m+n+1,rank=Math.min(m,n),factors=[],singular=new Float64Array(rank);
    for(const bytes of parts){
      if(bytes.byteLength%(4*stride)!==0)throw Error("Invalid SVD factor file length");
      const v=new DataView(bytes);
      for(let i=0;i<bytes.byteLength/(4*stride);i++){
        const j=factors.length;if(j>=rank)throw Error("Too many SVD factors");
        const offset=i*stride*4,sigma=v.getFloat32(offset,true);
        const u=new Float32Array(m),w=new Float32Array(n);
        for(let a=0;a<m;a++)u[a]=v.getFloat32(offset+4*(1+a),true);
        for(let b=0;b<n;b++)w[b]=v.getFloat32(offset+4*(1+m+b),true);
        if(!Number.isFinite(sigma)||sigma<0||(j>0&&sigma>singular[j-1])||!u.every(Number.isFinite)||!w.every(Number.isFinite))throw Error("Invalid singular triplet");
        singular[j]=sigma;factors.push({sigma,u,v:w});
      }
    }
    if(factors.length!==rank)throw Error("Incomplete SVD factors");
    const tail=new Float64Array(rank+1);
    for(let i=rank-1;i>=0;i--)tail[i]=tail[i+1]+singular[i]*singular[i];
    return {m,n,rank,factors,singular,tail};
  }
  function rankMetrics(data,k){
    const {m,n,rank,tail}=data;
    if(!Number.isInteger(k)||k<0||k>rank)throw RangeError("Invalid rank");
    const original=m*n,stored=k*(m+n+1),error=Math.sqrt(tail[k]),relative=tail[0]>0?Math.sqrt(tail[k]/tail[0]):0;
    return {original,stored,ratio:stored?original/stored:Infinity,savings:1-stored/original,error,relative,energy:tail[0]>0?1-tail[k]/tail[0]:1,breakEven:Math.floor(original/(m+n+1))};
  }
  function makeReconstructor(data){
    const {m,n,factors,rank}=data,pixels=new Float64Array(m*n);let current=0;
    function term(i,sign){
      const {sigma,u,v}=factors[i],a=sigma*sign;
      for(let row=0;row<m;row++){
        const scale=a*u[row],off=row*n;
        for(let col=0;col<n;col++)pixels[off+col]+=scale*v[col];
      }
    }
    return {setRank(k){
      if(!Number.isInteger(k)||k<0||k>rank)throw RangeError("Invalid rank");
      if(k===0||Math.abs(k-current)>k){pixels.fill(0);current=0;}
      while(current<k){term(current,1);current++;}
      while(current>k){current--;term(current,-1);}
      return pixels;
    }};
  }
  const api={decodeParts,rankMetrics,makeReconstructor};
  if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.SVDImageMath=api;
})(typeof globalThis!=="undefined"?globalThis:this);

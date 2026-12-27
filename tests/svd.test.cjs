const assert=require('node:assert/strict');
const {svd2,multiply,transpose,det}=require('../js/linalg.js');
const I=[[1,0],[0,1]];
function error(A,B){return Math.max(...A.flat().map((x,i)=>Math.abs(x-B.flat()[i])));}
function check(A){
  const {U,S,VT,singularValues:[s1,s2]}=svd2(A);
  const scale=Math.max(1,...A.flat().map(Math.abs));
  assert.ok(error(multiply(multiply(U,S),VT),A)<1e-12*scale,JSON.stringify(A));
  assert.ok(error(multiply(transpose(U),U),I)<1e-12);
  assert.ok(error(multiply(VT,transpose(VT)),I)<1e-12);
  assert.ok(s1>=s2&&s2>=0);
  assert.ok(Math.abs(s1*s2-Math.abs(det(A)))<1e-12*scale*scale);
}
const cases=[I,[[2,1],[1,1]],[[0,-1],[1,0]],[[-1,0],[0,1]],[[2,1],[0,0]],[[0,0],[0,0]],[[0,0],[0,4]],[[1,1],[1,1]],[[1,1],[1,1+1e-12]],[[3,-7],[2,5]],[[1e-100,0],[0,1e-110]]];
cases.forEach(check);
let seed=12345;const rand=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/2**32*200-100;};
for(let i=0;i<5000;i++)check([[rand(),rand()],[rand(),rand()]]);
console.log('Passed '+(cases.length+5000)+' SVD factorization, orthogonality, determinant and ordering checks.');

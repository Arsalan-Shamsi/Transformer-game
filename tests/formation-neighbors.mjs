import assert from 'node:assert/strict';
import {createFormationNeighbors} from '../dist/formation-neighbors.js';
const clone=entries=>entries.map(e=>({...e,root:{position:{...e.root.position}}}));
const radius=(a,b)=>a.titan||b.titan?a.radius+b.radius+4:a.giant||b.giant?16:4;
function separate(p,other,r){let dx=p.x-other.x,dz=p.z-other.z;if(dx*dx+dz*dz>=r*r)return;let d=Math.hypot(dx,dz);if(d<.001){dx=1;dz=0;d=1;}p.x=other.x+dx/d*r;p.z=other.z+dz/d*r;}
function repel(p,q,r,wanted){const dx=p.x-q.x,dz=p.z-q.z;if(dx*dx+dz*dz>=(r+3)*(r+3))return;const d=Math.hypot(dx,dz);if(d>.001){const f=(r+3-d)*7;wanted.x+=dx/d*f+dz/d*f*.5;wanted.z+=dz/d*f-dx/d*f*.5;}}
function run(reference,fast,index,frames){
 for(let frame=0;frame<frames;frame++){
  index.rebuild(fast);
  for(let i=0;i<reference.length;i++){
   const a=reference[i],b=fast[i],va={x:Math.sin(i*.17+frame*.03)*5,z:Math.cos(i*.23+frame*.03)*5},vb={...va};
   for(const other of reference)if(other!==a&&Math.abs(a.root.position.y-other.root.position.y)<5)repel(a.root.position,other.root.position,radius(a,other),va);
   for(const other of index.near(b,3))if(Math.abs(b.root.position.y-other.root.position.y)<5)repel(b.root.position,other.root.position,radius(b,other),vb);
   assert.deepEqual(vb,va,'repulsion must preserve floating-point accumulation order');
   for(const [entry,v]of [[a,va],[b,vb]]){entry.root.position.x+=v.x*.025;entry.root.position.z+=v.z*.025;}
   for(const other of reference)if(other!==a&&Math.abs(a.root.position.y-other.root.position.y)<5)separate(a.root.position,other.root.position,radius(a,other));
   index.move(b);index.separate(b,other=>{if(Math.abs(b.root.position.y-other.root.position.y)<5)separate(b.root.position,other.root.position,radius(b,other));});
   assert.deepEqual(b.root.position,a.root.position,'ordered pushes, including new cells and Titans, must match the full scan');
   for(const entry of [a,b]){entry.root.position.x=Math.max(-6500,Math.min(14500,entry.root.position.x));entry.root.position.z=Math.max(-6500,Math.min(6500,entry.root.position.z));}index.move(b);
  }
 }
}
let seed=419;const random=()=>{seed=seed*16807%2147483647;return(seed-1)/2147483646;};
const crowded=Array.from({length:125},(_,i)=>({giant:i%11===0,titan:i<4,radius:i<4?50+i*40:i%11===0?16:3.5,root:{position:{x:i%5===0?0:random()*220-110,y:i%13===0?9:0,z:i%5===0?0:random()*220-110}}}));
run(clone(crowded),clone(crowded),createFormationNeighbors(),100);
// Chained pushes cross several cells and must discover later roster entries.
const chain=Array.from({length:25},(_,i)=>({giant:true,titan:false,radius:16,root:{position:{x:i*13,y:0,z:0}}}));run(clone(chain),clone(chain),createFormationNeighbors({cellSize:8}),80);
const spread=Array.from({length:200},(_,i)=>({giant:i%9===0,titan:i<4,radius:i<4?110:3.5,root:{position:{x:(i%20)*50-500,y:0,z:Math.floor(i/20)*50-250}}})),index=createFormationNeighbors();run(clone(spread),clone(spread),index,20);
assert(index.stats.candidates<200*199*2*20*.35,'sparse formations avoid most peer checks');
console.log('PASS: exact repulsion/separation parity for dense, coincident, airborne, giant and Titan formations, chained pushes across cells, roster order and world clamping; sparse formations skip most pairs.');

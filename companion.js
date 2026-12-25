(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.Companions=api;})(typeof window==='object'?window:this,function(){
'use strict';
const STEP=.25,N=1440,MAX=30,EPS=1e-9;
const norm=a=>(a%360+360)%360;
function maxGap(angles){const a=angles.map(norm).sort((x,y)=>x-y);if(a.length<2)return 360;return Math.max(a[0]+360-a.at(-1),...a.slice(1).map((v,i)=>v-a[i]));}
function boundary(x,y,r){const a=[x,50-x,y,24-y].map(d=>d<=r+EPS);return !a.some(Boolean)?'Interior':(a[0]||a[1])&&(a[2]||a[3])?'Corner':'Edge';}
function candidateSet(trees,i,filter=()=>true){const t=trees[i];return trees.map((v,j)=>({i:j,t:v,d:Math.hypot(v.x-t.x,v.y-t.y),angle:norm(Math.atan2(v.y-t.y,v.x-t.x)*180/Math.PI)})).filter(v=>v.i!==i&&v.d>1e-12&&v.t.x>=-EPS&&v.t.x<=50+EPS&&v.t.y>=-EPS&&v.t.y<=24+EPS&&filter(v.t)).sort((a,b)=>a.d-b.d||a.t.id.localeCompare(b.t.id,'en',{numeric:true}));}
// Same 0.25-degree feasible-bin definition as v14. Runs allow rapid evaluation of many six-stem combinations.
function arcRuns(t,r){const mask=Array.from({length:N},(_,i)=>{const a=(i+.5)*STEP*Math.PI/180,x=t.x+r*Math.cos(a),y=t.y+r*Math.sin(a);return x>=-EPS&&x<=50+EPS&&y>=-EPS&&y<=24+EPS;});const first=mask.indexOf(false);if(first<0)return 'full';const runs=[];let start=-1;for(let j=1;j<=N;j++){let i=first+j;if(mask[i%N]){if(start<0)start=i;}else if(start>=0){runs.push([start,i-1]);start=-1;}}return runs;}
function effectiveGap(angles,runs){if(!angles.length)return 360;if(runs===null)return maxGap(angles);const bins=[...new Set(angles.map(a=>Math.floor(norm(a)/STEP)%N))];if(runs==='full'){const a=bins.sort((x,y)=>x-y);return a.length<2?360:Math.max(a[0]+N-a.at(-1),...a.slice(1).map((v,i)=>v-a[i]))*STEP;}let longest=0;for(const [s,e] of runs){const cuts=bins.flatMap(i=>[i,i+N]).filter(i=>i>=s&&i<=e).sort((a,b)=>a-b);let prev=s-1;for(const i of cuts){longest=Math.max(longest,i-prev-1);prev=i;}longest=Math.max(longest,e-prev);}return Math.min(360,(longest+1)*STEP);}
function analyse(trees,i,filter=()=>true,balanced=true){const c=candidateSet(trees,i,filter),t=trees[i];const radius=c[Math.min(5,c.length-1)]?.d??0, status=boundary(t.x,t.y,radius),runs=status==='Interior'?null:arcRuns(t,radius);
 const metrics=list=>{const angles=list.map(v=>v.angle),raw=maxGap(angles),effective=effectiveGap(angles,runs);return {friends:list,raw,effective,pass:list.length===6&&effective<=180+1e-7,boundary:status,radius};};
 const baseline=metrics(c.slice(0,6));if(!balanced||c.length<6||baseline.pass)return {...baseline,pool:Math.min(c.length,6),baselineGap:baseline.effective,selection:balanced?(baseline.pass?'valid':'insufficient'):'distance'};
 let best=null, bestScore=null, limit=Math.min(MAX,c.length);
 // At each expanded pool test combinations containing the newest candidate.
 const compare=(a,b)=>{for(let j=0;j<a.length;j++){if(a[j]<b[j])return -1;if(a[j]>b[j])return 1;}return 0;};
 for(let pool=7;pool<=limit;pool++){const newest=pool-1;best=null;bestScore=null;const evaluate=ids=>{const list=[...ids,newest].map(j=>c[j]);const result=metrics(list);if(!result.pass)return;const score=[list.reduce((v,q)=>v+q.d,0),list.at(-1).d,result.effective,result.raw,...list.map(q=>q.t.id)];if(!best||compare(score,bestScore)<0){best=result;bestScore=score;}};const recurse=(start,ids)=>{if(ids.length===5){evaluate(ids);return;}for(let j=start;j<=newest-(5-ids.length);j++)recurse(j+1,[...ids,j]);};recurse(0,[]);if(best)return {...best,pool,baselineGap:baseline.effective,selection:'valid'};}
 return {...baseline,pool:limit,baselineGap:baseline.effective,selection:'no valid set'};
}
return {maxGap,boundary,arcRuns,effectiveGap,candidateSet,analyse};
});

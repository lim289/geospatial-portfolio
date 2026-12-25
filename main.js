'use strict';
const plots=window.PLOTS, $=id=>document.getElementById(id);
const canvas=$('forest'),ctx=canvas.getContext('2d');
let pi=0,az=-0.50,el=0.58,zoom=1,mode='orbit',selected=null,drawn=[],minH=0,showCrowns=true,neighbors=false,drag=null,w=0,h=0,scale=1;
const colors=['#a5b980','#5a9064','#247256','#153d3c'];
function color(v){return colors[v<10?0:v<20?1:v<30?2:3]}
const getPlot=()=>plots[pi],mean=(arr,key)=>arr.reduce((s,t)=>s+t[key],0)/arr.length;
function project(x,y,z=0){
 const a=mode==='top'?0:mode==='front'?0:az,e=mode==='top'?Math.PI/2:mode==='front'?0:el;
 const xx=x-25,yy=y-12,rx=xx*Math.cos(a)-yy*Math.sin(a),ry=xx*Math.sin(a)+yy*Math.cos(a);
 return [w/2+rx*scale,h*.58+(ry*Math.sin(e)-(z-6)*Math.cos(e))*scale,ry];
}
function line(a,b,col,width=1){ctx.strokeStyle=col;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke()}
function polygon(points,fill,stroke){ctx.beginPath();for(let i=0;i<points.length;i++){let p=points[i];i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1])}ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.stroke()}}
function circle(p,r,fill,stroke){ctx.beginPath();ctx.arc(p[0],p[1],r,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=2;ctx.stroke()}}
function nearest(t){return getPlot().trees.filter(o=>o.id!==t.id&&o.h>=minH).map(o=>({o,dist:Math.hypot(o.x-t.x,o.y-t.y),ang:Math.atan2(o.y-t.y,o.x-t.x)})).sort((a,b)=>a.dist-b.dist).slice(0,6)}
function bearingGap(items){if(items.length<2)return null;let a=items.map(k=>k.ang).sort((a,b)=>a-b);return Math.max(...a.map((x,i)=>((a[(i+1)%a.length]-x+2*Math.PI)%(2*Math.PI))))*180/Math.PI}
function fit(){const b=canvas.getBoundingClientRect();w=b.width;h=b.height;const dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);draw()}
function draw(){
 if(!w||!h)return;ctx.clearRect(0,0,w,h);scale=Math.min(w/66,h/53)*zoom;
 const floor=[[0,0],[50,0],[50,24],[0,24]].map(p=>project(...p));
 polygon(floor,'#d9e5d4','#8da78e');for(let x=0;x<=50;x+=5)line(project(x,0),project(x,24),'#bacbb6',.7);for(let y=0;y<=24;y+=4)line(project(0,y),project(50,y),'#bacbb6',.7);
 ctx.fillStyle='#587469';ctx.font='12px system-ui';ctx.textAlign='center';
 for(let x=0;x<=50;x+=10){let p=project(x,24);ctx.fillText(x+' m',p[0],p[1]+15)}
 if(mode!=='front'){for(let y=0;y<=24;y+=8){let p=project(0,y);ctx.fillText(y+' m',p[0]-21,p[1]+3)}} 
 if(mode!=='top'){let top=Math.ceil(Math.max(...getPlot().trees.map(t=>t.h))/10)*10;line(project(0,0),project(0,0,top),'#789587');for(let z=10;z<=top;z+=10){let p=project(0,0,z);line([p[0]-4,p[1]],[p[0]+4,p[1]],'#789587');ctx.fillText(z+' m',p[0]-22,p[1]+4)}}
 const trees=getPlot().trees.filter(t=>t.h>=minH).map(t=>({t,base:project(t.x,t.y),tip:project(t.x,t.y,t.h)})).sort((a,b)=>a.base[2]-b.base[2]);drawn=[];
 const picked=trees.find(k=>k.t.id===selected), near=picked&&neighbors?nearest(picked.t):[];
 if(picked)for(const n of near)line(picked.base,project(n.o.x,n.o.y),'#a9753e',2);
 for(const k of trees){
  const t=k.t,base=k.base,tip=k.tip,diam=t.c===null?Math.max(1.25,Math.min(5,t.h*.18)):Math.max(.5,t.c),cb=t.b!==null&&t.b>0&&t.b<t.h?t.b:t.h*.64;
  const cr=(t.h-cb)/2,center=project(t.x,t.y,t.h-cr),isSel=t.id===selected,isNear=near.some(n=>n.o.id===t.id),trunk=Math.max(1.15,t.d/100*scale),col=color(t.h);
  if(mode!=='top'){line(base,tip,isSel?'#b5783b':'#79674b',trunk);if(showCrowns){let rx=Math.max(2,diam*scale/2),ry=Math.max(2,scale*Math.hypot(cr*Math.cos(mode==='front'?0:el),diam/2*Math.sin(mode==='front'?0:el)));if(mode==='top')ry=rx;ctx.beginPath();ctx.ellipse(center[0],center[1],rx,ry,0,0,2*Math.PI);let g=ctx.createRadialGradient(center[0]-rx*.3,center[1]-ry*.35,0,center[0],center[1],Math.max(rx,ry));g.addColorStop(0,col+'ce');g.addColorStop(1,col+'a9');ctx.fillStyle=g;ctx.fill();if(isSel||isNear){ctx.strokeStyle=isSel?'#d08f45':'#b98d52';ctx.lineWidth=2.5;ctx.stroke()}drawn.push({t,p:center,rx,ry})}else{circle(tip,Math.max(2,scale*.22),col,isSel?'#d08f45':null);drawn.push({t,p:tip,rx:7,ry:7})}}
  else{const r=showCrowns?Math.max(2,diam*scale/2):Math.max(2,scale*t.d/100);circle(base,r,col+'99',isSel?'#d08f45':isNear?'#b98d52':null);circle(base,Math.max(1.5,trunk),isSel?'#a9753e':'#3e4d38');drawn.push({t,p:base,rx:r,ry:r})}
  if(isSel){circle(base,5,'#d08f45','#fff');ctx.fillStyle='#8c572b';ctx.font='bold 13px system-ui';ctx.fillText(t.id,tip[0],tip[1]-9)}
 }
 // scale bar in scene units, independent of camera rotation.
 const len=10*scale;ctx.lineWidth=3;line([w-24-len,h-29],[w-24,h-29],'#234b40',3);ctx.fillStyle='#234b40';ctx.textAlign='center';ctx.font='11px system-ui';ctx.fillText('10 m',w-24-len/2,h-35);
 $('visible').textContent=trees.length+' shown';
}
function update(){
 const p=getPlot(),t=p.trees;
 $('stageName').textContent=$('plotTitle').textContent='Example '+p.alias;
 $('count').textContent=t.length+' / '+p.totalRecords;
 $('mh').textContent=mean(t,'h').toFixed(1)+' m';$('md').textContent=mean(t,'d').toFixed(1)+' cm';
 $('ba').textContent=t.reduce((a,r)=>a+Math.PI*(r.d/200)**2,0).toFixed(2)+' m²';
 const bins=[['<10',0,10],['10–19',10,20],['20–29',20,30],['≥30',30,Infinity]],counts=bins.map(a=>t.filter(r=>r.h>=a[1]&&r.h<a[2]).length),max=Math.max(1,...counts);
 $('hist').innerHTML=bins.map((a,i)=>'<div class="row"><span>'+a[0]+' m</span><div class="track"><div class="bar" style="width:'+counts[i]/max*100+'%;background:'+colors[i]+'"></div></div><b>'+counts[i]+'</b></div>').join('');
 $('treeSelect').innerHTML='<option value="">Select a tree</option>'+t.map(r=>'<option value="'+r.id+'">'+r.id+' · '+r.h+' m</option>').join('');
 selected=null;selection();document.querySelectorAll('#plots button').forEach((b,i)=>b.classList.toggle('active',i===pi));draw();
}
function selection(){
 let r=getPlot().trees.find(t=>t.id===selected);$('treeSelect').value=r?r.id:'';
 if(!r){$('details').innerHTML='<p class="small">Select a tree in the model or from the list to view its rounded attributes.</p>';$('nearText').textContent='Distances and bearing gaps refer to displaced positions only.';draw();return}
 $('details').innerHTML='<div class="details-grid"><div><span>Height</span><b>'+r.h+' m</b></div><div><span>DBH</span><b>'+r.d+' cm</b></div><div><span>Crown width</span><b>'+(r.c===null?'Not recorded':r.c+' m')+'</b></div><div><span>Crown base</span><b>'+(r.b===null?'Modelled':r.b+' m')+'</b></div></div>';
 const near=nearest(r), gap=bearingGap(near);
 $('nearText').textContent=neighbors&&near.length?'R'+near.length+' = '+near[near.length-1].dist.toFixed(1)+' m · largest bearing gap '+(gap===null?'—':gap.toFixed(0)+'°')+' (displaced layout)':'Distances and bearing gaps refer to displaced positions only.';
 draw();
}
plots.forEach((p,i)=>{let b=document.createElement('button');b.textContent='Plot '+p.alias;b.onclick=()=>{pi=i;update()};$('plots').appendChild(b)});
$('views').addEventListener('click',e=>{if(e.target.dataset.view){mode=e.target.dataset.view;document.querySelectorAll('#views button').forEach(b=>b.classList.toggle('active',b===e.target));draw()}});
$('minimum').oninput=e=>{minH=+e.target.value;$('minLabel').textContent=minH+' m';if(getPlot().trees.find(t=>t.id===selected&&t.h<minH))selected=null;selection()};
$('crowns').onchange=e=>{showCrowns=e.target.checked;draw()};$('neighbors').onchange=e=>{neighbors=e.target.checked;selection()};$('treeSelect').onchange=e=>{selected=e.target.value||null;if(selected){let t=getPlot().trees.find(t=>t.id===selected);if(t.h<minH){minH=t.h;$('minimum').value=minH;$('minLabel').textContent=minH+' m'}}selection()};$('clear').onclick=()=>{selected=null;selection()};
function zoomBy(f){zoom=Math.min(2.5,Math.max(.65,zoom*f));draw()}$('zoomIn').onclick=()=>zoomBy(1.15);$('zoomOut').onclick=()=>zoomBy(1/1.15);
$('reset').onclick=()=>{az=-.50;el=.58;zoom=1;mode='orbit';document.querySelectorAll('#views button').forEach(b=>b.classList.toggle('active',b.dataset.view===mode));draw()};
canvas.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY};canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener('pointermove',e=>{if(!drag)return;if(mode==='orbit'){az+=(e.clientX-drag.x)*.008;el=Math.min(1.35,Math.max(.08,el+(e.clientY-drag.y)*.006));draw()}drag.x=e.clientX;drag.y=e.clientY});
canvas.addEventListener('pointerup',e=>{if(!drag)return;if(Math.hypot(e.clientX-drag.sx,e.clientY-drag.sy)<5){const r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;for(let k of drawn.slice().reverse())if(((x-k.p[0])/Math.max(k.rx,5))**2+((y-k.p[1])/Math.max(k.ry,5))**2<=1){selected=k.t.id;selection();break}}drag=null});
canvas.addEventListener('pointercancel',()=>drag=null);canvas.addEventListener('wheel',e=>{e.preventDefault();zoomBy(Math.exp(-e.deltaY*.001))},{passive:false});
canvas.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-','='].includes(e.key)){e.preventDefault();if(e.key.startsWith('Arrow')){mode='orbit';document.querySelectorAll('#views button').forEach(b=>b.classList.toggle('active',b.dataset.view===mode));az+=e.key==='ArrowLeft'?-.15:e.key==='ArrowRight'?.15:0;el=Math.min(1.35,Math.max(.08,el+(e.key==='ArrowUp'?.1:e.key==='ArrowDown'?-.1:0)));draw()}else zoomBy(e.key==='-'?1/1.15:1.15)}});
update();new ResizeObserver(fit).observe(canvas);fit();

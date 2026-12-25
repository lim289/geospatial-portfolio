(function(){
'use strict';
const $=id=>document.getElementById(id), data=window.PLOT, trees=data.trees, n=trees.length;
const canvas=$('forestCanvas'), overlay=$('overlay'), ctx=overlay.getContext('2d');
let az=.30, el=.48, zoom=1, view='orbit', min=0, selected=-1, crowns=true, heightColor=false, grid=true;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), sum=(a,f)=>a.reduce((s,t)=>s+f(t),0), fmt=(x,d=1)=>Number(x).toFixed(d);
const crownBase=t=>t.base!==null&&t.base!==undefined?t.base:t.h-Math.min(t.h*.64,Math.max(t.h*.24,t.c*1.16));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const neighborCache=new Map();
function neighborResult(){if(selected<0)return null;const directional=$('neighborMode').value==='directional',key=selected+':'+(directional?'all':min);if(!neighborCache.has(key))neighborCache.set(key,Companions.analyse(trees,selected,directional?()=>true:t=>t.h>=min,directional));return neighborCache.get(key);}
function nearest(){return neighborResult()?.friends||[]}
function displayNeighbors(){const v=neighborResult(), el=$('nearText');if(!$('neighbors').checked||!v){el.textContent='Local distances only; no geographic coordinates.';return;}const directional=$('neighborMode').value==='directional';el.replaceChildren();const rows=[['Selection',directional?(v.selection==='valid'?'Pass · directional set':v.selection==='insufficient'?'Insufficient stems':'No valid set · nearest diagnostic'):'Distance only · '+(v.pass?'passes':'does not pass')+' coverage test'],['Plot context',v.boundary+' · r6 '+fmt(v.radius)+' m'],['Largest gap',fmt(v.raw)+'° raw · '+fmt(v.effective)+'° effective']];if(directional)rows.push(['Nearest-only baseline',fmt(v.baselineGap)+'° effective'],['Candidate pool',String(v.pool)+' of up to 30']);for(const [k,val] of rows){const p=document.createElement('p');const b=document.createElement('b');b.textContent=k+': ';p.append(b,document.createTextNode(val));el.append(p)}const p=document.createElement('p');p.textContent=v.friends.map(x=>x.t.id+' '+fmt(x.d)+' m').join(' · ');el.append(p);const note=document.createElement('p');note.textContent=directional?'Threshold ≤180°. Boundary test discounts unavailable directions (0.25° bins); all plot stems are eligible regardless of height filter. Anonymised IDs break distance ties.':'Filter-dependent distance-only comparison; directional mode uses all stems.';el.append(note);}

function rgb(hex){return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255)}
const classes=[rgb('#a7b774'),rgb('#659c58'),rgb('#297857'),rgb('#164d42')], natural=[rgb('#497b38'),rgb('#365f31'),rgb('#578444'),rgb('#648e47'),rgb('#315f42'),rgb('#416c39')], wood=rgb('#74563a');
const light=(c,f)=>c.map(v=>clamp(v*f,0,1));
function random(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
let verts=[];
function tri(a,b,c,color,id,h,kind,shade=1,smooth=null){
 const ab=b.map((v,i)=>v-a[i]),ac=c.map((v,i)=>v-a[i]);let normal=[ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0]];let l=Math.hypot(...normal)||1;normal=normal.map(x=>x/l);
 let rgb=light(color,shade);for(const p of [a,b,c]){let nn=normal;if(smooth){let q=p.map((v,k)=>(v-smooth[0][k])/(smooth[1][k]**2));let len=Math.hypot(...q)||1;nn=q.map(v=>v/len)}verts.push(...p,...nn,...rgb,id,h,kind);}
}
function tube(a,b,r0,r1,c,id,h,kind=1,sides=9){
 const d=b.map((v,i)=>v-a[i]),l=Math.hypot(...d)||1,w=d.map(v=>v/l);let u=Math.abs(w[2])<.9?[-w[1],w[0],0]:[0,-w[2],w[1]];let ul=Math.hypot(...u)||1;u=u.map(v=>v/ul);let v=[w[1]*u[2]-w[2]*u[1],w[2]*u[0]-w[0]*u[2],w[0]*u[1]-w[1]*u[0]];
 const ring=(p,r,j)=>p.map((x,k)=>x+r*(u[k]*Math.cos(j*2*Math.PI/sides)+v[k]*Math.sin(j*2*Math.PI/sides)));
 for(let j=0;j<sides;j++){let p=ring(a,r0,j),q=ring(a,r0,j+1),s=ring(b,r1,j),t=ring(b,r1,j+1);tri(p,q,s,c,id,h,kind,.88+.19*(j%3)/2);tri(q,t,s,c,id,h,kind,.88+.19*(j%3)/2)}
}
function ellipsoid(center,rad,c,id,h,rng,kind=2,lat=8,lon=14,rough=.20){
 let p=[];for(let j=0;j<=lat;j++){let a=Math.PI*j/lat;let row=[];for(let i=0;i<lon;i++){let b=i*2*Math.PI/lon,r=1+(rng()-.5)*rough;row.push([center[0]+rad[0]*Math.sin(a)*Math.cos(b)*r,center[1]+rad[1]*Math.sin(a)*Math.sin(b)*r,center[2]+rad[2]*Math.cos(a)*(j===0||j===lat?1:r)])}p.push(row)}
 for(let j=0;j<lat;j++)for(let i=0;i<lon;i++){let k=(i+1)%lon,shade=.84+rng()*.30;tri(p[j][i],p[j+1][i],p[j][k],c,id,h,kind,shade,[center,rad]);tri(p[j][k],p[j+1][i],p[j+1][k],c,id,h,kind,shade,[center,rad])}
}
function build(){
 verts=[];const rng=random(34);
 for(let x=0;x<50;x+=2)for(let y=0;y<24;y+=2){let c=light(rgb('#929a75'),.96+rng()*.08),a=[x,y,0],b=[x+2,y,0],d=[x,y+2,0],e=[x+2,y+2,0];tri(a,b,d,c,0,0,0);tri(b,e,d,c,0,0,0)}
 const gridColor=rgb('#75876c');for(let x=0;x<=50;x+=5){let a=[Math.max(x-.025,0),0,.013],b=[Math.min(x+.025,50),0,.013],c=[Math.max(x-.025,0),24,.013],d=[Math.min(x+.025,50),24,.013];tri(a,b,c,gridColor,0,0,4);tri(b,d,c,gridColor,0,0,4)}for(let y=0;y<=24;y+=4){let a=[0,Math.max(y-.025,0),.013],b=[50,Math.max(y-.025,0),.013],c=[0,Math.min(y+.025,24),.013],d=[50,Math.min(y+.025,24),.013];tri(a,b,c,gridColor,0,0,4);tri(b,d,c,gridColor,0,0,4)}
 trees.forEach((t,i)=>{
  let r=random(i*1179+715),id=i+1,x=t.x,y=t.y,h=t.h,rad=t.d/200,cb=crownBase(t),ch=h-cb,cr=t.c/2;
  let color=natural[Math.floor(r()*natural.length)];color=light(color,.88+r()*.23);
  // Soft, flat canopy shadow; illustrative rather than a solar simulation.
  for(let j=0;j<18;j++){let a=j*Math.PI/9,b=(j+1)*Math.PI/9;tri([x,y,.017],[x+cr*.85*Math.cos(a),y+cr*.85*Math.sin(a),.017],[x+cr*.85*Math.cos(b),y+cr*.85*Math.sin(b),.017],rgb('#7b8765'),0,0,3)}
  const leanX=(r()-.5)*Math.min(.6,cr*.22),leanY=(r()-.5)*Math.min(.6,cr*.22);
  const pos=z=>[x+leanX*(z/h)**1.3,y+leanY*(z/h)**1.3,z];
  // At 1.3 m the radius is exactly DBH / 2.
  let zs=[0,Math.min(1.3,h*.4),cb,cb+ch*.62,h];let rs=[rad*1.16,rad,rad*.66,rad*.29,rad*.05];
  for(let j=0;j<zs.length-1;j++)tube(pos(zs[j]),pos(zs[j+1]),rs[j],rs[j+1],wood,id,h);
  let num=Math.round(clamp(cr*4.5+6,11,23));
  for(let j=0;j<num;j++){
   let a=j*2.39996+r()*.45,level=.16+.66*r(),z=cb+ch*level;
   let envelope=Math.sqrt(Math.max(0,1-((level-.48)/.53)**2)),rr=cr*envelope*(.45+.16*r());let base=pos(cb+ch*level*.75);
   let tip=[x+leanX+Math.cos(a)*rr,y+leanY+Math.sin(a)*rr,z+ch*.08];
   tube(base,tip,rad*(.22+r()*.08),rad*.04,wood,id,h,1,6);
   let rx=cr*envelope*(.31+.16*r()),ry=rx*(.73+r()*.27),rz=Math.min(ch*(.13+.11*r()),h-tip[2],tip[2]-cb);
   if(rz>0){ellipsoid(tip,[rx,ry,rz],light(color,.76+r()*.48),id,h,r);for(let k=0;k<3;k++){let phi=r()*Math.PI*2,q=[tip[0]+rx*.59*Math.cos(phi),tip[1]+ry*.59*Math.sin(phi),tip[2]+rz*(r()-.5)*.7];let dz=Math.min(rz*.46,h-q[2],q[2]-cb);if(dz>0)ellipsoid(q,[rx*.52,ry*.52,dz],light(color,.87+r()*.35),id,h,r,2,5,8,.21)}}
  }
  ellipsoid([x+leanX*.67,y+leanY*.67,cb+ch*.52],[cr*.60,cr*.57,ch*.34],light(color,.92),id,h,r);
  ellipsoid([x+leanX,y+leanY,h-ch*.18],[cr*.42,cr*.39,ch*.18],light(color,1.08),id,h,r);
 });
 return new Float32Array(verts);
}
const gl=canvas.getContext('webgl',{antialias:true,preserveDrawingBuffer:true,alpha:false});
let prog,buf,locations,vertexCount,frame;
function shader(type,src){const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh}
function prepare(){
 const vs=`attribute vec3 p,n,c; attribute float ident,h,kind;uniform vec3 right,up,front,centre;uniform vec2 scale;uniform float minimum,selected,showCrown,byHeight,pick,showGrid;varying vec3 color;varying float discardMe,id;void main(){vec3 q=p-centre;gl_Position=vec4(dot(q,right)*scale.x,dot(q,up)*scale.y-.01,-dot(q,front)/85.,1.);id=ident;discardMe=(ident>0.5 && h<minimum || kind>1.5 && kind<2.5 && showCrown<.5 || kind>3.5 && showGrid<.5)?1.:0.;vec3 col=c;if(byHeight>.5&&kind>1.5&&kind<2.5){col=h<10.?vec3(.65,.72,.40):h<20.?vec3(.38,.61,.38):h<30.?vec3(.13,.43,.31):vec3(.07,.27,.24);}float sh=kind<.5||kind>2.5?1.:.72+.28*max(0.,dot(normalize(n),normalize(vec3(-.44,-.36,.82))))+.13*max(0.,n.z);if(abs(ident-selected)<.1&&ident>.5)col=mix(col,vec3(.94,.65,.24),.66);color=col*sh;}`;
 const fs=`precision mediump float;uniform float pick;varying vec3 color;varying float discardMe,id;void main(){if(discardMe>.5)discard;if(pick>.5){gl_FragColor=vec4(mod(id,256.)/255.,floor(id/256.)/255.,0.,1.);}else gl_FragColor=vec4(color,1.);}`;
 prog=gl.createProgram();gl.attachShader(prog,shader(gl.VERTEX_SHADER,vs));gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
 gl.useProgram(prog);buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);const mesh=build();vertexCount=mesh.length/12;gl.bufferData(gl.ARRAY_BUFFER,mesh,gl.STATIC_DRAW);
 let offset=0;for(const [a,size] of [['p',3],['n',3],['c',3],['ident',1],['h',1],['kind',1]]){const loc=gl.getAttribLocation(prog,a);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,gl.FLOAT,false,48,offset*4);offset+=size}
 locations={};for(const a of ['right','up','front','centre','scale','minimum','selected','showCrown','byHeight','pick','showGrid'])locations[a]=gl.getUniformLocation(prog,a);gl.enable(gl.DEPTH_TEST);gl.clearColor(.91,.935,.906,1);
}
function basis(){
 let a=view==='top'?0:az,e=view==='top'?Math.PI/2:view==='front'?0:el;
 let right=[Math.cos(a),-Math.sin(a),0],up=[-Math.sin(a)*Math.sin(e),-Math.cos(a)*Math.sin(e),Math.cos(e)],front=[Math.sin(a)*Math.cos(e),Math.cos(a)*Math.cos(e),Math.sin(e)];
 let centre=[25,12,view==='top'?0:17.5],w=canvas.width,h=canvas.height;
 let units=Math.min(w/(view==='top'?62:73),h/(view==='top'?35:54))*zoom;
 return {right,up,front,centre,units,w,h};
}
function project(p){let q=p.map((x,i)=>x-frame.centre[i]);return [frame.w/2+q.reduce((s,x,i)=>s+x*frame.right[i],0)*frame.units,frame.h*.505-q.reduce((s,x,i)=>s+x*frame.up[i],0)*frame.units]}
function renderGL(pick=false){
 gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(pick?0:.91,pick?0:.935,pick?0:.906,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(prog);
 for(const a of ['right','up','front','centre'])gl.uniform3fv(locations[a],frame[a]);
 gl.uniform2f(locations.scale,2*frame.units/frame.w,2*frame.units/frame.h);
 for(const [a,val] of Object.entries({minimum:min,selected:selected+1,showCrown:crowns?1:0,byHeight:heightColor?1:0,pick:pick?1:0,showGrid:grid?1:0}))gl.uniform1f(locations[a],val);
 gl.drawArrays(gl.TRIANGLES,0,vertexCount);
}
function path(points,stroke,width=1,dash=[]){ctx.beginPath();points.forEach((p,i)=>{let [x,y]=project(p);i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.setLineDash(dash);ctx.stroke();ctx.setLineDash([])}
function label(p,txt){const [x,y]=project(p);ctx.font=`${Math.round(11*devicePixelRatio)}px system-ui`;ctx.fillStyle='#263f32';ctx.textAlign='center';ctx.fillText(txt,x,y)}
function fallback(){
 let a=canvas.getContext('2d');if(!a)return;a.fillStyle='#e8eee6';a.fillRect(0,0,frame.w,frame.h);let corners=[[0,0,0],[50,0,0],[50,24,0],[0,24,0]].map(project);a.beginPath();corners.forEach(([x,y],i)=>i?a.lineTo(x,y):a.moveTo(x,y));a.fillStyle='#939d76';a.fill();const ordered=trees.map((t,i)=>({t,i,depth:t.x*frame.front[0]+t.y*frame.front[1]})).sort((a,b)=>a.depth-b.depth);for(let {t,i} of ordered){if(t.h<min)continue;let b=project([t.x,t.y,0]),p=project([t.x,t.y,t.h]);a.strokeStyle='#795d3d';a.lineWidth=Math.max(1,t.d/100*frame.units);a.beginPath();a.moveTo(...b);a.lineTo(...p);a.stroke();if(crowns){let c=project([t.x,t.y,(t.h+crownBase(t))/2]);let grad=a.createRadialGradient(c[0]-t.c*frame.units*.15,c[1]-t.c*frame.units*.15,0,c[0],c[1],Math.max(1,t.c*frame.units));grad.addColorStop(0,i===selected?'#e4ae5b':'#7d9f5d');grad.addColorStop(1,'#335a36');a.fillStyle=grad;a.beginPath();a.ellipse(...c,t.c/2*frame.units,view==='top'?t.c/2*frame.units:Math.max(2,(t.h-crownBase(t))/2*frame.units*Math.cos(view==='front'?0:el)),0,0,Math.PI*2);a.fill()}}
}
let ready=false;try{if(gl){prepare();ready=true}}catch(err){console.error('WebGL initialization',err)}
function draw(){
 const rect=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);let w=Math.round(rect.width*dpr),h=Math.round(rect.height*dpr);if(w<1||h<1)return;if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;overlay.width=w;overlay.height=h}
 frame=basis();if(ready)renderGL();else fallback();
 ctx.clearRect(0,0,w,h);
 if(grid&&!ready){for(let x=0;x<=50;x+=5)path([[x,0,.04],[x,24,.04]],'#2e50334f',.65*dpr);for(let y=0;y<=24;y+=4)path([[0,y,.04],[50,y,.04]],'#2e50334f',.65*dpr)}
 path([[0,0,.05],[50,0,.05],[50,24,.05],[0,24,.05],[0,0,.05]],'#344c3e',1.25*dpr);for(let x=0;x<=50;x+=10)label([x,-1.8,.1],x+' m');for(let y=4;y<=24;y+=8)label([-2.2,y,.1],y+' m');
 if(view==='front'){path([[0,0,0],[0,0,40]],'#435448',dpr);for(let z=10;z<=40;z+=10){path([[0,0,z],[50,0,z]],'#4b655a40',dpr,[4*dpr,4*dpr]);label([-3,0,z],z+' m')}}
 if(selected>=0&&trees[selected].h>=min){let t=trees[selected];if($('neighbors').checked)for(const v of nearest()){path([[t.x,t.y,.1],[v.t.x,v.t.y,.1]],'#c37924',2*dpr,[5*dpr,3*dpr]);label([(t.x+v.t.x)/2,(t.y+v.t.y)/2,.2],fmt(v.d)+' m')}let p=project([t.x,t.y,t.h+.6]);ctx.beginPath();ctx.arc(...p,5*dpr,0,2*Math.PI);ctx.fillStyle='#dca659';ctx.fill();ctx.strokeStyle='white';ctx.lineWidth=dpr*1.5;ctx.stroke();ctx.font=`bold ${12*dpr}px system-ui`;ctx.fillStyle='#4b391f';ctx.textAlign='center';ctx.fillText(t.id,p[0],p[1]-9*dpr)}
}
function requestDraw(){if(!requestDraw.pending){requestDraw.pending=true;requestAnimationFrame(()=>{requestDraw.pending=false;draw()})}}
function update(){
 $('minLabel').textContent=min+' m';$('visible').textContent=trees.filter(t=>t.h>=min).length+' / '+n+' stems';
 const t=trees[selected];$('treeSelect').value=t?t.id:'';
 const details=$('details');details.replaceChildren();
 if(t){let title=document.createElement('p');title.textContent=t.id+(t.species?' · '+t.species:'');title.style.fontWeight='700';details.append(title);let g=document.createElement('div');g.className='details-grid';for(let [k,v] of [['DBH',fmt(t.d)+' cm'],['Height',fmt(t.h)+' m'],['Crown width',fmt(t.c)+' m'],['Crown base',t.base==null?fmt(crownBase(t))+' m (modelled)':fmt(t.base)+' m (recorded)']]){let x=document.createElement('div'),s=document.createElement('span'),b=document.createElement('b');s.textContent=k;b.textContent=v;x.append(s,b);g.append(x)}details.append(g);displayNeighbors()}
 else{let p=document.createElement('p');p.className='small';p.textContent='Select a stem or crown, or choose a tree from the list.';details.append(p);$('nearText').textContent='Local distances only; no geographic coordinates.'}
 $('legend').innerHTML=heightColor?'<b>Height</b><i style="background:#a7b774"></i>&lt;10 m <i style="background:#659c58"></i>10–19 m <i style="background:#297857"></i>20–29 m <i style="background:#164d42"></i>≥30 m':'<i style="background:#3c7141"></i>Modelled foliage <i style="background:#926b49"></i>Stem <i style="background:#dba75b"></i>Selected tree';
 requestDraw();
}
$('heroCount').textContent=n;$('count').textContent=n;$('mh').textContent=fmt(sum(trees,t=>t.h)/n)+' m';$('md').textContent=fmt(sum(trees,t=>t.d)/n)+' cm';$('ba').textContent=fmt(sum(trees,t=>Math.PI*(t.d/200)**2),2)+' m²';
let bins=[0,0,0,0];trees.forEach(t=>bins[Math.min(3,Math.floor(t.h/10))]++);$('hist').innerHTML=bins.map((v,i)=>'<div class="row"><span>'+['<10','10–19','20–29','≥30'][i]+'</span><div class="track"><div class="bar" style="width:'+v/Math.max(...bins)*100+'%;background:'+['#a7b774','#659c58','#297857','#164d42'][i]+'"></div></div><b>'+v+'</b></div>').join('');
trees.forEach(t=>{let o=document.createElement('option');o.value=t.id;o.textContent=t.id+(t.species?' · '+t.species:'')+' · '+fmt(t.h)+' m';$('treeSelect').append(o)});
if(data.synthetic){$('sampleTag').textContent='Synthetic fixture · not field data';$('stageName').textContent='Synthetic example';$('privacyNote').textContent='Synthetic test fixture: all dimensions are generated, not field measurements. Public source distribution contains no real inventory data.';$('methodText').textContent='This offline source example uses synthetic fixture data to reproduce the viewer. The public portfolio uses anonymised real measurements, which are not distributed in this source package.'}
function choose(i){selected=i;if(i>=0&&trees[i].h<min){min=0;$('minimum').value=0}update()}
$('treeSelect').onchange=e=>choose(trees.findIndex(t=>t.id===e.target.value));$('clear').onclick=()=>choose(-1);
$('minimum').oninput=e=>{min=+e.target.value;update()};
$('crowns').onchange=e=>{crowns=e.target.checked;update()};$('heightColor').onchange=e=>{heightColor=e.target.checked;update()};$('grid').onchange=e=>{grid=e.target.checked;update()};$('neighbors').onchange=update;$('neighborMode').onchange=update;$('exampleTree').onclick=()=>{let i=trees.findIndex((t,j)=>{let r=Companions.analyse(trees,j,()=>true,true);return r.pass&&r.pool>6});if(i<0)i=0;$('neighbors').checked=true;$('neighborMode').value='directional';min=0;$('minimum').value=0;choose(i);setView('top');};
function setView(v){view=v;az=v==='front'?0:.30;el=.48;zoom=1;document.querySelectorAll('[data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===v));requestDraw()}
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>setView(b.dataset.view));$('reset').onclick=()=>setView('orbit');const zoomBy=m=>{zoom=clamp(zoom*m,.65,2.7);requestDraw()};$('zoomIn').onclick=()=>zoomBy(1.15);$('zoomOut').onclick=()=>zoomBy(1/1.15);canvas.addEventListener('wheel',e=>{e.preventDefault();zoomBy(Math.exp(-e.deltaY*.001))},{passive:false});
let drag=null;canvas.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,move:0};canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener('pointermove',e=>{if(!drag)return;let dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;drag.move+=Math.abs(dx)+Math.abs(dy);if(view==='orbit'){az+=dx*.007;el=clamp(el-dy*.005,.09,1.35);requestDraw()}});
canvas.addEventListener('pointercancel',()=>drag=null);canvas.addEventListener('pointerup',e=>{if(!drag)return;let click=drag.move<6;drag=null;if(!click)return;let r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*canvas.width/r.width,y=(e.clientY-r.top)*canvas.height/r.height;if(ready){renderGL(true);let pix=new Uint8Array(4);gl.readPixels(Math.floor(x),clamp(canvas.height-1-Math.floor(y),0,canvas.height-1),1,1,gl.RGBA,gl.UNSIGNED_BYTE,pix);let i=pix[0]+pix[1]*256-1;choose(i>=0&&i<n?i:-1);renderGL()}else{let best=-1,bd=30*devicePixelRatio;trees.forEach((t,i)=>{let p=project([t.x,t.y,t.h*.7]),d=Math.hypot(x-p[0],y-p[1]);if(d<bd&&t.h>=min){best=i;bd=d}});choose(best)}});
canvas.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-','='].includes(e.key)){e.preventDefault();if(e.key==='ArrowLeft')az-=.13;if(e.key==='ArrowRight')az+=.13;if(e.key==='ArrowUp')el=clamp(el+.09,.09,1.35);if(e.key==='ArrowDown')el=clamp(el-.09,.09,1.35);if(e.key==='+'||e.key==='=')zoomBy(1.15);if(e.key==='-')zoomBy(1/1.15);requestDraw()}});
new ResizeObserver(requestDraw).observe(canvas);update();
})();

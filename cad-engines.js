"use strict";
const C={ink:'#dce9f1',muted:'#90a9bb',grid:'#223b4c',blue:'#69b9ff',teal:'#39d5b6',amber:'#ffc675',red:'#ff8a83',paper:'#102635',violet:'#b5a6ff'};
const num=(n,d=3)=>!Number.isFinite(n)?'—':Math.abs(n)>0&&Math.abs(n)<.0001?n.toExponential(2):Number(n.toFixed(d)).toLocaleString('en-US',{maximumFractionDigits:d});
const lin=(a,b,t)=>a+(b-a)*t, clamp=(x,a,b)=>Math.min(b,Math.max(a,x)), rad=x=>x*Math.PI/180;
const mat=(r,c=r)=>Array.from({length:r},()=>Array(c).fill(0));
const eye=n=>mat(n).map((r,i)=>r.map((_,j)=>+(i===j)));
const transpose=a=>a[0].map((_,i)=>a.map(r=>r[i]));
const mul=(a,b)=>a.map(r=>b[0].map((_,j)=>r.reduce((s,x,k)=>s+x*b[k][j],0)));
const mv=(a,v)=>a.map(r=>r.reduce((s,x,i)=>s+x*v[i],0));
const prod=(...a)=>a.reduce(mul);
const scaleMat=(a,s)=>a.map(r=>r.map(x=>x*s));
const solve=(A,b)=>{let M=A.map((r,i)=>[...r,b[i]]),n=b.length;for(let k=0;k<n;k++){let j=k;for(let i=k+1;i<n;i++)if(Math.abs(M[i][k])>Math.abs(M[j][k]))j=i;[M[k],M[j]]=[M[j],M[k]];if(Math.abs(M[k][k])<1e-12)throw Error('Singular stiffness or transformation matrix.');let p=M[k][k];for(let l=k;l<=n;l++)M[k][l]/=p;for(let i=0;i<n;i++)if(i!==k){let f=M[i][k];for(let l=k;l<=n;l++)M[i][l]-=f*M[k][l]}}return M.map(r=>r[n])};
const inv=A=>transpose(eye(A.length).map(v=>solve(A,v)));
const subsolve=(K,F,fixed)=>{const free=F.map((_,i)=>i).filter(i=>!fixed.includes(i));const U=F.map(()=>0);const z=solve(free.map(i=>free.map(j=>K[i][j])),free.map(i=>F[i]));free.forEach((i,k)=>U[i]=z[k]);return {U,R:mv(K,U).map((v,i)=>v-F[i]),free}};
const addK=(K,k,idx)=>idx.forEach((i,a)=>idx.forEach((j,b)=>K[i][j]+=k[a][b]));
const range=(key,label,value,min,max,step=1)=>({key,label,value,min,max,step});
const choice=(key,label,value,options)=>({key,label,value,options});
const result=(metrics,detail,table=null,matrices=[])=>({metrics,detail,table,matrices});
const matrix=(label,M)=>({label,M});
const table=(headers,rows)=>({headers,rows});
const kv=(label,value)=>[label,String(value)];
function textAt(g,x,y,s,color=C.ink,size=15,align='left'){g.fillStyle=color;g.font=size+'px system-ui, sans-serif';g.textAlign=align;g.textBaseline='middle';g.fillText(String(s),x,y);g.textAlign='left'}
function line(g,a,b,color=C.teal,w=2,dash=[]){g.beginPath();g.setLineDash(dash);g.strokeStyle=color;g.lineWidth=w;g.moveTo(...a);g.lineTo(...b);g.stroke();g.setLineDash([])}
function path(g,pts,color=C.teal,w=2,fill=null,close=false,dash=[]){if(!pts.length)return;g.beginPath();g.moveTo(...pts[0]);pts.slice(1).forEach(p=>g.lineTo(...p));if(close)g.closePath();if(fill){g.fillStyle=fill;g.fill()}g.setLineDash(dash);g.strokeStyle=color;g.lineWidth=w;g.stroke();g.setLineDash([])}
function dot(g,p,c=C.teal,r=4){g.beginPath();g.arc(...p,r,0,Math.PI*2);g.fillStyle=c;g.fill()}
function rect(g,x,y,w,h,fill,stroke=null){g.fillStyle=fill;g.fillRect(x,y,w,h);if(stroke){g.strokeStyle=stroke;g.lineWidth=1.2;g.strokeRect(x,y,w,h)}}
function circle(g,x,y,r,fill,stroke=C.teal){g.beginPath();g.arc(x,y,r,0,Math.PI*2);if(fill){g.fillStyle=fill;g.fill()}g.strokeStyle=stroke;g.lineWidth=2;g.stroke()}
function arrow(g,a,b,c=C.amber){line(g,a,b,c,2.5);let t=Math.atan2(b[1]-a[1],b[0]-a[0]);path(g,[b,[b[0]-12*Math.cos(t-.45),b[1]-12*Math.sin(t-.45)],[b[0]-12*Math.cos(t+.45),b[1]-12*Math.sin(t+.45)]],c,2,c,true)}
function title(g,s,sub=''){textAt(g,24,22,s,C.ink,19);if(sub)textAt(g,24,47,sub,C.muted,13)}
function legend(g,x,y,label,color){rect(g,x,y-5,18,9,color);textAt(g,x+25,y,label,C.muted,13)}
function nice(n){if(n<=0||!Number.isFinite(n))return 1;let p=10**Math.floor(Math.log10(n)),v=n/p;return (v<1.5?1:v<3?2:v<7?5:10)*p}
function graph(g,xmin,xmax,ymin,ymax,opts={}){
 let px=opts.x??70,py=opts.y??75,w=opts.w??698,h=opts.h??310;
 if(xmax===xmin){xmin--;xmax++}if(ymax===ymin){ymin--;ymax++}
 if(opts.equal){const s=Math.max((xmax-xmin)/w,(ymax-ymin)/h);const cx=(xmax+xmin)/2,cy=(ymax+ymin)/2;xmin=cx-s*w/2;xmax=cx+s*w/2;ymin=cy-s*h/2;ymax=cy+s*h/2}
 const p=([x,y])=>[px+(x-xmin)/(xmax-xmin)*w,py+h-(y-ymin)/(ymax-ymin)*h];
 rect(g,px,py,w,h,'#122b3c',C.grid);let dx=nice((xmax-xmin)/6),dy=nice((ymax-ymin)/5);
 for(let x=Math.ceil(xmin/dx)*dx;x<=xmax+1e-9;x+=dx){let X=p([x,0])[0];line(g,[X,py],[X,py+h],C.grid,1);textAt(g,X,py+h+15,num(x,2),C.muted,11,'center')}
 for(let y=Math.ceil(ymin/dy)*dy;y<=ymax+1e-9;y+=dy){let Y=p([0,y])[1];line(g,[px,Y],[px+w,Y],C.grid,1);textAt(g,px-8,Y,num(y,3),C.muted,11,'right')}
 if(xmin<=0&&xmax>=0)line(g,p([0,ymin]),p([0,ymax]),C.muted,1.3);if(ymin<=0&&ymax>=0)line(g,p([xmin,0]),p([xmax,0]),C.muted,1.3);
 if(opts.xlabel)textAt(g,px+w,py+h+33,opts.xlabel,C.muted,12,'right');if(opts.ylabel)textAt(g,px,py-12,opts.ylabel,C.muted,12);
 return p;
}
function bbox(pts,pad=1){const x=pts.map(v=>v[0]),y=pts.map(v=>v[1]);return [Math.min(...x)-pad,Math.max(...x)+pad,Math.min(...y)-pad,Math.max(...y)+pad]}
function sample(fn,n=120){return Array.from({length:n+1},(_,i)=>fn(i/n))}
function vecs(pts){return pts.map(p=>p.map(x=>num(x)).join(', '))}
function barSupport(g,x,y){line(g,[x,y-27],[x,y+27],C.muted,3);for(let i=-24;i<=24;i+=8)line(g,[x-11,y+i+7],[x,y+i],C.muted,1)}
function ico(g,p,kind){const [x,y]=p;path(g,[[x,y],[x-11,y+15],[x+11,y+15]],C.muted,1.5,'#28495c',true);line(g,[x-18,y+20],[x+18,y+20],C.muted);if(kind==='roller'){circle(g,x-6,y+17,2.5,C.muted,C.muted);circle(g,x+6,y+17,2.5,C.muted,C.muted)}}
const engines={};
engines.flow={fields:[choice('kind','Pathway','course',['course','product'])],draw(g,p,t){
 const steps=p.kind==='course'?['Graphics','Transform','Model','1D FEM','2D FEM','Optimize']:['Requirements','Concept','CAD model','Analysis','Manufacture','Feedback'];
 const info=p.kind==='course'?['Generate basic entities','Move geometry','Construct shapes','Solve axial members','Analyze truss / CST','Choose feasible design']:['Define function & constraints','Compare design concepts','Create and dimension model','Verify mechanical behaviour','Plan and produce component','Inspect, evaluate, iterate'];
 const i=Math.min(5,Math.floor(t*6));title(g,p.kind==='course'?'From geometry to optimized design':'CAD-enabled product cycle','Scrub the timeline to explore each stage.');
 for(let k=0;k<6;k++){let x=50+(k<3?k:5-k)*245,y=95+Math.floor(k/3)*136;rect(g,x,y,205,99,k===i?'#174a4d':'#183649',k===i?C.teal:C.grid);textAt(g,x+15,y+24,String(k+1).padStart(2,'0'),k===i?C.teal:C.muted,14);textAt(g,x+15,y+58,steps[k],C.ink,18);if(k<2)arrow(g,[x+209,y+50],[x+236,y+50],C.muted);else if(k>=3&&k<5)arrow(g,[x-4,y+50],[x-31,y+50],C.muted)}
 arrow(g,[642,198],[642,226],C.amber);textAt(g,400,397,info[i],C.amber,18,'center');
 return result([kv('Active stage',steps[i]),kv('Stage',i+1+' / 6')],info[i],table(['Stage','Engineering activity'],steps.map((s,k)=>[s,info[k]])));
}};
engines.geometry={fields:[choice('shape','Entity','line',['line','circle','ellipse']),choice('method','Equation','Parametric',['Parametric','Cartesian']),range('x0','Start / centre x',0,-5,5,.5),range('y0','Start / centre y',0,-5,5,.5),range('x1','Line end x',5,-5,10,.5),range('y1','Line end y',3,-5,10,.5),range('a','Radius / semi-axis a',4,0.5,8,.5),range('b','Ellipse semi-axis b',2,0.5,8,.5),range('n','Polyline intervals',24,4,120,1)],draw(g,p,t){
 let f;const a=p.a,b=p.shape==='circle'?a:p.b;
 if(p.shape==='line')f=u=>[lin(p.x0,p.x1,u),lin(p.y0,p.y1,u)];
 else if(p.method==='Parametric')f=u=>[p.x0+a*Math.cos(2*Math.PI*u),p.y0+b*Math.sin(2*Math.PI*u)];
 else f=u=>{let v=u<=.5?1-4*u:4*u-3;return[p.x0+a*v,p.y0+(u<=.5?1:-1)*b*Math.sqrt(Math.max(0,1-v*v))]};
 const pts=sample(f,p.n),exact=sample(f,250),bounds=bbox([...exact,[0,0]],1),map=graph(g,...bounds,{equal:true,xlabel:'x (mm)',ylabel:'y (mm)'});
 title(g,p.shape[0].toUpperCase()+p.shape.slice(1)+' generation',p.method==='Cartesian'&&p.shape==='line'?'Cartesian straight line; vertical case handled separately.':p.method+' sampling');
 path(g,exact.map(map),C.muted,1,null,false,[5,4]);path(g,pts.slice(0,Math.floor(t*p.n)+1).map(map),C.teal,3);pts.forEach((v,i)=>dot(g,map(v),i<=t*p.n?C.teal:C.grid,3));const q=f(t);dot(g,map(q),C.amber,6);
 const detail=p.shape==='line'?(p.x1===p.x0?'Vertical line: x = '+num(p.x0):'Slope m = '+num((p.y1-p.y0)/(p.x1-p.x0))+'; P(t) = P0 + t(P1−P0).'):p.method==='Parametric'?'Angle θ = '+num(360*t,1)+'°; centre distance or normalized ellipse equation remains constant.':'Upper and lower roots are sampled along x; these points satisfy the same implicit equation.';
 const err=p.shape==='line'?0:((q[0]-p.x0)/a)**2+((q[1]-p.y0)/b)**2;
 return result([kv('x (mm)',num(q[0])),kv('y (mm)',num(q[1])),kv('Parameter',num(t)),kv('Intervals',p.n)],detail,table(['t','x (mm)','y (mm)'],pts.map((z,i)=>[num(i/p.n),num(z[0]),num(z[1])])));
}};
engines.standards={fields:[choice('standard','Standard / format','STEP',['GKS','OpenGL','PNG','STEP','IGES','STL','Communication (TCP/IP)'])],draw(g,p,t){
 const d={
 GKS:['Graphics function requests','Device-independent graphics API','Not a solid-model exchange file'],
 OpenGL:['Vertices, textures, shaders','Interactive rendering API','Not a CAD product-data format'],
 PNG:['Raster pixels','Lossless raster image','No editable solid or feature tree'],
 STEP:['Product model / geometry','ISO 10303 product-data exchange','Feature history may not survive'],
 IGES:['Curves and surfaces','Neutral geometry interchange','Topology may need repair'],
 STL:['Triangular facets','Surface tessellation','No exact curves or feature history'],
 'Communication (TCP/IP)':['Data packets','Network communication','Transport does not define CAD geometry']};let [payload,use,lim]=d[p.standard];title(g,'Engineering data exchange','Select a standard, then animate the transfer.');
 const labels=['CAD / sender',p.standard,'Receiver'];for(let i=0;i<3;i++){let x=44+i*255;rect(g,x,135,200,112,i===1?'#215058':'#193c4f',i===1?C.teal:C.grid);textAt(g,x+100,165,labels[i],C.ink,17,'center');textAt(g,x+100,209,i===0?'Source model':i===1?'Representation':'Interpreted data',C.muted,13,'center');if(i<2)arrow(g,[x+201,190],[x+251,190],C.muted)}
 let x=151+t*510;rect(g,x-18,270,36,20,C.amber);textAt(g,400,330,payload,C.teal,18,'center');textAt(g,400,362,lim,C.muted,14,'center');
 return result([kv('Selected',p.standard),kv('Transfer payload',payload)],use+'. '+lim,table(['Standard','Typical use','Payload'],Object.entries(d).map(([k,v])=>[k,v[1],v[0]])));
}};
function clipLine(a,b,w){let d=b.map((v,i)=>v-a[i]),u0=0,u1=1;for(let [q,r] of [[-d[0],a[0]-w[0]],[d[0],w[1]-a[0]],[-d[1],a[1]-w[2]],[d[1],w[3]-a[1]]]){if(q===0){if(r<0)return [];continue}let z=r/q;if(q<0)u0=Math.max(u0,z);else u1=Math.min(u1,z);if(u0>u1)return []}return [a.map((v,i)=>v+d[i]*u0),a.map((v,i)=>v+d[i]*u1)]}
function clipPoly(A,w){let arr=A;for(let [axis,bound,sign] of [[0,w[0],1],[0,w[1],-1],[1,w[2],1],[1,w[3],-1]]){let out=[];if(!arr.length)break;let inside=v=>sign*(v[axis]-bound)>=0;for(let i=0;i<arr.length;i++){let a=arr[(i+arr.length-1)%arr.length],b=arr[i];if(inside(a)!==inside(b)){let t=(bound-a[axis])/(b[axis]-a[axis]);out.push(a.map((v,k)=>lin(v,b[k],t)))}if(inside(b))out.push(b)}arr=out}return arr}
engines.clip={fields:[range('width','Window width',6,2,12,.5),range('height','Window height',4,2,10,.5),range('cx','Window centre x',0,-3,3,.5),range('cy','Window centre y',0,-3,3,.5),choice('type','Geometry','Both',['Both','Line','Polygon'])],draw(g,p,t){
 let w=[p.cx-p.width/2,p.cx+p.width/2,p.cy-p.height/2,p.cy+p.height/2],a=[-6,-3],b=[6,3],poly=[[-5,1],[-1,4],[4,2],[5,-3],[-2,-4]],L=clipLine(a,b,w),P=clipPoly(poly,w);
 title(g,'Clipping and viewport mapping','Original geometry → clipped world coordinates → viewport');
 let world=graph(g,-9,9,-8,8,{x:41,y:83,w:350,h:282,equal:true}),wm=[world([w[0],w[3]]),world([w[1],w[2]])];rect(g,wm[0][0],wm[0][1],wm[1][0]-wm[0][0],wm[1][1]-wm[0][1],'#214a4d55',C.amber);
 let v=([x,y])=>[455+(x-w[0])/(w[1]-w[0])*300,365-(y-w[2])/(w[3]-w[2])*282];rect(g,455,83,300,282,'#193749',C.amber);
 if(p.type!=='Polygon'){line(g,world(a),world(b),C.muted,1.5,[5,4]);if(L.length)path(g,L.map(world),C.teal,3)}
 if(p.type!=='Line'){path(g,poly.map(world),C.muted,1.4,null,true,[5,4]);if(P.length)path(g,P.map(world),C.blue,2,'#69b9ff33',true)}
 g.save();g.beginPath();g.rect(455,83,300*t,282);g.clip();if(p.type!=='Polygon'&&L.length)path(g,L.map(v),C.teal,3);if(p.type!=='Line'&&P.length)path(g,P.map(v),C.blue,2,'#69b9ff33',true);g.restore();
 arrow(g,[399,225],[446,225],C.amber);textAt(g,220,405,'World window',C.ink,15,'center');textAt(g,605,405,'Viewport',C.ink,15,'center');
 return result([kv('Line accepted',L.length?'Yes':'No'),kv('Clipped polygon vertices',P.length),kv('Window',p.width+' × '+p.height)],'Line uses parametric clipping (Liang–Barsky); polygon uses boundary-by-boundary Sutherland–Hodgman. The viewport stretches geometry to fit.',table(['Entity','Clipped world coordinates'],[...L.map((z,i)=>['Line endpoint '+(i+1),vecs([z])[0]]),...P.map((z,i)=>['Polygon vertex '+(i+1),vecs([z])[0]])]));
}};
const profile=[[0,0],[3,0],[3,1],[1.2,1],[1.2,2.5],[0,2.5]];
const trans2=p=>{let a=rad(p.angle),c=Math.cos(a),s=Math.sin(a),T=[[1,0,p.tx],[0,1,p.ty],[0,0,1]],R=[[c,-s,0],[s,c,0],[0,0,1]],S=[[p.sx,0,0],[0,p.sy,0],[0,0,1]],H=[[1,p.shx,0],[p.shy,1,0],[0,0,1]],F=p.axis==='X'?[[1,0,0],[0,-1,0],[0,0,1]]:[[-1,0,0],[0,1,0],[0,0,1]];return {Translation:T,Scaling:S,Rotation:R,Reflection:F,Shear:H,Composite:p.order==='T · R · S'?prod(T,R,S):prod(S,R,T)}[p.kind]};
engines.transform2={fields:[choice('kind','Transformation','Rotation',['Translation','Scaling','Rotation','Reflection','Shear','Composite']),range('tx','Translate X',2,-5,5,.5),range('ty','Translate Y',1,-5,5,.5),range('angle','Rotation °',40,-180,180,5),range('sx','Scale X',1.5,.3,3,.1),range('sy','Scale Y',1,.3,3,.1),range('shx','X shear',.5,-1.5,1.5,.1),range('shy','Y shear',0,-1.5,1.5,.1),choice('axis','Reflect about','X',['X','Y']),choice('order','Composite order','T · R · S',['T · R · S','S · R · T']),choice('direction','Playback','Forward',['Forward','Inverse'])],draw(g,p,t){
 const M=trans2(p),after=profile.map(q=>mv(M,[...q,1]).slice(0,2));let inverse=null;try{inverse=inv(M)}catch{}
 if(p.direction==='Inverse'&&!inverse)t=0;
 const from=p.direction==='Inverse'?after:profile,to=p.direction==='Inverse'?profile:after;
 let current=from.map((q,i)=>q.map((v,j)=>lin(v,to[i][j],t)));
 title(g,'2D homogeneous transformation','Blue = original; amber = target; green = animation');
 let map=graph(g,...bbox([...profile,...after,[0,0]],1.4),{equal:true,xlabel:'x',ylabel:'y'});path(g,profile.map(map),C.blue,2,'#69b9ff18',true,[5,3]);path(g,after.map(map),C.amber,2,null,true,[5,4]);path(g,current.map(map),C.teal,3,'#39d5b633',true);for(let i=0;i<profile.length;i++){dot(g,map(current[i]),C.teal);textAt(g,...map(current[i]).map((v,j)=>v+(j===0?7:-9)),String.fromCharCode(65+i),C.ink,12)}
 return result([kv('Operation',p.kind),kv('Vertex C →',vecs([after[2]])[0]),kv('Inverse',inverse?'Exists':'Singular')],p.direction==='Inverse'&&!inverse?'A singular shear cannot be inverted. Choose different shear values.':'The animation interpolates corresponding vertices for visualization; the endpoint is the exact matrix result. Composite order is right-to-left.',table(['Vertex','Original (x,y)','Transformed (x,y)'],profile.map((q,i)=>[String.fromCharCode(65+i),vecs([q])[0],vecs([after[i]])[0]])),[matrix('M (homogeneous)',M),...(inverse?[matrix('M⁻¹',inverse)]:[])]);
}};
function rotation3(axis,a){let s=Math.sin(a),c=Math.cos(a);if(axis==='X')return [[1,0,0,0],[0,c,-s,0],[0,s,c,0],[0,0,0,1]];if(axis==='Y')return [[c,0,s,0],[0,1,0,0],[-s,0,c,0],[0,0,0,1]];return [[c,-s,0,0],[s,c,0,0],[0,0,1,0],[0,0,0,1]]}
const cube=[[0,0,0],[2,0,0],[2,1.5,0],[0,1.5,0],[0,0,1],[2,0,1],[2,1.5,1],[0,1.5,1]],edges=[[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]];
function project3(q,yaw=.7,pitch=.55){let c=Math.cos(yaw),s=Math.sin(yaw),x=c*q[0]-s*q[1],y=s*q[0]+c*q[1];return [x,q[2]*Math.cos(pitch)-y*Math.sin(pitch),y*Math.cos(pitch)+q[2]*Math.sin(pitch)]}
function wire(g,pts,map,col,ee=edges,dash=[]){ee.forEach(([a,b])=>line(g,map(pts[a]),map(pts[b]),col,2,dash));pts.forEach(p=>dot(g,map(p),col,3))}
engines.transform3={fields:[choice('kind','Transformation','Rotation',['Translation','Scaling','Rotation','Reflection','Composite']),choice('axis','Rotation axis','Z',['X','Y','Z']),range('angle','Angle °',45,-180,180,5),range('tx','Translate X',2,-4,4,.5),range('ty','Translate Y',1,-4,4,.5),range('tz','Translate Z',1,-4,4,.5),range('sx','Scale X',1.3,.3,2.5,.1),range('sy','Scale Y',1,.3,2.5,.1),range('sz','Scale Z',1.2,.3,2.5,.1),choice('plane','Mirror plane','XY',['XY','YZ','XZ']),choice('order','Composite order','T · R · S',['T · R · S','S · R · T']),range('view','View rotation °',40,-180,180,5)],draw(g,p,t){
 let T=eye(4),S=eye(4),F=eye(4);[p.tx,p.ty,p.tz].forEach((v,i)=>T[i][3]=v);[p.sx,p.sy,p.sz].forEach((v,i)=>S[i][i]=v);F[{XY:2,YZ:0,XZ:1}[p.plane]][{XY:2,YZ:0,XZ:1}[p.plane]]=-1;
 let R=rotation3(p.axis,rad(p.angle)),M={Translation:T,Scaling:S,Rotation:R,Reflection:F,Composite:p.order==='T · R · S'?prod(T,R,S):prod(S,R,T)}[p.kind];
 let after=cube.map(q=>mv(M,[...q,1]).slice(0,3)),current=cube.map((q,i)=>q.map((v,j)=>lin(v,after[i][j],t))),pr=q=>project3(q,rad(p.view)),axes=[[0,0,0],[2.6,0,0],[0,2.6,0],[0,0,2.6]];
 let b=bbox([...cube,...after,...axes].map(pr),1),map2=graph(g,...b,{equal:true}),map=q=>map2(pr(q));
 title(g,'3D homogeneous transformation','Isometric projected wireframe · original (blue), target (amber), animation (green)');
 axes.slice(1).forEach((q,i)=>{arrow(g,map(axes[0]),map(q),[C.red,C.blue,C.violet][i]);textAt(g,...map(q).map((v,j)=>v+(j===0?8:-10)),['X','Y','Z'][i],C.ink,13)});
 wire(g,cube,map,C.blue,edges,[5,4]);wire(g,after,map,C.amber,edges,[4,4]);wire(g,current,map,C.teal);
 return result([kv('Operation',p.kind),kv('Vertex 7 (x,y,z)',vecs([after[6]])[0])],'Wireframe is projected for display; coordinates and matrix are in 3D. The animation interpolates to the exact transformed endpoint.',table(['Vertex','Original','Transformed'],cube.map((q,i)=>[i+1,vecs([q])[0],vecs([after[i]])[0]])),[matrix('M (4×4)',M)]);
}};
function naturalSpline(P){let n=P.length,h=P.slice(1).map((q,i)=>q[0]-P[i][0]),A=mat(n),b=Array(n).fill(0);A[0][0]=A[n-1][n-1]=1;for(let i=1;i<n-1;i++){A[i][i-1]=h[i-1];A[i][i]=2*(h[i-1]+h[i]);A[i][i+1]=h[i];b[i]=6*((P[i+1][1]-P[i][1])/h[i]-(P[i][1]-P[i-1][1])/h[i-1])}let M=solve(A,b);return u=>{let x=lin(P[0][0],P[n-1][0],u),i=0;while(i<n-2&&x>P[i+1][0])i++;let a=(P[i+1][0]-x)/h[i],z=(x-P[i][0])/h[i];return [x,a*P[i][1]+z*P[i+1][1]+((a**3-a)*M[i]+(z**3-z)*M[i+1])*h[i]**2/6]}}
function bezier(P,t){let a=P.map(q=>q.slice());for(let k=P.length-1;k>0;k--)for(let i=0;i<k;i++)a[i]=a[i].map((v,j)=>lin(v,a[i+1][j],t));return a[0]}
function knotVector(n,p){return [...Array(p+1).fill(0),...Array.from({length:n-p-1},(_,i)=>(i+1)/(n-p)),...Array(p+1).fill(1)]}
function bspline(P,p,U,t){if(t>=1)return P[P.length-1];let n=P.length,k=p;while(k<n-1&&t>=U[k+1])k++;let a=Array.from({length:p+1},(_,i)=>P[k-p+i].slice());for(let r=1;r<=p;r++)for(let j=p;j>=r;j--){let i=k-p+j,den=U[i+p-r+1]-U[i],al=den?(t-U[i])/den:0;a[j]=a[j].map((v,x)=>lin(a[j-1][x],v,al))}return a[p]}
engines.curves={fields:[choice('kind','Curve','Bezier',['Bezier','Natural cubic spline','B-spline']),range('y1','P₀ height',1,-3,7,.25),range('y2','P₁ height',6,-3,7,.25),range('y3','P₂ height',-1,-3,7,.25),range('y4','P₃ height',3,-3,7,.25),range('degree','B-spline degree',2,1,3,1)],draw(g,p,t){
 let P=[[0,p.y1],[2,p.y2],[4,p.y3],[6,p.y4]],U=knotVector(P.length,p.degree),f=p.kind==='Bezier'?u=>bezier(P,u):p.kind==='B-spline'?u=>bspline(P,p.degree,U,u):naturalSpline(P);
 let pts=sample(f,160),q=f(t);title(g,p.kind+' curve','Control heights are editable; animation traces the mathematical curve.');
 let map=graph(g,...bbox([...P,...pts],1),{equal:true,xlabel:'x',ylabel:'y'});path(g,P.map(map),C.muted,1.5,null,false,[6,4]);path(g,pts.map(map),C.grid,2.5);path(g,pts.slice(0,Math.floor(t*160)+1).map(map),C.teal,3);P.forEach((v,i)=>{dot(g,map(v),C.blue,5);textAt(g,...map(v).map((z,j)=>z+(j===0?8:-13)),'P'+i,C.ink,13)});dot(g,map(q),C.amber,6);
 let detail=p.kind==='B-spline'?'Open uniform knots: ['+U.map(v=>num(v,3)).join(', ')+']. De Boor evaluation.':p.kind==='Bezier'?'De Casteljau algorithm evaluates Bernstein blending.':'Natural cubic spline passes through all four knots with zero endpoint second derivatives.';
 return result([kv('Progress / t',num(t)),kv('Curve point x',num(q[0])),kv('Curve point y',num(q[1])),kv('Representation',p.kind)],detail,table(['Parameter','x','y'],sample(f,10).map((v,i)=>[num(i/10),num(v[0]),num(v[1])])));
}};
engines.csg={fields:[choice('op','Boolean operation','Difference',['Union','Intersection','Difference']),range('offset','Circle centre x',.5,-2,4,.25),range('radius','Circle radius',1.6,.5,2.7,.1)],draw(g,p,t){
 title(g,'Constructive solid geometry','Planar cross-section of two primitives; the result may be extruded.');
 let drawZone=(x,mode)=>{let z=(v)=>[x+v[0]*39,220-v[1]*39];let [X,Y]=z([-2.2,1.7]),w=4.4*39,h=3.4*39;const [cx,cy]=z([p.offset,0]),r=p.radius*39;
 if(mode==='source'){rect(g,X,Y,w,h,'#69b9ff3e',C.blue);circle(g,cx,cy,r,'#ffc6753b',C.amber)}
 else{
 let dx=2,dy=2;for(let i=-145;i<=145;i+=dx)for(let j=-120;j<=120;j+=dy){let a=Math.abs(i/39)<=2.2&&Math.abs(j/39)<=1.7,b=(i/39-p.offset)**2+(j/39)**2<=p.radius**2,hit=p.op==='Union'?a||b:p.op==='Intersection'?a&&b:a&&!b;if(hit&&i<=-145+(290*t))rect(g,x+i,220+j,dx,dy,C.teal)}
 rect(g,X,Y,w,h,'#00000000','#69b9ff80');circle(g,cx,cy,r,null,'#ffc67580');
 }};
 drawZone(200,'source');drawZone(596,'result');arrow(g,[353,220],[444,220],C.amber);textAt(g,200,370,'A + B (primitives)',C.ink,15,'center');textAt(g,596,370,p.op+' result',C.teal,17,'center');
 return result([kv('Operation',p.op),kv('Primitive A','4.4 × 3.4'),kv('Primitive B radius',num(p.radius))],'B-rep describes the resulting boundary using faces, edges and vertices. This rasterized cross-section illustrates set membership; it is not a production solid modeller.');
}};
function meshPrimitive(shape,L,W,H,n=24){
 if(shape==='Box'){let v=[[0,0,0],[L,0,0],[L,W,0],[0,W,0],[0,0,H],[L,0,H],[L,W,H],[0,W,H]];return {v,faces:[[0,1,2,3],[4,7,6,5],[0,4,5,1],[1,5,6,2],[2,6,7,3],[3,7,4,0]],vol:L*W*H}}
 let r=L/2,v=Array.from({length:n},(_,i)=>[r*Math.cos(2*Math.PI*i/n),r*Math.sin(2*Math.PI*i/n),0]),faces=[Array.from({length:n},(_,i)=>n-1-i)];if(shape==='Cone'){v.push([0,0,H]);for(let i=0;i<n;i++)faces.push([i,(i+1)%n,n]);return {v,faces,vol:Math.PI*r*r*H/3}}
 v.push(...v.map(a=>[a[0],a[1],H]));faces.push(Array.from({length:n},(_,i)=>n+i));for(let i=0;i<n;i++)faces.push([i,(i+1)%n,(i+1)%n+n,i+n]);return {v,faces,vol:Math.PI*r*r*H}
}
function renderMesh(g,m,yaw,pitch,mode,box=[35,70,730,320]){let q=m.v.map(a=>project3(a,yaw,pitch)),[xmin,xmax,ymin,ymax]=bbox(q,.1),s=Math.min(box[2]/Math.max(.1,xmax-xmin),box[3]/Math.max(.1,ymax-ymin)),cx=box[0]+box[2]/2,cy=box[1]+box[3]/2,mp=p=>[cx+(p[0]-(xmin+xmax)/2)*s,cy-(p[1]-(ymin+ymax)/2)*s];let f=m.faces.map((f,i)=>({f,i,z:f.reduce((a,j)=>a+q[j][2],0)/f.length})).sort((a,b)=>a.z-b.z);
 if(mode!=='Wireframe')for(let a of f){const shade=['#22516c','#2b6680','#387b90','#31728b'][a.i%4];path(g,a.f.map(j=>mp(q[j])),C.blue,1,mode==='Surface'?shade+'55':shade,true)}
 if(mode!=='Solid')for(let a of f)path(g,a.f.map(j=>mp(q[j])),C.teal,1.2,null,true);
}
engines.primitive={fields:[choice('shape','Primitive','Cylinder',['Box','Cone','Cylinder']),choice('mode','Representation','Solid',['Wireframe','Surface','Solid']),range('L','Length / diameter mm',40,10,80,2),range('W','Box width mm',30,10,80,2),range('H','Height mm',35,10,80,2),range('view','View angle °',35,-180,180,5)],draw(g,p,t){
 title(g,p.shape+' – '+p.mode,'Animated isometric projection of the geometric primitive');
 let m=meshPrimitive(p.shape,p.L,p.W,p.H);renderMesh(g,m,rad(p.view)+t*Math.PI*2,.52,p.mode);return result([kv('Theoretical volume (mm³)',num(m.vol,1)),kv('Mesh vertices',m.v.length),kv('Mesh faces',m.faces.length)],'The display uses a faceted approximation. Volume is calculated from the ideal primitive dimensions. Wireframe shows edges; surface mode displays translucent boundary faces; solid mode represents a closed volume.');
}};
function featureShape(g,box,L,W,H,D,step,view){
 let yaw=rad(view),pitch=.56,base=meshPrimitive('Box',L,W,step===0?.1:H),q=base.v.map(a=>project3(a,yaw,pitch)),[xmin,xmax,ymin,ymax]=bbox(q,.01),s=Math.min(box[2]/(xmax-xmin),box[3]/(ymax-ymin)),cx=box[0]+box[2]/2,cy=box[1]+box[3]/2,mp=v=>{let p=project3(v,yaw,pitch);return [cx+(p[0]-(xmin+xmax)/2)*s,cy-(p[1]-(ymin+ymax)/2)*s]};
 renderMesh(g,base,yaw,pitch,step===0?'Wireframe':'Solid',box);
 if(step===2){let ring=sample(u=>[L/2+D/2*Math.cos(2*Math.PI*u),W/2+D/2*Math.sin(2*Math.PI*u),H],64).map(mp);path(g,ring,C.amber,2,'#102635',true);let bottom=sample(u=>[L/2+D/2*Math.cos(2*Math.PI*u),W/2+D/2*Math.sin(2*Math.PI*u),Math.max(0,H*.5)],64).map(mp);path(g,bottom,C.muted,1.1,null,true,[3,4])}
}
engines.feature={fields:[choice('kind','Activity','Build',['Build','Compare']),range('L','Plate length mm',80,40,120,2),range('W','Plate width mm',50,30,100,2),range('H','Thickness mm',10,2,25,1),range('D','Hole diameter mm',20,4,28,1),range('H2','Alternative thickness mm',8,2,25,1),range('D2','Alternative hole mm',24,4,28,1),range('density','Density kg/m³',7850,1000,9000,50),range('view','View angle °',40,-60,80,5)],draw(g,p,t){
 let step=Math.min(2,Math.floor(t*3)),v=(h,d)=>(p.L*p.W-Math.PI*(d/2)**2)*h,V=v(p.H,p.D),V2=v(p.H2,p.D2);title(g,p.kind==='Build'?['Feature 1 – constrained sketch','Feature 2 – extrude','Feature 3 – subtract through-hole'][step]:'Design alternative comparison','Ideal geometric volume and mass; not a strength verification.');
 if(p.kind==='Build')featureShape(g,[55,85,690,290],p.L,p.W,p.H,p.D,step,p.view);
 else{featureShape(g,[35,110,340,230],p.L,p.W,p.H,p.D,2,p.view+15*t);featureShape(g,[425,110,340,230],p.L,p.W,p.H2,p.D2,2,p.view+15*t);textAt(g,205,382,'Original',C.blue,17,'center');textAt(g,595,382,'Alternative',C.teal,17,'center')}
 let current=step===0?0:step===1?p.L*p.W*p.H:V;return result([kv('Volume (mm³)',num(p.kind==='Build'?current:V,1)),kv('Mass (kg)',num((p.kind==='Build'?current:V)*p.density/1e9,4)),...(p.kind==='Compare'?[kv('Alternative mass (kg)',num(V2*p.density/1e9,4)),kv('Mass change',num(100*(V2/V-1),1)+'%')]:[])],'A parametric plate is built in three steps. Hole is illustrated as a cut in the top surface; the computed volume uses a full through-hole.',table(['Property','Original','Alternative'],[['Length × width (mm)',p.L+' × '+p.W,p.L+' × '+p.W],['Thickness (mm)',p.H,p.H2],['Hole diameter (mm)',p.D,p.D2],['Mass (kg)',num(V*p.density/1e9,4),num(V2*p.density/1e9,4)]]));
}};
engines.energy={fields:[range('L','Length mm',500,100,1000,50),range('A','Area mm²',100,50,500,10),range('E','Young modulus GPa',200,50,210,5),range('F','Axial force N',10000,1000,25000,500)],draw(g,p,t){
 let k=p.E*1000*p.A/p.L,ue=p.F/k,trial=t*2*ue,Pi=u=>.5*k*u*u-p.F*u;
 title(g,'Total potential energy','The minimum is the equilibrium displacement.');
 let m=graph(g,0,2*ue,-.6*p.F*ue,.15*p.F*ue,{xlabel:'u (mm)',ylabel:'Π (N·mm)'});path(g,sample(v=>[v*2*ue,Pi(v*2*ue)]).map(m),C.teal,3);dot(g,m([ue,Pi(ue)]),C.amber,6);dot(g,m([trial,Pi(trial)]),C.blue,6);line(g,m([ue,-.6*p.F*ue]),m([ue,Pi(ue)]),C.amber,1,[4,4]);
 return result([kv('k (N/mm)',num(k)),kv('Equilibrium u (mm)',num(ue,6)),kv('Trial u (mm)',num(trial,6)),kv('Π trial (N·mm)',num(Pi(trial),2))],'Gradient dΠ/du = '+num(k*trial-p.F,2)+' N. Equilibrium occurs when it is zero. Energy curve is convex because k > 0.');
}};
engines.galerkin={fields:[range('L','Length mm',500,100,1000,50),range('A','Area mm²',100,50,500,10),range('E','Young modulus GPa',200,50,210,5),range('q','Distributed axial load N/mm',10,1,50,1)],draw(g,p,t){
 let E=p.E*1000,ue=p.q*p.L*p.L/(2*E*p.A),exact=x=>p.q*(p.L*x-x*x/2)/(E*p.A),fe=x=>ue*x/p.L,x=t*p.L;
 title(g,'Galerkin weak form – one linear element','Uniform distributed load, fixed left end and free right end');
 let m=graph(g,0,p.L,0,ue*1.1,{xlabel:'x (mm)',ylabel:'u (mm)'});path(g,sample(v=>[p.L*v,exact(p.L*v)]).map(m),C.teal,3);path(g,[[0,0],[p.L,ue]].map(m),C.blue,2,null,false,[7,4]);line(g,m([x,0]),m([x,exact(x)]),C.amber,1,[4,3]);dot(g,m([x,exact(x)]),C.teal,5);dot(g,m([x,fe(x)]),C.blue,5);
 return result([kv('x (mm)',num(x)),kv('Exact u (mm)',num(exact(x),6)),kv('FE u (mm)',num(fe(x),6)),kv('Point error (mm)',num(exact(x)-fe(x),6))],'Exact curve (green); linear FE (blue). The consistent element load vector is [qL/2, qL/2]ᵀ.',null,[matrix('Element stiffness (N/mm)',scaleMat([[1,-1],[-1,1]],E*p.A/p.L)),matrix('Load vector (N)',[[p.q*p.L/2],[p.q*p.L/2]])]);
}};
engines.shape={fields:[choice('kind','Interpolation','Linear',['Linear','Quadratic']),range('L','Length mm',100,20,250,10),range('u1','Left displacement mm',0,-2,2,.1),range('u2','Middle / right displacement mm',1,-2,3,.1),range('u3','Right displacement mm',2,-2,3,.1)],draw(g,p,t){
 const quadratic=p.kind==='Quadratic',N=v=>quadratic?[(2*v-1)*(v-1),4*v*(1-v),v*(2*v-1)]:[1-v,v],a=quadratic?[p.u1,p.u2,p.u3]:[p.u1,p.u2],U=s=>N(s).reduce((z,x,i)=>z+x*a[i],0);
 title(g,p.kind+' shape functions','At each point, the basis functions sum to one; interpolation follows nodal values.');
 let m=graph(g,0,1,-.25,1.15,{x:65,y:80,w:330,h:285,xlabel:'s = x/L',ylabel:'Nᵢ'});[C.blue,C.teal,C.violet].slice(0,a.length).forEach((c,i)=>{path(g,sample(s=>[s,N(s)[i]]).map(m),c,2.5);dot(g,m([t,N(t)[i]]),c,5);textAt(g,82+i*92,65,'N'+(i+1),c,12)});
 let z=graph(g,0,1,Math.min(...a,-.2)-.3,Math.max(...a,.2)+.5,{x:474,y:80,w:285,h:285,xlabel:'s = x/L',ylabel:'u (mm)'});path(g,sample(s=>[s,U(s)]).map(z),C.amber,3);dot(g,z([t,U(t)]),C.amber,6);a.forEach((v,i)=>dot(g,z([i/(a.length-1),v]),C.blue));
 return result([kv('Interpolation s',num(t)),kv('Interpolated u (mm)',num(U(t))),kv('Σ Nᵢ',num(N(t).reduce((s,x)=>s+x,0)))],quadratic?'Quadratic natural coordinate ξ = '+num(2*t-1)+'. N₁,N₂,N₃ interpolate the three nodal DOFs.':'Linear shape functions give constant element strain = '+num((p.u2-p.u1)/p.L,6)+'.',table(['Basis','Value'],N(t).map((v,i)=>['N'+(i+1),num(v,5)])));
}};
function barCalc(p){
 let n=Math.round(p.n),L=p.L,E=p.E*1000,A=p.A,h=L/n,K=mat(n+1),F=Array(n+1).fill(0),mid=Math.floor(n/2);F[n]+=p.F;if(mid>0)F[mid]+=p.mid;let es=[];
 for(let i=0;i<n;i++){let e=i>=mid&&mid>0?E*p.eratio:E,a=i>=mid&&mid>0?A*p.ratio:A,ke=scaleMat([[1,-1],[-1,1]],e*a/h);addK(K,ke,[i,i+1]);es.push({e,a,h,ke})}
 let {U,R}=subsolve(K,F,[0]),analytic=0;
 es.forEach((e,i)=>{e.strain=(U[i+1]-U[i])/h;e.stress=e.e*e.strain;e.force=e.stress*e.a;let f=F.slice(i+1).reduce((a,b)=>a+b,0);analytic+=f*h/(e.e*e.a)});
 return {K,F,U,R,es,analytic,h};
}
engines.bar={fields:[choice('kind','Focus','Mesh',['Mesh','Assembly','Stepped','Composite','Analysis','Verify']),range('n','Element count',4,2,10,1),range('L','Total length mm',500,100,1000,50),range('A','Area 1 mm²',100,25,500,25),range('ratio','Area 2 / area 1',1,.25,2,.25),range('E','Young modulus 1 GPa',200,50,210,5),range('eratio','Modulus 2 / modulus 1',1,.25,2,.25),range('F','End force N',10000,1000,25000,500),range('mid','Intermediate force N',0,-10000,10000,500)],draw(g,p,t){
 let z=barCalc(p),n=p.n,maxU=Math.max(...z.U.map(Math.abs),1e-9),s=65/maxU,dx=610/n,start=80,cy=195,st=Math.max(...z.es.map(e=>Math.abs(e.stress)),1);title(g,'1D direct stiffness solver – '+p.kind,'Blue = undeformed; green/amber = deformed bar, exaggerated for visibility.');
 barSupport(g,start,cy);for(let i=0;i<n;i++){let w=clamp(24*Math.sqrt(z.es[i].a/p.A),12,36);rect(g,start+i*dx,cy-w/2,dx,w,'#69b9ff38',C.blue);let a=start+i*dx+t*z.U[i]*s,b=start+(i+1)*dx+t*z.U[i+1]*s;rect(g,a,cy+68-w/2,b-a,w,z.es[i].stress<0?'#ff8a8366':'#39d5b64d',z.es[i].stress<0?C.red:C.teal);dot(g,[a,cy+68],C.teal,3);textAt(g,start+i*dx,cy-31,'N'+(i+1),C.muted,11,'center')}
 barSupport(g,start,cy+68);dot(g,[start+n*dx+t*z.U[n]*s,cy+68],C.teal);arrow(g,[start+n*dx,cy],[start+n*dx+64,cy],C.amber);textAt(g,718,cy-26,num(p.F)+' N',C.amber,13,'center');
 if(p.mid){let mid=start+Math.floor(n/2)*dx;arrow(g,[mid,cy-45],[mid+(p.mid>0?40:-40),cy-45],C.violet);textAt(g,mid,cy-62,num(p.mid)+' N',C.violet,12,'center')}
 textAt(g,80,341,'Deformation animation: '+Math.round(t*100)+'%; display magnification ×'+num(s/(610/p.L),1),C.muted,13);
 return result([kv('End displacement (mm)',num(z.U[n],6)),kv('Analytical (mm)',num(z.analytic,6)),kv('Support reaction (N)',num(z.R[0],2)),kv('Peak |stress| (MPa)',num(st,3))],'Direct stiffness solution. Residual error vs series compliance = '+num(Math.abs(z.U[n]-z.analytic),9)+' mm. Colors indicate tension/compression, not a failure criterion.',table(['Element','Area mm²','N (N)','Strain','Stress MPa','End u mm'],z.es.map((e,i)=>[i+1,num(e.a),num(e.force,2),num(e.strain,7),num(e.stress),num(z.U[i+1],6)])),[matrix('Global K (N/mm)',z.K),matrix('Global F (N)',z.F.map(v=>[v])),matrix('Nodal u (mm)',z.U.map(v=>[v]))]);
}};
function trussCalc(p){let nodes=[[0,0],[p.L,0],[p.L/2,p.H]],pairs=[[0,1],[0,2],[1,2]],K=mat(6),F=[0,0,0,0,p.Fx,-p.Fy],E=p.E*1000,A=p.A,es=[];
 for(let [a,b] of pairs){let dx=nodes[b][0]-nodes[a][0],dy=nodes[b][1]-nodes[a][1],L=Math.hypot(dx,dy),c=dx/L,s=dy/L,v=[-c,-s,c,s],idx=[2*a,2*a+1,2*b,2*b+1],ke=scaleMat(v.map(x=>v.map(y=>x*y)),E*A/L);addK(K,ke,idx);es.push({a,b,L,c,s,v,idx,ke})}
 let {U,R}=subsolve(K,F,[0,1,3]);es.forEach(e=>{e.strain=e.v.reduce((s,v,i)=>s+v*U[e.idx[i]],0)/e.L;e.stress=E*e.strain;e.force=A*e.stress});return {nodes,pairs,K,F,U,R,es};
}
engines.truss={fields:[choice('kind','Focus','Element',['Element','Assembly','Displacement','Stress','Validation']),range('L','Span mm',1000,400,2000,50),range('H','Rise mm',500,200,1200,50),range('A','Member area mm²',100,50,500,25),range('E','Young modulus GPa',200,50,210,5),range('Fx','Horizontal load N',0,-10000,10000,500),range('Fy','Downward load N',10000,1000,25000,500),choice('member','Inspect element','2',['1','2','3'])],draw(g,p,t){
 let z=trussCalc(p),maxU=Math.max(...z.U.map(Math.abs),1e-9),mag=Math.max(1,p.L*.15/maxU),deform=z.nodes.map((q,i)=>q.map((v,j)=>v+t*mag*z.U[2*i+j]));title(g,'Plane truss – '+p.kind,'Pin at A, roller at B. Positive stress = tension; negative = compression.');
 let m=graph(g,...bbox([...z.nodes,...deform],p.L*.15),{equal:true,xlabel:'x (mm)',ylabel:'y (mm)'});let sel=Number(p.member)-1;
 z.es.forEach((e,i)=>{line(g,m(z.nodes[e.a]),m(z.nodes[e.b]),i===sel?C.amber:C.blue,i===sel?3:1.5,[5,4]);line(g,m(deform[e.a]),m(deform[e.b]),e.stress<0?C.red:C.teal,4);let a=m(deform[e.a]),b=m(deform[e.b]);textAt(g,(a[0]+b[0])/2,(a[1]+b[1])/2-15,'e'+(i+1),C.ink,13,'center')});
 z.nodes.forEach((q,i)=>{dot(g,m(q),C.blue,4);dot(g,m(deform[i]),C.teal,5);textAt(g,...m(deform[i]).map((v,j)=>v+(j===0?10:-11)),['A','B','C'][i],C.ink,15)});ico(g,m(z.nodes[0]),'pin');ico(g,m(z.nodes[1]),'roller');let c=m(z.nodes[2]);arrow(g,[c[0],c[1]-50],c,C.amber);if(p.Fx)arrow(g,[c[0]-(p.Fx>0?50:-50),c[1]],c,C.violet);
 let e=z.es[sel];return result([kv('Top ux (mm)',num(z.U[4],6)),kv('Top uy (mm)',num(z.U[5],6)),kv('Selected stress MPa',num(e.stress)),kv('Element L (mm)',num(e.L))],'c='+num(e.c,4)+', s='+num(e.s,4)+'. Deformation magnification ×'+num(mag,1)+'. Support reactions: Ax='+num(z.R[0],2)+' N, Ay='+num(z.R[1],2)+' N, By='+num(z.R[3],2)+' N. Force residual: ('+num(z.R[0]+p.Fx,5)+', '+num(z.R[1]+z.R[3]-p.Fy,5)+') N.',table(['Member','Length mm','Axial N','Stress MPa','State'],z.es.map((a,i)=>[i+1,num(a.L),num(a.force,2),num(a.stress),a.stress<0?'Compression':a.stress>1e-8?'Tension':'Zero'])),[matrix('Selected element k (N/mm)',e.ke),matrix('Global K (N/mm)',z.K),matrix('Global u (mm)',z.U.map(x=>[x]))]);
}};
function cstElement(nodes,ind,E,nu,th,mode){let a=ind.map(i=>nodes[i]),[x1,y1]=a[0],[x2,y2]=a[1],[x3,y3]=a[2],tw=(x2-x1)*(y3-y1)-(x3-x1)*(y2-y1),A=Math.abs(tw)/2,
 b=[y2-y3,y3-y1,y1-y2],c=[x3-x2,x1-x3,x2-x1],B=mat(3,6);
 for(let i=0;i<3;i++){B[0][2*i]=b[i]/tw;B[1][2*i+1]=c[i]/tw;B[2][2*i]=c[i]/tw;B[2][2*i+1]=b[i]/tw}
 let D=mode==='Plane stress'?scaleMat([[1,nu,0],[nu,1,0],[0,0,(1-nu)/2]],E/(1-nu*nu)):scaleMat([[1-nu,nu,0],[nu,1-nu,0],[0,0,(1-2*nu)/2]],E/((1+nu)*(1-2*nu)));
 let ke=scaleMat(prod(transpose(B),D,B),th*A),idx=ind.flatMap(i=>[2*i,2*i+1]);return {ind,A,B,D,ke,idx};
}
function cstCalc(p){let nodes=p.mesh==='1 triangle'?[[0,0],[p.L,0],[0,p.H]]:[[0,0],[p.L,0],[p.L,p.H],[0,p.H]],tris=p.mesh==='1 triangle'?[[0,1,2]]:[[0,1,2],[0,2,3]],K=mat(nodes.length*2),F=Array(nodes.length*2).fill(0),fixed=[],right=[];nodes.forEach((a,i)=>{if(a[0]===0)fixed.push(2*i,2*i+1);else right.push(i)});right.forEach(i=>{F[2*i]=p.Fx/right.length;F[2*i+1]=-p.Fy/right.length});let es=tris.map(ind=>cstElement(nodes,ind,p.E*1000,p.nu,p.th,p.mode));es.forEach(e=>addK(K,e.ke,e.idx));let {U,R}=subsolve(K,F,fixed);es.forEach(e=>{e.strain=mv(e.B,e.idx.map(i=>U[i]));e.stress=mv(e.D,e.strain);let [x,y,s]=e.stress;e.vm=Math.sqrt(x*x-x*y+y*y+3*s*s)});return {nodes,K,F,U,R,es,right,fixed}}
engines.cst={fields:[choice('kind','Focus','Analysis',['Shape','Stiffness','Analysis']),choice('mesh','Domain mesh','2 triangles',['1 triangle','2 triangles']),choice('mode','Constitutive model','Plane stress',['Plane stress','Plane strain']),range('L','Length mm',100,40,200,10),range('H','Height mm',60,20,150,5),range('th','Thickness mm',5,1,20,1),range('E','Young modulus GPa',200,50,210,5),range('nu','Poisson ratio',.3,.1,.45,.05),range('Fx','Horizontal force N',5000,0,20000,500),range('Fy','Downward force N',2000,0,20000,500)],draw(g,p,t){
 let z=cstCalc(p),maxU=Math.max(...z.U.map(Math.abs),1e-9),mag=Math.max(1,p.L*.15/maxU),q=z.nodes.map((v,i)=>v.map((x,j)=>x+t*mag*z.U[2*i+j])),e=z.es[0];
 title(g,'CST structural analysis – '+p.kind,'Clamped left edge; distributed total load at right-side node(s).');
 let m=graph(g,...bbox([...z.nodes,...q],p.L*.18),{equal:true,xlabel:'x (mm)',ylabel:'y (mm)'});for(let [i,n] of z.nodes.entries())if(n[0]===0)barSupport(g,...m(n));
 z.es.forEach((a,i)=>{path(g,a.ind.map(j=>m(z.nodes[j])),C.blue,1.5,null,true,[6,4]);path(g,a.ind.map(j=>m(p.kind==='Shape'?z.nodes[j]:q[j])),i===0?C.teal:C.violet,2,i===0?'#39d5b64d':'#b5a6ff44',true);let avg=a.ind.map(j=>m(q[j])).reduce((x,y)=>x.map((a,k)=>a+y[k]/3),[0,0]);textAt(g,...avg,'e'+(i+1),C.ink,15,'center')});
 z.nodes.forEach((a,i)=>{let b=p.kind==='Shape'?a:q[i];dot(g,m(b),C.teal,5);textAt(g,...m(b).map((v,j)=>v+(j===0?9:-10)),'N'+(i+1),C.ink,13)});
 let N=[1-t,t*.6,t*.4],sampleP=e.ind.reduce((v,j,i)=>v.map((a,k)=>a+N[i]*z.nodes[j][k]),[0,0]);if(p.kind==='Shape')dot(g,m(sampleP),C.amber,7);else for(let i of z.right){let a=m(z.nodes[i]);if(p.Fy)arrow(g,a,[a[0],a[1]+45],C.amber);if(p.Fx)arrow(g,a,[a[0]+45,a[1]],C.amber)}
 let metrics=p.kind==='Shape'?[kv('N₁',num(N[0])),kv('N₂',num(N[1])),kv('N₃',num(N[2])),kv('Sum',num(N.reduce((a,b)=>a+b,0)))]:[kv('Peak |u| (mm)',num(Math.max(...z.nodes.map((_,i)=>Math.hypot(z.U[2*i],z.U[2*i+1]))),6)),kv('Element 1 σx (MPa)',num(e.stress[0])),kv('Element 1 σy (MPa)',num(e.stress[1])),kv('Element 1 τxy (MPa)',num(e.stress[2]))];
 return result(metrics,p.kind==='Shape'?'The yellow point is a barycentric combination of the three element nodes. Shape values vary linearly and sum to one.':'Linear small-deformation solver. Magnification ×'+num(mag,1)+'. Element stresses are constant. Coarse educational model; not a design approval.',table(['Element','εx','εy','γxy','σx MPa','σy MPa','τxy MPa'],z.es.map((a,i)=>[i+1,...a.strain.map(v=>num(v,7)),...a.stress.map(v=>num(v,3))])),[matrix('Element 1 B (1/mm)',e.B),matrix('Material D (MPa)',e.D),matrix('Element 1 k (N/mm)',e.ke),matrix('Global K (N/mm)',z.K)]);
}};
function optCalc(p){
 let E=p.E*1000,G=p.G*1000,T=p.T*1000,angle=rad(p.twist),shaft=p.kind==='Shaft';
 let b1=shaft?Math.cbrt(16*T/(Math.PI*p.allow)):p.F/p.allow,b2=shaft?Math.pow(32*T*p.L/(Math.PI*G*angle),.25):p.F*p.L/(E*p.defl),opt=Math.max(b1,b2),candidate=shaft?p.d:p.A;
 let mass=x=>p.density*p.L*(shaft?Math.PI*x*x/4:x)/1e9,stress=x=>shaft?16*T/(Math.PI*x**3):p.F/x,disp=x=>shaft?32*T*p.L/(Math.PI*G*x**4)*180/Math.PI:p.F*p.L/(E*x);
 return {b1,b2,opt,candidate,mass,stress,disp,shaft}
}
engines.optimize={fields:[choice('kind','Design','Bar',['Bar','Shaft']),range('L','Length mm',500,100,1500,50),range('F','Axial force N',10000,1000,50000,1000),range('T','Torque N·m',250,10,1000,10),range('E','Young modulus GPa',200,50,210,5),range('G','Shear modulus GPa',80,20,85,5),range('allow','Allowable stress MPa',100,20,250,5),range('defl','Allowable extension mm',.5,.1,2,.1),range('twist','Allowable twist °',1,.2,5,.2),range('A','Candidate area mm²',180,20,2000,10),range('d','Candidate diameter mm',40,8,100,1),range('density','Density kg/m³',7850,1000,9000,50)],draw(g,p,t){
 let o=optCalc(p),xmax=Math.max(o.opt*1.6,o.candidate*1.15,5),xmin=xmax*.025,ymax=o.mass(xmax)*1.05,scan=lin(xmin,xmax,t);
 title(g,'Minimum mass under constraints',o.shaft?'Solid circular shaft, pure torsion':'Uniform tension bar, axial load');
 let m=graph(g,0,xmax,0,ymax,{xlabel:o.shaft?'Diameter, d (mm)':'Area, A (mm²)',ylabel:'Mass (kg)'}),a=m([o.opt,ymax]),b=m([xmax,0]);rect(g,a[0],a[1],b[0]-a[0],b[1]-a[1],'#39d5b61e');let a1=m([o.b1,0]),a2=m([o.b2,0]);line(g,a1,m([o.b1,ymax]),C.blue,2,[5,4]);line(g,a2,m([o.b2,ymax]),C.violet,2,[5,4]);path(g,sample(v=>[xmax*v,o.mass(xmax*v)]).map(m),C.teal,3);dot(g,m([o.opt,o.mass(o.opt)]),C.amber,7);dot(g,m([o.candidate,o.mass(o.candidate)]),o.candidate>=o.opt?C.teal:C.red,6);dot(g,m([scan,o.mass(scan)]),C.blue,4);
 textAt(g,86,64,'Blue: stress limit    Violet: deformation limit    Amber: theoretical optimum',C.muted,12);
 return result([kv('Minimum feasible '+(o.shaft?'d (mm)':'A (mm²)'),num(o.opt)),kv('Optimum mass kg',num(o.mass(o.opt),4)),kv('Candidate',o.candidate>=o.opt?'Feasible':'Infeasible'),kv('Active limit',o.b1>=o.b2?'Stress':'Deformation')],'Green region meets both lower-bound constraints. Candidate stress = '+num(o.stress(o.candidate))+' MPa; '+(o.shaft?'twist':'extension')+' = '+num(o.disp(o.candidate),5)+(o.shaft?'°':' mm')+'. The optimum is a continuous theoretical size, not a verified manufacturing specification.',table(['Quantity','Stress bound','Deformation bound','Candidate','Optimum'],[[o.shaft?'Diameter mm':'Area mm²',num(o.b1),num(o.b2),num(o.candidate),num(o.opt)],['Mass kg','—','—',num(o.mass(o.candidate),4),num(o.mass(o.opt),4)],['Stress MPa','—','—',num(o.stress(o.candidate)),num(o.stress(o.opt))],[o.shaft?'Twist °':'Extension mm','—','—',num(o.disp(o.candidate),5),num(o.disp(o.opt),5)]]));
}};
function springCalc(p){let candidates=[],Cw=(4*p.C-1)/(4*p.C-4)+.615/p.C;for(let d=2;d<=10;d+=.25)for(let n=3;n<=18;n++){let D=p.C*d,stress=Cw*8*p.F*D/(Math.PI*d**3),disp=8*p.F*D**3*n/(p.G*1000*d**4),mass=p.density*(Math.PI*d*d/4)*(Math.PI*D*n)/1e9,ok=stress<=p.allow&&Math.abs(disp-p.target)<=p.target*p.tol/100;candidates.push({d,n,D,stress,disp,mass,ok})}let feasible=candidates.filter(x=>x.ok).sort((a,b)=>a.mass-b.mass);return {candidates,feasible,best:feasible[0],Cw}}
engines.spring={fields:[range('F','Spring force N',350,50,1000,25),range('G','Shear modulus GPa',79,30,85,1),range('C','Spring index D/d',8,4,12,.5),range('allow','Allowable shear MPa',650,200,1000,25),range('target','Target deflection mm',30,5,80,2),range('tol','Deflection tolerance ±%',20,5,40,5),range('density','Density kg/m³',7850,1000,9000,50)],draw(g,p,t){
 let z=springCalc(p),m=graph(g,1.5,10.5,2,19,{xlabel:'Wire diameter (mm)',ylabel:'Active coils n'});title(g,'Discrete helical spring optimization','Candidate grid: 33 wire diameters × 16 coil counts. Green = feasible.');
 let count=Math.round(z.candidates.length*t);z.candidates.forEach((x,i)=>dot(g,m([x.d,x.n]),i>count?C.grid:x.ok?C.teal:'#6d8598',x.ok?4:2.5));if(z.best)dot(g,m([z.best.d,z.best.n]),C.amber,8);
 let b=z.best;return result([kv('Feasible candidates',z.feasible.length),kv('Best wire d (mm)',b?num(b.d):'None'),kv('Best active coils',b?b.n:'—'),kv('Estimated mass (kg)',b?num(b.mass,4):'—')],b?'Best grid candidate: mean diameter '+num(b.D)+' mm, deflection '+num(b.disp)+' mm, Wahl-corrected stress '+num(b.stress)+' MPa. Active-wire mass neglects end coils and helix pitch. Additional design checks are required.':'No candidate in the sampled grid meets both constraints. Adjust design requirements; do not accept an infeasible solution.',table(['Wire d mm','Coils n','Mean D mm','Shear MPa','Deflection mm','Mass kg'],z.feasible.slice(0,20).map(x=>[num(x.d),x.n,num(x.D),num(x.stress),num(x.disp),num(x.mass,5)])));
}};

"use strict";
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const fmt=(v,n=1)=>v==null?'—':Number(v.toFixed(n)).toString();
const initState=()=>({time:0,count:0,active:false,runTime:0,prevDetected:false,webOn:false,lastCommand:null,lastCloud:null,cloudCount:0,cloudTime:-Infinity,chip:null,hold:0,last:null,points:[],log:[],cycle:0});
function codeValues(lab,source){
 const values={};
 for(const e of lab.code.edit){
  const re=new RegExp('(^|\\n)([^\\n]*?\\b'+e.name+'\\s*=\\s*)(-?\\d+(?:\\.\\d+)?)(?=\\s*(?:;|#|$|\\n))');
  const m=source.match(re);if(!m)return {ok:false,message:'Missing editable constant '+e.name+'. Restore the scaffold and edit its value.'};
  const n=Number(m[3]);if(!Number.isFinite(n)||n<e.min||n>e.max)return {ok:false,message:e.name+' must be within '+e.min+' to '+e.max+' '+e.unit+'.'};
  if(e.step>=1&&!Number.isInteger(n))return {ok:false,message:e.name+' must be an integer.'};
  values[e.name]=n;
 }
 function strip(s){return s.replace(/\r/g,'').split('\n').map(line=>line.trimEnd()).filter(line=>line.trim()!=='').join('\n').trim()}
 function normalized(s){for(const e of lab.code.edit){let re=new RegExp('(\\b'+e.name+'\\s*=\\s*)-?\\d+(?:\\.\\d+)?');s=s.replace(re,'$1<EDIT>')}return strip(s)}
 if(normalized(source)!==normalized(lab.code.source))return {ok:false,message:'This teaching interpreter accepts the supplied code scaffold with numeric parameter edits only. Restore the scaffold or use the real IDE for other changes.'};
 return {ok:true,values,message:'Scaffold check passed. Supported values are loaded into the virtual controller.'};
}
function stepSize(lab,p){switch(lab.type){case'blink':return p.DELAY_MS/1000;case'climate':return 20;case'soil':return 2;case'pir':return p.SAMPLE_S;default:return (p.SAMPLE_MS||500)/1000}}
function calculate(lab,x,p,s,dt){
 const type=lab.type;s.time+=dt;s.cycle++;let val=0,unit='',status='NORMAL',detail='',active=false,metrics=[],cloud=null,threshold=null,valid=true;
 switch(type){
 case'blink':{
   active=!!x.supply&&s.cycle%2===1;val=+active;unit='GPIO';status=x.supply?(active?'LED ON':'LED OFF'):'NO POWER';detail='delay='+p.DELAY_MS+' ms';metrics=[['GPIO state',active?'HIGH':'LOW'],['Blink frequency',fmt(500/p.DELAY_MS,2)+' Hz'],['USB power',x.supply?'ON':'OFF']];break;}
 case'switch':{
   active=x.pressed==='Pressed';val=+active;unit='RUN';if(active)s.runTime+=dt;status=active?'RUN':'IDLE';detail='Switch read '+(active?'LOW':'HIGH');metrics=[['Switch input',active?'LOW':'HIGH'],['Run time',fmt(s.runTime)+' s'],['Utilization',fmt(100*s.runTime/s.time)+'%']];break;}
 case'ir':{
   active=x.distance<=x.range;if(active&&!s.prevDetected)s.count++;s.prevDetected=active;val=+active;unit='detection';status=active?'PART DETECTED':'CLEAR';detail='IR OUT='+ (active?'LOW':'HIGH')+'; edges='+s.count;metrics=[['IR output',active?'LOW':'HIGH'],['Edge count',String(s.count)],['LED / buzzer',active?'ON':'OFF']];break;}
 case'climate':{
   valid=x.fault==='Valid';val=valid?x.temperature:null;unit='°C';threshold=p.TEMP_LIMIT;active=valid&&val>=threshold;status=valid?(active?'HIGH':'NORMAL'):'INVALID SENSOR';
   if(valid&&x.network==='Connected'&&s.time-s.cloudTime>=20){s.lastCloud={value:fmt(val)+' °C · '+fmt(x.humidity)+'% RH',time:s.time};s.cloudTime=s.time;s.cloudCount++}
   detail=valid?'T='+fmt(val)+' °C, RH='+x.humidity+'%':'DHT read failed; sample rejected';cloud={label:'Virtual ThingSpeak channel',link:x.network,reading:s.lastCloud?.value||'No valid upload',count:s.cloudCount,time:s.lastCloud?.time};
   metrics=[['Air temperature',valid?fmt(val)+' °C':'INVALID'],['Relative humidity',valid?fmt(x.humidity)+'%':'—'],['Alarm',status]];break;}
 case'web':{
   if(x.network==='Connected'){s.webOn=x.command==='ON';s.lastCommand=x.command}
   active=s.webOn;val=+active;unit='GPIO';status=active?'LAMP ON':'LAMP OFF';detail=x.network==='Connected'?'HTTP 200 /'+x.command.toLowerCase():'Network offline; last accepted state retained';
   cloud={label:'Virtual ESP web page',link:x.network,reading:status,count:s.cycle,command:x.command};metrics=[['Network',x.network],['Last request',s.lastCommand||'None'],['Actual lamp',active?'ON':'OFF']];break;}
 case'soil':{
   val=clamp(100*(p.DRY_ADC-x.adc)/(p.DRY_ADC-p.WET_ADC),0,100);unit='% wetness';threshold=p.DRY_LIMIT;active=val<threshold;status=active?'DRY':'NORMAL';detail='ADC='+x.adc+'; relative wetness='+fmt(val)+'%';
   if(x.network==='Connected'&&s.time-s.cloudTime>=2){s.lastCloud={value:fmt(val)+'% · '+x.temperature+' °C · '+x.humidity+'% RH',time:s.time};s.cloudTime=s.time;s.cloudCount++}
   cloud={label:'Virtual Blynk datastreams',link:x.network,reading:s.lastCloud?.value||'No valid upload',count:s.cloudCount,time:s.lastCloud?.time};metrics=[['Wetness',fmt(val)+'%'],['Temperature',x.temperature+' °C'],['Humidity',x.humidity+'% RH']];break;}
 case'ldr':{
   val=Math.round(x.light/100*65535);unit='ADC';threshold=p.LIMIT;active=val<threshold;if(active)s.runTime+=dt;status=active?'LIGHT ON':'LIGHT OFF';detail='ADC='+val+'; V='+fmt(val*3.3/65535,3)+' V';metrics=[['ADC counts',String(val)],['Voltage',fmt(val*3.3/65535,3)+' V'],['Lamp duty',fmt(100*s.runTime/s.time)+'%']];break;}
 case'ultra':{
   valid=x.echo==='Good';const pulse=valid?Math.round(2*x.distance/.0343):null;val=valid?pulse*p.SOUND_CM_US/2:null;unit='cm';active=valid;status=valid?'VALID ECHO':'NO ECHO';detail=valid?'Echo '+pulse+' µs; d='+fmt(val,2)+' cm':'Timeout: invalid distance';metrics=[['Round trip',valid?pulse+' µs':'TIMEOUT'],['Distance',valid?fmt(val,2)+' cm':'—'],['Tank fill',valid?fmt(clamp(100-val,0,100))+'%':'—']];cloud={label:'SSD1306 OLED',link:'I²C',reading:valid?fmt(val,2)+' cm':'NO ECHO'};break;}
 case'chip':{
   const target=x.ambient+2+.32*x.load;s.chip=s.chip===null?x.ambient+2:s.chip+(target-s.chip)*(1-Math.exp(-dt/6));const volts=.706-.001721*(s.chip-27);const raw=Math.round(volts/3.3*65535);val=27-(raw*3.3/65535-.706)/.001721;unit='°C';threshold=p.TEMP_LIMIT;active=val>=threshold;status=active?'HIGH':'NORMAL';detail='ADC4='+raw+'; chip estimate='+fmt(val,2)+' °C';metrics=[['ADC4 voltage',fmt(raw*3.3/65535,3)+' V'],['Chip temp.',fmt(val,2)+' °C'],['Rise above air',fmt(val-x.ambient,2)+' °C']];cloud={label:'SSD1306 OLED',link:'I²C',reading:fmt(val,2)+' °C · '+status};break;}
 case'pir':{
   if(x.motion==='Motion')s.hold=x.hold;else s.hold=Math.max(0,s.hold-dt);active=s.hold>0;val=+active;unit='PIR';status=active?'MOTION':'NO MOTION';detail='PIR='+val+'; remaining hold '+fmt(s.hold)+' s';if(active)s.runTime+=dt;metrics=[['PIR output',active?'HIGH':'LOW'],['Hold time',fmt(s.hold)+' s'],['Demand duration',fmt(s.runTime)+' s']];break;}
 }
 const output={val,unit,status,detail,active,metrics,cloud,threshold,valid,time:s.time};
 s.points.push({t:s.time,v:val,threshold});if(s.points.length>100)s.points.shift();
 s.log.push('['+fmt(s.time,2)+' s] '+status+' | '+detail);if(s.log.length>70)s.log.shift();s.last=output;return output;
}
const palette={ink:'#d8e7ed',muted:'#a7bdc8',grid:'#244452',steel:'#91a8b2',teal:'#53d9bf',amber:'#f7bf66',red:'#fa7775',blue:'#65bfff',dark:'#142e3b',panel:'#1f4050'};
function box(g,x,y,w,h,fill,stroke='#496675',rad=6){g.beginPath();g.roundRect(x,y,w,h,rad);g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=1.4;g.stroke()}}
function line(g,x,y,x2,y2,color=palette.steel,w=2,dash=[]){g.beginPath();g.strokeStyle=color;g.lineWidth=w;g.setLineDash(dash);g.moveTo(x,y);g.lineTo(x2,y2);g.stroke();g.setLineDash([])}
function txt(g,x,y,t,color=palette.ink,size=13,align='left',weight='500'){g.fillStyle=color;g.textAlign=align;g.font=weight+' '+size+'px system-ui,sans-serif';g.fillText(String(t),x,y);g.textAlign='left'}
function disk(g,x,y,r,fill,stroke=null){g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=2;g.stroke()}}
function poly(g,pts,fill,stroke=null){g.beginPath();g.moveTo(...pts[0]);pts.slice(1).forEach(z=>g.lineTo(...z));g.closePath();g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=1.5;g.stroke()}}
function arrow(g,x,y,x2,y2,color=palette.teal){line(g,x,y,x2,y2,color,2);const a=Math.atan2(y2-y,x2-x);poly(g,[[x2,y2],[x2-10*Math.cos(a-.45),y2-10*Math.sin(a-.45)],[x2-10*Math.cos(a+.45),y2-10*Math.sin(a+.45)]],color)}
function bulb(g,x,y,on){disk(g,x,y,20,on?'#ffc95d':'#3a5360',on?'#ffe9ad':'#73909c');if(on){g.save();g.globalAlpha=.2;disk(g,x,y,32,'#ffce56');g.restore();for(let a=0;a<Math.PI*2;a+=Math.PI/4)line(g,x+Math.cos(a)*25,y+Math.sin(a)*25,x+Math.cos(a)*32,y+Math.sin(a)*32,'#f8bf66',2)}box(g,x-8,y+17,16,10,'#92acb3',null,2)}
function motor(g,x,y,on,t,scale=1){g.save();g.translate(x,y);g.scale(scale,scale);box(g,-51,-31,102,62,'#547683','#a5c0c7');for(let i=-38;i<48;i+=13)line(g,i,-26,i,26,'#8faab2',4);box(g,-45,31,90,12,'#6a8792',null);disk(g,49,0,33,'#304e60','#9eb9c2');disk(g,49,0,23,'#163544');for(let i=0;i<4;i++){let a=i*Math.PI/2+(on?t*4:0);line(g,49,0,49+Math.cos(a)*20,Math.sin(a)*20,on?palette.teal:palette.steel,5)}disk(g,49,0,5,'#c7d8db');line(g,74,0,111,0,'#bac9cd',9);g.restore()}
function sensor(g,x,y,label,active,color=palette.blue){box(g,x-31,y-22,62,44,'#285e62','#7cc4be');disk(g,x-16,y,8,active?color:'#36555f');disk(g,x+16,y,8,'#99b1bb','#c4d9de');txt(g,x,y+36,label,palette.muted,11,'center')}
function person(g,x,y,move,t){const dx=move?Math.sin(t*2)*12:0;g.save();g.translate(x+dx,y);disk(g,0,-67,15,'#b1c9d0');line(g,0,-51,0,0,'#b1c9d0',13);line(g,0,-42,-24,-14,'#93b2bd',8);line(g,0,-42,24,-16,'#93b2bd',8);line(g,0,0,-18,42,'#9db6bf',9);line(g,0,0,18,42,'#9db6bf',9);g.restore()}
function twin(g,lab,x,s,power,frame=0){
 g.clearRect(0,0,760,400);g.fillStyle=palette.dark;g.fillRect(0,0,760,400);
 for(let i=20;i<760;i+=28)line(g,i,60,i,342,palette.grid,.65);for(let i=60;i<349;i+=28)line(g,16,i,744,i,palette.grid,.65);
 txt(g,22,30,lab.app,palette.ink,19,'left','700');txt(g,738,30,'SIMULATED BENCH',palette.muted,11,'right','750');
 const o=s.last,on=power&&!!o?.active,t=frame, type=lab.type, signal=power&&o?palette.teal:palette.muted;
 if(type==='blink'||type==='switch'){
   box(g,46,96,196,188,'#294b5b','#7895a1');txt(g,144,120,type==='blink'?'Controller panel':'Machine control panel',palette.ink,14,'center','700');disk(g,144,176,34,x.pressed==='Pressed'?'#087b75':'#425c68','#93b5bd');txt(g,144,180,type==='blink'?'USB':x.pressed==='Pressed'?'PRESS':'START',palette.ink,12,'center','800');bulb(g,144,239,on);arrow(g,245,198,298,198,signal);motor(g,408,200,type==='switch'&&on,t,1.2);box(g,540,120,166,130,'#214657','#74929f');txt(g,623,149,'STATUS',palette.muted,12,'center');txt(g,623,188,power?(o?.status||'READY'):'NOT POWERED',on?palette.teal:palette.ink,17,'center','700');txt(g,623,217,type==='switch'?'RUN / IDLE MODEL':'LED SIGNAL TEST',palette.muted,10,'center');line(g,290,290,506,290,palette.steel,3);
 }else if(type==='ir'){
   box(g,68,210,626,60,'#354f5d','#8faaaf');for(let i=88;i<682;i+=40){disk(g,i,244,13,'#263f4b','#829ba7');line(g,i,231,i,257,'#455e6a',2)}
   const objX=356+clamp((x.distance-12)*8,-180,210);box(g,objX-36,158,72,50,'#a3b9bf','#d0e1df');line(g,objX-24,168,objX+24,168,'#e4ecef',3);
   sensor(g,356,94,'IR emitter / receiver',on);line(g,356,118,356,158,on?palette.red:palette.muted,3,[6,5]);line(g,356,158,356,118,on?palette.red:palette.muted,2,[4,5]);bulb(g,641,128,on);txt(g,641,168,on?'ALARM':'CLEAR',on?palette.amber:palette.muted,12,'center','750');txt(g,356,307,'CONVEYOR · detection threshold '+x.range+' cm',palette.ink,15,'center');
 }else if(type==='climate'||type==='chip'){
   box(g,57,90,440,242,'#385c6b','#96aeb6');box(g,75,110,404,204,'#1b3b49','#7297a4');for(let i=85;i<470;i+=24)line(g,i,299,i,310,'#7897a0',2);
   if(type==='chip'){box(g,170,144,190,112,'#205d60','#49b7a9');box(g,237,164,60,55,on?'#9e5651':'#2d3d43','#d0b8a8');for(let i=0;i<7;i++){line(g,228,169+i*7,237,169+i*7,'#b4c4c5',2);line(g,297,169+i*7,306,169+i*7,'#b4c4c5',2)}txt(g,267,194,'RP2040',palette.ink,11,'center');txt(g,268,276,'WORKLOAD '+x.load+'%',palette.muted,13,'center');}
   else {motor(g,200,202,false,t,1);sensor(g,402,150,'DHT11',power);txt(g,270,289,'WORKSHOP AIR',palette.muted,13,'center');}
   for(let i=0;i<4;i++){let a=on?palette.amber:'#648d9a';line(g,125+i*35,125,125+i*35,148,a,2,[3,4]);}
   box(g,533,103,180,176,'#183a49','#5a8491');txt(g,623,130,type==='chip'?'I²C OLED':'CLOUD CHANNEL',palette.muted,12,'center','700');txt(g,623,172,power&&o?.valid?fmt(o.val,1)+' °C':'— °C',on?palette.amber:palette.teal,26,'center','750');txt(g,623,208,power?(o?.status||'READY'):'OFFLINE',palette.ink,12,'center','700');txt(g,623,237,type==='chip'?'CHIP ESTIMATE':(x.humidity+'% RH'),palette.muted,11,'center');arrow(g,495,188,530,188,signal);
 }else if(type==='web'||type==='ldr'){
   box(g,60,76,280,250,'#345866','#89a7b2');line(g,78,298,324,298,palette.steel,4);box(g,107,267,182,26,'#778e98',null);box(g,178,188,55,80,'#90a6af',null);line(g,206,188,206,119,palette.steel,10);box(g,155,108,103,18,'#6e8d9a',null);bulb(g,206,147,on);
   if(on){g.save();g.globalAlpha=.2;poly(g,[[183,165],[229,165],[306,271],[109,271]],'#ffe59a');g.restore();}
   txt(g,199,312,'MODEL INSPECTION STATION',palette.ink,10,'center','700');
   if(type==='web'){box(g,423,90,266,201,'#1d3b4b','#7395a3');box(g,433,101,246,27,'#526e79',null);txt(g,449,119,'http://virtual-device/',palette.ink,11);box(g,457,145,86,47,on?'#1b8f79':'#315766');txt(g,500,174,'ON',palette.ink,14,'center','700');box(g,560,145,86,47,!on?'#82534d':'#315766');txt(g,603,174,'OFF',palette.ink,14,'center','700');txt(g,556,229,x.network==='Connected'?'Wi-Fi connected':'Wi-Fi disconnected',x.network==='Connected'?palette.teal:palette.red,13,'center');arrow(g,422,218,345,218,signal);}
   else{sensor(g,444,142,'LDR module',power);disk(g,608,122,25,x.light>50?palette.amber:'#637783');txt(g,608,167,'Light '+x.light+'%',palette.ink,14,'center');arrow(g,575,142,483,142,palette.amber);box(g,413,210,265,80,'#254b5c');txt(g,545,239,'ADC threshold control',palette.ink,13,'center','700');txt(g,545,265,power?(o?.status||'READY'):'NOT POWERED',on?palette.amber:palette.muted,13,'center');}
 }else if(type==='soil'){
   box(g,56,165,450,160,'#7d624a','#b79c7d');const wet=power&&o?.valid?o.val:40;
   g.save();g.globalAlpha=.3+wet*.004;box(g,66,183,430,132,'#3d6154',null);g.restore();
   for(let i=0;i<16;i++)disk(g,80+(i*67)%408,193+(i*37)%112,3,'#a9947c');
   line(g,174,74,174,167,palette.teal,8);line(g,175,99,264,99,palette.teal,7);for(let i=0;i<4;i++)disk(g,264,120+i*13,4,palette.blue);line(g,338,116,338,266,'#b8d4d4',7);line(g,353,116,353,266,'#b8d4d4',7);box(g,319,96,55,29,'#286b67','#a7d8ca');txt(g,346,87,'Soil probe',palette.ink,12,'center');txt(g,278,310,'IRRIGATION TEST BED',palette.ink,12,'center','700');box(g,537,99,177,190,'#203e4c','#7595a1');txt(g,625,127,'BLYNK (VIRTUAL)',palette.muted,11,'center','700');txt(g,625,177,power?fmt(wet)+'%':'—',palette.teal,26,'center','750');txt(g,625,210,power?(o?.status||'READY'):'OFFLINE',on?palette.amber:palette.ink,14,'center','700');txt(g,625,245,x.network,palette.muted,12,'center');arrow(g,386,115,532,115,signal);
 }else if(type==='ultra'){
   box(g,84,104,340,242,'#284b5e','#a2bbc2',4);let fill=100-x.distance;box(g,96,334-(fill/100)*208,316,(fill/100)*208,'#276f9e',null,1);line(g,96,334-(fill/100)*208,412,334-(fill/100)*208,palette.blue,2);sensor(g,254,88,'HC-SR04',on);const y=334-(fill/100)*208;line(g,247,110,247,y,x.echo==='Good'?palette.teal:palette.muted,3,[6,4]);if(x.echo==='Good')arrow(g,266,y,266,110,palette.blue);for(let i=0;i<=4;i++){line(g,424,126+i*52,440,126+i*52,palette.steel);txt(g,446,130+i*52,String(100-i*25)+'%',palette.muted,10)}
   box(g,533,113,177,157,'#214758','#83a5b3');box(g,550,139,143,94,'#122a34','#698a94');txt(g,621,163,'OLED · DISTANCE',palette.muted,10,'center');txt(g,621,200,power&&o?.valid?fmt(o.val,1)+' cm':power&&o?'NO ECHO':'—',palette.teal,20,'center','750');txt(g,621,248,'Air gap: '+x.distance+' cm',palette.ink,11,'center');arrow(g,478,192,526,192,signal);
 }else if(type==='pir'){
   box(g,57,82,470,250,'#203f4e','#7899a6');sensor(g,98,172,'PIR',on);g.save();g.globalAlpha=.17;poly(g,[[128,172],[503,94],[503,295]],on?'#67e2b8':'#a9bdc6');g.restore();line(g,128,172,503,94,palette.muted,1,[5,4]);line(g,128,172,503,295,palette.muted,1,[5,4]);person(g,340,222,x.motion==='Motion',t);txt(g,291,315,'OCCUPANCY DETECTION ZONE',palette.ink,12,'center','700');box(g,558,120,140,160,'#254d5a','#83a0ad');bulb(g,628,164,on);txt(g,628,215,on?'MOTION':'NO MOTION',on?palette.teal:palette.muted,12,'center','750');txt(g,628,252,'Demand signal',palette.muted,10,'center');
 }
 box(g,20,355,720,32,'#1c4552',null,5);txt(g,34,376,power&&o?'t = '+fmt(o.time,2)+' s  ·  '+o.status:'PREVIEW · Run the linked controller after wiring and program check.',palette.ink,12,'left','650');
}
function wiringDiagram(g,lab,chosen){
 const n=lab.pins.length,w=620,h=Math.max(220,80+n*30);g.canvas.width=w;g.canvas.height=h;g.fillStyle='#142e3b';g.fillRect(0,0,w,h);let ports=boards[lab.family];box(g,25,35,148,h-60,'#255a5f','#7bb6b4');txt(g,99,20,lab.board,palette.ink,14,'center','700');box(g,39,h/2-16,33,32,'#112b38','#9db8be');txt(g,55,h/2+4,'IC',palette.muted,11,'center');
 const py=i=>50+(h-87)*(i/(ports.length-1||1));
 ports.forEach((p,i)=>{disk(g,164,py(i),4,'#c5d6d9');txt(g,151,py(i)+4,p,palette.ink,11,'right')});
 lab.pins.forEach((p,i)=>{let yy=49+i*30;box(g,413,yy-12,195,24,'#244b5c','#4c7382',4);disk(g,417,yy,4,'#adc4cb');txt(g,427,yy+4,p.terminal,palette.ink,10);let port=chosen[i];if(port&&ports.includes(port)){let color=p.color==='power'?'#ff7163':p.color==='ground'?'#97aeba':'#54cce1',a=py(ports.indexOf(port)),mid=209+i*17;line(g,164,a,mid,a,color,2);line(g,mid,a,mid,yy,color,2);line(g,mid,yy,417,yy,color,2);disk(g,417,yy,4,color)}});
 txt(g,w-12,h-8,'Select ports below · wires update live',palette.muted,10,'right');
}
function trend(g,points,unit){
 const W=700,H=250;g.fillStyle=palette.dark;g.fillRect(0,0,W,H);const x0=53,y0=19,x1=684,y1=213;const valid=points.filter(p=>p.v!==null);
 const vals=valid.map(p=>p.v).concat(points.filter(p=>p.threshold!==null).map(p=>p.threshold));let ymin=Math.min(...vals,0),ymax=Math.max(...vals,1);if(ymax===ymin)ymax=ymin+1;let tmax=points.at(-1)?.t||1,tmin=points[0]?.t||0;if(tmax-tmin<1)tmax=tmin+1;
 const X=t=>x0+(t-tmin)/(tmax-tmin)*(x1-x0),Y=v=>y1-(v-ymin)/(ymax-ymin)*(y1-y0);
 for(let i=0;i<=4;i++){let y=y1-i*(y1-y0)/4;line(g,x0,y,x1,y,palette.grid,1);txt(g,45,y+4,fmt(ymin+i*(ymax-ymin)/4,1),palette.muted,10,'right')}
 for(let i=0;i<=5;i++){let x=x0+i*(x1-x0)/5;line(g,x,y0,x,y1,palette.grid,1);txt(g,x,y1+16,fmt(tmin+i*(tmax-tmin)/5,1),palette.muted,10,'center')}
 txt(g,x0,12,unit||'Reading',palette.ink,11,'left','650');txt(g,x1,H-4,'Time (s)',palette.muted,10,'right');
 let prev=null;for(let p of points){if(p.v===null){prev=null;continue}if(prev)line(g,X(prev.t),Y(prev.v),X(p.t),Y(p.v),palette.teal,2);disk(g,X(p.t),Y(p.v),3,palette.teal);prev=p}
 let th=points.at(-1)?.threshold;if(th!=null){line(g,x0,Y(th),x1,Y(th),palette.amber,1.4,[6,5]);txt(g,x1-4,Y(th)-5,'limit '+fmt(th),palette.amber,10,'right')}
 if(!valid.length)txt(g,370,121,'Run or step the controller to collect readings.',palette.muted,14,'center');
}

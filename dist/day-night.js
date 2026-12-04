export function createDayNightCycle(T,{scene,sky,sun,hemi,renderer,cloudMaterial,duration=480,startHour=9}){
  let elapsed=0,hours=startHour,night=0;
  const dayTop=new T.Color('#65a9d4'),dayHorizon=new T.Color('#dbe8d7'),nightTop=new T.Color('#07132c'),nightHorizon=new T.Color('#21324c'),sunset=new T.Color('#e4a17d');
  const dayFog=new T.Color('#b8d5d3'),nightFog=new T.Color('#17273f'),dayGround=new T.Color('#73854c'),nightGround=new T.Color('#334d4b');
  const moonLight=new T.DirectionalLight('#a5bddf',.3);scene.add(moonLight,moonLight.target);
  const sunDisc=new T.Mesh(new T.SphereGeometry(22,16,12),new T.MeshBasicMaterial({color:'#ffe5b0',fog:false}));sunDisc.name='Sun';sunDisc.scale.setScalar(20000/1800);scene.add(sunDisc);
  const moon=new T.Group();moon.name='Moon';const globe=new T.Mesh(new T.SphereGeometry(17,16,12),new T.MeshBasicMaterial({color:'#dce4e0',fog:false}));moon.add(globe);
  const craterMat=new T.MeshBasicMaterial({color:'#a5b7bb',fog:false});for(let i=0;i<7;i++){const a=i*2.4,crater=new T.Mesh(new T.SphereGeometry(2.2+(i%3),8,6),craterMat);crater.position.set(Math.cos(a)*7,Math.sin(a)*7,13);crater.scale.z=.25;moon.add(crater);}moon.scale.setScalar(20000/1800);scene.add(moon);
  let seed=412;const random=()=>{seed=seed*16807%2147483647;return(seed-1)/2147483646;};
  const starsPosition=[];for(let i=0;i<900;i++){const a=random()*Math.PI*2,y=.08+random()*.92,r=Math.sqrt(1-y*y)*2400;starsPosition.push(Math.cos(a)*r,y*2400,Math.sin(a)*r);}
  const starGeometry=new T.BufferGeometry();starGeometry.setAttribute('position',new T.Float32BufferAttribute(starsPosition,3));
  const stars=new T.Points(starGeometry,new T.PointsMaterial({color:'#f2eee3',size:1.7,sizeAttenuation:false,transparent:true,opacity:0,depthWrite:false,fog:false}));stars.name='Night stars';stars.scale.setScalar(8);scene.add(stars);
  const direction=new T.Vector3(),sunColor=new T.Color(),horizon=new T.Color(),fog=new T.Color();
  const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
  function update(dt,{player,camera,titanHeight=0,region='GRASSLAND CLEARING'}={}){
    elapsed+=dt;hours=(startHour+elapsed/duration*24)%24;
    const angle=(hours-6)/24*Math.PI*2,elevation=Math.sin(angle),daylight=smooth(-.12,.22,elevation),golden=(1-smooth(.05,.42,Math.abs(elevation)))*daylight;
    night=1-daylight;direction.set(-Math.cos(angle),elevation,Math.sin(angle*.7)*.45+.15).normalize();
    sky.position.copy(camera.position);sky.material.uniforms.topColor.value.copy(nightTop).lerp(dayTop,daylight);
    horizon.copy(nightHorizon).lerp(dayHorizon,daylight).lerp(sunset,golden*.8);sky.material.uniforms.bottomColor.value.copy(horizon);
    fog.copy(nightFog).lerp(dayFog,daylight).lerp(sunset,golden*.38);scene.fog.color.copy(fog);scene.background.copy(fog);
    const desiredFog=titanHeight?.00023:region.includes('REDWOOD')?.0007:region.includes('OCEAN')||region.includes('SEA BRIDGE')?.00010+night*.00007:region==='NORTHWOOD FOREST'?.0008:.00042+night*.00012;scene.fog.density+=(desiredFog-scene.fog.density)*(1-Math.exp(-dt*3));
    sun.intensity=(.9+2.7*Math.max(0,elevation))*daylight;sunColor.set('#fff0cf').lerp(new T.Color('#efaa7b'),golden*.7);sun.color.copy(sunColor);
    const reach=Math.max(310,titanHeight*2.6);sun.position.copy(player.position).addScaledVector(direction,reach);sun.target.position.copy(player.position);sun.target.updateMatrixWorld();
    hemi.intensity=.58+daylight*1.57;hemi.color.copy(nightHorizon).lerp(new T.Color('#e2f4ff'),daylight);hemi.groundColor.copy(nightGround).lerp(dayGround,daylight);
    moonLight.intensity=night*.4;moonLight.position.copy(player.position).addScaledVector(direction,-250);moonLight.target.position.copy(player.position);moonLight.target.updateMatrixWorld();
    sunDisc.position.copy(camera.position).addScaledVector(direction,20000);sunDisc.visible=elevation>-.12;
    moon.position.copy(camera.position).addScaledVector(direction,-20000);moon.visible=elevation<.05;moon.lookAt(camera.position);
    stars.position.copy(camera.position);stars.material.opacity=night*.86;stars.visible=night>.03;
    if(cloudMaterial)cloudMaterial.color.set('#fffdf1').lerp(new T.Color('#657690'),night*.75);
    renderer.toneMappingExposure=1.12+daylight*.13;
    const shadowSpan=titanHeight?titanHeight*1.1:region==='EASTGATE CITY'||region==='EASTGATE SHOPPING DISTRICT'?75:region==='NORTHWOOD FOREST'?48:24;
    if(sun.shadow.camera.right!==shadowSpan||sun.shadow.camera.far<reach*2){Object.assign(sun.shadow.camera,{left:-shadowSpan,right:shadowSpan,top:shadowSpan,bottom:-shadowSpan,far:Math.max(700,reach*2.5)});sun.shadow.camera.updateProjectionMatrix();}
    return{hours,night,daylight,label:night>.95?'NIGHT':golden>.3?(hours<12?'SUNRISE':'SUNSET'):'DAYLIGHT',time:String(Math.floor(hours)).padStart(2,'0')+':'+String(Math.floor(hours%1*60)).padStart(2,'0')};
  }
  return{update,duration,get hours(){return hours;},get night(){return night;},get elapsed(){return elapsed;},objects:{moon,sunDisc,stars,moonLight}};
}

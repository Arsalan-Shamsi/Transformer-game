export const SEA_LEVEL=-8;
export const ISLAND={name:'SUNREACH ISLAND',x:10200,z:0,radiusX:2600,radiusZ:2350};
export const SEA_BRIDGE={minX:2380,maxX:8250,z:190,width:38,deckY:30};
export const EXPANDED_BOUNDS={minX:-4000,maxX:14500,minZ:-6500,maxZ:6500};
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
export function islandRadius(x,z){
  const dx=(x-ISLAND.x)/ISLAND.radiusX,dz=(z-ISLAND.z)/ISLAND.radiusZ;
  const angle=Math.atan2(dz,dx);
  return Math.hypot(dx,dz)+Math.sin(angle*5)*.025+Math.cos(angle*9)*.014;
}
export function islandBiome(x,z){
  const r=islandRadius(x,z);
  if(r>1.04)return'ocean';
  if(r>.88)return'beach';
  return z< -180+Math.sin(x*.0018)*220||x>10950&&z<1000?'redwoods':'desert';
}
export function islandHeight(x,z){
  const r=islandRadius(x,z),land=1-smooth(.87,1.06,r);
  const hills=26+14*Math.sin(x*.0017)*Math.cos(z*.002)+8*Math.sin(z*.0031);
  const dunes=7*Math.sin(x*.009+Math.sin(z*.003)*2)+5*Math.cos(z*.012+x*.002);
  const redwoods=smooth(200,-350,z-Math.sin(x*.0018)*220);
  const mesa=130*Math.exp(-(((x-10050)/410)**2+((z-1000)/380)**2));
  return -135+land*(161+hills+dunes*(1-redwoods)+mesa);
}
export function createOceanLayout(mainlandHeight){
  function terrainHeight(x,z){
    if(x>6500)return islandHeight(x,z);
    const west=smooth(-3400,-2770,x),east=1-smooth(2470,3200,x),northSouth=1-smooth(1250,2040,Math.abs(z));
    const land=Math.min(west,east,northSouth);
    return -135+land*(135+mainlandHeight(x,z));
  }
  const onBridge=(x,z,padding=0)=>x>=SEA_BRIDGE.minX&&x<=SEA_BRIDGE.maxX&&Math.abs(z-SEA_BRIDGE.z)<=SEA_BRIDGE.width/2+padding;
  function bridgeHeight(x){
    if(x<3100){const t=smooth(SEA_BRIDGE.minX,3100,x);return terrainHeight(SEA_BRIDGE.minX,SEA_BRIDGE.z)*(1-t)+SEA_BRIDGE.deckY*t;}
    if(x>7800){const t=smooth(7800,SEA_BRIDGE.maxX,x);return SEA_BRIDGE.deckY*(1-t)+terrainHeight(SEA_BRIDGE.maxX,SEA_BRIDGE.z)*t;}
    return SEA_BRIDGE.deckY;
  }
  const height=(x,z)=>onBridge(x,z)?bridgeHeight(x):terrainHeight(x,z);
  const isWater=(x,z)=>!onBridge(x,z)&&terrainHeight(x,z)<SEA_LEVEL+.2;
  function regionAt(x,z){
    if(onBridge(x,z)&&x>2700&&x<8000)return'AZURE SEA BRIDGE';
    if(isWater(x,z))return'AZURE OCEAN';
    if(x>6500){const biome=islandBiome(x,z);return biome==='redwoods'?'TITANWOOD REDWOOD FOREST':biome==='desert'?'SUNREACH DESERT':'SUNREACH COAST';}
    if(x>2450||x< -2770||Math.abs(z)>1250)return'MAINLAND COAST';
    return null;
  }
  function nearestDryPoint(x,z){
    const choices=[{x:Math.max(-2770,Math.min(2450,x)),z:Math.max(-1230,Math.min(1230,z))},{x:Math.max(SEA_BRIDGE.minX,Math.min(SEA_BRIDGE.maxX,x)),z:SEA_BRIDGE.z}];
    const angle=Math.atan2(z/ISLAND.radiusZ,(x-ISLAND.x)/ISLAND.radiusX);
    choices.push({x:ISLAND.x+Math.cos(angle)*ISLAND.radiusX*.8,z:Math.sin(angle)*ISLAND.radiusZ*.8});
    return choices.filter(p=>!isWater(p.x,p.z)).sort((a,b)=>Math.hypot(x-a.x,z-a.z)-Math.hypot(x-b.x,z-b.z))[0];
  }
  return{height,terrainHeight,bridgeHeight,onBridge,isWater,regionAt,nearestDryPoint,seaLevel:SEA_LEVEL,island:ISLAND,bridge:SEA_BRIDGE,biomeAt:islandBiome};
}

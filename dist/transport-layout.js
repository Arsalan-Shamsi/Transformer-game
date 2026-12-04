export const AIRPORT = {
  name: 'EASTGATE AIRPORT', bounds: {minX: 1750, maxX: 2360, minZ: 730, maxZ: 1225},
  terminal: {x: 2100, z: 850, width: 256, depth: 70, height: 15},
  runway: {x: 2090, z: 1110, length: 470, width: 48}, pedestrianCount: 24
};
export const TRAIN_STATION = {
  name: 'EASTGATE RAIL STATION', bounds: {minX: 875, maxX: 1290, minZ: 930, maxZ: 1320},
  terminal: {x: 1100, z: 1100, width: 244, depth: 80, height: 14},
  bay: {x: 1140, z: 1220, hx: 14, hz: 14}, berth: {x: 1140, z: 1274.8}, pedestrianCount: 16
};
export const RAILWAY = {name: 'EASTGATE RAILWAY', gauge: 2.8304, laneOffset: 5.2, rootHeight: .37};
export function transportRoads() {
  return [
    {id: 'airport-approach', name: 'Airport Approach', width: 24, paved: true, points: [[2080,570],[2080,680],[2080,775]]},
    {id: 'airport-forecourt', name: 'Airport Terminal Road', width: 24, paved: true, points: [[1820,775],[2080,775],[2320,775]]},
    {id: 'station-approach', name: 'Rail Station Approach', width: 24, paved: true, points: [[1130,570],[1130,760],[1100,970],[1100,1000]]},
    {id: 'station-forecourt', name: 'Station Square', width: 24, paved: true, points: [[940,1000],[1100,1000],[1260,1000]]}
  ];
}
export function createRailLayout(T, height) {
  const curve = new T.CurvePath(), v = (x,z) => new T.Vector3(x,0,z);
  function line(a,b) {curve.add(new T.LineCurve3(v(...a),v(...b)));}
  function bend(a,b,c) {curve.add(new T.QuadraticBezierCurve3(v(...a),v(...b),v(...c)));}
  line([1100,1280],[2220,1280]); bend([2220,1280],[2400,1280],[2400,1100]);
  line([2400,1100],[2400,-1100]); bend([2400,-1100],[2400,-1280],[2220,-1280]);
  line([2220,-1280],[960,-1280]); bend([960,-1280],[800,-1280],[800,-1100]);
  line([800,-1100],[800,1100]); bend([800,1100],[800,1280],[960,1280]); line([960,1280],[1100,1280]);
  const length=curve.getLength(),wrap=s=>((s%length)+length)%length;
  function at(s,lane=0) {
    const distance=wrap(s),t=distance/length,p=curve.getPointAt(t),d=curve.getTangentAt(t).setY(0).normalize();
    p.add(new T.Vector3(-d.z,0,d.x).multiplyScalar(lane===0?-RAILWAY.laneOffset:RAILWAY.laneOffset));
    p.y=height(p.x,p.z)+RAILWAY.rootHeight;
    return {position:p,tangent:d,yaw:Math.atan2(d.x,d.z),distance};
  }
  const sampleCount=Math.ceil(length/4),samples=Array.from({length:sampleCount},(_,i)=>at(i/sampleCount*length));
  const grid=new Map(),cell=80;
  for(const sample of samples){const p=sample.position,key=Math.floor(p.x/cell)+','+Math.floor(p.z/cell);if(!grid.has(key))grid.set(key,[]);grid.get(key).push(p);}
  function near(x,z,r=15){const cx=Math.floor(x/cell),cz=Math.floor(z/cell);for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++)for(const p of grid.get((cx+dx)+','+(cz+dz))||[])if((x-p.x)**2+(z-p.z)**2<r*r)return true;return false;}
  function nearest(position,lane=0) {
    let result=null,best=Infinity;
    for(let i=0;i<sampleCount;i++) {
      const a=lane===0?samples[i]:at(i/sampleCount*length,lane),b=lane===0?samples[(i+1)%sampleCount]:at((i+1)/sampleCount*length,lane);
      const dx=b.position.x-a.position.x,dz=b.position.z-a.position.z,t=Math.max(0,Math.min(1,((position.x-a.position.x)*dx+(position.z-a.position.z)*dz)/(dx*dx+dz*dz||1)));
      const d=Math.hypot(position.x-a.position.x-dx*t,position.z-a.position.z-dz*t);
      if(d<best){best=d;result={...at((i+t)/sampleCount*length,lane),distanceToTrack:d};}
    }
    return result;
  }
  const inBay=p=>Math.abs(p.x-TRAIN_STATION.bay.x)<=TRAIN_STATION.bay.hx&&Math.abs(p.z-TRAIN_STATION.bay.z)<=TRAIN_STATION.bay.hz&&Math.abs(p.y-height(p.x,p.z))<4;
  return {spec:RAILWAY,curve,length,wrap,at,nearest,samples,inBay,near,berth:nearest(new T.Vector3(TRAIN_STATION.berth.x,0,TRAIN_STATION.berth.z)).distance};
}

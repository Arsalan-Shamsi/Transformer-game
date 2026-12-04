import {createOceanLayout,EXPANDED_BOUNDS} from './ocean-layout.js';
import {NEIGHBORHOOD} from './neighborhood-layout.js';
import {SHOPPING_DISTRICT,shoppingRoutes} from './shopping-layout.js';
import {AIRPORT,TRAIN_STATION,createRailLayout,transportRoads} from './transport-layout.js';
export const WORLD_BOUNDS=EXPANDED_BOUNDS;
export const CITY={xs:[940,1130,1320,1510,1700,1890,2080],zs:[-570,-380,-190,0,190,380,570],roadWidth:24,minX:850,maxX:2200,minZ:-700,maxZ:700};
export const TUNNELS=[{id:'east',name:'Eastgate Tunnel',start:420,end:740,width:96,ceiling:74},{id:'west',name:'Northwood Tunnel',start:-740,end:-420,width:96,ceiling:74}];

export function createWorldLayout(T){
  const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
  function mainlandHeight(x,z){
    const original=.65*Math.sin(x*.022)*Math.cos(z*.024)+.36*Math.sin(z*.033)+.2*Math.sin((x+z)*.043);
    const forest=smooth(-700,-1100,x)*(3.5*Math.sin(x*.006)*Math.cos(z*.008)+1.4*Math.sin(z*.015));
    const city=smooth(760,900,x);
    const tunnel=smooth(380,420,Math.abs(x))*(1-smooth(740,780,Math.abs(x)))*(1-smooth(48,70,Math.abs(z)));
    return (original+forest)*(1-city)*(1-tunnel);
  }
  const ocean=createOceanLayout(mainlandHeight),height=ocean.height;
  const makeCurve=points=>new T.CatmullRomCurve3(points.map(([x,z])=>new T.Vector3(x,0,z)),false,'centripetal');
  const routes=[
    {id:'east-road',name:'Eastgate Road',width:16,paved:true,points:[[15,-38],[72,-32],[145,30],[235,48],[330,15],[420,0],[510,0],[650,0],[740,0],[830,0],[940,0]]},
    {id:'west-road',name:'Northwood Road',width:16,paved:true,points:[[15,-38],[-70,-51],[-165,-78],[-260,-40],[-340,8],[-420,0],[-520,0],[-650,0],[-740,0],[-840,0]]},
    {id:'forest-trail',name:'Northwood Trail',width:12,paved:false,points:[[-840,0],[-940,65],[-1090,145],[-1240,110],[-1400,-15],[-1540,-100],[-1690,-35],[-1800,150],[-1990,210],[-2170,125],[-2320,-70],[-2360,-310],[-2220,-480],[-1980,-525],[-1760,-420],[-1610,-285],[-1410,-360],[-1200,-460],[-1040,-320],[-970,-130],[-840,0]]}
  ];
  routes.push(
    {id:'ocean-highway',name:'Azure Sea Bridge',width:32,paved:true,points:[[2080,190],[2310,190],[2520,190],[2900,190],[3800,190],[5000,190],[6200,190],[7400,190],[7900,190],[8250,190]]},
    {id:'desert-highway',name:'Sunreach Desert Highway',width:24,paved:true,points:[[8250,190],[8800,460],[9600,700],[10500,800],[11400,1100],[12000,650],[12100,-100],[11500,-550],[10600,-700],[9600,-400],[8800,-100],[8250,190]]},
    {id:'redwood-trail',name:'Titanwood Forest Trail',width:16,paved:false,points:[[9600,-400],[9400,-800],[9900,-1350],[10600,-1650],[11400,-1100],[11900,-450],[11500,-550]]},
    {id:NEIGHBORHOOD.routeId,name:NEIGHBORHOOD.street,width:NEIGHBORHOOD.roadWidth,paved:true,points:[[1510,570],[1510,700],[1510,900],[1510,1110]]}
  );
  routes.push(...shoppingRoutes());
  routes.push(...transportRoads());
  const railway=createRailLayout(T,height);
  for(const route of routes){route.curve=makeCurve(route.points);route.length=route.curve.getLength();route.samples=route.curve.getSpacedPoints(Math.ceil(route.length/7));}
  const segments=[];
  for(const route of routes)for(let i=1;i<route.samples.length;i++)segments.push({a:route.samples[i-1],b:route.samples[i],width:route.width,route:route.id});
  const roadGrid=new Map(),roadCell=65;
  for(const segment of segments){const r=segment.width/2+7;for(let ix=Math.floor((Math.min(segment.a.x,segment.b.x)-r)/roadCell);ix<=Math.floor((Math.max(segment.a.x,segment.b.x)+r)/roadCell);ix++)for(let iz=Math.floor((Math.min(segment.a.z,segment.b.z)-r)/roadCell);iz<=Math.floor((Math.max(segment.a.z,segment.b.z)+r)/roadCell);iz++){const key=ix+','+iz;if(!roadGrid.has(key))roadGrid.set(key,[]);roadGrid.get(key).push(segment);}}
  function distanceToRoad(x,z){
    let closest=Infinity,width=0,route=null;
    for(const s of roadGrid.get(Math.floor(x/roadCell)+','+Math.floor(z/roadCell))||[]){const dx=s.b.x-s.a.x,dz=s.b.z-s.a.z,t=Math.max(0,Math.min(1,((x-s.a.x)*dx+(z-s.a.z)*dz)/(dx*dx+dz*dz))),d=Math.hypot(x-s.a.x-dx*t,z-s.a.z-dz*t);if(d<closest){closest=d;width=s.width;route=s.route;}}
    return{distance:closest,width,route};
  }
  const isRoad=(x,z,padding=0)=>{const r=distanceToRoad(x,z);return r.distance<r.width/2+padding;};
  const inCity=(x,z)=>x>=CITY.minX&&x<=CITY.maxX&&z>=CITY.minZ&&z<=CITY.maxZ;
  const inNeighborhood=(x,z)=>x>=NEIGHBORHOOD.bounds.minX&&x<=NEIGHBORHOOD.bounds.maxX&&z>=NEIGHBORHOOD.bounds.minZ&&z<=NEIGHBORHOOD.bounds.maxZ;
  const inShopping=(x,z)=>x>=SHOPPING_DISTRICT.bounds.minX&&x<=SHOPPING_DISTRICT.bounds.maxX&&z>=SHOPPING_DISTRICT.bounds.minZ&&z<=SHOPPING_DISTRICT.bounds.maxZ;
  const contains=(b,x,z)=>x>=b.minX&&x<=b.maxX&&z>=b.minZ&&z<=b.maxZ;
  const inTransport=(x,z)=>contains(AIRPORT.bounds,x,z)||contains(TRAIN_STATION.bounds,x,z);
  const cityStreet=(x,z)=>inCity(x,z)&&(CITY.xs.some(v=>Math.abs(x-v)<=CITY.roadWidth/2)||CITY.zs.some(v=>Math.abs(z-v)<=CITY.roadWidth/2));
  function regionAt(x,z){
    if(contains(AIRPORT.bounds,x,z))return AIRPORT.name;
    if(contains(TRAIN_STATION.bounds,x,z))return TRAIN_STATION.name;
    if(railway.near(x,z))return railway.spec.name;
    const expanded=ocean.regionAt(x,z);if(expanded)return expanded;
    if(inNeighborhood(x,z))return NEIGHBORHOOD.name;
    if(inShopping(x,z))return SHOPPING_DISTRICT.name;
    if(Math.abs(z)<48&&Math.abs(x)>420&&Math.abs(x)<740)return x>0?'EASTGATE TUNNEL':'NORTHWOOD TUNNEL';
    if(inCity(x,z))return 'EASTGATE CITY';
    if(x< -805)return 'NORTHWOOD FOREST';
    return 'GRASSLAND CLEARING';
  }
  const clampPosition=p=>{const beforeX=p.x,beforeZ=p.z;p.x=Math.max(WORLD_BOUNDS.minX,Math.min(WORLD_BOUNDS.maxX,p.x));p.z=Math.max(WORLD_BOUNDS.minZ,Math.min(WORLD_BOUNDS.maxZ,p.z));return beforeX!==p.x||beforeZ!==p.z;};
  return{height,...ocean,routes,distanceToRoad,isRoad,inCity,inNeighborhood,inShopping,inTransport,neighborhood:NEIGHBORHOOD,shopping:SHOPPING_DISTRICT,airport:AIRPORT,station:TRAIN_STATION,railway,cityStreet,regionAt,clampPosition,bounds:WORLD_BOUNDS,city:CITY,tunnels:TUNNELS};
}

export function createObstacleIndex(colliders,cell=75){
  const grid=new Map();
  for(const o of colliders){const hx=o.hx??o.radius,hz=o.hz??o.radius;for(let x=Math.floor((o.x-hx)/cell);x<=Math.floor((o.x+hx)/cell);x++)for(let z=Math.floor((o.z-hz)/cell);z<=Math.floor((o.z+hz)/cell);z++){const key=x+','+z;if(!grid.has(key))grid.set(key,[]);grid.get(key).push(o);}}
  function nearby(x,z,r=8){const found=new Set();for(let ix=Math.floor((x-r)/cell);ix<=Math.floor((x+r)/cell);ix++)for(let iz=Math.floor((z-r)/cell);iz<=Math.floor((z+r)/cell);iz++)for(const o of grid.get(ix+','+iz)||[])if(!o.cleared)found.add(o);return found;}
  function contact(o,x,z,padding){
    if(o.hx!==undefined){
      const left=o.x-o.hx,right=o.x+o.hx,back=o.z-o.hz,front=o.z+o.hz;
      if(x>=left&&x<=right&&z>=back&&z<=front){const faces=[{d:x-left,nx:-1,nz:0},{d:right-x,nx:1,nz:0},{d:z-back,nx:0,nz:-1},{d:front-z,nx:0,nz:1}].sort((a,b)=>a.d-b.d);return{...faces[0],depth:faces[0].d+padding};}
      const cx=Math.max(left,Math.min(right,x)),cz=Math.max(back,Math.min(front,z)),dx=x-cx,dz=z-cz,d=Math.hypot(dx,dz);return d<padding?{nx:dx/(d||1),nz:dz/(d||1),depth:padding-d}:null;
    }
    const dx=x-o.x,dz=z-o.z,d=Math.hypot(dx,dz),r=o.radius+padding;
    return d<r?{nx:d>.001?dx/d:1,nz:d>.001?dz/d:0,depth:r-d}:null;
  }
  function resolve(position,padding=.5,altitude=0){let hit=false;for(const o of nearby(position.x,position.z,padding+1)){if(altitude>(o.height??12)+(o.kind==='building'?.3:2))continue;const c=contact(o,position.x,position.z,padding);if(c){position.x+=c.nx*(c.depth+.02);position.z+=c.nz*(c.depth+.02);hit=true;}}return hit;}
  function avoid(position,velocity,padding=.5){for(const o of nearby(position.x,position.z,padding+5)){const c=contact(o,position.x,position.z,padding+3);if(c){const force=Math.min(55,c.depth*7);velocity.x+=c.nx*force+c.nz*force*.55;velocity.z+=c.nz*force-c.nx*force*.55;}}}
  return{nearby,resolve,avoid,contact};
}

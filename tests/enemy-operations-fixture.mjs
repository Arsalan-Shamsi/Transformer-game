import * as T from '../dist/vendor/three.module.min.js';
import {createWorldLayout} from '../dist/world-layout.js';
import {createRoadConvoy} from '../dist/road-convoy.js';
import {createBattleMode} from '../dist/battle-mode.js';
import {createTransformerVitals} from '../dist/transformer-vitals.js';

export function setup({side='autobot',count=8,nodes=[]}={}){
 const layout=createWorldLayout(T),roads=createRoadConvoy(T,layout),scene=new T.Scene(),enemy=side==='autobot'?'decepticon':'autobot';
 const definitions=[{id:'player',name:'Player',faction:side,height:6},...Array.from({length:count},(_,i)=>({id:'enemy-'+i,name:'Enemy '+i,faction:enemy,height:6,kind:i===count-1&&count>2?'jet':'truck',scale:1,base:0}))];
 const byId=new Map(definitions.map(d=>[d.id,d])),models=Object.fromEntries(definitions.map(d=>[d.id,new T.Group()])),forms=new Map(definitions.map(d=>[d.id,{current:0,target:0,progress:0}])),bags=new Map(definitions.map(d=>[d.id,{metal:0,pieces:0,cubes:0}]));
 const player=new T.Group();player.position.set(-3100,layout.height(-3100,1000),1000);player.add(models.player);scene.add(player);
 const vitals=createTransformerVitals(definitions),waterHits=[],shots=[],ui=new Map();
 const resources={nodes,time:0,collect(node){if(!node.available||node.collectible===false)return false;node.available=false;node.reservedBy=null;if(node.model)node.model.visible=false;return true;},updateRefinery(){}};
 const canFly=id=>byId.get(id)?.kind==='jet';
 const world={life:{people:[]},obstacles:{nearby:()=>[]},avoid(){},resolve(p){if(layout.isWater(p.x,p.z))waterHits.push(p.clone());},surfaceAt:(x,z)=>({y:layout.height(x,z)}),flightFloor:(x,z,h)=>Math.max(layout.height(x,z),layout.seaLevel)+h};
 const adapter={current:()=> 'player',faction:()=>side,player:()=>player,vitals:()=>vitals,exhausted:id=>vitals.isExhausted(id),resources,inventoryFor:id=>bags.get(id),baseForm:()=>0,
  roster:f=>definitions.filter(d=>d.faction===f).map(d=>d.id),allies:()=>[{id:'player',root:player}],store:id=>scene.add(models[id]),route:(s,g,dt)=>roads.guide(s,g,dt),walkSpeed:()=>8,travelForm:id=>canFly(id)?2:1,canFly,mobile:()=>true,
  form:id=>forms.get(id).current,ready:id=>forms.get(id).current===forms.get(id).target,airborne:id=>canFly(id)&&forms.get(id).current===2&&forms.get(id).current===forms.get(id).target,
  pose(id,form,dt,phase,speed,snap){const f=forms.get(id);if(snap){f.current=f.target=form;f.progress=0;return;}if(f.target!==form){f.target=form;f.progress=0;}if(f.current!==f.target){f.progress+=dt;if(f.progress>=.7)f.current=f.target;}},
  canFire:()=>true,weaponReady:()=>false,aim:()=>new T.Vector3(0,0,1),notice(){},fire:id=>shots.push(id),onDestroyed(){}
 };
 const battle=createBattleMode(T,{scene,layout,world,definitions,models,adapter,document:{getElementById(id){if(!ui.has(id))ui.set(id,{textContent:'',hidden:false});return ui.get(id);}}});
 battle.setEnabled(true);
 function advance(seconds,step=.25,each=()=>{}){for(let t=0;t<seconds;t+=step){resources.time+=step;battle.update(step);each();}}
 return{T,scene,layout,world,roads,battle,adapter,resources,definitions,forms,bags,player,vitals,waterHits,shots,ui,advance};
}

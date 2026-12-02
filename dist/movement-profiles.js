// World-distance profiles shared by the player, escorts and combat movement.
export const JET_CRUISE_SPEED=160,JET_BOOST_SPEED=400;
const jetKinds=new Set(['jet','concorde','shuttle','spaceship']);
export function isFastJet(id,definition){return id==='blitzwing'||!!definition?.alts?.some(a=>a.mode===2&&jetKinds.has(a.kind));}
export function titanGait(definition,height=0){
  if(!definition?.titan)return null;
  const size=height||definition.scale*6.5,stepLength=Math.max(28,size*.28);
  return{stepLength,walkSpeed:Math.max(32,size*.24),boostSpeed:Math.max(45,size*.33),phasePerMeter:Math.PI/stepLength/(definition.base===5?.75:1)};
}

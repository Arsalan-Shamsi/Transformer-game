// Presets only filter deployment and selection. Every existing model stays loaded.
const mainCast=new Set(`
optimus ironhide wheeljack ratchet bumblebee omega jazz sideswipe mirage bluestreak sunstreaker brawn
prowl hound trailbreaker cliffjumper windcharger gears huffer skids smokescreen redalert inferno grapple hoist tracks perceptor blaster beachcomber cosmos powerglide seaspray warpath skyfire
grimlock slag sludge snarl swoop silverbolt airraid skydive fireflight slingshot hotspot blades firstaid groove streetwise
eject rewind steeljaw ramhorn hotrod rodimus ultramagnus kup blurr arcee wheelie springer
blitzwing megatron starscream thundercracker skywarp soundwave ravage laserbeak rumble frenzy
scrapper hook bonecrusher longhaul scavenger mixmaster shockwave astrotrain octane galvatron cyclonus scourge
ramjet dirge thrust bombshell shrapnel kickback motormaster dragstrip deadend breakdown wildrider
onslaught brawl swindle vortex blastoff viewfinder spectro spyglass buzzsaw ratbat razorclaw divebomb rampage headstrong tantrum
`.trim().split(/\s+/));

export const seasonOneCast=new Set(`optimus ironhide wheeljack ratchet bumblebee jazz sideswipe mirage bluestreak sunstreaker brawn prowl hound trailbreaker cliffjumper windcharger gears huffer hauler skyfire grimlock slag sludge snarl swoop omega megatron starscream thundercracker skywarp soundwave ravage laserbeak rumble frenzy buzzsaw shockwave viewfinder spectro spyglass bombshell shrapnel kickback scrapper hook bonecrusher longhaul scavenger mixmaster`.split(/\s+/));

export function createRosterPresets(autobots,decepticons,teams){
  const make=(id,label,allows)=>{
    const a=autobots.filter(allows),d=decepticons.filter(allows),ids=new Set([...a,...d]);
    for(const team of teams)if(team.members.every(member=>ids.has(member)))ids.add(team.id);
    return{id,label,autobots:a,decepticons:d,ids};
  };
  return{
    s1:make('s1','G1 Season 1 + Omega Supreme',id=>seasonOneCast.has(id)),
    g1:make('g1','1986 G1 · Main cast',id=>mainCast.has(id)),
    all:make('all','All Transformers',()=>true)
  };
}

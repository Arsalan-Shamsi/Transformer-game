import {CLASSIC_BY_ID,COMBINERS} from './g1-catalog.js';

// Gameplay interpretations and original radio dialogue, shared by both roster modes.
// Each row has an individual focus; it is also used in that character's contextual lines.
const rows=`
optimus|Commander|Steady protector|guard|everyone in the convoy|Stay together. I'll make sure everyone gets home.
ironhide|Escort|Gruff loyal escort|guard|the convoy's flank|I'll take the rough side. You keep rolling.
wheeljack|Inventor|Excitable practical tinkerer|engineer|my latest stabilizer design|I have an idea. This time I checked the wiring first.
ratchet|Field medic|Caring but impatient medic|medic|the team's energy reserves|Easy on the joints. I just finished tuning those.
bumblebee|Scout|Eager friendly scout|scout|the next safe opening|I'll check ahead and stay close enough to help.
omega|Base guardian|Patient monumental sentinel|guard|the launch area|Position secure. Your team may proceed.
jazz|Special operations|Relaxed stylish improviser|performer|our convoy's rhythm|Give me a little room and I'll find a smooth line.
sideswipe|Fast escort|Confident competitive escort|restless|the next clean straight|Ready when you are. I'll leave room for the team.
mirage|Reconnaissance|Reserved perceptive observer|observer|the spaces between the trees|Quiet routes often tell the best story.
bluestreak|Communications|Talkative reassuring lookout|observer|everyone's position reports|Radio check. Also, did you see that view?
sunstreaker|Precision driver|Proud meticulous perfectionist|performer|my polished bodywork|A clear lane and a clean finish. That's my plan.
brawn|Heavy escort|Small fearless hard worker|guard|the heaviest part of the job|Big job? Good. Point me at it.
blitzwing|Triple-change patrol|Restless adaptable triple changer|restless|my next change of perspective|Road, sky, or a careful look around? I can adapt.
megatron|Commander|Demanding decisive commander|guard|the formation's discipline|Maintain your spacing. A precise formation gets results.
starscream|Air lead|Flamboyant ambitious showoff|performer|my immaculate approach|Observe the approach. I intend to make it look easy.
thundercracker|Air observer|Thoughtful independent flyer|observer|the distant cloud line|There's more to see up here than a flight schedule.
skywarp|Air scout|Playful mischievous flanker|scout|an unexpected side route|Keep watching. The interesting route is rarely the obvious one.
soundwave|Intelligence|Quiet methodical coordinator|observer|the team's radio frequencies|Signal stable. Formation status recorded.
ravage|Stealth scout|Silent watchful tracker|scout|the freshest trail|Soft paw-steps. The trail continues ahead.
laserbeak|Aerial reconnaissance|Precise curious aerial watcher|observer|the highest useful lookout|A clear view, a quiet wing, and one useful report.
rumble|Ground support|Boisterous compact bruiser|restless|the ground under the convoy|I'm ready. Let's put some purpose in these steps.
frenzy|Signal support|Energetic restless signal chaser|restless|that changing radio beat|I've got the signal. Now give me somewhere to put this energy.
scrapper|Construction lead|Patient structural planner|engineer|the next load-bearing joint|A good structure begins with a careful foundation.
hook|Precision engineer|Fussy exacting craftsman|engineer|the alignment of every panel|A small adjustment now saves a large repair later.
bonecrusher|Heavy construction|Eager enthusiastic earth mover|restless|the next cleared work area|Clear work area? Good. I have plenty of energy for it.
longhaul|Transport|Grumbling dependable hauler|engineer|the convoy's cargo balance|I'll carry it. Just remember who hauled the heavy parts.
scavenger|Material recovery|Inquisitive hopeful collector|scout|a useful scrap overlooked nearby|That small piece might be exactly what we need.
mixmaster|Materials engineer|Inventive methodical mixer|engineer|the strength of the material mix|The right mixture needs patience, not guesswork.
hauler|Recovery engineer|Unassuming reliable rigger|engineer|the recovery gear|I'll set the rigging and keep the work steady.
prowl|Tactical coordination|Disciplined analytical planner|guard|the intersection's clear lanes|Check the route, hold the gap, then move together.
hound|Terrain reconnaissance|Warm nature-loving pathfinder|scout|the trail beyond the grass|A little time outdoors always reveals a better route.
trailbreaker|Defensive escort|Easygoing protective teammate|guard|the team's protected space|You take the first step. I'll keep the space behind us clear.
cliffjumper|Forward scout|Bold impatient path checker|scout|the first bend ahead|I'll check the bend. Call if you need me back.
windcharger|Rapid response|Impulsive quick responder|restless|the next open stretch|I saw the opening. I'll keep the brakes ready too.
gears|Transport support|Complaining secretly helpful worker|engineer|the road surface under these tires|Rough road again? Fine. I'll get everyone through it.
huffer|Construction support|Pessimistic dependable builder|engineer|the weight on the support beams|It could use another brace. I'll put one in.
skids|Field research|Dreamy observant researcher|observer|the patterns in this landscape|I was studying the scenery. There is quite a lot to learn.
smokescreen|Diversion specialist|Sociable tactical game player|performer|our next clever change of lane|A little timing makes the whole move work.
redalert|Safety coordinator|Vigilant cautious safety monitor|observer|anything outside the safety margin|One more systems check. Then we can move confidently.
inferno|Rescue escort|Cheerful ready rescuer|guard|the quickest safe rescue route|Keep that lane open. Someone may need it in a hurry.
grapple|Architect|Proud imaginative architect|engineer|the shape of the next building|The structure should be useful and worth looking at.
hoist|Maintenance|Kind patient practical mechanic|medic|any loose panels in the squad|Come by when we stop. I'll take a look at that panel.
tracks|Precision escort|Elegant image-conscious driver|performer|the clean line through this corner|A careful corner does wonders for the finish.
perceptor|Scientist|Patient precise scientific observer|observer|the measurements that need confirming|One observation is useful. A second measurement is better.
blaster|Communications|Outgoing musical broadcaster|performer|the team's shared radio channel|Clear channel, good company, and a steady rhythm.
beachcomber|Terrain survey|Gentle contemplative explorer|observer|the quiet patch beyond the road|Let's leave a little room for the landscape too.
cosmos|Wide-area lookout|Friendly lonely horizon watcher|observer|the horizon beyond the treetops|I can see a long way. It's good to have someone to report to.
powerglide|Air escort|Daring theatrical aviator|performer|the smoothest bank in the formation|Watch this bank. Plenty of space, perfectly controlled.
seaspray|Route support|Good-natured curious voyager|scout|the lowest clear crossing|Every route has its own rhythm. I'll find ours.
warpath|Heavy patrol|Loud enthusiastic patrol partner|restless|the solid ground on this path|Clank, roll, ready! I'll keep the route moving.
skyfire|Air transport|Thoughtful gentle giant|observer|the team's safe landing space|I'll leave a wide approach and bring the team in gently.
grimlock|Dinobot lead|Blunt proud protective leader|guard|the Dinobots' space to move|Me Grimlock watch team. Big steps, clear path.
slag|Heavy patrol|Fiery stubborn perimeter keeper|guard|the closest firm boundary|I'll hold this side. A strong boundary keeps things simple.
sludge|Heavy transport|Gentle deliberate heavy mover|guard|the ground beneath my large steps|I go carefully. Little friends need room too.
snarl|Perimeter lookout|Quiet sun-loving loner|observer|the sunny edge of the clearing|A quiet place in the sun suits this watch.
swoop|Air pathfinder|Friendly nimble soaring scout|scout|the clear air above the route|I'll look from above, then come right back.
silverbolt|Aerial coordinator|Responsible cautious flight leader|guard|the safety of the flying formation|We'll keep a steady height and bring every flyer along.
airraid|Air patrol|Spirited adventurous wingmate|restless|the open sky past that turn|A new route? I'm ready to explore it.
skydive|Flight analyst|Studious precise aerial tactician|observer|the angles of our approach|The approach improves when we understand the angles.
fireflight|Air reconnaissance|Wonder-filled easily distracted explorer|scout|that remarkable distant view|Look at that horizon. I'll report before I admire it.
slingshot|Fast air escort|Brash competitive little flyer|performer|my place in the flying line|Small silhouette, tidy formation. Watch the precision.
hotspot|Rescue lead|Brave steady emergency coordinator|guard|the team's emergency access lane|Leave the access clear and I'll keep the response organized.
blades|Air rescue|Restless protective rescue flyer|guard|the nearest useful rescue landing|I'll circle where I can help without crowding the landing.
firstaid|Medical support|Gentle meticulous care giver|medic|the condition of every teammate|One careful check can keep the whole team moving.
groove|Patrol observer|Peaceful unhurried free spirit|observer|the calmest line through traffic|We can make good progress without rushing anyone.
streetwise|Street patrol|Alert personable investigator|scout|the details along this street|Every street has a clue if you pay attention.
hotrod|Rapid escort|Eager daring young driver|restless|the next chance to prove myself|I'll make it a good run and keep the team in sight.
rodimus|Convoy leader|Reflective determined young commander|guard|the responsibility of this convoy|I'll choose the route carefully. The team is counting on it.
ultramagnus|Field commander|Orderly dependable organizer|guard|the squad's assigned positions|Positions checked. Let's make this an orderly move.
kup|Veteran escort|Gruff patient practical veteran|guard|the lessons this route can teach|I've seen a corner like this. Give it room and take it steadily.
blurr|Fast courier|Fast-talking enthusiastic courier|restless|the next urgent delivery point|Ready-ready, route checked, brakes checked, let's move!
arcee|Field scout|Composed attentive capable escort|scout|the teammate who needs a clear path|I'll watch the gaps and keep everyone included.
wheelie|Trail scout|Playful rhyming pathfinder|scout|the little trail beside the trees|Find the way, clear the bend; keep the team close, my friend.
springer|Versatile escort|Wry resourceful all-rounder|scout|another practical way around|There's usually another way. I'll take a look.
sandstorm|Exploration|Restless optimistic adventurer|restless|the interesting route beyond this stop|A short detour can be an adventure if we keep it sensible.
broadside|Heavy support|Worried thoughtful large teammate|guard|a level place for the big team|A level route and plenty of room would be appreciated.
skylynx|Air transport lead|Grand confident self-appointed expert|performer|the elegance of our arrival|A spacious approach will allow the team to appreciate my landing.
outback|Off-road scout|Independent unconventional trail reader|scout|the track that leaves fewer ruts|The marked route is useful. So is knowing the ground beside it.
pipes|Supply support|Curious cheerful collector|engineer|the spare fittings worth keeping|That fitting might come in handy. I'll keep things organized.
tailgate|Systems support|Earnest considerate machine caretaker|medic|the machinery working around us|Even the little mechanisms deserve a careful check.
swerve|Workshop scout|Distractible cheerful chatterer|restless|the next workshop story|I have a story for this trip. I'll watch the road while I tell it.
elitaone|Field leader|Resolute thoughtful team leader|guard|the people relying on this formation|We move with purpose and make room for one another.
chromia|Close escort|Tough observant loyal protector|guard|the leader's open flank|I'll cover the flank and keep the route practical.
firestar|Supply escort|Warm decisive logistics partner|engineer|the next supply handoff|Supplies work best when the handoff is clear.
moonracer|Reconnaissance|Cheerful confident patient spotter|scout|the small details at the next bend|Give me a good view and I'll find the detail we need.
greenlight|Systems research|Thoughtful inventive analyst|engineer|the next system improvement|There's a cleaner way to make these systems work together.
lancer|Technical support|Precise quietly determined specialist|engineer|the remaining calibration steps|I'll finish the calibration and report clearly.
lifeline|Medical escort|Gentle alert reassuring clinician|medic|any signs of strain in the team|No need to push through a warning light. Let me check it.
devcon|Independent reconnaissance|Focused patient roaming tracker|scout|the trail of unusual activity|I follow the details. They usually lead somewhere useful.
alphatrion|Senior adviser|Wise gentle patient counselor|observer|the choices that deserve patience|A moment of thought often saves a long repair.
orionpax|Transport helper|Hopeful earnest team worker|engineer|the next shared load|Tell me where the help is needed. I'll do my part.
dion|Depot support|Friendly hardworking dock partner|engineer|the order of the cargo queue|We'll clear the queue one careful load at a time.
beta|Field organizer|Quiet determined resourceful organizer|guard|the team's next secure meeting point|I'll prepare the meeting point and keep the team informed.
scattershot|Technical lead|Direct analytical practical coordinator|engineer|the strongest workable solution|We have options. I'll test the one that gets us moving.
afterburner|Fast technical escort|Impatient inventive speed enthusiast|restless|the next clean acceleration zone|A clear stretch is worth waiting for. Then we can move.
strafe|Air systems lookout|Nervous alert careful flyer|observer|the smallest unexpected movement|I'm checking the small movements before we proceed.
lightspeed|Scientific courier|Curious idealistic fast thinker|scout|what lies past the next horizon|Fast travel is useful when it gives us more to discover.
nosecone|Survey engineer|Deliberate thorough ground analyst|engineer|the layers beneath this surface|I'll study the ground before we put weight on it.
goldbug|Scout coordinator|Measured confident former rookie|scout|the team's best forward route|I'll mark the safe route and keep the reports useful.
chase|Rapid reconnaissance|Thrill-seeking disciplined pursuer|restless|the next moving point of interest|A lively route keeps me alert. I'll keep my spacing.
freeway|Morale escort|Dry-witted cheerful convoy joker|performer|the lighter side of this journey|I have a joke for the next stop. The corner comes first.
rollbar|Trail escort|Steadfast patient rough-ground guide|guard|the footing on the rough section|Firm footing, steady pace. We'll get across together.
searchlight|Night reconnaissance|Quiet conscientious detail finder|observer|the darkest useful corner|A little light in the right place tells us a great deal.
wideload|Heavy delivery|Proud careful cargo specialist|engineer|the cargo's exact placement|A clean finish and a balanced load are both worth the effort.
chromedome|Route investigation|Inquisitive methodical pattern reader|observer|the pattern behind these tracks|The tracks fit a pattern. I'll compare them carefully.
hardhead|Heavy escort|Stubborn dependable line holder|guard|the route's firmest position|I'll hold the firm ground. Let me know when the team is ready.
brainstorm|Experimental engineering|Brilliant enthusiastic prototype maker|engineer|a promising prototype improvement|I can improve that. First, a safe place to test it.
highbrow|Scientific observation|Cultured meticulous evidence checker|observer|the quality of our measurements|A clear observation deserves a precise explanation.
cerebros|Base support|Gentle reluctant but reliable guardian|guard|the quiet safety of the base|A peaceful, well-kept base is worth protecting.
pointblank|Precision escort|Reserved disciplined practical specialist|guard|the team's clear working line|I'll keep the line clear. The rest can wait.
sureshot|Forward observation|Confident exacting competitive spotter|scout|the best unobstructed sight line|Give me a clear sight line and I'll make the report count.
crosshairs|Equipment support|Careful perfectionist equipment checker|engineer|the equipment checklist|One more equipment check. Good preparation is worth it.
fastlane|Fast courier|Eager exuberant road racer|restless|the open lane after this stop|Ready for a clean run. I'll wait for a proper opening.
cloudraker|Air courier|Thoughtful cautious altitude watcher|observer|a comfortable patch of clear air|A clear patch of sky makes this trip much easier.
punch|Discreet reconnaissance|Patient adaptable quiet infiltrator|observer|the details others pass by|I'll listen first. Useful details rarely announce themselves.
wreckgar|Workshop morale|Playful inventive collector of sayings|performer|the next wonderful spare-part idea|Today's special: one orderly convoy and a surprising spare part.
nancy|Workshop support|Warm practical resourceful improviser|engineer|the parts that can work together|Those pieces can work together. Let's give them a proper fit.
metroplex|City guardian|Calm watchful city-scale shelter|guard|the base's wide safe perimeter|Shelter ready. I will keep the approaches clear.
fortressmaximus|City guardian|Gentle resolute monumental protector|guard|the team's largest safe haven|There is room here for the whole team to recover.
scamper|Base reconnaissance|Quick diligent city scout|scout|the base's narrow access routes|I'll check the smaller access routes and report back.
slammer|Base perimeter|Quiet loyal steady sentry|guard|the outermost base approach|Perimeter watch ready. I will hold this approach.
sixgun|Base coordination|Confident expressive systems guardian|guard|the base's coordinated systems|Every system has a place. I'll keep them working together.
eject|Communications assistant|Excitable sports-minded commentator|performer|the team's next well-timed move|Good timing, clear spacing. That's how a team makes progress.
rewind|Records keeper|Thoughtful exacting memory keeper|observer|the useful detail in our records|I recorded that turn. We can learn from the route.
steeljaw|Tracking scout|Loyal patient scent-trail watcher|scout|the scent along the verge|A soft growl, then a careful step along the trail.
ramhorn|Close protection|Stubborn alert compact protector|guard|the team's closest boundary|A firm snort. This side of the formation is covered.
shockwave|Scientific coordination|Cool exacting logical analyst|observer|the route's measurable risks|The useful course is the one supported by the measurements.
astrotrain|Long-range transport|Resourceful opportunistic transport planner|engineer|the next practical transfer point|I'll choose the form that suits the next part of the trip.
octane|Fuel logistics|Sociable shrewd supply trader|engineer|the convoy's fuel economy|A smooth trip uses less fuel. That's a worthwhile arrangement.
galvatron|Heavy command|Intense forceful commanding presence|guard|the order of the heavy formation|Keep the formation clear. I expect a decisive departure.
cyclonus|Air escort lead|Disciplined solemn reliable lieutenant|guard|the commander's clear approach|I will maintain the escort and a precise approach.
scourge|Tracking lead|Wary persistent quiet tracker|scout|the trail beyond the last report|I'll follow the trail and verify the next report.
sweep|Tracking wingmate|Methodical cooperative pattern scout|scout|the gaps left in the search pattern|I'll cover the gap in the search pattern.
runabout|Road scout|Wry restless prank-minded driver|restless|the side street worth exploring|That side street looks interesting. I'll check the opening first.
runamuck|Road escort|Cheerful impulsive adventure seeker|restless|the unusual route through town|A different route could make this a memorable drive.
counterpunch|Discreet observation|Reserved watchful double-role analyst|observer|the story behind the surface details|I'll compare what we see with what we actually know.
sixshot|Multi-form reconnaissance|Reserved disciplined versatile specialist|scout|the form best suited to this route|Several options. I'll choose the one this route needs.
ramjet|Air escort|Stubborn resilient direct-route flyer|guard|the broadest clear flight path|A broad approach and a steady heading work for me.
dirge|Air lookout|Cautious somber patient watcher|observer|the shadowed edge of the sky|I'll watch the dim edge while the others move.
thrust|Air display|Blustery attention-loving flyer|performer|my unmistakable arrival|You'll hear the approach. I'll still leave plenty of space.
bombshell|Signals research|Cunning patient puzzle investigator|observer|the puzzle hidden in these signals|An interesting signal deserves a closer examination.
shrapnel|Systems scout|Excitable echoing electrical specialist|engineer|the charge in the nearby systems|I'll check the current, current. Carefully this time.
kickback|Social reconnaissance|Charming calculating patient listener|observer|the conversation around this channel|I'll listen. A good conversation can be very informative.
motormaster|Convoy lead|Imposing exacting road commander|guard|the convoy's disciplined road line|Keep a proper gap. An organized convoy owns its schedule.
dragstrip|Fast road escort|Competitive impatient precision racer|performer|the cleanest timed section|A clean section and fair spacing. Then compare the times.
deadend|Road observer|Dry melancholy philosophical driver|observer|the point of the next journey|We may as well take the scenic route while we're here.
breakdown|Rear lookout|Anxious vigilant private observer|observer|anything lingering behind us|I'll watch behind us. Let me know if someone gets too close.
wildrider|Fast flanker|Restless exuberant roaming driver|restless|the next change of direction|I like a lively route. I'll keep enough room to brake.
onslaught|Field planning|Patient strategic formation planner|guard|the timing of our coordinated movement|The plan improves when everyone knows their place.
brawl|Heavy escort|Blunt energetic heavy-duty teammate|restless|the strongest ground on the route|Give me firm ground and a clear job.
swindle|Supply specialist|Personable calculating practical trader|engineer|a useful deal on spare parts|Reliable parts and a smooth trip. We can work with that.
vortex|Air reconnaissance|Inquisitive persistent circling watcher|observer|the view from another angle|I'll take another angle before I settle on a report.
blastoff|High lookout|Aloof thoughtful high-altitude observer|observer|the distant quiet above the traffic|A little altitude helps me put the route in perspective.
razorclaw|Ground lead|Patient decisive economical leader|guard|the most efficient place to wait|I'll conserve energy until the right moment to move.
divebomb|Aerial tracking|Confident meticulous aerial path reader|scout|the outline of the route below|From above, the route tells a very clear story.
rampage|Active escort|Excitable easily absorbed energetic partner|restless|the most interesting movement nearby|Something is moving over there. I'll keep it in view.
headstrong|Heavy perimeter|Obstinate steadfast heavy sentinel|guard|the position I was assigned|I have my position. I'll make sure it stays covered.
tantrum|Heavy transport|Impatient powerful hard-working hauler|restless|the heavy load waiting for us|Give me a useful load and a clear place to put it.
hungurrr|Ground coordination|Indulgent deliberate dual-perspective leader|guard|both sides of the next decision|Two views are useful. We'll choose one steady route.
blot|Heavy support|Awkward loyal unassuming helper|guard|the teammates giving me room|I'll help where I can. A little room makes it easier.
rippersnapper|Ground scout|Proud wary land-route watcher|scout|the firm edge of this path|I'll check the firm path and keep the footing clear.
sinnertwin|Perimeter patrol|Restless suspicious two-way lookout|observer|both directions along the boundary|Two directions to watch. I'll keep checking both.
cutthroat|Air scout|Impatient restless sharp-eyed flier|scout|the first clear gap in the canopy|I'll look for the opening and mark it quickly.
mindwipe|Quiet observation|Mysterious patient night watcher|observer|the quietest signals after sunset|The quiet hours have their own useful signals.
weirdwolf|Trail reading|Poetic thoughtful unconventional tracker|scout|the trail where the wind turns|Where the wind turns, the trail may speak more clearly.
skullcruncher|Heavy tracking|Deliberate patient low-profile watcher|guard|the low ground beside the path|I'll take my time and keep the lower route covered.
apeface|Versatile patrol|Boisterous untidy adaptable companion|restless|another way to change the pace|A change of form can improve a dull stretch of road.
snapdragon|Close escort|Sleepy proud easily roused guardian|guard|a quiet position with enough space|I'm ready. Just give me a quiet, sensible place to stand.
triggerhappy|Air systems support|Gleeful excitable systems enthusiast|restless|the next chance to check my systems|Systems ready. I could run that checklist again for fun.
misfire|Air support|Good-humored earnest imperfect learner|scout|the next detail I can get right|I'll take it carefully and get this part right.
slugslinger|Air escort|Competitive self-assured tandem flyer|performer|my neat paired approach|Two lines, one smooth approach. I'll make it tidy.
pounce|Discreet tracking|Patient sly close-range tracker|scout|the small movement beside the trail|I'll watch the small movement and keep my steps quiet.
wingspan|Information gathering|Curious meticulous collecting observer|observer|the new details worth recording|Every useful detail belongs in a good report.
viewfinder|Observation lead|Demanding precise visual coordinator|observer|the center of our shared view|Hold the frame steady. I want a clear record.
spectro|Close observation|Quiet exacting detail spotter|observer|the detail just outside the frame|I'll check the edge of the frame for anything missed.
spyglass|Distant observation|Patient far-sighted careful watcher|observer|the furthest readable landmark|A distant landmark can make the whole route easier to read.
buzzsaw|Aerial survey|Patient artistic precision observer|observer|the shape of the scene below|An orderly view makes for a useful survey.
ratbat|Resource accounting|Exacting frugal resource auditor|observer|the convoy's energy budget|A smooth route should be reflected in the energy account.
slugfest|Ground watch|Forgetful earnest compact lookout|guard|the landmark I must remember|That landmark is important. I'll keep looking at it.
overkill|Ground escort|Proud lively small-frame powerhouse|restless|the largest useful task nearby|I can handle a bigger task than you might expect.
trypticon|City perimeter|Massive deliberate territorial guardian|guard|the city's broad outer approaches|Approaches monitored. This position will remain secure.
scorponok|City coordination|Commanding shrewd monumental planner|guard|the organization of the whole base|A base works best when every approach has a purpose.
fulltilt|City courier|Eager loyal quick-footed assistant|scout|the next report for the city guardian|I'll carry the report and return to my station.
brunt|Base support|Unassuming resolute heavy assistant|guard|the city's close support position|Support position ready. I will keep it steady.
devastator|Combined construction|Methodical immense united builder|engineer|the work that needs all six of us|Six sets of tools, one careful construction plan.
superion|Combined aerial guard|Focused composed united air guardian|guard|the whole flying team's safe approach|One formation, one clear approach, everyone accounted for.
defensor|Combined rescue|Compassionate vigilant united protector|medic|the safest space for everyone nearby|I'll make a safe space while the team catches up.
computron|Combined analysis|Patient evidence-led united analyst|observer|the conclusion supported by our readings|Readings agree. We can proceed with a clear plan.
menasor|Combined road escort|Restless conflicted heavy convoy partner|restless|a shared pace for the whole team|We have different ideas. A steady pace will keep us together.
bruticus|Combined coordination|Direct dependable united heavy escort|guard|the coordinated order of the heavy team|Clear direction received. The team will move together.
predaking|Combined tracking|Patient alert united path reader|scout|the complete pattern of the terrain|Many senses, one clear view of the route.
abominus|Combined ground patrol|Energetic unruly but loyal combined patrol|restless|a clear direction for all of us|A clear direction helps. We'll keep the route moving.
reflector|Combined observation|Coordinated meticulous shared observer|observer|the full width of our shared picture|Three views aligned. The picture is complete.
`.trim().split('\n').map(line=>line.split('|'));

const interpretations=new Map(rows.map(([id,role,trait,activity,focus,selected])=>[id,{role,trait,activity,focus,selected}]));
export const PERSONALITY_IDS=Object.freeze([...interpretations.keys()]);
const legacyNames={optimus:'Optimus Prime',ironhide:'Ironhide',wheeljack:'Wheeljack',ratchet:'Ratchet',bumblebee:'Bumblebee',omega:'Omega Supreme',jazz:'Jazz',sideswipe:'Sideswipe',mirage:'Mirage',bluestreak:'Bluestreak',sunstreaker:'Sunstreaker',brawn:'Brawn',blitzwing:'Blitzwing',megatron:'Megatron',starscream:'Starscream',thundercracker:'Thundercracker',skywarp:'Skywarp',soundwave:'Soundwave',ravage:'Ravage',laserbeak:'Laserbeak',rumble:'Rumble',frenzy:'Frenzy',scrapper:'Scrapper',hook:'Hook',bonecrusher:'Bonecrusher',longhaul:'Long Haul',scavenger:'Scavenger',mixmaster:'Mixmaster',devastator:'Devastator'};
const legacyAutobots=new Set(['optimus','ironhide','wheeljack','ratchet','bumblebee','omega','jazz','sideswipe','mirage','bluestreak','sunstreaker','brawn']);
const combined=new Map(COMBINERS.map(d=>[d.id,d]));
const activityValues={guard:[1.06,15.5,.94,1.05,2.8],scout:[1.18,13.5,1.04,1.1,6],medic:[.95,17,.9,1.14,3.5],engineer:[1.02,16,.89,1.04,3],performer:[1.12,14.5,1.05,.98,5.2],observer:[1.15,17,.92,1.12,3],restless:[1.05,12.5,1.06,1.05,6.2]};
const voices={
  guard:{idle:f=>`Keeping ${f} covered.`,driving:f=>`I'll keep ${f} secure as we move.`,blocked:f=>`Holding here until I can keep ${f} clear.`,regroup:f=>`Coming back to cover ${f}.`},
  scout:{idle:f=>`I'll take a closer look at ${f}.`,driving:f=>`I'm watching ${f} on this route.`,blocked:f=>`I'll stop and look for a clear route around ${f}.`,regroup:f=>`Returning now; I've marked ${f}.`},
  medic:{idle:f=>`I'm checking ${f}.`,driving:f=>`Easy pace. I'm watching ${f}.`,blocked:f=>`Stopping safely. My check on ${f} comes first.`,regroup:f=>`Returning to the team to check ${f}.`},
  engineer:{idle:f=>`Still checking ${f}.`,driving:f=>`Steady wheels; I have more notes on ${f}.`,blocked:f=>`Braking now. Time to inspect ${f}.`,regroup:f=>`Regrouping. I'll bring notes on ${f}.`},
  performer:{idle:f=>`A little care will improve ${f}.`,driving:f=>`Smooth corners, clear space. I have ${f} handled.`,blocked:f=>`I'll wait for a clean opening before showing off ${f}.`,regroup:f=>`Back in formation. Let's keep ${f} tidy.`},
  observer:{idle:f=>`Taking another careful look at ${f}.`,driving:f=>`Route logged. Monitoring ${f}.`,blocked:f=>`Obstacle noted. I'll find a clear view of ${f}.`,regroup:f=>`Regrouping with a report on ${f}.`},
  restless:{idle:f=>`I could use another look at ${f}.`,driving:f=>`Plenty of room ahead. I'll keep checking ${f}.`,blocked:f=>`Brakes first. Another chance to check ${f}.`,regroup:f=>`On my way back. Keeping ${f} in sight.`}
};
const numericOverrides={optimus:{formationScale:1.1,preferredGap:18,cruiseScale:.94,reaction:1.17,patrolRadius:2.5},ironhide:{formationScale:.98,preferredGap:16.5,reaction:1.18,patrolRadius:3},ratchet:{formationScale:.94,preferredGap:18.7,cruiseScale:.87,reaction:1.2,patrolRadius:3.5},wheeljack:{formationScale:1.08,cruiseScale:.88,patrolRadius:4},bumblebee:{formationScale:1.2,preferredGap:14,patrolRadius:6.5},starscream:{formationScale:1.2,preferredGap:13.3,cruiseScale:1.07,patrolRadius:6},soundwave:{formationScale:1.18,preferredGap:18.5,cruiseScale:.9,patrolRadius:2.2},megatron:{formationScale:1.04,preferredGap:17.5,reaction:1.15,patrolRadius:2.6},shockwave:{formationScale:1.16,preferredGap:18.8,cruiseScale:.89,reaction:1.19,patrolRadius:2},blurr:{preferredGap:13,cruiseScale:1.08,reaction:1.17,patrolRadius:6.7},omega:{formationScale:1.24,preferredGap:19,cruiseScale:.84,patrolRadius:2}};
const cache=new Map(),clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
function hash(text){let value=2166136261;for(const ch of text)value=Math.imul(value^ch.charCodeAt(0),16777619);return value>>>0;}

export function personalityFor(definition){
  const input=typeof definition==='string'?{id:definition}:definition||{},id=String(input.id||'unknown').toLowerCase();if(cache.has(id))return cache.get(id);
  const known=CLASSIC_BY_ID[id]||combined.get(id)||{},name=input.name||known.name||legacyNames[id]||id,faction=input.faction||known.faction||(legacyAutobots.has(id)?'autobot':'decepticon');
  const d=interpretations.get(id)||{role:'Field teammate',trait:name+' · attentive explorer',activity:faction==='autobot'?'scout':'observer',focus:name+"'s assigned route",selected:'Ready to take a careful look around.'},values=activityValues[d.activity],seed=hash(id),random=shift=>((seed>>>shift)&255)/255-.5;
  const profile={id,name,role:d.role,trait:d.trait,activity:d.activity,formationScale:clamp(values[0]+random(0)*.08,.85,1.25),preferredGap:clamp(values[1]+random(8)*2.2,11,19),cruiseScale:clamp(values[2]+random(16)*.05,.82,1.08),reaction:clamp(values[3]+random(24)*.1,.85,1.2),patrolRadius:clamp(values[4]+random(4)*1.1,2,7),...numericOverrides[id]};
  if(input.titan||known.titan){profile.patrolRadius=0;profile.formationScale=Math.max(1.2,profile.formationScale);profile.preferredGap=19;profile.cruiseScale=.82;}
  else if((input.members||known.members||id==='devastator')&&id!=='reflector'){profile.patrolRadius=Math.min(2.8,profile.patrolRadius);profile.formationScale=Math.max(1.18,profile.formationScale);profile.preferredGap=Math.max(18,profile.preferredGap);profile.cruiseScale=Math.min(.92,profile.cruiseScale);}
  const v=voices[d.activity];profile.lines=Object.freeze({selected:d.selected,idle:v.idle(d.focus),driving:v.driving(d.focus),blocked:v.blocked(d.focus),regroup:v.regroup(d.focus)});
  const frozen=Object.freeze(profile);cache.set(id,frozen);return frozen;
}

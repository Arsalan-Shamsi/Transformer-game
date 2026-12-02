// Original American G1 cartoon and 1986 movie roster. Historical names are aliases.
// Human/Nebulan partners are represented in their Transformer's design, not factions.
const entries=[];
const labels={car:'Car',coupe:'Sports coupe',wedge:'Sports car',jeep:'Off-road',van:'Van',truck:'Truck',firetruck:'Fire engine',formula:'Formula racer',crane:'Crane',tow:'Tow truck',dump:'Dump truck',buggy:'Buggy',tank:'Tank',train:'Locomotive',jet:'Jet',concorde:'Jet',helicopter:'Helicopter',shuttle:'Shuttle',spaceship:'Spacecraft',saucer:'UFO',hovercraft:'Hovercraft',boat:'Aircraft carrier',motorcycle:'Motorcycle',drill:'Drill tank',microscope:'Microscope',boombox:'Boombox',gun:'Laser gun',camera:'Camera section',base:'City',battlestation:'Battle station',trex:'T-rex',triceratops:'Triceratops',bronto:'Brontosaurus',stego:'Stegosaurus',pterodactyl:'Pteranodon',beetle:'Beetle',stagbeetle:'Stag beetle',grasshopper:'Grasshopper',lion:'Lion',tiger:'Tiger',rhino:'Rhino',buffalo:'Buffalo',eagle:'Eagle',bat:'Bat',dragon:'Dragon',twohead:'Two-headed beast',shark:'Land shark',monster:'Monster',wolf:'Wolf',crocodile:'Crocodile',gorilla:'Gorilla',scorpion:'Scorpion',lynx:'Lynx',dinosaur:'Dinosaur',cassette:'Cassette',robot:'Robot'};
const flightKinds=new Set(['jet','concorde','helicopter','shuttle','spaceship','saucer','pterodactyl','eagle','bat']);
const beastKinds=new Set(['trex','triceratops','bronto','stego','beetle','stagbeetle','grasshopper','lion','tiger','rhino','buffalo','dragon','twohead','shark','monster','wolf','crocodile','gorilla','scorpion','lynx','dinosaur']);
const portableKinds=new Set(['microscope','boombox','gun','camera','cassette']);
const roadKinds=new Set(['car','coupe','wedge','formula','jeep','buggy','van','truck','firetruck','crane','tow','dump','motorcycle']);
function add(faction,team,rows){for(const [id,name,kind,body,accent='#c5cbd0',scale=1,extra={}]of rows){const types=extra.alts||[kind],used=new Set([0]);const alts=types.filter(x=>x!=='robot').map(type=>{let mode=flightKinds.has(type)?2:beastKinds.has(type)?5:portableKinds.has(type)?3:1;while(used.has(mode))mode=mode===1?6:mode===2?7:8;used.add(mode);return{mode,kind:type,label:labels[type]||type,stationary:['base','battlestation','boat',...portableKinds].includes(type)};});entries.push({id,name,faction,team,kind,body,accent,scale,...extra,alts});}}
const A='autobot',D='decepticon';
add(A,'Earth Autobots',[
 ['hauler','Hauler','crane','#6e8c4d','#c4ab67',1.12],['prowl','Prowl','coupe','#eeeee7','#252b33',1,{police:true}],['hound','Hound','jeep','#4e6e3c','#d3b25b'],['trailbreaker','Trailbreaker','jeep','#282d34','#c33533',1.05],['cliffjumper','Cliffjumper','car','#bf3b31','#222a31',.76],['windcharger','Windcharger','car','#bd3e34','#b9c3c9',.78],['gears','Gears','truck','#32669b','#c14c43',.77],['huffer','Huffer','truck','#df8934','#765e98',.79],['skids','Skids','van','#2b6094','#c6cbd0',.94],['smokescreen','Smokescreen','coupe','#315d9b','#c4483f',1,{racing:true}],['redalert','Red Alert','wedge','#e3e5dd','#bd4037',1,{rescue:true}],['inferno','Inferno','firetruck','#be3e32','#d5dad8',1.12],['grapple','Grapple','crane','#d59635','#d4d7d3',1.12],['hoist','Hoist','tow','#4e7c43','#e3a136',1.04],['tracks','Tracks','wedge','#315da0','#e3e4de',1,{alts:['wedge','jet']}],['perceptor','Perceptor','microscope','#b43b38','#253f65'],['blaster','Blaster','boombox','#c24432','#d6af42',1.05],['beachcomber','Beachcomber','buggy','#4579a4','#bfc9c8',.78],['cosmos','Cosmos','saucer','#48794b','#e0bb45',.8],['powerglide','Powerglide','jet','#b53d38','#c7cdd0',.82],['seaspray','Seaspray','hovercraft','#d2ac36','#417395',.82],['warpath','Warpath','tank','#a83e3a','#b8c0c1',.84],['skyfire','Skyfire','shuttle','#e3e7e2','#ba443c',1.65,{aliases:['Jetfire']}]
]);
add(A,'Dinobots',[
 ['grimlock','Grimlock','trex','#b2b8b9','#c9a747',1.38],['slag','Slag','triceratops','#bfc2bd','#ba3e35',1.33,{aliases:['Slug']}],['sludge','Sludge','bronto','#b9bebc','#ba3d34',1.4],['snarl','Snarl','stego','#b3b9b7','#c5a13d',1.35],['swoop','Swoop','pterodactyl','#b9c2c3','#2f6597',1.18]
]);
add(A,'Aerialbots',[
 ['silverbolt','Silverbolt','concorde','#e3e5df','#c14135',1.15],['airraid','Air Raid','jet','#292e34','#e7e5dc'],['skydive','Skydive','jet','#696d75','#d7d9d5'],['fireflight','Fireflight','jet','#b83830','#ecece1'],['slingshot','Slingshot','jet','#e9e8df','#d97536']
]);
add(A,'Protectobots',[
 ['hotspot','Hot Spot','firetruck','#5795b9','#2d3540',1.12],['blades','Blades','helicopter','#dfded5','#bb4339'],['firstaid','First Aid','van','#e4e5dc','#c1413b',1,{rescue:true}],['groove','Groove','motorcycle','#e3e2d8','#c0a56b',.94],['streetwise','Streetwise','coupe','#d9dfda','#282f38',1,{police:true}]
]);
add(A,'Movie & 2006 Autobots',[
 ['hotrod','Hot Rod','wedge','#b94035','#df9c31',1,{flames:true}],['rodimus','Rodimus Prime','truck','#a93c33','#e0a13a',1.22,{flames:true}],['ultramagnus','Ultra Magnus','truck','#e2e5dd','#376698',1.6],['kup','Kup','truck','#6e9c92','#c1c9c2'],['blurr','Blurr','wedge','#72b4cf','#386599'],['arcee','Arcee','car','#d989a4','#e8e7df',.98],['wheelie','Wheelie','car','#da8c39','#e2bd66',.68],['springer','Springer','wedge','#77a15b','#cbb45b',1.1,{alts:['wedge','helicopter']}],['sandstorm','Sandstorm','buggy','#d7933b','#b94e35',1.03,{alts:['buggy','helicopter']}],['broadside','Broadside','boat','#bbbfb9','#b44b40',1.65,{alts:['boat','jet']}],['skylynx','Sky Lynx','lynx','#dcded5','#b44238',1.7,{base:5,alts:['shuttle']}],['outback','Outback','jeep','#bd9b61','#765442',.78],['pipes','Pipes','truck','#32629b','#cad1d1',.8],['tailgate','Tailgate','car','#d7e1dc','#4e9ca2',.77],['swerve','Swerve','truck','#b23f39','#e1dcd1',.77]
]);
add(A,'Cybertron Autobots',[
 ['elitaone','Elita One','car','#bb667e','#e5a3ad',1,{aliases:['Elita-1','Ariel']}],['chromia','Chromia','van','#5f9bb6','#bcd9df'],['firestar','Firestar','truck','#c15e3e','#d79461'],['moonracer','Moonracer','car','#8ec8b6','#e2e8db',.96],['greenlight','Greenlight','truck','#70a17e','#d1c391',.97],['lancer','Lancer','truck','#cc8545','#9d739f',.97],['lifeline','Lifeline','car','#8dc5a6','#e2e9de',.98],['devcon','Devcon','spaceship','#426ba0','#b94139',1.07],['alphatrion','Alpha Trion','robot','#ae689d','#afbfca',1.12,{aliases:['A3']}],['orionpax','Orion Pax','robot','#c15b50','#5077ac'],['dion','Dion','robot','#d99b42','#5f91b2'],['beta','Beta','robot','#a95c85','#d6a8ba']
]);
add(A,'Technobots',[
 ['scattershot','Scattershot','jet','#9a3937','#ded1b5',1.15,{alts:['jet','battlestation']}],['afterburner','Afterburner','motorcycle','#d98137','#e0c8a4'],['strafe','Strafe','jet','#e7dcc5','#a74337'],['lightspeed','Lightspeed','wedge','#a73532','#eadfca'],['nosecone','Nosecone','drill','#c6a44d','#966548']
]);
add(A,'Throttlebots',[
 ['goldbug','Goldbug','car','#d2b354','#354f8b',.78],['chase','Chase','car','#b53a33','#223f76',.78],['freeway','Freeway','wedge','#4268a3','#e4e6dd',.78],['rollbar','Rollbar','jeep','#5d754b','#c45636',.78],['searchlight','Searchlight','car','#e3e5d9','#3c5b8d',.78],['wideload','Wideload','dump','#d88b3d','#537895',.82]
]);
add(A,'Headmasters & Targetmasters',[
 ['chromedome','Chromedome','car','#ac8261','#d3b25e',1.06,{headmaster:true}],['hardhead','Hardhead','tank','#6e8753','#b0b9a0',1.12,{headmaster:true}],['brainstorm','Brainstorm','jet','#69a6a3','#dbd9c1',1.08,{headmaster:true}],['highbrow','Highbrow','helicopter','#788eb0','#bfc4c1',1.08,{headmaster:true}],['cerebros','Cerebros','battlestation','#67738d','#c1c6c8',1.1,{headmaster:true}],['pointblank','Pointblank','car','#b64242','#4e8996',1.06,{targetmaster:true}],['sureshot','Sureshot','buggy','#caa442','#b04945',1.06,{targetmaster:true}],['crosshairs','Crosshairs','truck','#3876a4','#bb4a3d',1.06,{targetmaster:true}],['fastlane','Fastlane','wedge','#d1c4b3','#b34e5b'],['cloudraker','Cloudraker','jet','#d3c3b3','#b64d5d'],['punch','Punch','car','#355d9f','#c8a848',1.03,{aliases:['Punch-Counterpunch']}]
]);
add(A,'Junkions',[
 ['wreckgar','Wreck-Gar','motorcycle','#a56d3f','#b5523a',1.08],['nancy','Nancy','motorcycle','#b58078','#d3a18a',1.02]
]);
add(A,'Citybots',[
 ['metroplex','Metroplex','base','#dedfd8','#b84940',24,{alts:['base','battlestation'],titan:true}],['fortressmaximus','Fortress Maximus','base','#c3c8c6','#3d6297',30,{alts:['base','battlestation'],titan:true,headmaster:true}],['scamper','Scamper','car','#30353e','#aa4541',.85],['slammer','Slammer','tank','#d5dbd4','#3d434b',.85],['sixgun','Six-Gun','battlestation','#e5e0d6','#bd5143',1.08]
]);
add(A,'Blaster Cassettes',[
 ['eject','Eject','cassette','#385b97','#bcc7cb',.6,{base:0}],['rewind','Rewind','cassette','#2e343c','#d2c9ad',.6,{base:0}],['steeljaw','Steeljaw','lion','#c6ac49','#d9bd62',.8,{base:5,alts:['cassette']}],['ramhorn','Ramhorn','rhino','#a45c42','#c1c6bf',.8,{base:5,alts:['cassette']}]
]);
add(D,'Decepticon Command',[
 ['shockwave','Shockwave','gun','#795b99','#c2c9ce',1.13,{cyclops:true}],['astrotrain','Astrotrain','train','#78778a','#765c96',1.16,{alts:['train','shuttle']}],['octane','Octane','truck','#c7c8bf','#775d97',1.1,{alts:['truck','jet']}],['galvatron','Galvatron','tank','#7a66a1','#bfc7c6',1.18,{cannon:true}],['cyclonus','Cyclonus','spaceship','#78628f','#b1adc2',1.13],['scourge','Scourge','spaceship','#7595b9','#b4c6cf',1.1],['sweep','Sweep','spaceship','#6e8dad','#afc2ce',1.1],['runabout','Runabout','car','#30333e','#a83e35'],['runamuck','Runamuck','car','#dfdfd3','#cb903c'],['counterpunch','Counterpunch','car','#344f87','#a4c2d3',1.03],['sixshot','Sixshot','tank','#6b9c91','#dbdbcf',1.3,{alts:['tank','jet','wolf','car','gun']}]
]);
add(D,'Coneheads',[
 ['ramjet','Ramjet','jet','#d8d8cd','#a74640',1.05,{cone:true}],['dirge','Dirge','jet','#3d568c','#b79965',1.05,{cone:true}],['thrust','Thrust','jet','#9b4849','#545267',1.05,{cone:true,vtol:true}]
]);
add(D,'Insecticons',[
 ['bombshell','Bombshell','beetle','#755396','#383d43'],['shrapnel','Shrapnel','stagbeetle','#745395','#c0c6c6'],['kickback','Kickback','grasshopper','#73528e','#292f37']
]);
add(D,'Stunticons',[
 ['motormaster','Motormaster','truck','#3b3d48','#a8a6b3',1.12],['dragstrip','Drag Strip','formula','#d5b039','#914438'],['deadend','Dead End','coupe','#984447','#cba258'],['breakdown','Breakdown','wedge','#ddd7c0','#364d87'],['wildrider','Wildrider','wedge','#71777b','#ad4241']
]);
add(D,'Combaticons',[
 ['onslaught','Onslaught','truck','#536773','#a39c6c',1.14,{artillery:true}],['brawl','Brawl','tank','#63754c','#788575'],['swindle','Swindle','jeep','#bba468','#5d526d'],['vortex','Vortex','helicopter','#899195','#a43e43'],['blastoff','Blast Off','shuttle','#816b54','#6e557e']
]);
add(D,'Predacons',[
 ['razorclaw','Razorclaw','lion','#d88b3a','#d3b544',1.1],['divebomb','Divebomb','eagle','#c78937','#2a3036'],['rampage','Rampage','tiger','#d18935','#ae3e36'],['headstrong','Headstrong','rhino','#bda54d','#d4aa4d'],['tantrum','Tantrum','buffalo','#ca7439','#b54332']
]);
add(D,'Terrorcons',[
 ['hungurrr','Hun-Gurrr','twohead','#c8c8c2','#9c5877',1.15],['blot','Blot','monster','#454570','#966cac'],['rippersnapper','Rippersnapper','shark','#d0cec0','#4a70a0'],['sinnertwin','Sinnertwin','twohead','#d6b64d','#468a8e'],['cutthroat','Cutthroat','pterodactyl','#7f8a5c','#b8aa78']
]);
add(D,'Headmasters & Targetmasters',[
 ['mindwipe','Mindwipe','bat','#7e506f','#b2748d',1.05,{headmaster:true}],['weirdwolf','Weirdwolf','wolf','#c3a94f','#639a9e',1.06,{headmaster:true}],['skullcruncher','Skullcruncher','crocodile','#6f9f6d','#a2607b',1.1,{headmaster:true}],['apeface','Apeface','gorilla','#b9b8b6','#6a5181',1.18,{headmaster:true,alts:['gorilla','jet']}],['snapdragon','Snapdragon','dragon','#d3d3c7','#6f9b9c',1.18,{headmaster:true,alts:['dragon','jet']}],['triggerhappy','Triggerhappy','jet','#507a9b','#c5b87e',1.05,{targetmaster:true}],['misfire','Misfire','jet','#b55a86','#d3c8c8',1.05,{targetmaster:true}],['slugslinger','Slugslinger','jet','#77899f','#c7ccc4',1.05,{targetmaster:true,twinNose:true}],['pounce','Pounce','tiger','#b2c4be','#5d8b8a'],['wingspan','Wingspan','eagle','#b4c7c0','#599492']
]);
add(D,'Reflector',[
 ['viewfinder','Viewfinder','camera','#7c6d9b','#55816d'],['spectro','Spectro','camera','#7c6d9b','#4d7c64'],['spyglass','Spyglass','camera','#7c6d9b','#4f7e65']
]);
add(D,'Soundwave Cassettes',[
 ['buzzsaw','Buzzsaw','eagle','#c7a33d','#2c3236',.9,{base:2,alts:['cassette']}],['ratbat','Ratbat','bat','#785b94','#ae6588',.9,{base:2,alts:['cassette']}],['slugfest','Slugfest','stego','#7d955c','#9a527d',.75,{base:5,alts:['cassette']}],['overkill','Overkill','trex','#d3d3c8','#53699b',.75,{base:5,alts:['cassette']}]
]);
add(D,'Citybots',[
 ['trypticon','Trypticon','dinosaur','#737c7e','#77577e',34,{base:5,alts:['base','battlestation'],titan:true}],['scorponok','Scorponok','scorpion','#78a76a','#9270a3',27,{alts:['scorpion','base'],titan:true,headmaster:true}],['fulltilt','Full-Tilt','car','#827193','#bbb6c6',.87],['brunt','Brunt','tank','#8e744f','#856395',.88]
]);
const combination=(id,name,faction,team,torso,rightArm,leftArm,rightLeg,leftLeg,body,accent)=>({id,name,faction,team,members:[torso,rightArm,leftArm,rightLeg,leftLeg],roles:{[torso]:'torso',[rightArm]:'rightArm',[leftArm]:'leftArm',[rightLeg]:'rightLeg',[leftLeg]:'leftLeg'},body,accent});
export const COMBINERS=[
 combination('superion','Superion',A,'Aerialbots','silverbolt','fireflight','slingshot','airraid','skydive','#e3e4d9','#bb4038'),
 combination('defensor','Defensor',A,'Protectobots','hotspot','blades','firstaid','groove','streetwise','#80a6b6','#d6dad7'),
 combination('computron','Computron',A,'Technobots','scattershot','afterburner','strafe','lightspeed','nosecone','#a1433b','#e0cfac'),
 combination('menasor','Menasor',D,'Stunticons','motormaster','dragstrip','deadend','breakdown','wildrider','#74717e','#77658b'),
 combination('bruticus','Bruticus',D,'Combaticons','onslaught','blastoff','vortex','swindle','brawl','#8c928b','#566e7c'),
 combination('predaking','Predaking',D,'Predacons','razorclaw','divebomb','rampage','headstrong','tantrum','#d5a33b','#ca7334'),
 combination('abominus','Abominus',D,'Terrorcons','hungurrr','blot','rippersnapper','cutthroat','sinnertwin','#b0a5b2','#994f72'),
 {id:'reflector',name:'Reflector',faction:D,team:'Reflector',members:['viewfinder','spectro','spyglass'],roles:{viewfinder:'cameraCenter',spectro:'cameraLeft',spyglass:'cameraRight'},body:'#546b5b',accent:'#77658c',camera:true}
];
export const CLASSIC_ROSTER=entries.map(entry=>({...entry,base:entry.base??0,combiner:COMBINERS.find(team=>team.members.includes(entry.id))?.id}));
export const CLASSIC_BY_ID=Object.fromEntries(CLASSIC_ROSTER.map(entry=>[entry.id,entry]));
export const COMBINER_BY_MEMBER=Object.fromEntries(COMBINERS.flatMap(team=>team.members.map(id=>[id,team])));
export const kindLabel=kind=>labels[kind]||kind;
export const isFlightKind=kind=>flightKinds.has(kind);
export const isBeastKind=kind=>beastKinds.has(kind);
export const isRoadKind=kind=>roadKinds.has(kind);

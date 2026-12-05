// Link the game's acyclic vendored ES modules into one offline review HTML.
// The asynchronous startup imports become resolved in-memory namespaces.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
const project=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),dist=path.join(project,'dist'),output=path.join(project,'release');
fs.mkdirSync(output,{recursive:true});
const modules=new Map(),visiting=new Set();
const imports=/\bimport\s*(\*\s+as\s+[$\w]+|\{[^}]*\})\s*from\s*(['"])([^'"]+)\2\s*;?/g;
const reexports=/\bexport\s*\{([^}]+)\}\s*from\s*(['"])([^'"]+)\2\s*;?/g;
const dynamic=/\bimport\s*\(\s*(['"])(\.[^'"]+)\1\s*\)/g;
function resolve(parent,relative){if(!relative.startsWith('.'))throw Error('External dependency: '+relative);const id=path.posix.normalize(path.posix.join(path.posix.dirname(parent),relative));if(id.startsWith('../'))throw Error('Dependency outside dist');return id;}
const names=text=>text.split(',').map(s=>s.trim()).filter(Boolean).map(s=>{const [local,alias]=s.split(/\s+as\s+/);return{local,alias:alias||local};});
function declarationNames(source){
 const first=source.match(/^(?:const|let|var)\s+([$\w]+)/);if(!first)return[];const result=[first[1]];let depth=0,quote=null;
 for(let i=first[0].length;i<source.length;i++){
  const c=source[i];if(quote){if(c==='\\')i++;else if(c===quote)quote=null;continue;}
  if(c==='"'||c==="'"||c==='`'){quote=c;continue;}if('([{'.includes(c))depth++;else if(')]}'.includes(c))depth--;
  else if(c===';'&&depth===0)break;else if(c===','&&depth===0){const match=source.slice(i+1).match(/^\s*([$\w]+)\s*=/);if(match)result.push(match[1]);}
 }
 return result;
}
function visit(id){
 if(modules.has(id))return;if(visiting.has(id))throw Error('Module cycle: '+id);visiting.add(id);
 let source=fs.readFileSync(path.join(dist,id),'utf8'),exports=[];
 const dependencies=[...[...source.matchAll(imports),...source.matchAll(reexports)].map(m=>resolve(id,m[3])),...[...source.matchAll(dynamic)].map(m=>resolve(id,m[2]))];for(const dependency of new Set(dependencies))visit(dependency);
 source=source.replace(reexports,(_,list,q,relative)=>{const dependency=resolve(id,relative);exports.push(...names(list).map(({local,alias})=>`${JSON.stringify(alias)}:__reviewModules[${JSON.stringify(dependency)}][${JSON.stringify(local)}]`));return'';});
 source=source.replace(imports,(_,spec,q,relative)=>{const dependency=resolve(id,relative);if(spec.trim().startsWith('*'))return`const ${spec.match(/as\s+([$\w]+)/)[1]}=__reviewModules[${JSON.stringify(dependency)}];`;const bindings=names(spec.slice(1,-1));return`const {${bindings.map(({local,alias})=>`${local}:${alias}`).join(',')}}=__reviewModules[${JSON.stringify(dependency)}];\n${bindings.map(({local,alias})=>`if(${alias}===undefined)throw Error(${JSON.stringify('Missing import '+local+' in '+id)});`).join('\n')}`;});
 source=source.replace(dynamic,(_,q,relative)=>`Promise.resolve(__reviewModules[${JSON.stringify(resolve(id,relative))}])`);
 source=source.replace(/\bexport\s*\{([^}]+)\}\s*;?/g,(_,list)=>{exports.push(...names(list).map(({local,alias})=>`${JSON.stringify(alias)}:${local}`));return'';});
 source=source.replace(/\bexport\s+(?=(?:async\s+)?function\b|class\b|const\b|let\b|var\b)/g,(token,offset,whole)=>{const statement=whole.slice(offset+token.length),bindings=declarationNames(statement);if(bindings.length)exports.push(...bindings.map(n=>`${JSON.stringify(n)}:${n}`));else{const n=statement.match(/^(?:async\s+)?(?:function|class)\s+([$\w]+)/)?.[1];if(!n)throw Error('Unsupported export in '+id);exports.push(`${JSON.stringify(n)}:${n}`);}return'';});
 const registration=`__reviewModules[${JSON.stringify(id)}]=(${id==='game.js'?'async ':''}()=>{\n${source}\nreturn {${exports.join(',')}};})();\n`;
 new vm.Script(registration);modules.set(id,registration);visiting.delete(id);
}
visit('game.js');
const license=fs.readFileSync(path.join(dist,'vendor/LICENSE.three.txt'),'utf8');
const bundle=`/* Transformers · Smooth movement review.\nVendored Three.js license:\n${license}\n*/\n(()=>{'use strict';const __reviewModules=Object.create(null);\n${[...modules.values()].join('\n')}\nreturn __reviewModules['game.js'];})();`;
new vm.Script(bundle);
let html=fs.readFileSync(path.join(dist,'index.html'),'utf8').replaceAll('<title>Transformers · Grassland</title>','<title>Transformers · Smooth Movement</title>');
html=html.replace(/<link\s+rel="stylesheet"\s+href="\.\/([^"<>]+)"\s*>/g,(_,file)=>'<style>'+fs.readFileSync(path.join(dist,file),'utf8')+'</style>');
html=html.replace('<script type="module" src="./game.js"></script>',()=>'<script>'+bundle.replace(/<\/script/gi,'<\\/script')+'</script>');
if(/<(?:script|link)\b[^>]*(?:src|href)=["']\.\//i.test(html))throw Error('Unbundled local asset');
fs.writeFileSync(path.join(output,'Transformers-Smooth-Movement.html'),html);fs.writeFileSync(path.join(output,'review.bundle.js'),bundle);fs.writeFileSync(path.join(output,'modules.json'),JSON.stringify([...modules.keys()],null,2));
// Exercise the packaged game with the same renderer-independent startup checks.
let test=fs.readFileSync(path.join(project,'tests/startup.mjs'),'utf8');
const a=test.indexOf('let source=fs.readFileSync'),b=test.indexOf('function frames(count)',a);
if(a<0||b<0)throw Error('Startup fixture changed');
test=test.replace('vm.createContext({console,','vm.createContext({console,AbortController,AbortSignal,');
const testSource=`let source=fs.readFileSync(new URL('../release/review.bundle.js',import.meta.url),'utf8');\nsource=source.replace('__reviewModules["game.js"]=(async ()=>{','__reviewModules["vendor/three.module.min.js"].WebGLRenderer=__THREE.WebGLRenderer;__reviewModules["vendor/three.module.min.js"].Clock=__THREE.Clock;__reviewModules["game.js"]=(async ()=>{');\ntry{await vm.runInContext(source,context);}catch(error){throw Error(error.message);}\n`;
// Recompute the slice offsets after adding the VM globals above.
const start=test.indexOf('let source=fs.readFileSync'),end=test.indexOf('function frames(count)',start);test=test.slice(0,start)+testSource+test.slice(end);
test+=`\nkey('KeyM');key('KeyM',false);elements.get('experience-battle').events.get('click')();elements.get('start-s1').events.get('click')();frames(2);assert(scene.userData.battle.actors.has('megatron'));assert(scene.userData.battle.actors.has('starscream'));assert([...scene.userData.battle.actors.values()].some(a=>a.root.position.x>8250));assert(scene.userData.battle.operations);assert(scene.userData.battle.workshop);assert.equal(scene.userData.expandedWorld.neighborhood.houses.length,10);assert.equal(scene.userData.expandedWorld.transport.aircraft.length,3);assert.equal(scene.userData.railway.trains.length,3);assert(scene.userData.airportFlights.flights.every(f=>f.maxHealth===1000));assert(scene.userData.airportFlights.flights.some(f=>f.state==='cruise'));console.log('PASS: standalone review bundle starts the complete game with airport, station, railway services, shopping district, island patrols and weapon upgrades.');\n`;
fs.writeFileSync(path.join(project,'tests/review-bundle.mjs'),test);
console.log(`Built ${modules.size} modules and all styles into Transformers-Smooth-Movement.html (${(Buffer.byteLength(html)/1024/1024).toFixed(2)} MB). No server or external assets required.`);

import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
fs.mkdirSync('work',{recursive:true});
const nodes=new Map();const node=()=>({textContent:'',innerHTML:'',setAttribute(){},addEventListener(){}});
const context={console,Blob,TextEncoder,Uint8Array,DataView,atob,setTimeout:()=>0,clearTimeout(){},localStorage:{getItem(){return null;},setItem(){}},document:{querySelector(k){if(!nodes.has(k))nodes.set(k,node());return nodes.get(k)},querySelectorAll(){return []}},window:{addEventListener(){},scrollTo(){}}};
vm.createContext(context);vm.runInContext(fs.readFileSync('src/data.js','utf8')+fs.readFileSync('src/synoptic-data.js','utf8')+fs.readFileSync('src/app.js','utf8')+fs.readFileSync('src/exports.js','utf8'),context);
const run=s=>vm.runInContext(s.replace('règlements.\nUne','règlements.\\nUne'),context);assert.equal(run('ACTS.length'),6);assert.equal(run('TASKS.length'),29);assert.equal(run('MODS.length'),4);assert.equal(run('CONDS.length'),3);
run(`state=initial(); state.profile.NomCandidat='EXEMPLE';state.profile.PrenomCandidat='Camille';state.profile.AnneeSession='2027';state.profile.NumeroCandidat='001234';newSP();let testSP=getSP();testSP.period='2026-12';testSP.duration='2 heures';testSP.modality=MODS[3];testSP.condition=CONDS[1];testSP.tasks=['T.1.1.1','T.1.2.4'];for(const [k,l] of FIELDS)testSP.fields[k]=k==='IntituleSP'?'Suivi des règlements clients':k==='AnalyseSP'?'J’ai vérifié les échéances et comparé les règlements.\nUne relance adaptée a permis de clarifier le solde.':k==='ContributionSP'?'J’ai appris à contrôler les données avant de communiquer.':'Texte de vérification : accents é è à, & caractères < >.';testSP.validated=validSnapshot(snap(testSP));`);
assert.equal(run('coverage().tasks.size'),2);assert.equal(run('coverage().activities'),2);assert.equal(run('stale(testSP)'),false);
run(`newSP(testSP);let second=getSP();second.period='2027-01';second.validated=validSnapshot(snap(second));`);
assert.equal(run('coverage().tasks.size'),2);assert.equal(run('coverage().validated'),2);
run(`testSP.tasks=['T.1.1.2'];`);assert.equal(run('stale(testSP)'),true);assert.equal(run('coverage().tasks.has("T.1.1.2")'),false);
run(`testSP.validated=validSnapshot(snap(testSP));`);assert.equal(run('coverage().tasks.size'),3);
run(`state.trash.push(state.situations.shift());`);assert.equal(run('coverage().tasks.size'),2);
assert.deepEqual(JSON.parse(run('JSON.stringify(validateData(JSON.parse(JSON.stringify(state))))')),JSON.parse(run('JSON.stringify(state)')));
assert.throws(()=>run(`validateData({...state,version:2})`));assert.throws(()=>run(`validSnapshot({...snap(second),tasks:['T.2.1.1']})`));assert.throws(()=>run(`validateData({...state,situations:[second,second]})`));
const blob=run('docxBlob(second)');fs.writeFileSync('work/test-export.docx',Buffer.from(await blob.arrayBuffer()));fs.writeFileSync('work/test-backup.json',run('JSON.stringify(state,null,2)'));
fs.writeFileSync('work/test-synoptic.xlsx',Buffer.from(await run('synopticBlob()').arrayBuffer()));
assert.equal(run('synopticValues().checked.size'),2);
assert.equal(run('synopticValues().values.G8'),'SP2 (01/2027)');
assert.equal(run('synopticValues().values.G11'),'SP2 (01/2027)');
assert.equal(run('synopticValues().values.F8'),'');
fs.writeFileSync('work/test-result.txt','Passed: GRCF 6 activities / 29 tasks; 4 modalities; 3 conditions; create/duplicate; draft; transfer snapshot; stale detection; deduplication; deletion preserves other contributions; JSON roundtrip; invalid imports; DOCX generation.\n');
console.log(fs.readFileSync('work/test-result.txt','utf8'));

run("state.profile.Enseignant1='Formateur Alpha';state.profile.Enseignant2='Formatrice Beta';");assert(run("synopticValues().values.A4.includes('Formateur Alpha')"));assert(run("synopticValues().values.A4.includes('Formatrice Beta')"));assert(!run("synopticTable().includes('Activité_')"));

// The packaged renderer must match the browser's normalized script bytes.
const {createHash}=await import('node:crypto');
const desktopHtml=fs.readFileSync('desktop/index.html','utf8').replace(/\r\n?/g,'\n');
const embeddedScripts=[...desktopHtml.matchAll(/<script>([\s\S]*?)<\/script>/g)];
assert.equal(embeddedScripts.length,1);
const expectedHash=createHash('sha256').update(embeddedScripts[0][1]).digest('base64');
assert(desktopHtml.includes("script-src 'sha256-"+expectedHash+"'"),'The desktop security policy must allow its own script');

/* verify.cjs – kontrollerar Kemikollens svarslogik, faktaunderlag och rösttäckning.
   Kör: node verify.cjs */
const fs = require('fs');
const path = require('path');
require('./public/data.js');
const D = globalThis.LF;
const fel = [];

/* handskrivet facit, oberoende av data.js: det rätta svaret först i varje rad
   (i data.js står svaren i en annan ordning) */
const FACIT = [
  ['Ingenting – allt som finns är kemiska ämnen', 'Att flaskan inte innehåller något farligt', 'Att flaskan är gjord av glas'],
  ['Nej, naturen har många starka gifter', 'Ja, allt som växer är ofarligt', 'Ja, om det står på svenska'],
  ['Vad den jämförs med', 'Vilken färg flaskan har', 'Hur mycket den kostar'],
  ['Frågar vilka experter och letar upp testet', 'Litar på det eftersom det står experter', 'Köper medlet och testar själv'],
  ['Att det är en säljande formulering, inte ett bevis på fara', 'Att ämnet är förbjudet i hela världen', 'Att burken är bättre än alla andra'],
  ['En sammanställning från Livsmedelsverket eller EFSA', 'En kommentar i ett forum', 'En annons från en butik'],
  ['Webbplatsen som säljer varan', 'En lärobok i kemi', 'En vetenskaplig tidskrift'],
  ['Den sammanställer många studier och redovisar vad de visar', 'Den har en snygg framsida', 'Den bygger på en enda undersökning'],
  ['Att ämnet bör undersökas vidare, inte att vardagsbruk är farligt', 'Att ämnet är farligt för alla människor', 'Att ämnet är helt ofarligt'],
  ['Läser myndighetens underlag och söker fler oberoende källor', 'Tror på den som skriver kortast', 'Ger upp och struntar i frågan'],
  ['Hur mycket du utsätts för, alltså dosen och tiden', 'Att ämnet står i en lista', 'Vilket märke flaskan har'],
  ['Ett som hänvisar till mätningar någon annan kan kontrollera', 'Ett som låter övertygande', 'Ett som alla i klassen håller med om'],
  ['Många små källor kan tillsammans ge en stor mängd', 'Att allt som är litet är farligt', 'Att mängden aldrig går att mäta'],
  ['Nya mätningar som andra kan upprepa', 'Att någon blir arg på dig', 'Att det är jobbigt att byta åsikt'],
  ['Tillverkaren, och myndigheterna som sätter regler och kontrollerar', 'Bara den som köper produkten', 'Ingen, eftersom allt är farligt']
];

const alla = [];
D.nivaer.forEach((nv, ni) => {
  if (nv.uppgifter.length !== 5) fel.push(`nivå ${ni + 1}: ${nv.uppgifter.length} uppgifter, väntat 5`);
  nv.uppgifter.forEach((u, ui) => {
    alla.push(u);
    const i = ni * 5 + ui;
    if (u.svar.length !== 3) fel.push(`uppgift ${i + 1}: ${u.svar.length} svar`);
    if (new Set(u.svar).size !== u.svar.length) fel.push(`uppgift ${i + 1}: dubbelt svar`);
    if (!FACIT[i]) { fel.push(`uppgift ${i + 1}: saknar facit`); return; }
    if (!Number.isInteger(u.ratt) || u.ratt < 0 || u.ratt >= u.svar.length) fel.push(`uppgift ${i + 1}: ratt ${u.ratt} pekar utanför svaren`);
    if (u.svar[u.ratt] !== FACIT[i][0]) fel.push(`uppgift ${i + 1}: rätt svar är inte facits första (${FACIT[i][0]})`);
    if (FACIT[i].length !== u.svar.length) fel.push(`uppgift ${i + 1}: facit och korten har olika många rader`);
    /* same answers as the key, in any order (the app shuffles them anyway) */
    FACIT[i].forEach((s) => { if (!u.svar.includes(s)) fel.push(`uppgift ${i + 1}: facits svar "${s}" saknas`); });
    u.svar.forEach((s) => { if (!FACIT[i].includes(s)) fel.push(`uppgift ${i + 1}: "${s}" står inte i facit`); });
    if (!u.bild) fel.push(`uppgift ${i + 1}: saknar bild`);
    const ratt = u.svar[u.ratt];
    if (u.q.toLowerCase().includes(ratt.toLowerCase())) fel.push(`uppgift ${i + 1}: svaret står i frågan`);
    if (!u.bra || u.bra.length < 25) fel.push(`uppgift ${i + 1}: förklaringen för kort`);
    if (!u.fel2 || u.fel2.length < 20) fel.push(`uppgift ${i + 1}: fel-förklaringen för kort`);
    if (!/^[A-ZÅÄÖ]/.test(u.q) || !u.q.trim().endsWith('?')) fel.push(`uppgift ${i + 1}: frågan är inte en fråga`);
  });
});
if (alla.length !== 15) fel.push(`antal uppgifter ${alla.length}, väntat 15`);

/* the right answer must not always sit in the same place: in the data the positions vary,
   and the app shuffles the buttons every time a task is shown */
const plats = [0, 0, 0];
alla.forEach((u) => { plats[u.ratt] = (plats[u.ratt] || 0) + 1; });
plats.forEach((n, k) => { if (n < 3) fel.push(`rätt svar står på plats ${k + 1} bara ${n} gånger av ${alla.length}`); });
const appJs = fs.readFileSync(path.join(__dirname, 'public/app.js'), 'utf8');
if (!/function blanda\(/.test(appJs) || !/blanda\(u\.svar\.map/.test(appJs)) fel.push('app.js blandar inte svarsknapparna');
/* simulate the app's shuffle: over many draws the right answer lands in every place */
{
  const m = appJs.match(/function blanda\([\s\S]*?\n\}/);
  if (!m) fel.push('blanda() saknas i app.js');
  else {
    const blanda = new Function(m[0] + '\nreturn blanda;')();
    const sett = [0, 0, 0];
    for (let n = 0; n < 600; n++) sett[blanda([0, 1, 2]).indexOf(0)] += 1;
    sett.forEach((n, k) => { if (n < 120) fel.push(`blanda(): rätt svar på plats ${k + 1} bara ${n} av 600 gånger`); });
  }
}
/* every task's picture is drawn by app.js */
alla.forEach((u, i) => { if (u.bild && !new RegExp('\\b' + u.bild + ':\\s*\\{').test(appJs)) fel.push(`uppgift ${i + 1}: bilden ${u.bild} ritas inte i app.js`); });
/* åk 7–9: no Kotten figure in the app – only the site's home button from kotten.js */
if (fs.existsSync(path.join(__dirname, 'public/kotten'))) fel.push('public/kotten/ finns – åk 7–9 ska inte ha någon Kotten-figur');
['public/app.js', 'public/index.html', 'public/styles.css'].forEach((f) => {
  const txt = fs.readFileSync(path.join(__dirname, f), 'utf8').replace(/https:\/\/www\.skolappar\.org\/kotten\.js/g, '');
  if (/kotten\/|<svg[^>]*Kotten|id="(start|ruta)?kott/i.test(txt)) fel.push(`${f}: en Kotten-figur i appen (åk 7–9 ska inte ha någon)`);
});

/* fakta som appen påstår, kontrollerade mot kända värden */
const text = alla.map((u) => u.bra + ' ' + u.fel2 + ' ' + u.svar.join(' ')).join(' ');
if (!/kemiska ämnen/i.test(text) || !/vatten och luft/i.test(text)) fel.push('påståendet att allt är kemiska ämnen saknas');
if (!/arsenik/i.test(text)) fel.push('arsenik som naturligt gift saknas');
if (!/Livsmedelsverket/i.test(text) || !/EFSA/i.test(text)) fel.push('Livsmedelsverket och EFSA saknas');
if (!/Kemikalieinspektionen/i.test(text)) fel.push('Kemikalieinspektionen saknas');
if (!/forskningsöversikt|översikt/i.test(text) || !/många studier/i.test(text)) fel.push('forskningsöversiktens sammanställning saknas');
if (!/höga doser|mycket hög dos/i.test(text)) fel.push('djurstudien med hög dos saknas');
if (!/Fara är en egenskap/i.test(text) || !/risken beror på/i.test(text)) fel.push('skillnaden mellan fara och risk saknas');
if (!/dosen och tiden/i.test(text)) fel.push('dos och tid saknas');
if (!/många källor/i.test(text)) fel.push('många små källor saknas');
if (!/oberoende/i.test(text)) fel.push('oberoende källor saknas');
if (!/märkningen stämmer/i.test(text)) fel.push('tillverkarens ansvar för märkningen saknas');

/* varje nivå ska ha en egen scen */
const scener = D.nivaer.map((n) => n.scen);
if (new Set(scener).size !== 3) fel.push('nivåerna delar scen');
['reklam', 'kalla', 'risk'].forEach((s) => { if (!scener.includes(s)) fel.push(`scenen ${s} används inte`); });

/* rösttäckning: varje mening appen säger ska ha en mp3-fil */
const stemmer = JSON.parse(fs.readFileSync(path.join(__dirname, 'stemmer.json'), 'utf8'));
const lines = fs.readFileSync(path.join(__dirname, 'public/ljud/lines.js'), 'utf8');
const ROST = JSON.parse(lines.replace(/^window\.__ROST = /, '').replace(/;\s*$/, ''));
const sag = new Set(Object.values(D.FRASER));
D.nivaer.forEach((nv) => {
  sag.add(nv.intro); sag.add(nv.fel1);
  nv.uppgifter.forEach((u) => { sag.add(u.q); sag.add(u.bra); sag.add(u.fel2); });
});
sag.forEach((t) => { if (!ROST[t]) fel.push(`saknar mp3: ${t.slice(0, 60)}`); });
Object.keys(ROST).forEach((t) => { if (!sag.has(t)) fel.push(`mp3 utan mening: ${t.slice(0, 60)}`); });
if (stemmer.length !== Object.keys(ROST).length) fel.push('stemmer.json och lines.js är olika stora');
const mp3 = fs.readdirSync(path.join(__dirname, 'public/ljud')).filter((f) => f.endsWith('.mp3'));
Object.values(ROST).forEach((id) => { if (!mp3.includes(id + '.mp3')) fel.push(`fil saknas: ${id}.mp3`); });

/* ingen talsyntes någonstans i koden */
['public/app.js', 'public/index.html', 'public/data.js', 'public/ljud/rosten.js'].forEach((f) => {
  const txt = fs.readFileSync(path.join(__dirname, f), 'utf8');
  if (txt.includes('speechSynthesis')) fel.push(`${f} innehåller speechSynthesis`);
});

/* Lgr22-citatet ordagrant i index.html */
const html = fs.readFileSync(path.join(__dirname, 'public/index.html'), 'utf8');
const citat = 'Informationssökning, kritisk granskning och användning av information som rör kemi. Argumentation och ställningstaganden i aktuella frågor som rör miljö och hälsa.';
if (!html.includes(citat)) fel.push('Lgr22-citatet KE.7-9.2.3 står inte ordagrant i index.html');
if (!html.includes('KE.7-9.2.3')) fel.push('Lgr22-koden KE.7-9.2.3 saknas i index.html');
if (!html.includes('kotten.js')) fel.push('kotten.js saknas');

console.log(fel.length ? 'FEL:\n' + fel.join('\n') : `0 fel – ${alla.length} uppgifter, ${Object.keys(ROST).length} röster`);
process.exit(fel.length ? 1 : 0);

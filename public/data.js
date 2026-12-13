/* Kemikollen – data och ALL text appen säger, inklusive ihopsatta meningar.
   mp3.py läser filen med node och plockar ut exakt samma strängar som appen
   talar, så varje mening får en mp3-fil. Lgr22 KE.7-9.2.3.
   ratt = index of the right answer in svar (the app shuffles the buttons anyway);
   bild = the picture app.js draws for the task (SCENER). */
(function () {
  var G = (typeof window !== 'undefined') ? window : globalThis;

  var nivaer = [
    {
      namn: 'Orden i reklamen',
      scen: 'reklam',
      intro: 'Nivå 1. Orden i reklamen. Företag använder kemiska ord för att sälja. Vilket svar stämmer?',
      fel1: 'Inte riktigt. Läs frågan en gång till och tänk på vad ordet egentligen betyder.',
      uppgifter: [
        { q: 'På en flaska schampo står det 100 procent kemikaliefri. Vad betyder det?',
          svar: ['Att flaskan inte innehåller något farligt', 'Ingenting – allt som finns är kemiska ämnen', 'Att flaskan är gjord av glas'],
          ratt: 1, bild: 'schampo',
          bra: 'Rätt! Allt som finns är byggt av kemiska ämnen, även vatten och luft. Ordet kemikaliefri säger därför ingenting om innehållet. Vill du veta något måste du läsa vilka ämnen som finns och hur mycket det är av dem.',
          fel2: 'Ingenting. Allt som finns är kemiska ämnen, så ordet säger inget om innehållet.' },
        { q: 'Ett paket säger att innehållet är naturligt. Betyder det att det är ofarligt?',
          svar: ['Ja, allt som växer är ofarligt', 'Ja, om det står på svenska', 'Nej, naturen har många starka gifter'],
          ratt: 2, bild: 'naturligt',
          bra: 'Rätt! Naturen har många starka gifter, till exempel arsenik som kan finnas i grundvatten, och giftiga svampar. Naturligt beskriver var ämnet kommer ifrån, inte om det är farligt. Det är halten och hur mycket du får i dig som avgör.',
          fel2: 'Nej. Naturen har många starka gifter, och naturligt säger inget om hur farligt något är.' },
        { q: 'En reklam säger att produkten är 50 procent effektivare. Vad måste du veta först?',
          svar: ['Vad den jämförs med', 'Vilken färg flaskan har', 'Hur mycket den kostar'],
          ratt: 0, bild: 'effektivare',
          bra: 'Rätt! Effektivare än vad? Utan jämförelsen betyder siffran ingenting. En ärlig reklam skriver vad produkten jämförs med och var undersökningen finns, så att någon annan kan kontrollera den.',
          fel2: 'Vad den jämförs med. Utan jämförelsen säger 50 procent ingenting.' },
        { q: 'En lapp säger att medlet är testat av experter, men ingen källa står. Vad gör du?',
          svar: ['Litar på det eftersom det står experter', 'Köper medlet och testar själv', 'Frågar vilka experter och letar upp testet'],
          ratt: 2, bild: 'experter',
          bra: 'Rätt! Ett test är bara värt något om du kan hitta det: vilka som gjorde det, hur många som deltog och vad de kom fram till. Utan källa går påståendet inte att kontrollera, och då väger det lätt.',
          fel2: 'Fråga vilka experter det är och leta upp testet. Utan källa går påståendet inte att kontrollera.' },
        { q: 'En burk skriver stolt fri från ett visst ämne. Vad är rimligt att tänka då?',
          svar: ['Att ämnet är förbjudet i hela världen', 'Att det är en säljande formulering, inte ett bevis på fara', 'Att burken är bättre än alla andra'],
          ratt: 1, bild: 'frifran',
          bra: 'Rätt! Att ett företag väljer bort ett ämne är en säljande formulering. Det betyder inte att ämnet är farligt i den mängd som är tillåten. Frågan om ett ämne är farligt avgörs av dosen och av vad myndigheterna har kommit fram till.',
          fel2: 'Att det är säljande ord. Att ett ämne väljs bort betyder inte att det är farligt.' }
      ]
    },
    {
      namn: 'Källan',
      scen: 'kalla',
      intro: 'Nivå 2. Källan. Alla påståenden kommer någonstans ifrån. Vilken källa håller?',
      fel1: 'Inte riktigt. Tänk på vem som tjänar på att du tror på påståendet.',
      uppgifter: [
        { q: 'Du vill veta om ett ämne i maten är farligt. Vilken källa väger tyngst?',
          svar: ['En sammanställning från Livsmedelsverket eller EFSA', 'En kommentar i ett forum', 'En annons från en butik'],
          ratt: 0, bild: 'maten',
          bra: 'Rätt! Livsmedelsverket i Sverige och EFSA i EU sammanställer forskningen och bedömer hur mycket människor kan få i sig. Deras underlag är offentligt och bygger på många studier, inte på en enda.',
          fel2: 'En sammanställning från Livsmedelsverket eller EFSA. De väger samman många studier och redovisar underlaget.' },
        { q: 'Vilken källa är sämst att lita på när det gäller kemiska fakta?',
          svar: ['En lärobok i kemi', 'En vetenskaplig tidskrift', 'Webbplatsen som säljer varan'],
          ratt: 2, bild: 'saljare',
          bra: 'Rätt! Den som säljer varan tjänar på att du tror på den. Det gör inte källan värdelös, men du måste kunna kontrollera påståendet någon annanstans, till exempel hos en myndighet eller i en studie.',
          fel2: 'Webbplatsen som säljer varan. Säljaren tjänar på att du tror på påståendet.' },
        { q: 'Vad kännetecknar en bra forskningsöversikt?',
          svar: ['Den har en snygg framsida', 'Den sammanställer många studier och redovisar vad de visar', 'Den bygger på en enda undersökning'],
          ratt: 1, bild: 'oversikt',
          bra: 'Rätt! En översikt samlar många studier, väger dem mot varandra och skriver vilka som stöder slutsatsen och vilka som inte gör det. En enda undersökning kan bli ett undantag, men en översikt visar helheten.',
          fel2: 'Att den sammanställer många studier och redovisar vad de visar, även de som inte stöder slutsatsen.' },
        { q: 'En djurstudie ger möss mycket höga doser och djuren blir sjuka. Vad kan du dra för slutsats om människor?',
          svar: ['Att ämnet är farligt för alla människor', 'Att ämnet bör undersökas vidare, inte att vardagsbruk är farligt', 'Att ämnet är helt ofarligt'],
          ratt: 1, bild: 'moss',
          bra: 'Rätt! En studie på möss med mycket hög dos är en varningssignal och en fråga att gå vidare med. Den säger inte vad en liten mängd under lång tid gör med en människa. Därför behövs fler studier, på fler djur och till slut på människor.',
          fel2: 'Att ämnet bör undersökas vidare. En hög dos hos möss säger inte vad en liten dos gör med en människa.' },
        { q: 'En myndighet och en anonym kommentar säger olika saker. Hur går du vidare?',
          svar: ['Tror på den som skriver kortast', 'Ger upp och struntar i frågan', 'Läser myndighetens underlag och söker fler oberoende källor'],
          ratt: 2, bild: 'oense',
          bra: 'Rätt! Läs underlaget: vilka studier bygger myndigheten på, och finns det oberoende forskare som säger samma sak? En anonym kommentar kan ha rätt, men du kan inte kontrollera den, och därför kan den inte väga lika tungt.',
          fel2: 'Läs myndighetens underlag och sök fler oberoende källor. En anonym kommentar går inte att kontrollera.' }
      ]
    },
    {
      namn: 'Risken och ställningen',
      scen: 'risk',
      intro: 'Nivå 3. Risken och ställningen. Nu gäller det att väga för och emot och ta ställning med argument som håller.',
      fel1: 'Inte riktigt. Skilj på hur farligt ett ämne är och hur mycket du utsätts för.',
      uppgifter: [
        { q: 'Ett ämne är giftigt i hög dos. Vad avgör risken när du använder det hemma?',
          svar: ['Att ämnet står i en lista', 'Vilket märke flaskan har', 'Hur mycket du utsätts för, alltså dosen och tiden'],
          ratt: 2, bild: 'dos',
          bra: 'Rätt! Fara är en egenskap hos ämnet, risken beror på hur mycket du utsätts för och hur länge. Därför kan samma ämne vara ofarligt i en liten mängd och farligt i en stor, och därför frågar man alltid efter dosen.',
          fel2: 'Hur mycket du utsätts för, alltså dosen och tiden. Fara och risk är inte samma sak.' },
        { q: 'Vilket argument håller i en debatt om en kemikalie i miljön?',
          svar: ['Ett som hänvisar till mätningar någon annan kan kontrollera', 'Ett som låter övertygande', 'Ett som alla i klassen håller med om'],
          ratt: 0, bild: 'debatt',
          bra: 'Rätt! Ett argument som hänvisar till mätningar, prov och källor kan granskas av andra, och då kan andra komma fram till samma sak eller visa att det är fel. Ett argument som bara låter bra går inte att pröva.',
          fel2: 'Ett som hänvisar till mätningar någon annan kan kontrollera. Det går att granska, det gör inte ett slagkraftigt påstående.' },
        { q: 'Någon säger att det är så lite att det inte spelar roll. Vad är invändningen?',
          svar: ['Att allt som är litet är farligt', 'Många små källor kan tillsammans ge en stor mängd', 'Att mängden aldrig går att mäta'],
          ratt: 1, bild: 'smakallor',
          bra: 'Rätt! En liten mängd från en källa kan bli stor om det kommer från många källor samtidigt, och om ämnet stannar kvar i kroppen eller i miljön. Därför mäts halten i blod, i fisk och i vatten, inte bara i en enskild produkt.',
          fel2: 'Att många små källor tillsammans kan ge en stor mängd, och att ämnet kan stanna kvar.' },
        { q: 'Du har tagit ställning i en miljöfråga. Vad skulle få dig att ändra dig?',
          svar: ['Att någon blir arg på dig', 'Att det är jobbigt att byta åsikt', 'Nya mätningar som andra kan upprepa'],
          ratt: 2, bild: 'andrasig',
          bra: 'Rätt! En ställning som bygger på kunskap ändras när kunskapen ändras. Nya mätningar som går att upprepa, eller en studie som visar något annat, är det som ska få dig att tänka om. Att byta åsikt då är styrka, inte svaghet.',
          fel2: 'Nya mätningar som andra kan upprepa. En ställning som bygger på kunskap ändras när kunskapen ändras.' },
        { q: 'Vem ansvarar för att en kemisk produkt är säker att använda?',
          svar: ['Tillverkaren, och myndigheterna som sätter regler och kontrollerar', 'Bara den som köper produkten', 'Ingen, eftersom allt är farligt'],
          ratt: 0, bild: 'ansvar',
          bra: 'Rätt! Tillverkaren ansvarar för att produkten är säker och för att märkningen stämmer. Myndigheterna, till exempel Kemikalieinspektionen, sätter regler och kontrollerar. Den som använder produkten ansvarar för att följa bruksanvisningen.',
          fel2: 'Tillverkaren, och myndigheterna som sätter regler och kontrollerar. Användaren ansvarar för att följa bruksanvisningen.' }
      ]
    }
  ];

  var FRASER = {
    start: 'Kemikollen. Läs frågan, lyssna om du vill, och tryck på svaret som stämmer. Ett fel kostar ingenting.',
    klarniva: 'Nivån är klar! Tryck på pilen för nästa nivå.',
    klar: 'Alla nivåer är klara! Du kan nu granska kemiska påståenden, värdera källor och ta ställning med argument som håller.'
  };

  var ANTAL = 0;
  nivaer.forEach(function (n) { ANTAL += n.uppgifter.length; });

  var D = { nivaer: nivaer, FRASER: FRASER, ANTAL: ANTAL };
  G.LF = D;
  if (typeof module !== 'undefined' && module.exports) module.exports = D;
})();

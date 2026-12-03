# Bootjes en hulp in Plus en min

## Intent

In de klas lossen ze oefeningen over de brug tot 20 op met een bootje: je gaat eerst van het getal naar 10 en doet daarna de rest. 8 + 5 wordt 8 + 2 + 3, met een streep onder 8 + 2 en daaronder 10 + 3. 14 − 6 wordt 14 − 4 − 2, met daaronder 10 − 2. Het spel laat nu alleen het antwoord ingeven en toont de balkjes pas na een fout. Het doel is dat ze in het spel de bootjes kan oefenen zoals op school, en dat ze de balkjes zelf kan opvragen als ze hulp wil.

Visuele referentie: de mockup `bootjes-mockup-v2.html` uit de brainstorm (schermen 2 tot 8). Het rooster van het bootje en de stappen daar zijn goedgekeurd, de knoppen op het wereldscherm worden toggles (zie verder).

## Goals

- Twee toggles per speler op het Plus en min-scherm, onder "Hulpjes": Hulp en Bootjes.
- Bootjes aan: elke brugoefening wordt als bootje ingegeven, in stapjes, bij plus en bij min.
- Bootjes uit: alles vanbuiten, zoals nu.
- Hulp aan: een `?` in de oefening die de balkjes toont, en bij een brugoefening met bootjes uit een bootje-kenteken.

## Non-goals

- In de oefening wisselen tussen bootje en gewone oefening. De toggle beslist, tijdens het spel kan het niet.
- De balkjes tekenen als bootjes van 10.
- Bootjes of `?` in tempo. Tempo blijft vanbuiten en zonder hulp, zoals nu.
- Bootjes in de wereld Tafels.

## Anti-goals

- De hulp die nu na een fout verschijnt, verandert niet, ook niet met hulp uit. CLAUDE.md vraagt dat het gedrag van de zeven bestaande niveaus gelijk blijft.
- Een kenteken dat eruitziet als een knop en niets doet. Het bootje-kenteken is een klein bootje zonder rand of knopvorm.
- Bootje-oefeningen die als "traag" tellen en daardoor steeds terugkomen.

## Approaches

1. Bootje als stapsgewijze ingave in de bestaande sessie: per brugoefening vier vakjes na elkaar, het klavier vult het actieve vakje. De oefening blijft één feit met één `key`, dus statistieken en wachtrij blijven werken. Gekozen.
2. Elke stap als een eigen oefening in de wachtrij (8 + ? = 10, enzovoort). Minder nieuwe UI, maar het bootje als één geheel verdwijnt en de statistieken raken vervuild met tussenstappen. Niet gekozen.
3. Het bootje alleen tonen als uitleg na een fout, zonder ingave. Weinig werk, maar dan oefent ze het bootje niet zelf. Niet gekozen.

## Beslist in het gesprek

### Toggles

- Op het Plus en min-scherm, onder een kop "Hulpjes", twee toggles: "? Hulp" en "⛵ Bootjes". Het zijn echte schakelaars (aan of uit) met het label ernaast, zodat duidelijk is wat aan staat. Ze zijn bediend met één tik en het tikvlak is minstens 48px.
- Per speler, bewaard in `worlds.plusmin`.
- Bootjes uit betekent vanbuiten. Er is geen aparte keuze per niveau.

### Bootje-ingave

- Geldt alleen voor brugoefeningen: niveau "Tot 20, over de brug" en de brugoefeningen in "Alles tot 20". Andere oefeningen blijven gewoon, ook met bootjes aan.
- Opbouw in één rooster, zodat de rijen onder elkaar uitlijnen:

      8 + 5 = 8 + [2] + [3]
              \_______/
               [10]  + 3 = [13]

  Bij min: `14 − 6 = 14 − [4] − [2]`, daaronder `[10] − 2 = [8]`.
- Altijd het tweede getal splitsen, nooit omdraaien: 5 + 8 wordt 5 + 5 + 3.
- Vier stappen, met een vraag onder het bootje:
  1. "Van 8 naar 10, hoeveel is dat?" (bij min: "Van 14 naar 10, hoeveel is dat?")
  2. "Hoeveel blijft er over?" bij plus, "En hoeveel moet er nog af?" bij min
  3. "Hoeveel is 8 + 2?" (bij min: "Hoeveel is 14 − 4?")
  4. "Hoeveel is 10 + 3?" (bij min: "Hoeveel is 10 − 2?")
- Het actieve vakje is roze en gestreept, ingevulde vakjes worden groen, latere vakjes zijn vaag. Het getal uit stap 2 komt vanzelf mee naar de onderste rij. Bolletjes tonen de stap.

### Hulp

- Hulp aan: een `?` rechtsboven in de oefening. Een tik toont of verbergt de balkjes, zonder de tip die het antwoord verklapt.
- In een bootje tonen de balkjes de weg naar 10: bij plus krijgen de stipjes tot 10 een gele ring en is de rest lichter, bij min krijgen de stipjes tot 10 een gele ring bij het doorstrepen en is de rest lichter doorgestreept.
- Hulp aan en bootjes uit: bij een brugoefening staat er een bootje-kenteken bij de oefening, als aanwijzing dat het er een over de brug is.
- Hulp uit: geen `?` en geen kenteken.

### Statistieken

Een bootje-oefening telt mee als juist of fout, maar de tijd telt niet mee voor het gewicht: fout geeft +2, juist geeft 0. Zo wordt een feit pas als gekend gezien als het vanbuiten snel gaat.

## Constraints

Alle randvoorwaarden uit `CLAUDE.md`: geen framework of dependencies, volledig offline, nieuwe bestanden in `SHELL` van `sw.js`, Vlaamse kindvriendelijke tekst, minteken U+2212, geen em dashes, prefers-reduced-motion, zichtbare focus, tikvlakken van minstens 48px, light en dark mode.

Opslag: twee additieve velden in `worlds.plusmin` met standaardwaarden in `normalizePlayer` (`newPlayer` in `js/core.js:30`), dus geen versieverhoging. Voorstel: `hulp: true`, `bootjes: false`, zodat een bestaande speler na de update gewoon vanbuiten speelt en alleen de `?` erbij krijgt.

## Overgelaten aan de bouwer

Dit zijn mijn voorstellen, de bouwer mag ze bijstellen:

- Een fout in een stap: zoals nu bij een gewone oefening. De eerste keer schudt de kaart en mag ze opnieuw. De tweede keer toont het vakje het juiste getal en gaat het bootje verder. De oefening telt dan als fout en komt later terug, zoals nu.
- Telling voor sterren en "Bliksemsnel": een bootje is juist bij de eerste keer als elke stap in één keer juist was. Bliksemsnel geldt niet voor een bootje.
- Het splitsen en de stappen als pure functie in `js/world-plusmin.js` (bijvoorbeeld `boatSteps(fact)`), met `node --test`, los van de DOM.
- Hoe `recordAttempt` (`js/core.js:117`) een poging zonder tijd krijgt, en wat er in `last` komt. Ga na wie `last` leest voor Plus en min voor je iets kiest.
- De exacte vorm van de toggle en van het bootje-kenteken, binnen de bestaande stijl.

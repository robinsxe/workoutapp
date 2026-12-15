# Träningsapp för iPad: design

Datum: 2026-12-13
Status: väntar på godkännande

Märkning i dokumentet: **[Robin]** är något Robin har sagt eller valt. **[Förslag]** är ett val som gjorts åt honom och som han kan ändra.

## 1. Syfte

**[Robin]** Robin gillar crossfit men kan inte gå på schemalagda pass. Han vill kunna gå till gymmet runt klockan 10, ta en plats i salen, ställa upp sin iPad och bli guidad genom ett helt pass på 45–60 minuter. Appen ska göra det lätt att vara konsekvent, börja på nybörjarnivå och öka över tid.

Appen är personlig. En användare, en iPad.

## 2. Mål, icke-mål och antimål

### Mål

- **[Robin]** "Starta dagens pass" leder genom: utrustning att hämta → uppvärmning → styrka → en eller två WOD:ar.
- **[Robin]** Timer för varje del finns i appen.
- **[Robin]** Varje rörelse visas som en animation.
- **[Robin]** Varje rörelse har skalningsalternativ.
- **[Robin]** Passen tar 45–60 minuter.
- **[Robin]** Programmet börjar på nybörjarnivå och blir tyngre över tid.
- **[Förslag]** Vikter, tider och reps loggas, och loggen styr vad nästa pass föreslår.

### Icke-mål i första versionen

- **[Robin]** Ljud. Han har musik i lurarna från telefon eller klocka.
- **[Förslag]** Autogenererade pass. Första versionen har ett fast program.
- **[Förslag]** Konton, synk mellan enheter, server.
- **[Förslag]** Mobil-layout. Appen byggs för iPad i liggande läge.
- **[Förslag]** Videoklipp, koppling till klocka, App Store.

### Antimål

Appen har misslyckats, även om allt tekniskt fungerar, om något av detta gäller:

- **[Förslag]** Ett missat pass eller en missad vecka gör att programmet hamnar i otakt. "Dagens pass" är därför nästa pass i ordningen, aldrig ett datum.
- **[Förslag]** Robin måste pilla på skärmen mitt i en WOD. Under arbete ska det räcka med ett tryck på en stor yta.
- **[Förslag]** Appen kräver nät i gymmet.
- **[Förslag]** Skärmen släcks under passet.
- **[Förslag]** Loggen försvinner utan att det går att få tillbaka den.

## 3. Förutsättningar

- **[Robin]** iPad, uppställd en bit bort. Text och timer måste gå att läsa på ett par meters håll.
- **[Robin]** Full crossfitbox: skivstång och vikter, rigg med ringar och pull-up-stång, kettlebells, lådor, roddmaskin eller cykel, wallballs, hopprep.
- **[Robin]** Inget ljud. Alla övergångar (start, sista tio sekunderna, vila slut) måste därför synas tydligt, till exempel genom att hela skärmen byter färg.
- Repot är tomt och inte ett git-repo än. Ingen befintlig kod att ta hänsyn till utom testet i `spike/`.

## 4. Vägar som övervägdes

| | A. Statisk PWA i TypeScript | B. Blazor WebAssembly-PWA | C. Native iPad-app (SwiftUI) |
|---|---|---|---|
| Styrka | Lätt, snabb start, animationsriggen från testet återanvänds direkt | C#, Robins hemmaplan | Stabilast skärm-vaken och lagring |
| Kostnad | Kräver HTTPS-hosting | Flera MB runtime, animationsloopen går ändå via JavaScript | Xcode, nytt språk, omsignering var 7:e dag eller betalt utvecklarkonto |

**[Robin]** valde A.

Skälet: appen är i grunden ett passflöde, en timer och en SVG-animation, och det är saker webben gör bra. B gör animationen krångligare utan att ge något tillbaka. C löser problem som inte finns än.

## 5. Beslut om övningsvisningen

**[Robin]** valde animerade streckfigurer, och godkände nivån efter ett test med knäböj, ring row och burpee (`spike/stickfigure.html`, engångskod).

Vad testet visade:

- En rörelse beskrivs som 4–8 nyckelposer. En pos anger höft, hand, fotled, bålens lutning, huvudets vinkel och fotens vinkel. Knän och armbågar räknas ut, så händer och fötter sitter fast där de ska.
- Första försöket per rörelse blir inte rätt. Varje rörelse behöver en runda där någon tittar och justerar.
- Rörelser där kroppen roterar kring en punkt (ring row) behöver en mellanpos, annars böjer sig benen mitt i rörelsen.
- Riggen är ren sidovy med en figur. Redskap och vy framifrån är inte testade.

Följd för bygget: riggen ska skrivas om ordentligt i appen (testkoden slängs), och den måste utökas med redskap. Se avsnitt 7.3.

## 6. Vad appen gör

### 6.1 Skärmar

1. **Hem.** Visar nästa pass (vecka, passnummer, ungefärlig längd, rörelser) och knappen "Starta dagens pass". Länkar till historik och inställningar.
2. **Förberedelse.** Lista på utrustning att hämta och vikter att lasta, med en bock per rad. Här väljs också skalningsnivå per rörelse, med appens förslag förvalt.
3. **Passvy.** En del i taget: uppvärmning, styrka, WOD 1, eventuell WOD 2. Animation och teknikcue till vänster, timer och nuvarande uppgift till höger.
4. **Logga.** Efter styrkan och efter varje WOD: vad som faktiskt gjordes och hur det kändes.
5. **Sammanfattning.** Vad som gjordes, eventuella rekord, och vad nästa pass blir.
6. **Historik.** Tidigare pass och utveckling per rörelse.
7. **Inställningar.** Export och import av loggen, startnivåer, återställning.

Skiss av passvyn under en WOD:

```
┌──────────────────────────────────────────────────────────────┐
│ WOD 1 · AMRAP 10 min                          Pass 2, vecka 3 │
├───────────────────────────────┬──────────────────────────────┤
│                               │                              │
│        [ animation ]          │           07:42              │
│                               │         kvar av 10:00        │
│  Ring row                     │                              │
│  "Dra bröstet till ringarna"  │   Varv 3                     │
│                               │   ▸ 10 ring rows             │
│  Skalning: fötterna längre    │     12 knäböj                │
│  fram = tyngre                │     8 burpees                │
│                               │                              │
├───────────────────────────────┴──────────────────────────────┤
│              TRYCK VAR SOM HELST: NÄSTA RÖRELSE              │
└──────────────────────────────────────────────────────────────┘
```

### 6.2 Passets uppbyggnad

**[Förslag]** Ungefärlig tidsbudget för ett pass:

| Del | Tid |
|---|---|
| Förberedelse (hämta utrustning) | 3–5 min |
| Uppvärmning | 8–10 min |
| Styrka | 15–20 min |
| WOD 1 | 8–15 min |
| WOD 2 eller kompletterande del | 0–8 min |

Varje pass i programmet anger sin egen planerade längd, och den ska ligga mellan 45 och 60 minuter.

### 6.3 Timers

**[Robin]** nämnde timer generellt. **[Förslag]** Dessa typer behövs för crossfitpass:

- AMRAP: räknar ner, varv och reps räknas med tryck.
- EMOM: nytt intervall varje minut, visar vad som ska göras i den minuten.
- For Time: räknar upp, med en maxtid.
- Intervall (till exempel Tabata): arbete och vila i fasta block.
- Vila mellan set i styrkan: räknar ner, startas med ett tryck när setet är klart.
- Nedräkning på tio sekunder före varje start.

Krav på alla timers:

- Tiden räknas från klockslag, inte från antal tick, så att den stämmer även om webbläsaren pausat sidan.
- Övergångar visas med färgbyte över hela skärmen, eftersom ljud saknas.
- Paus och "hoppa över" finns men kräver ett medvetet tryck (inte samma yta som "nästa").

**[Förslag]** Vad den stora tryckytan gör i varje läge:

| Läge | Ett tryck betyder |
|---|---|
| AMRAP och For Time | Rörelsen är klar. Markören går till nästa rörelse i listan. Efter sista rörelsen ökar varvräknaren och markören börjar om. |
| EMOM och intervall | Inget. Klockan styr. |
| Styrka, under set | Setet är klart. Vilotimern startar. |
| Styrka, under vila | Vilan avbryts och nästa set börjar. |

Appen räknar alltså rörelser och varv, aldrig enskilda reps. När en AMRAP tar slut är loggskärmen förifylld med antal hela varv och vilka rörelser som hanns med i det sista. Reps i den rörelse som avbröts fyller Robin i själv. For Time avslutas när sista rörelsen i sista varvet trycks klar, och tiden blir resultatet.

### 6.4 Programmet

**[Förslag]** Första versionen har ett fast nybörjarprogram: åtta veckor, tre pass per vecka, 24 pass.

- Passen körs i ordning. Appen håller reda på nästa pass, inte på datum.
- Varje styrkelyft har en startmätning första gången det förekommer: back squat, strict press, marklyft och skivstångsrodd i vecka 1, push press i vecka 5 och front squat i vecka 6. Mätningen går till så här: set om fem reps med stigande vikt tills tekniken eller farten börjar tappa. Robin loggar den sista vikt som kändes bra, och programmet startar på ungefär 85 procent av den. För skalningskedjorna väljer Robin startnivå själv efter att ha sett varianterna. Startmätningen använder samma skärmar som vanlig styrka, inget eget flöde.
- Över en vecka balanseras tryck, drag, ben och kondition.
- Styrkan följer enkel linjär ökning per lyft, oavsett hur många pass som ligger emellan: klarade alla set → lite tyngre nästa gång samma lyft kommer. Missat set → samma vikt nästa gång. Missat på samma vikt två gånger i rad → ungefär tio procent lättare.
- Efter pass 24 börjar programmet om från vecka 1 med de vikter och nivåer loggen då visar (startmätningens stigande set går då upp till den vikten och ändrar den inte), tills en senare version kan generera nya pass.

Claude skriver programmet och Robin granskar det innan det läggs in. Programmets innehåll är en egen leverans, se avsnitt 9.

### 6.5 Skalning

**[Robin]** vill ha skalningsexempel. **[Förslag]** Varje rörelse tillhör en kedja av varianter från lättast till svårast, till exempel:

```
ring row → pull-up med gummiband → strikt pull-up
```

- Passet anger rörelsen på målnivå. Appen visar den nivå Robin står på i kedjan.
- På förberedelseskärmen går nivån att ändra för dagens pass.
- Efter varje del svarar Robin "för lätt", "lagom" eller "för tungt". Svaret gäller alla rörelser i delen.
- Två "för lätt" i rad, eller tre svar i rad utan "för tungt", ger förslag om nästa nivå för rörelsen.
- Ett "för tungt" nollställer räkningen och nivån behålls. Två "för tungt" i rad ger förslag om att gå ner en nivå.
- Appen föreslår. Robin bestämmer.

### 6.6 Loggning

**[Förslag]** Det som sparas per pass:

- Datum, vilket pass, hur lång tid det tog.
- Styrka: vikt och reps per set.
- WOD: resultat (tid, eller varv och reps), och vilken skalningsnivå som användes per rörelse.
- Känsla per del: för lätt, lagom, för tungt.

Ett påbörjat pass sparas löpande. Om sidan laddas om eller iPaden somnar ska passet gå att fortsätta där det var.

**[Förslag]** När ett pass räknas som gjort:

- Ett pass som körs till sammanfattningen är gjort, och nästa pass i ordningen blir "dagens pass".
- Avbryts passet i förtid frågar appen: "Räkna passet som gjort?" Ja flyttar fram till nästa pass. Nej gör att samma pass kommer igen.
- Allt som hann loggas sparas och räknas in i förslagen om vikt och nivå, oavsett svaret.
- Från hemskärmen går det att välja ett annat pass än det föreslagna, för att göra om eller hoppa över. Det ändrar inte ordningen i övrigt.

**[Förslag]** Rörelser och pass har fasta id:n som aldrig byts eller återanvänds, så att gamla loggar fortsätter gälla när innehållet växer. En rörelse som tas bort ur programmet ligger kvar i biblioteket. Loggen och exportfilen har ett versionsnummer från början.

## 7. Hur det byggs

### 7.1 Teknik

**[Robin]** Statisk PWA i TypeScript.

**[Förslag]** Resten:

- Vite som byggverktyg, Preact för vyerna, Vitest för tester, `vite-plugin-pwa` för service worker och manifest.
- All data ligger i IndexedDB på iPaden. Ingen server.
- Appen läggs på hemskärmen och kör i helskärm.
- Skärmen hålls vaken med Wake Lock API under passet. **[Robin]** iPaden har iPadOS 18.4 eller nyare, där det fungerar i hemskärmsläge. Ingen reservlösning byggs. Om appen inte får låset visar den det tydligt i stället för att låta skärmen slockna utan förvarning.
- Gränssnittet är på svenska. Rörelser behåller sina vedertagna crossfitnamn (ring row, burpee, thruster).

Paketen ovan är de enda som godkänns genom det här dokumentet. Fler paket kräver ny fråga till Robin.

### 7.2 Uppdelning

Fyra delar med tydliga gränser:

1. **Innehåll.** Rörelser (med kedjor, cues och nyckelposer), pass och program som datafiler. Inget i gränssnittet är hårdkodat mot ett visst pass. Innehållet valideras vid bygge: varje pass refererar bara till rörelser som finns, och varje rörelse har animation och kedja.
2. **Passmotor.** En tillståndsmaskin som tar ett pass och stegar igenom det: del, block, set, vila. Ren logik utan gränssnitt, med klockan som inparameter så att den går att testa.
3. **Animationsrigg.** Tar nyckelposer och en tidpunkt, ger en figur. Ren funktion plus en tunn SVG-ritare.
4. **Lagring och förslag.** Loggen i IndexedDB, export och import som JSON-fil, och reglerna som räknar fram nästa vikt och nästa skalningsnivå ur loggen.

Vyerna ligger ovanpå och innehåller ingen egen logik utöver visning.

### 7.3 Animationsriggen

Utgår från testet men skrivs om. Behöver utöver testet:

- Redskap som följer figuren eller står i scenen: skivstång (syns som viktskiva vid händerna i sidovy), kettlebell, hantel, låda, pull-up-stång, ringar, wallball med mål, hopprep.
- Olika pos för höger och vänster sida när rörelsen kräver det (utfall, step-up).
- Mellanposer med styrd in- och utbromsning för rörelser som roterar kring en punkt.

Maskiner (rodd, cykel) får en enkel stillbild eller mycket enkel animation. Att de ser exakta ut är inte värt arbetet.

Vy framifrån byggs inte i första versionen. Det som bara syns framifrån (till exempel knän utåt i knäböj) förmedlas med teknikcue i text.

### 7.4 Skydd mot förlorad logg

- Export till JSON-fil från inställningar, och import av samma fil.
- Efter varje avslutat pass visas en påminnelse om export om det gått mer än sju dagar sedan senaste.
- Appen ber webbläsaren om beständig lagring vid första start.

En app som ligger på hemskärmen omfattas inte av Safaris sjudagarsrensning. Exporten bedöms därför räcka som skydd i första versionen.

### 7.5 Tester

- Passmotorn och förslagsreglerna testas med enhetstester, med klockan styrd från testet.
- Innehållet valideras automatiskt vid bygge.
- Animationerna granskas med ögat, rörelse för rörelse. Det går inte att testa automatiskt om en knäböj ser ut som en knäböj.
- Hela flödet provas på den riktiga iPaden innan första versionen räknas som klar, inklusive skärm-vaken och offline.

## 8. Hosting och git

- **[Robin]** Appen läggs på GitHub Pages. Gratis Pages kräver ett publikt repo, så koden blir publik. Träningsloggen ligger bara på iPaden och finns aldrig i repot.
- Att skapa repot på GitHub, pusha och slå på Pages görs först när Robin säger till. Planen får ett tydligt stopp där.

- Repot är inte initierat lokalt. Robin avgör när, och inget committas utan att han ber om det.

## 9. Ordning

Projektet har tre delar som går att bygga var för sig:

1. **Appens skal:** passflöde, timers, loggning, lagring, PWA. Testas med två eller tre handskrivna exempelpass och de tre rörelserna från testet.
2. **Rörelsebiblioteket:** ungefär 30 rörelser med kedjor, cues och animationer, inklusive redskap i riggen.
3. **Programmet:** de 24 passen, granskade av Robin.

**[Förslag]** Ordningen är 1, 2, 3. Efter del 1 går det att stå i gymmet och känna på flödet, vilket är det som mest sannolikt ändrar resten.

Varje del får en egen plan. Den första planen täcker bara del 1. Del 2 och 3 planeras när del 1 är provad i gymmet.

Robin avgör om en animation duger, genom att titta på den. Måttet är detsamma som i testet: det ska gå att känna igen rörelsen och se dess ändlägen.

## 10. Lämnas åt den som bygger

- Filstruktur, komponentindelning och namn.
- Exakt dataformat för rörelser, pass och logg, så länge kraven i 7.2 hålls.
- Färger, typsnitt och layoutdetaljer, så länge det går att läsa på ett par meters håll och tryckytorna är stora.
- Exakta steg i viktökning och tröskelvärden i förslagsreglerna, så länge de följer 6.4 och 6.5 och går att ändra på ett ställe.
- Vilka 30 rörelser som ingår, så länge de täcker programmet och utrustningen i avsnitt 3.

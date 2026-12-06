# 🥖 Red Maden

En platform der får butikker til at sælge dagens overskudsmad billigt i stedet for at smide den ud.
Verdensmål **12.3** (halvér madspild) og **13** (klimaindsats).

| Mappe      | Teknologi         | Hvem bruger det                                            |
|------------|-------------------|------------------------------------------------------------|
| `backend/` | NestJS + SQLite   | Fælles API + WebSockets for begge frontends                |
| `web/`     | Next.js           | **Butikker**: opretter tilbud og udleverer reservationer   |
| `mobile/`  | React Native/Expo | **Kunder**: ser tilbud live, reserverer og ser deres impact |

## Kom i gang (Windows / PowerShell)

Du skal bruge Node.js 20 eller nyere og appen **Expo Go** på din telefon. Åbn tre terminaler:

**1. Backend** (http://localhost:3000)
```powershell
cd backend
npm install
npm run seed        # opretter testdata
npm run start:dev
```

**2. Web** (http://localhost:3001)
```powershell
cd web
npm install
npm run dev
```

**3. App**
```powershell
cd mobile
npm install
npx expo start
```
Scan QR-koden med Expo Go. Telefonen skal være på **samme wifi** som computeren.
Hvis Windows Firewall spørger, så tillad Node.js på private netværk.
Appen finder selv computerens IP. Hvis den ikke kan forbinde, så opret `mobile/.env` med
`EXPO_PUBLIC_API_URL=http://DIN-IP:3000` (find IP'en med `ipconfig`).

### Testlogins (adgangskode: `password123`)
- `bager@test.dk`: butiksejer (web)
- `kunde@test.dk`: kunde (app)

## Demo-flow til eksamen (viser integrationen)
1. Åbn webben som bager og appen som kunde side om side.
2. **Web → app:** opret et tilbud på webben. Det dukker op i appen med det samme.
3. **App → web:** reservér i appen. Reservationen popper op på webben, og antallet falder.
4. Indtast kundens 4-cifrede kode på webben og tryk "Udlevér".
5. Gå til "Mine reservationer" i appen og vis impact (kg mad og CO₂ sparet).

## API
| Metode | Endpoint                      | Rolle       |
|--------|-------------------------------|-------------|
| POST   | `/auth/register`, `/auth/login` | alle      |
| GET    | `/auth/me`                    | logget ind  |
| DELETE | `/users/me` (GDPR)            | logget ind  |
| GET    | `/stores`                     | alle        |
| GET    | `/stores/mine`                | butik       |
| POST   | `/stores`                     | butik       |
| GET    | `/offers`                     | alle        |
| GET    | `/stores/:id/offers`          | alle        |
| POST   | `/offers`                     | butik       |
| PATCH / DELETE | `/offers/:id`         | butik       |
| POST   | `/offers/:id/reservations`    | kunde       |
| GET    | `/reservations/me`            | logget ind  |
| PATCH  | `/reservations/:id/cancel`    | kunde       |
| GET    | `/stores/:id/reservations`    | butik       |
| POST   | `/reservations/:id/pickup`    | butik       |
| GET    | `/stats/me`                   | logget ind  |

**WebSocket-events:** `offer.created`, `offer.updated` (til alle) og `reservation.created`,
`reservation.updated` (til butikkens rum efter `joinStore`).

## Etik og bæredygtighed i koden
- **Race conditions:** reservationer bruger en transaktion og en betinget UPDATE, så den sidste vare ikke kan sælges to gange (`backend/src/reservations.ts`).
- **Dataminimering:** vi gemmer kun e-mail og navn, ingen position eller tracking.
- **Ret til sletning (GDPR):** `DELETE /users/me` sletter brugeren og alle reservationer.
- **Bekræft før det ikke kan fortrydes:** annullering kræver bekræftelse – men kun der, så dialoger ikke bliver noget man klikker forbi.
- **Ingen dark patterns:** "x tilbage" er altid det rigtige tal, og der er ingen falske nedtællinger.
- **Let design:** systemskrifttyper i stedet for webfonts (0 KB fonte), ingen tunge billeder og realtid via WebSockets i stedet for konstant polling.
- **Impact:** CO₂-faktoren i `reservations.ts` er et bud, så find en kilde til rapporten.

## Design
Designsystemet er lavet med skill'et [ui-ux-pro-max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill)
(stil: **Bento Box Grid**) og tilpasset Red Madens brand.

- **Layout:** moduler (fliser) i forskellige størrelser, 24 px hjørner og bløde skygger.
- **Skrift:** Plus Jakarta Sans på webben. Den hostes selv via `@fontsource`, så der er ingen kald til Google. Appen bruger systemskriften.
- **Ikoner:** Lucide (SVG) i stedet for emojis.
- **Signatur:** den mørke "disk" på webben og den mørke billet i appen med gul kode. Koden ser ens ud begge steder.

| Navn      | Hex       | Bruges til                       |
|-----------|-----------|----------------------------------|
| Baggrund  | `#F4F4F1` | Sidebaggrund                     |
| Flise     | `#FFFFFF` | Moduler                          |
| Ink       | `#16171D` | Tekst + mørk flise og tab-bar    |
| Primær    | `#2B44C4` | Knapper og handlinger            |
| Pris      | `#FFD43B` | Prismærker, kode, aktiv fane     |
| Fejl      | `#B42318` | Fejl                             |

## Apple-designprincipper
Inspireret af Apples WWDC-talks (*Designing Fluid Interfaces* og *Principles of Great Design*),
via skill'et [apple-design](https://github.com/emilkowalski/skills/tree/main/skills/apple-design).

| Princip | Hvor i koden |
|---------|--------------|
| **Response:** feedback i det øjeblik man trykker | Knapper skaleres til 0,97 ved tryk (`web/app/globals.css`, `mobile/src/theme.ts`) |
| **Materialer:** gennemsigtigt "chrome" med indhold under | Topbaren på webben og fanebjælken i appen (`expo-blur`) slører indholdet bagved |
| **Springs i stedet for faste animationer** | `appleSpring(response, dampingRatio)` i `mobile/src/motion.tsx` omregner Apples to tal til React Natives fysik |
| **Multimodal feedback:** haptik kun ved vigtige øjeblikke | Vibration ved reservation, fejl og annullering (`expo-haptics`) |
| **Agency:** bekræft kun det, der ikke kan fortrydes | Dialog før en reservation annulleres |
| **Typografi:** tracking og leading følger størrelsen | Stram på store overskrifter, let positiv på lille tekst |

**Respekt for brugerens indstillinger:**
- *Reducer bevægelse* giver en blød fade i stedet for bevægelse.
- *Reducer gennemsigtighed* giver massive flader uden blur.
- *Øget kontrast* (web) giver tydelige kanter og mørkere tekst.

## Tilgængelighed (WCAG 2.1 AA)
**Kontrast** (krav: 4,5:1 til tekst og 3:1 til UI-kanter)

| Element                  | Forgrund / baggrund | Kontrast | OK |
|--------------------------|---------------------|---------:|----|
| Brødtekst                | Ink / Baggrund      | 16,2:1   | ✅ |
| Sekundær tekst           | `#5F6170` / Flise   | 6,1:1    | ✅ |
| Knaptekst                | Hvid / Primær       | 7,7:1    | ✅ |
| Pris og kode             | Ink / Pris          | 12,5:1   | ✅ |
| Kode på mørk flise       | Pris / Ink          | 12,5:1   | ✅ |
| Fejltekst                | Fejl / Flise        | 6,6:1    | ✅ |
| Inputkant                | `#8A8C99` / Flise   | 3,3:1    | ✅ |

**Gennemført i koden**
- **Web:**
  - Tydelig fokusring (`:focus-visible`) og et "Gå til udlevering"-link til tastaturbrugere.
  - Alle felter har synlige labels, og fejl står i tekst og ikke kun i farve.
  - Nye reservationer og fejl læses op af skærmlæsere (`aria-live`).
  - Landmarks og overskrifter (`header`, `main`, `section` med `aria-labelledby`), og `lang="da"`.
  - Animationer slås fra ved `prefers-reduced-motion`.
- **App:**
  - Alle trykflader er mindst 44×44, knapper og faner har `accessibilityRole`, og knapper giver feedback ved tryk.
  - Den aktive fane vises med både gul baggrund og fed tekst, og har `accessibilityState`.
  - Afhentningskoden læses ciffer for ciffer, og nye tilbud annonceres for skærmlæsere.
- **Begge:** fejlbeskeder forklarer, hvad der gik galt, og hvad man skal gøre.

**Mangler / bør testes manuelt:** test med VoiceOver (iPhone) og TalkBack (Android),
zoom til 200 % på webben, og dark mode på webben (fjernet i redesignet).

## Idéer til næste skridt
- Billeder af tilbud (komprimeret)
- Favoritbutikker + push-notifikationer (Expo Notifications)
- Kort over butikker i appen
- Skift SQLite ud med Postgres i Docker

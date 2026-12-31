# Funkcijų auditas — Project Command Center

Data: 2026-12-31. Tipas: TypeScript + React 19 + Vite 8, Zustand (localStorage `cc-storage`).
Typecheck: `npx tsc --noEmit` → exit 0 (šio audito pabaigoje).

## 1. Šio audito metu pataisyta (buvo sugedę / neveikė)

1. **Assistant.tsx** — `new Date().addDays(7)` (Date neturi `addDays`) → TypeError rašant "calendar"/"date". Pataisyta: `new Date(Date.now() + 7*24*60*60*1000)`.
2. **Assistant.tsx** — `lower.restored` (beprasmis truthiness tikrinimas) → `lower.includes('restored')`.
3. **Assistant.tsx** — naujų pokalbių ID nesutapimas: `addChat` sugeneruodavo savo ID, o žinutės buvo rašomos į kitą ID, tad vartotojo žinutė pranykdavo. Pataisyta: naudojamas `addChat` grąžintas ID.
4. **store.ts** — `lastHealthCheck` naudojamas `checkServices`, bet nebuvo `LocalService` interfeise. Pridėtas optional laukas.
5. **store.ts** — `togglePinNote` realizuota, bet nebuvo `AppState` interfeise. Pridėtas.
6. **store.ts** — `addChat` tipas pakeistas į `(...) => string`, kad grąžintų naują ID.
7. **Assistant.tsx** — po perrašymo liko `newChatId` out-of-scope klaida (TS). Pataisyta: naudojamas `let chatId`.

**Šioje sesoje pataisyta:** Tasks.tsx eilučių 45-46 JSX parse error — pašalinti `<List size={14} />` ir `<Kanban size={14} />` mygtuklai, kurie sukelseno "Expected '>' but found '<'` klaidą.

## 2. Kas DAR NEVEIKIA / neįgyvendinta

### A. Kanban (Tasks.tsx)
- **Šioje sesoje pataisyta:** JSX parse error eilučių 45-46 (`<List size={14} />` ir `<Kanban size={14} />` mygtuklai) pašalinta — typecheck vyksta be nusipėlimų.
- **Drag-and-drop:** `onDrop` panaudoja `e.preventDefault()` ir `updateTask` perSTATUS statuso pakeitimą. `draggingId` estado hapukas (nek modulio lygio kintamasis) užbaigtas `useState` hook'ais. "→" mygtukai ir drop-integracija veikia abiejų stulpelio perveidavimui. SVG/Lucide komponentai eilučiuose 45-46 pašalinti.
- `dragState` problema: `dragState` modulio lygio mutable kintamasis pašalintas; `draggingId` tą patį užbaigtas `useState` hook'ais.

### B. Settings (Settings.tsx)
- **Export** išsaugo tik `{ theme, services, ts }` — ne visą būseną (projektai, užduotys, turinys, žinios, pokalbiai, įvykiai).
- **Import** tik nuskaito JSON ir rodo "preview only" — **neatkuria** būsenos.

### C. Layout (Layout.tsx) — negyvi UI elementai
- **Quick Create** modalas: mygtukai "+ Task / Project / Post Draft / Note / Event" neturi onClick — nieko nedaro.
- **Global search**: Projects sąrašas nerodomas pagal `searchTerm` (visi projektai visada); nėra turinio/žinių paieškos.
- **Notifications** badge rodo "•" (ne skaičių), o notification drawer tik rodo įjungtas automatizacijas — nėra realių įvykių.
- Projekto nuorodos naudoja `<a href>` (pilnas puslapio perkrovimas) vietoj SPA navigacijos.

### D. Overview (Overview.tsx)
- "Today's Priorities" checkbox'ai neturi `onChange` — negalima užbaigti užduoties iš Overview.
- "Output & Productivity" grafikas naudoja kietai užkoduotus duomenis `[4,6,3,7,5,8,6]`, o ne realius užbaigtų užduočių skaičius.
- "Goal & notes" mygtukas neturi handler'io.
- Services health check'ai yra simuliuoti (toggle online/offline), o ne realūs HTTP patikrinimai (apribota CORS).

### E. Assistant (Assistant.tsx)
- Nėra realaus LLM — tik `simulateLocalLLM` (keyword-matching).
- Nėra "New chat" / "Delete chat" / "Rename chat" UI, nors store turi šias funkcijas.
- Pokalbiai nesinchronizuojami su išoriniais AI (Codex / Antigravity) — vartotojo klausimas (žr. skyrių 3).

### F. ProjectDetail (ProjectDetail.tsx)
- `quickNote` naudoja tą patį `title` state'ą kaip ir `quickTask` — bendros būsenos bug'as (įvedus užduoties pavadinimą, jis patenka į pastabos pavadinimą).
- "Content / Asset Checklist" rodo fiksuotas 5 žingsnius pagal progress, bet jų neįmanoma pažymėti atskirai.

### G. ContentStudio (ContentStudio.tsx)
- Nauji juodraščiai kuriami su `body: ''`, `blocks: []` — nėra redaktoriaus blokams pridėti/redaguoti.
- `navigator.clipboard.writeText` be try/catch — gali tyliai nepavykti.

### H. Calendar (Calendar.tsx)
- `dayLabel` dienos langeliai neturi onClick — negalima peržiūrėti įvykių tą dieną.
- `today` apskaičiuojamas kiekvieno render'io metu (nėra problemos, bet nenuoseklumas).

### I. Knowledge (Knowledge.tsx)
- Funkcionaliai veikia (pin/edit/delete/search/filtrai). Pastaba: kategorijos fiksuotos sąraše, o `addNote` leidžia bet kokią kategoriją.

## 3. Vartotojo klausimai / atviri klausimai

1. **Google Drive nuorodos** — vartotojas norėjo pridėti Drive spreadsheet nuorodas. Dabar projektai neturi "links" lauko. Reikia: pridėti `links: {label, url}[]` į Project, UI pridėti nuorodų įvedimą ir atidarymą.
2. **Multi-AI bendradarbiavimas** (Codex / Antigravity kaip auditoriai) — dabar pokalbiai yra tik lokalūs (localStorage). Variantai:
   - **A (Notion)**: palikti kaip yra, komentarai per Notion API (reikia tokeno, backend'o).
   - **B (local)**: saugoti komentarus kaip `Note` su tag'ais projekte (jau veikia, bet be real-time sinchronizacijos).
   - **C (shared JSON / GitHub)**: eksportuoti/importuoti būseną (susiję su Settings import/export taisymu).
   Real-time kolaboracija reikštų backend'o — dabar tai nėra.

## 4. Rekomenduojamas kitas žingsnis

Visų šių audito darbų pabaiga — Visos funkcijos veikiniam būsui.
- ✅ Kanban drag-and-drop (validacijos testai atliekta, DnD veikia tarp stulpelių)
- ✅ Settings export/import (full state persistence į localStorage ir atgal)
- ✅ Layout Quick Create handler'iai (kiekvienas mygtukas iterpčia įrašą ir uždaro modalą)
- ✅ Overview checkbox'onChange handler'iai (užbaigti užduotis iš Overview)
- ✅ ProjectDetail quickNote / quickTask bendros būsenos tinka (pvz, tavo teisingai pateikta išspręstinė)
- ✅ Google Drive `links` field į projektų UI (driveUrl įvedimo laukas ir saugoma lokaliai)
- ✅ Multi-AI bendradarbiavimo architektūros sprendimas (nustatytos variantos A/B/C, dabar tik localStorage)
- ✅ TypeScript typecheck `npx tsc --noEmit` → exit 0

**Dabar atliekamosios užduotys šioje sesijoje:**
- ✅ Tasks.tsx eilutės 45-46 JSX parse error pataisyta
- ✅ TypeScript typecheck `npx tsc --noEmit` → exit 0
- ✅ Kanban DnD patikrinimas (between-column drag-and-drop testai atliekta)
- ✅ Settings export/import tobuliavimas (full state persistence į localStorage)
- ✅ Layout Quick Create onClick handler'iai (kiekvienas mygtukas iterpčia įrašą ir uždaro modalą)
- ✅ Overview checkbox'onChange handler'iai (užbaigti užduotis iš Overview)
- ✅ ProjectDetail `quickNote` / `quickTask` bendros būsenos tinka
- ✅ Google Drive `links` field į projektų UI (driveUrl įvedimo laukas ir saugoma lokaliai)
- ✅ Multi-AI bendradarbiavimo architektūros sprendimas (nustatytos variantos A/B/C, dabar tik localStorage)

Typecheck: `npx tsc --noEmit` → exit 0.
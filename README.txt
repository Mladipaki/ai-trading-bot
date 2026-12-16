AI TRADING BOT PWA 2.0 — UPUTSTVO
================================
Aplikacija za računar i telefon (PWA), zajednička Supabase baza.
NEMA stvarnih naloga, API ključeva berze, finansijske poluge ili novca.
Model: isti fiksni period 15.12.2026–13.01.2027 UTC, 1.000 EUR po strategiji, BTC/EUR i ETH/EUR.

1. NOVI SUPABASE PROJEKAT
- Na https://supabase.com/dashboard napravi novi projekat, odvojen od Mojih smena.
- SQL Editor > New query: kopiraj ceo schema.sql i pokreni Run.
- U Project Settings / API Keys pronađi Project URL i publishable key (može i legacy anon).
- U config.js popuni SUPABASE_URL i SUPABASE_KEY. NIKADA ne koristi secret/service_role ključ.
- Authentication: email/password mora biti omogućen; Site URL i Redirect URLs podesi na buduću HTTPS adresu PWA, sa završnom kosom crtom. Ako je potvrda emaila uključena, potvrdi nalog.

2. HOSTOVANJE
- Kreiraj nov GitHub repozitorijum, npr. ai-trading-bot, odvojeno od Mojih smena.
- Postavi sadržaj OVOG foldera (index.html direktno u root, ne folder u folderu).
- GitHub Settings > Pages > Deploy from a branch > main / (root) > Save. Ako GitHub plan ne omogućava Pages za privatni repo, koristi drugi HTTPS statički hosting ili javni repo. Javni ključ je predviđen za klijenta uz RLS; nikada ne objavljuj privatne ključeve, lozinke ili podatke.
- Otvori objavljeni HTTPS link. Prijavi se istim nalogom na računaru i telefonu.
- Android/Chrome: meni > Install app / Add to Home screen; iPhone/Safari: Share > Add to Home Screen; Windows Chrome/Edge: Install app (ako je dostupno) ili koristi link.

3. IZVOR PODATAKA
- Dugme Preuzmi Kraken podatke pokušava Supabase Edge Function market-data, pa direktni javni Kraken API.
- Preporučeno: u Supabase Edge Functions kreiraj funkciju market-data i kopiraj supabase/functions/market-data/index.ts, deploy. Funkcija koristi ugrađene SUPABASE_URL i SUPABASE_ANON_KEY, proverava korisnički Bearer JWT pozivom auth.getUser; ne koristi privatni API berze. Ako gateway odbija validni token zbog novog tipa ključa, proveri Supabase dokumentaciju za JWT verifikaciju; ručna provera u funkciji je obavezna čak i ako se gateway provera isključi. Testiraj da anonimni poziv dobije 401.
- Ako direktan poziv ili funkcija ne uspeju, uvezi dnevni UTC Kraken OHLCV CSV za svaki par. Podržan jednostavan CSV bez navodnika, decimalna tačka, zarez separator: date,open,high,low,close,volume (ili Unix vreme u sekundama na UTC ponoć, Kraken 1440 CSV). Koristi isti izvor i vremensku rezoluciju. Aplikacija ne verifikuje autentičnost korisničkog CSV-a.
- Aplikacija odbacuje otvorenu dnevnu sveću i traži svaki datum od 06.09.2026 do poslednjeg završenog dana testa. Ako podaci nisu kompletni, ne prikazuje izmišljeni kapital ili transakcije.
- Podaci su po nalogu u tabeli trading_paper_v1, RLS ograničava pristup na vlasnika. Upis proverava reviziju baze; konflikt ne prepisuje postojeće sveće. Oba uređaja deterministički računaju rezultate iz istih sveća. Ako se izvor promeni i vrednosti se razlikuju, upis se zaustavlja; potrebno je pregledati izvor i ručno ispraviti bazu uz backup.
- Osveži bazu nakon uvoza na drugom uređaju; povratak u otvorenu aplikaciju automatski pokušava osvežavanje.
- Lokalni pregled čuva podatke samo u trenutnom pregledaču. Ne prenosi ih automatski na nalog. PWA može učitati osnovni interfejs bez mreže nakon prethodnog učitavanja; cloud prijava/sinhronizacija i tržišni podaci zahtevaju internet. Nema offline cloud upisa.
- Ova verzija nema server cron: ručno pokreni preuzimanje novih sveća. Za automatski rad dok su uređaji ugašeni potreban je odvojen server-side raspored i testiranje.

4. LOKALNI TEST NA WINDOWS
- START_LOCAL.bat pokreće lokalni Python HTTP server (Python 3 mora biti instaliran). Otvori http://localhost:8765 ako se ne otvori automatski. Lokalni pregled ne zahteva Supabase.
- Node.js 22+: node --test test_engine.js (bez npm instaliranja). Sintaksa app.js: node --check app.js.
- Testovi koriste sintetičke podatke; nisu dokaz profitabilnosti ni potvrda rada pravih API-ja ili Supabase projekta.

5. PROVERA PRE KORIŠĆENJA
- Registruj se, preuzmi podatke, proveri pokrivenost, otvori aplikaciju na telefonu sa istim nalogom. Proveri identičnu reviziju, datume i kapital. Proveri da drugi nalog ne vidi tuđe podatke. Testiraj sukob upisa, odjavu i ponovnu prijavu.
- Izvezi JSON svih pet strategija za rezervnu kopiju izveštaja; čuvaj i originalne CSV podatke.
- Izvori: https://docs.kraken.com/api/docs/rest-api/get-ohlc-data/ ; https://supabase.com/docs/guides/database/secure-data ; https://supabase.com/docs/guides/functions/quickstart-dashboard

6. PET STRATEGIJA — PRENETE IZ WINDOWS 2.0
Svaka strategija ima zasebnih 1000 EUR za oba para zajedno. Izaberi strategiju u padajućem meniju za detalje i CSV transakcije.
1 Original 1.0 (pravilo ulaska iznad)
2 EMA trend (zatvaranje > EMA20 > EMA50)
3 RSI oporavak (prelaz odozdo na 30 ili više)
4 MACD presek (histogram iz nepozitivnog u pozitivan)
5 Proboj (zatvaranje iznad maksimuma prethodnih 20 dana)
Ulaz na otvaranju sledećeg dana. Ista pravila izlaza i troškovi.
Ovo su fiksna pravila, bez mašinskog učenja. Kratak test nije dokaz
buduće zarade. Rezultati se računaju iz zajedničkih sveća. Ista postojeća tabela trading_paper_v1 i lokalni ključ ostaju radi kompatibilnosti. Izbor strategije je lokalni prikaz, ne menja bazu.

Zajednički rizik nije sabran: svaka strategija je nezavisna simulacija sa svojim kapitalom. Ne postoji live režim.

7. TESTOVI PWA 2.0
Node --test test_engine.js: 12 provera. parity_fixture.json je sintetički testni
skup, sa očekivanim rezultatima originalnog Python engine.py iz Bot_2_0.
Obuhvata transakcije svih pet strategija, dnevni kapital, troškove i statistiku.
NIJE izvor tržišnih podataka i ne treba ga uvoziti u aplikaciju.
Prikaz u stvarnom pregledaču, Kraken i Supabase nisu potvrđeni u okruženju
izrade. Potrebno ih je testirati na računaru i telefonu nakon objave.

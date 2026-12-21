# Denník rozhodnutí – integrácia riadenia vykurovania a chladenia

Architektúra: [architecture.md](architecture.md) (pôvodný Claude Docs dokument z 1. 10. je zastaraný)
Názov: **Climate Circuits**, doména `climate_circuits`, repozitár `ha-climate-circuits`.

## 2026-12-21 – 0.1.33: karta rýchlosady v integrácii
- Používateľ chcel kartu podľa fotky rýchlosady (pre inštaláciu u zákazníka). Samostatná karta polohu zmiešavača nepozná (dve relé bez spätnej väzby), integrácia ju počíta z času chodu relé. Rozhodnutie používateľa: karta bude súčasťou Climate Circuits, nie samostatný repozitár.
- `custom:climate-circuits-station-card`, náhľad [station-card.png](station-card.png). Vzhľad schválený po krokoch: zmiešavač len v % (bez kontroliek smeru), čerpadlo len ako menšia vrtuľka, bez potrubia.
- Nové nepovinné pole okruhu **Teplota spiatočky** (`return_sensor`), iba na zobrazenie.
- Code review (high) našlo 3 chyby, opravené: odstránené čerpadlo/zmiešavač ostávali v `layout` (entita v registri) a karta ich kreslila ako nedostupné – `layout` ich teraz uvádza, len keď ich okruh má (platí aj pre kartu schémy); okruh s medzerou na konci názvu sa nedal vybrať; neplatné `language` nechalo kartu prázdnu, teraz vypíše chybu.
- Overené: 259 testov, ruff OK, karta v node s náhradným DOM a vykreslením. V HA zatiaľ nevidená.
- Používateľ schválil vydanie 0.1.33. Čaká: kontrola karty na HA.

## 2026-11-17 – code review 0.1.32 (cirkulácia TUV), opravy pred vydaním
- Používateľ: „sprav code review, commit a release“. Tri kolá review (high), opravené:
  - teplota zásobníka pod 5 °C (porucha senzora, 0 / −127 °C) sa ignoruje – inak by cirkulácia stála natrvalo;
  - pauza uložená s hodinami, ktoré išli dopredu (Pi bez RTC), trvá najviac jednu celú pauzu;
  - chod sa počíta odznova pri zapnutí/vypnutí *Ovládať zariadenia* a po skončení pauzy aj keď čerpadlo nezastalo (dry run, zaseknuté relé) – predtým pauza za pauzou;
  - atribút `pause_left_min` (menil sa každú minútu → riadok v recorderi) nahradený `paused_until`; text „znova o 14:35“ (iný deň: „18.11. 10:00“) namiesto odpočtu minút;
  - „podľa zásobníka“ a znížené `stops_at` len keď rozhoduje teplota; vo vypnutom stave, mimo rozvrhu a bez senzora sa ukazuje nastavený prah;
  - formulár TUV: rozvrh bez senzora a čerpadla cirkulácie a rozvrh = samotné čerpadlo sú chyby;
  - karta: pri „podľa zásobníka“ otvorí klik odstup pod zásobníkom (`number.hot_water_circulation_below_the_tank`);
  - zastarané number entity: odstráni sa každý number záznamu, ktorý sa už neponúka.
  - tretie kolo: text pauzy, keď sa cirkulácia počas pauzy zohriala („Pauza – cirkulácia 38 °C, vypne pri 35 °C, znova o …“); chod sa nepočíta, kým je limit vypnutý (0), takže po jeho zapnutí sa nezačne pauza hneď; preklad atribútu `paused_until`; dátum bez `%-d` (prenosné).
- Prijaté kompromisy z review: rozvrh môže byť ľubovoľný vypínač (aj iné relé) – voľba používateľa, kontroluje sa len samotné čerpadlo cirkulácie; začiatok chodu sa neukladá (reload počas chodu = najviac jeden chod navyše, ako 11. 11.); existujúce inštalácie dostanú po update limit 10 / 30 min (rozhodnutie 11. 11.); Aktivita pri zmene dĺžky pauzy počas pauzy ostane so starým časom, atribút sa posunie; spoločné čistenie number aj switch entít (napr. `source_compensation` po odobratí zmiešavača) nechané na neskôr.
- 4. kolo review bez chýb s dopadom, prijaté/odložené: odstránenie number entity, ktorá sa dočasne neponúka (napr. pri výmene senzora zásobníka), zahodí jej premenovanie/oblasť (tak sa správalo aj predtým); `stops_at` podľa zásobníka sa mení po 0,1 °C (riadky v recorderi); dátum pauzy cez polnoc vo formáte „18.11. 22:00“ aj v angličtine; text pauzy berie aktuálny najdlhší chod; refaktor počítania chodu do `core/`, odvodenie `FROM_TEMPERATURE` z `HELD_STATE`, zdvojené čistenie starých number entít v `__init__.py` – na neskôr.

## 2026-11-16 – karta schémy: klik na teplotu za zmiešavačom (0.1.32)
- Používateľ: klik na skutočnú teplotu za zmiešavačom otváral cieľovú teplotu. Teplota aj riadok „cieľ“ boli v jednej klikateľnej skupine s `c.target`.
- Oprava: krúžok a veľké číslo (nameraný prívod) otvárajú senzor prívodu okruhu (`supply_sensor`; bez neho zmiešavač, potom cieľ). Riadok „cieľ …“ ďalej otvára `sensor.<okruh>_target_water_temperature`.

## 2026-11-11 – cirkulácia TUV: pauza, limit podľa zásobníka, rozvrh (0.1.32)
- Zistenie: cirkulácia bežala 98,5 % času. Prah bol 36 °C a TUV je od zníženia na 40 °C len 35–41 °C, spiatočka cirkulácie 31–36 °C, takže prah sa nedal dosiahnuť. Cirkulácia ochladzovala zásobník a tepelko ohrievalo TUV ~5× za deň, počas čoho nekúrilo. Rozbor: [source-shortfall-2026-11-11.md](source-shortfall-2026-11-11.md).
- Rozhodnutie (používateľ: „sprav 1, 2 a 3, … pauza aj čas konfigurovateľný“):
  - **najdlhší chod a pauza** ako hodnoty na zariadení Hot water, predvolené 10 a 30 min. Najdlhší chod 0 znamená bez limitu;
  - **limit podľa zásobníka:** so senzorom zásobníka vypína najviac pri teplote zásobníka mínus odstup (predvolené 5 °C), pretože spiatočka nemôže byť teplejšia ako zásobník;
  - **rozvrh:** voliteľná entita *Rozvrh cirkulácie* vo formulári TUV (schedule, input_boolean, binary_sensor, switch). Mimo rozvrhu stojí. Nedostupný rozvrh cirkuláciu nezastaví.
- Stavy senzora pribudli `paused` a `outside_schedule`, atribúty `stop_from_tank` a `paused_until` (čas konca pauzy). Karta schémy berie „zapne pod / vypne pri“ zo stavu, takže zobrazuje aj limit podľa zásobníka.
- Začiatok pauzy sa ukladá podľa hodín na stene, takže pauza prežije reload aj reštart. Začiatok chodu sa neukladá: reload počas chodu dá najviac jeden chod navyše. Krátko nedostupné relé chod nevynuluje. **Pauza je pevný časovač:** vybehne celá, aj keď medzitým príde vypnutie prepínača, mimo rozvrhu, výpadok senzora alebo dosiahnutie teploty. Zmena najdlhšieho chodu alebo pauzy platí hneď. Hodnota 0 pri ktorejkoľvek z nich limit vypne. Ak čerpadlo po pauze stále beží (dry run, spína ho niekto iný), chod sa počíta odznova od konca pauzy.
- Zmena teploty zásobníka nespúšťa vyhodnotenie celého domu, zásobník sa číta pri pravidelnom vyhodnotení každých 30 s. Number entity hodnôt, ktoré sa už neponúkajú (napr. odstup pod zásobníkom po odobratí senzora zásobníka), sa z registra odstránia.
- Prijatý kompromis z review: keď je zásobník po veľkom odbere chladný (napr. 32 °C, vypína pri 27 °C), cirkulácia stojí. Hnať vlažnú vodu by zásobník ochladzovalo ešte viac. Dôvod v stave hovorí „podľa zásobníka TUV“ a karta „podľa zásobníka“. V dry rune, keď čerpadlo spína niekto iný a beží stále, senzor ukazuje pauzy za sebou, čiže čo by integrácia robila. Pri skoku hodín (NTP po štarte) sa pauza môže skrátiť alebo predĺžiť, raz. Number entity starých kľúčov zdroja maže aj `_remove_old_setting`, ostáva kvôli selectu a senzoru.

## 2026-11-11 – tepelko cez Modbus RS485 (rozbor)
- Používateľ: treba sa pripojiť na Modbus RS485 tepelka (cloud AUX nedáva výstup, výkon ani odmrazovanie a nedá sa ním zistiť, prečo ráno nestačí).
- Tepelko je **AUX ACHP-H14/5R2HA-M(NE)** (R290, 14 kW, 3 fázy). Na hlavnej doske je konektor s potlačou **„Modbus CN12“**. Svorky CN23 „A1 B1“ treba multimetrom overiť voči CN12. Ďalšia cesta je ① B/A na zadnej strane káblového ovládača. **Nikdy nie CN13 „485-BUS“** (č. 4 „Refrigerant system communication“), hoci ho tak radil Gemini. Registre a parametre z Gemini sú prevzaté z Midea, nekonzistentné a nepoužívajú sa.
- Čaká sa na mapu registrov od AUX UK alebo predajcu. Náhradná cesta je čítanie rozsahov registrov a ich porovnanie s displejom. Podklad: [heat-pump-modbus.md](heat-pump-modbus.md).

## 2026-11-11 – štatistika „zdroj nestačí“ (rozbor)
- Za 7 dní F1 53× / 33,5 h (20 % času), GF 27× / 15,9 h (9 %). Každé ráno 5–9 h je jeden výpadok trvajúci 1,5–3 h. Cez deň sú krátke poklesy po TÚV a odmrazovaní.
- Ráno 11. 11. bolo tepelko nastavené na 53 °C, ale dávalo priemerne 43 °C (ΔT 4 K, odmrazovanie každú hodinu, −2 °C, 98 % vlhkosť). Nádrž mala 42–43 °C, cieľ F1 bol 46,5 °C. Nastavenie zo strany integrácie bolo v poriadku, nestačí tepelko.
- Eco v aplikácii AUX vypnuté (preset `eco` v HA je zlé mapovanie). Ráno beží tepelko naplno (~4,5 kW priemer, max 5,4 kW) – hranica výkonu. Čaká na používateľa: rozložiť ranný nábeh (skorší začiatok alebo menší útlm spální), Entry 23 °C. Podklad: [source-shortfall-2026-11-11.md](source-shortfall-2026-11-11.md).

## 2026-11-09 – karta krivky: jedna krivka podľa termostatov (0.1.31)
- Používateľ: „Entry chce 23 °C, prečo to nevidím na ekvitermickej krivke?“ – karta kreslila krivku s izbou 22 °C a bod „teraz“ z nej (42,6 °C), cieľ okruhu bol 43,4 °C (izba 23 °C z Entry, od 0.1.27). Návrh dvoch kriviek (použitá + nastavená) používateľ odmietol ako mätúci: „prečo nemôže byť len 1 krivka?“
- Rozhodnutie: karta kreslí jednu krivku – tú, podľa ktorej sa počíta. Pri zapnutej *Krivke podľa termostatov* je bod izby z termostatov (zamknutý, s menom zóny), bez kúriaceho termostatu izba z krivky s poznámkou; pri vypnutom prepínači ako predtým. Senzor cieľa vody má nový atribút `room_from_thermostats` – režimy, v ktorých izbu určujú termostaty (prepínač a zóny daného režimu; okruh bez zón má izbu upraviteľnú). Ťahanie úchytov počíta s izbou nakreslenej krivky (inak by pri chladení posun otočného bodu o 0,5 °C uložil korekciu +2,5).
- Overené v JavaScriptCore so zjednodušeným DOM a hodnotami F1 z 9. 11.: „Teraz: 2.3 °C → 43.4 °C · izba 23.0 °C (Entry)“ = senzor; chladenie s izbou 26 °C z termostatu: posun otočného bodu na 26,5 → korekcia 0,5. Code review 4× (high, medium, low). Ponechané podľa dohody: pri zapnutom prepínači je izba zamknutá aj keď žiadny termostat nekúri (zmena len cez termostat alebo vypnutím prepínača); dolná hranica návrhovej vody pri ťahaní je izba nakreslenej krivky + 1 °C.

## 2026-11-09 – 0.1.30: karta krivky, climate API, povinné code review
- Používateľ schválil vydanie 0.1.30 s opravami: kompenzácia zdroja (nižšie), karta krivky, climate API.
- Karta krivky: ťahanie bodu do 3 s po predchádzajúcom uložení padalo (časovač uloženia zmazal draft počas ťahania; 8. 11. 22:15, 42 chýb). V tom čase sa F1 zmenilo max 50 → 55,5 °C a návrh 55 → 55,5 °C – čaká na potvrdenie používateľa.
- `HeatGenerator` (zrkadlo climate tepelka): HA 2026.11 hlási zastarané `_attr_temperature_unit`, `current_temperature`, `target_temperature` (prestanú fungovať v 2027.11) → `native_temperature_unit`, `native_current_temperature`, `native_target_temperature`, ak ich HA pozná, inak pôvodné názvy; `min_temp`/`max_temp`/`target_temperature_step` ostávajú (podľa zdrojákov HA dev, `climate/entity.py`). Jednotka zrkadla = jednotka HA (hodnoty aj zmena idú cez prepojenú entitu v zobrazovanej jednotke; predtým pevne °C – zlé pri °F). Testovacie HA 2026.10 nové API nemá; overené skriptom proti **HA 2026.11.0** (samostatné prostredie): nová trieda bez varovaní a so správnymi hodnotami (aj 0 °C), stará trieda tam varovania vyvolá.
- Karta krivky – oprava: kým sa zmena ukladá (pár sekúnd, „ukladám…“, najviac 15 s), nové ťahanie ani úprava hodnoty sa nezačne – jedna zmena naraz. Uloženie končí jedným spôsobom (`_endSave`): potvrdenie z HA, prepnutie záložky, odpoveď alebo chyba; starší časovač či odpoveď potom už nič nezmažú. Posiela sa len to, čo ťah zmenil. Code review 4× (high).
- Zmiešavač: východisko zdroja sa pri vstupe prívodu do pásma posunie len vtedy, keď zdroj pomáhal (zdola teplejší, zhora chladnejší) – inak ostáva na kompenzáciu.
- Ponechané z review (prijaté kompromisy): odhad prívodu pri prepustení zdroja počíta celú zmenu od pohybu (pri hranici radšej kompenzuje, ako predtým) a nezapočíta vodu, ktorá ešte nedotiekla k senzoru; posun východiska len podľa smeru zdroja (zmena pod najmenším krokom sa môže stratiť); prechod cez pásmo bez zastavenia v ňom; jednotka náhradnej teploty zrkadla (nádrž) pri °F systéme; vetva `native_*` bez testu v CI (testovacie HA 2026.10), overená skriptom proti HA 2026.11.0; karta: chyba uloženia, ktoré HA už potvrdilo novými hodnotami, sa nezobrazí.
- **Povinné code review pred commitom** (požiadavka používateľa zopakovaná): PreToolUse hook v `~/.claude/settings.json` (`~/.claude/hooks/require-code-review.sh`) zablokuje `git commit`, kým `.git/code-review-ok` nemá odtlačok (strom pracovného adresára) skontrolovaného stavu; po čistom review `require-code-review.sh --mark <repo>`.

## 2026-11-08 – kontrola krivky F1 (rozbor)
- Krivka F1 je v poriadku: keď voda stačí, izby cieľ dosahujú, viaceré sú nad cieľom (Office +1 °C, kúpeľne +0,5). Výnimka Entry (23 °C, kúri ~100 %, −0,8 až −1,5 °C) – riešiť zónu, nie krivku. Ranný nábeh spální 4–5 h = nedostatok vody ráno (*Zdroj nestačí* 6–9 h).
- 8. 11. s 0.1.29 (cieľ + 2 °C) chýbala voda ~7 h cez deň, zmiešavač F1 100 % od 9 do 21 h, nádrž 37–40 °C pri cieli 41–44 °C → rezerva 2 °C nestačí. Podklad: [f1-curve-check-2026-11-08.md](f1-curve-check-2026-11-08.md).
- Čaká na používateľa: rezerva (návrh ~8 °C), cieľ Entry.

## 2026-11-08 – kompenzácia zdroja neprivrie zmiešavač, keď chýba voda (0.1.30, commit 1b7e771)
- Po reštarte s 0.1.29 (homovanie na 0 %) sa zmiešavače o 8:28 otvorili o 20 %, ale o 8:30 ich kompenzácia zdroja privrela o 2 %: nádrž sa ohriala 40,8 → 42 °C a kompenzácia držala prívod na 34 °C pri cieli 44,3 °C. Každý taký pohyb navyše reštartuje čas ustálenia (150 s) → zmiešavače ostávali ~18 %.
- Oprava: zmena zdroja sa nekompenzuje, keď je prívod mimo cieľa a celá zmena od posledného pohybu ho priblíži bez prestrelenia (`prívod + poloha × ΔT` nepresiahne cieľ + hysteréza). Ak by prestrelila, kompenzuje sa ako doteraz. Keď prívod vojde do pásma cieľa, teplota zdroja sa vezme ako nové východisko – prívod už zmenu ukazuje, neskôr sa nekompenzuje.
- Code review 2× (high, medium): prvá verzia (podľa smeru k cieľu) by blokovala aj potrebné privretie pri prestrelení; druhá (posúvanie východiska každý tik) by pri pomalom ohreve nádrže obišla kontrolu prestrelenia → finálne: celá zmena od pohybu + posun východiska pri vstupe do pásma. Spoločná funkcia pásma `in_band`, test cez skutočný tik regulácie, `mixers.md`. Ponechané: odhad prívodu nezapočíta pohyb, ktorý ešte nedotiekol k senzoru (prípadné prestrelenie opraví regulácia po čase ustálenia). Testy: 224.
- Otvorené: viditeľnosť – stav zmiešavača ukazuje „idle“ aj počas čakania; návrh stavov s dôvodom a časom ďalšieho kroku čaká na súhlas. Vypnúť *Homovať zmiešavače pri štarte* – čaká na súhlas.

## 2026-11-08 – nastavenie tepelka = najteplejší cieľ + 2 °C (0.1.29)
- Používateľ: „výstupná teplota z tepelka = ekvitermická hodnota pri vonkajšej teplote + 2 stupne rezerva“ – nič sa nemeria. Meraný pokles nádrže (0.1.28) zrušený: zachytával poklesy pri štartoch tepelka a zamkol nastavenie na strope 55 °C (margin 16,2 °C). Moja chyba: pravidlo používateľa som rozšíril o pokles nádrže, hoci ho povedal doslova.
- Implementácia: `nastavenie = ceil(max(cieľ kúriacich okruhov) + rezerva)`, 30–55 °C, najviac raz za 15 min a o ≥ 1 °C, bez kúrenia bez zmeny. Rezerva = *Rezerva nad najteplejším okruhom* (2 °C). Entity a uložené hodnoty poklesu a učiacej sa rezervy sa pri štarte zmažú. Ručná rezerva z iných inštalácií sa neprenáša (dom používateľa bol v automatike).
- TÚV končí o 1 °C pod prahom (hysteréza, predtým blikal v desiatkach ms), odmrazovanie končí, keď je výstup nad spiatočkou. Len informácia, nastavenie neovplyvňujú.
- Riziko (povedané používateľovi): voda z nádrže bola v noci aj na vrchu cyklu ~6–7 °C pod nastavením; pri 48 °C môže voda k zmiešavačom chýbať → sledovať *Zdroj nestačí*, prípadne zvýšiť rezervu. Overiť senzor výstupu z nádrže / vrchu nádrže (vrch 57,7 °C > výstup TČ 54,6 °C).
- Code review (high): 8 bodov – opravené hysteréza TÚV (2 → 1 °C, inak mohla ostať zapnutá), mazanie uložených kľúčov, `SetpointSettings.margin` → `reserve`, dokumentácia; ponechané podľa rozhodnutia používateľa: „nastavenie je nízke“, prenos ručnej rezervy. Testy: 220.
- Špecifikácia: [heat-source-setting.md](heat-source-setting.md) (prepísaná, obrázok zmazaný – zastaraný).

## 2026-11-08 – prvá noc s 0.1.28: tepelko na strope 55 °C (rozbor)
- Stav ráno: chce 61,9 °C = cieľ F1 45,7 (izba 23 °C z termostatov, vonku −1,3) + rezerva 2 + pokles 14,2 (naposledy zmeraný) → strop 55 °C. Celú noc 55 °C (od 21:55 s predvoleným poklesom 8: 44,7 + 10).
- Pokles: 23:00 prvé meranie 8,5 °C, po polnoci 12,4, ráno 14,2–14,5. Voda z nádrže pri nastavení 55 °C: vrch cyklu 47–48,7 °C, spodky 38–42 °C. Spodky: odmrazovanie (1:19, 3:36, 6:15) a TÚV (2:35, 3:12, 3:46) sa vyradili, ale **poklesy pri každom štarte tepelka** nie: napr. 5:05 štart po pauze, spiatočka do TČ ~40 °C, výstup TČ len ~45 °C, ten ochladí vrch nádrže → voda k zmiešavačom 46,5 → 40,5 °C (5:26), späť na ~47 až okolo 5:50. Nádrž sa po štarte zotaví za ~45 min (~0,16 °C/min pri 5 kW a kúrení všetkých zón).
- Aj bez spodkov (medián ~8,5 °C) by chcel ~56 °C → strop. Príčina stropu: ciele 44,7–45,7 °C a voda z nádrže je aj na vrchu cyklu 6–7 °C pod nastavením (vrch nádrže 57,7 °C, výstup k zmiešavačom 48,7 °C, výstup TČ 54,6 °C v tom istom čase – senzory/stratifikácia na overenie).
- Na strope je to zámok: pokles „strop − voda“ drží nastavenie na strope, kým neklesne cieľ.
- Chyba: *Ohrev TÚV* bliká on/off v desiatkach ms (1:28–1:30, 3:45–3:48) – rozdiel výstup TČ − nádrž okolo prahu 8 °C, senzory sa aktualizujú v iných okamihoch; treba hysterézu.
- Rozhodnuté (pozri vyššie): bez merania, cieľ + 2 °C.

## 2026-11-07 – meraný pokles nádrže (0.1.28)
- Vydanie: používateľ schválil **0.1.28**; tag `v0.1.27` (učiaca sa rezerva) ostáva pushnutý, ale nevydaný – nepresúva sa.

- Implementované podľa [heat-source-setting.md](heat-source-setting.md): nastavenie tepelka = najteplejší cieľ + rezerva 2 °C + pokles nádrže (90. percentil za 3 h). Učiaca sa rezerva (±1 °C, prahy zvýšiť/znížiť) zrušená; staré `number.<zdroj>_margin_above_the_warmest_circuit` sa pri štarte zmaže z registra, `select.<zdroj>_margin` ostáva (rovnaké unique_id) ako *Pokles nádrže* Meraný / Ručne. Stará naučená rezerva (15 °C) sa neprenáša – štart s 8 °C a meraním.
- Krivka podľa termostatov: jeden prepínač na okruh (nie na zónu) – používateľ to vzal späť. Plánovač termostatov je mimo integrácie; keď zvýši teplotu zóny, zvýši sa cieľ okruhu aj nastavenie tepelka.
- Pri testoch nájdené a opravené: entity zdroja sa obnovovali pred výpočtom nastavenia (o jedno vyhodnotenie neskôr); vzorka sa mohla vynechať pri ticku chvíľu pred 60 s (tolerancia 1 s); Aktivita písala „zmeraný“ aj pri predvolenom poklese → atribút a text `drop_from` (zmeraný / naposledy zmeraný / predvolený / ručne).
- Pred commitom beží code review (skill `code-review`) – požiadavka používateľa, platí odteraz. Prvé review (high) našlo 9 bodov, opravené: pokles nikdy pod 0 (inak by voda z iného zdroja stiahla nastavenie až na minimum); zmazanie aj `number.<zdroj>_margin_raise_gap` / `_margin_lower_gap` z registra; ručná rezerva spred 0.1.27 sa prenesie ako ručný pokles (rezerva − 2 °C); krátky výpadok entity tepelka nereštartuje 30 min čakanie; meraný pokles sa počíta raz pri novej vzorke; `samples`/`measured` mimo recordera; `drop_mode`/`drop_from` len na senzore poklesu; prázdny konštruktor preč. Ponechané podľa špecifikácie: keď sa nastavenie mení každých 15 min, 30 min čakanie po zmene blokuje vzorky (v praxi sa cieľ mení zriedka). Testy: 225.

## 2026-11-07 – požadované správanie nastavovania tepelka (návrh, schválené)
- Používateľ: s vydaním 0.1.27 počkať (tag pushnutý, release nevydaný), najprv plán. Požiadavka: **voda prichádzajúca do zmiešavačov má mať aspoň teplotu žiadanú za zmiešavačom + rezervu.**
- Rozhodnutia: rezerva 2 °C; o koľko vyššie nastaviť tepelko sa **meria** (pokles nádrže = 90. percentil z „nastavenie − voda pri zmiešavačoch“ za 3 h, bez TÚV/odmrazovania a 30 min po nich, bez 30 min po zmene nastavenia); nahrádza učiacu sa rezervu. Špecifikácia a diagram: [heat-source-setting.md](heat-source-setting.md).

## 2026-11-07 – učenie rezervy z vody z nádrže, odmrazovanie, krivka podľa termostatov (0.1.27)
- Používateľ schválil návrh z rozboru nižšie a doplnil: aj zmiešavač otvorený naplno má zvýšiť teplotu tepelka; krivke chýba najvyššia požadovaná teplota termostatov okruhu.
- Rezerva sa učí z vody z nádrže: +1 °C, keď je 10 min pod cieľ + 1 °C **alebo** kúriaci zmiešavač ostáva naplno pod cieľom (najviac raz za 30 min); −1 °C po hodine ≥ cieľ + 3 °C bez zmiešavača naplno. Nezvyšuje sa počas ohrevu TÚV, odmrazovania a 30 min po nich, ani keď je nastavenie na strope. Prahy 1 a 3 °C sú number entity zdroja. Odhad rovnováhy pre tento dom: rezerva ~9–10 °C (výstup z nádrže ~4 °C pod vrchom, hysteréza TČ ~5 °C).
- Odmrazovanie: výstup zdroja tepla < spiatočka − 0,5 °C → `binary_sensor.<zdroj>_defrosting`, Aktivita, karta. Senzory TÚV a odmrazovania pri výpadku teplotného senzora držia poslednú hodnotu.
- Krivka: izbová teplota = najvyššia nastavená teplota kúriacich termostatov okruhu (chladenie: najnižšia); prepínač *Krivka podľa termostatov* pri okruhu, predvolene zapnutý.
- Otázka používateľa „nemala by na to byť jednoduchá krivka tepelka?“ – nastavenie tepelka už je krivka okruhov (cieľ vody podľa vonkajšej teploty) posunutá o rezervu; ručný režim rezervy = presne taká pevná krivka. Testy: 225.

## 2026-11-07 – rezerva na maxime, pomalá reakcia (rozbor)
- Stav: rezerva 15 °C (maximum učenia), nastavenie TČ 55 °C (strop) nepretržite od 6. 11. 17:52; ciele vody ~44–46 °C pri −1,5 … +1 °C vonku.
- Priebeh rezervy: 18.–30. 10. kolísala 5–11 °C; 4.–7. 11. každé ráno rast o 1 °C každých 30 min až na 15 (5. 11. 8:38, 7. 11. 5:35); 5. 11. 14:01 ručne stiahnutá na 8, do rána opäť 13–15. Znižovanie (−1 °C po hodine „pohodlia“) takmer nenastáva – zmiešavače medzi poklesmi nevydržia hodinu pod 70 %.
- Príčina: **odmrazovanie TČ** (výstup TČ pod spiatočkou: 2:37–2:42, 5:22–5:24, 6:33–6:35 dňa 7. 11.) a ohrev TÚV schladí vodu z nádrže o 7–10 °C (napr. 41,8 → 32,3 °C) na 20–40 min; zmiešavače naplno, „zdroj nestačí“ → rezerva +1. Vyššie nastavenie TČ proti tomu nepomôže, len zhoršuje COP (TČ potom ide ~5 kW). Detekcia TÚV podľa rozdielu výstup TČ − nádrž (8 °C) pri teplej nádrži (47–55 °C) nezaberá.
- Pomalá reakcia: cieľ vody sa mení len pri zmene `sensor.outside_temperature`, ktorý sa aktualizuje raz za ~64 min → nastavenie TČ sa mení po hodinách (o 1–3 °C); od 6. 11. sa nemení vôbec, lebo je na strope 55 °C.
- Návrh (čaká na súhlas): odmrazovanie rozpoznať (výstup TČ < spiatočka) a počas neho + 30 min neučiť; učiť z vody z nádrže namiesto polohy zmiešavača (zvýšiť, keď je mimo TÚV/odmrazovania pod cieľ + 2 °C; znížiť, keď bola celú hodinu ≥ cieľ + 4 °C); nezvyšovať, keď je nastavenie na strope; zvážiť rýchlejší senzor vonkajšej teploty.

## 2026-10-18 – noc 17./18. 10. s riadením tepelka (rozbor)
- Vonku 8 → 4,5 °C, ciele vody 37,6 → 40,6 °C. Integrácia nastavovala TČ 46 → 47 → 46 → 47 → 48 °C; rezerva sa **znížila** 8 → 7 °C (o 2:08, zmiešavače hodinu pod 70 % a v cieli). „Zdroj nestačí“ ani raz.
- Ohrev TÚV rozpoznaný 2:48–2:57 (výstup TČ 46,5–51,6 °C pri nádrži 38–35,7 °C); po ňom ešte ~20 min dobieha vyšší príkon (dohrev akumulačky).
- TČ: 4 štarty za 6,5 h, chod ~90–100 min, pauzy ~10 min (večer predtým 6 štartov, chod 15–100 min); ráno pri 4,5 °C 2–2,7 kW. Krátke špičky ~4 kW (23:30, 4:15) – pravdepodobne odmrazovanie.
- Regulácia (23:00–5:40): F1 52 % v ±0,5 °C / 78 % v ±1 °C, GF 51 % / 75 %; 23 h horšia po homingu pri reštarte 22:52 (prepínač homing pri štarte zapnutý).
- Drobnosti: `binary_sensor.<zdroj>_hot_water_heating` krátko `unknown` pri výpadku teplotného senzora (2:17, 3:40, 4:59) → držať poslednú hodnotu; raz varovanie HA „sensor.climate_circuits_mode took 1.2 s“ (0:53) – sledovať.

## 2026-10-17 – karta: tok podľa polohy zmiešavača, drobné opravy (0.1.26)
- Používateľ: pri zatvorenom zmiešavači nemá byť animovaný prívod z akumulačky. Karta teraz: prívod z nádrže a spiatočka do nádrže tečú len pri otvorení > 0 %, obtok len pod 100 %, farba vody za zmiešavačom podľa otvorenia (modrá → oranžová).
- Homing oboch zmiešavačov po reštarte 22:39 nebol chyba: používateľ o 22:25 zapol *Home mixers when Home Assistant starts*.
- Opravy: čas posledného dotlaku zatvoreného ventilu sa ukladá (pred tým dotlak po každom reštarte, 3× za 20 min); poslucháč zastavenia HA bez chyby v logu pri odhlásení.

## 2026-10-17 – správanie tepelka večer 16:00–22:30 (rozbor, bez zmeny kódu)
- Vonku ~8 °C, ciele vody rástli 29,8 → 37,6 °C. Nastavenie TČ 45 °C (ručne o 16:27), od 22:06 riadi integrácia (22:13 → 46 °C = GF 37,6 + rezerva 8, zaokrúhlené).
- Cyklovanie: 6 štartov za 6,5 h, chod 15–100 min, pauzy 10–60 min (nie krátke cykly). Každý štart má ~10 min špičku 2–3,4 kW, potom ustálene ~1,35–1,4 kW; výstup − spiatočka TČ 4–6 °C.
- TČ vypína pri vrchu nádrže ~46–47 °C a zapína pri ~41–42 °C (pri nastavení 45): hysteréza ~5 °C. Výstup k zmiešavačom je ~4 °C pod vrchom → kolíše 38–42 °C. Potrebná rezerva nad cieľ ≈ 4 (potrubie) + ~4 (spodok cyklu TČ) + 1–2 → ~9–10 °C; rezerva 8 bude rásť učením.
- Ohrev TÚV (17:30–18:00, 22:10–): 4,4–5,3 kW, akumulačka medzitým klesne o 4–7 °C (vrch 34,6 °C o 17:50, výstup 34,1 °C o 22:30) → zmiešavače naplno pod cieľom.
- Rozhodnutie používateľa (0.1.25): počas ohrevu TÚV sa rezerva **nezvyšuje** (ani 30 min po ňom, kým sa nádrž zotaví). Ohrev TÚV: z voliteľnej entity zdroja (napr. stav trojcestného ventilu cez Modbus – používateľ zváži), inak odhad: výstup zdroja tepla ≥ voda z nádrže + 8 °C (number na zdroji). `binary_sensor.<zdroj>_hot_water_heating`, Aktivita pri začiatku a konci, karta ukazuje smer ventilu. Integrácia TÚV naďalej neriadi.

## 2026-10-17 – pripojené entity jednotlivo (0.1.23)
- Používateľ: senzor s počtom je zbytočný, v jeho okne nevidno nič (HA atribúty neukazuje); chce vidieť samotné entity.
- 0.1.24: pri zozname (napr. 8 termostatov) sa názov riadku nezmestil → stav je prvá entita + počet ďalších („Entry +7“), celý zoznam v atribútoch (názov → entity_id). → Pre každú rolu vlastný diagnostický senzor s názvom pripojenej entity (napr. *Relé otvor zmiešavača: GF Okruh Open*), `entity_id` v atribútoch; starý senzor s počtom sa z registra odstráni.

## 2026-10-17 – prahy a konštanty ako entity na zariadeniach, pripojené entity (0.1.21)
- Používateľ: pauza po ručnej zmene tepelka nie 4 h, stačí **1 minúta**, nastaviteľná v integrácii (nie vo formulári); **všetky prahy a konštanty** majú byť na správnych miestach v integrácii, nie v konfigurácii; pri zariadení vidieť **pripojené entity** (aj tepelko ako climate).
- Rozhodnutia:
  - `tuning.py`: zoznam nastaviteľných hodnôt podľa zariadenia (dom, okruh, zdroj, Hot water) → number / switch entity (kategória Konfigurácia). Uložené v stave integrácie (Store), platia hneď bez reloadu; pri prvom štarte sa prevezmú hodnoty zo starších formulárov (seed). Kontrola poradia min ≤ max pri nastavení.
  - Z formulárov odstránené: záložné prahy, prah a delta cirkulácie, sekcia Ochrany, sekcia Regulácia zmiešavača, oneskorenie a dobeh čerpadla, najnižšie/najvyššie nastavenie zdroja. Formuláre len vyberajú entity. Krivky ostávajú vo formulári okruhu a v karte.
  - Pauza po ručnej zmene: 1 min (number na zdroji).
  - Diagnostický senzor **Pripojené entity** pri každom zariadení; climate entita **Zdroj tepla** pri zdroji zrkadlí tepelko (zmena v nej sa pošle do tepelka a ráta sa ako ručná).
  - Testy: komponent climate sa v testoch načíta vopred (jeho služby inak prepíšu testovacie). Testy: 215.

## 2026-10-17 – rezerva: prepínač Učí sa / Ručne (0.1.20)
- Používateľ chce rezervu prepínať medzi auto a manuál; v manuáli platí zadaná hodnota. Miesto: v Climate Circuits pri zariadení zdroja (vedľa entity rezervy), `select.<zdroj>_margin` – Učí sa / Ručne; karta ukazuje režim pri rezerve. Návrat na Učí sa pokračuje od aktuálnej hodnoty.

## 2026-10-16 – automatické nastavovanie tepelka: pravidlá (0.1.18)
- Ráno 16. 10. (vonku 2,5 °C) GF 3× „zdroj nestačí“ (4:53, 5:27, 6:59): výstup z nádrže 39–40,5 °C pri nastavení TČ 45–46 °C; vrch nádrže je o 4–5 °C teplejší ako výstup k zmiešavačom. Nastavenie TČ v noci menil používateľ ručne (45 → 46 → 50 °C).
- Pravidlá (rozhodnutia používateľa):
  - nastavenie = najteplejší cieľ kúriaceho okruhu + **rezerva**; krok 1 °C, najviac raz za 15 min, limity 30–55 °C a rozsah TČ;
  - **rezerva sa učí** (štart 8 °C, rozsah 3–15 °C): +1 °C, keď niektorý okruh hlási „zdroj nestačí“ (najviac raz za 30 min, nádrž sa musí stihnúť ohriať); −1 °C, keď sú všetky kúriace zmiešavače ≤ 70 % a v cieli 1 h; uložená cez reštart; **dá sa zmeniť ručne** (number entita zdroja), učenie pokračuje od nej. Pole rezervy v nastaveniach zdroja zrušené (bola len predvolená hodnota);
  - **ručná zmena** nastavenia TČ (aplikácia AUX) → automatika sa **pozastaví na 4 h** a zapíše to do Aktivity; ďalšia ručná zmena pauzu predĺži;
  - **bez kúrenia** sa nastavenie nemení;
  - TÚV nerieši.
- „Zdroj nestačí“ aj ako `binary_sensor.<okruh>_source_not_enough` (história, history_stats); dnes len atribút a záznam v Aktivite.

## 2026-10-15 – je tepelné čerpadlo dobre dimenzované? (rozbor, bez zmeny kódu)
- Otázka používateľa: dá sa z požadovanej a skutočnej teploty výstupu a spiatočky určiť, či je TČ dobre dimenzované. Príkon TČ meria `sensor.dtsu666_celkovy_vykon_pt`; TČ samo posiela len stav a nastavenia (žiadny prietok, otáčky ani výkon).
- Dáta 13.–15. 10. (5-min štatistiky príkonu, vonku 2,5–15 °C):
  - kúrenie beží na ustálených ~1,3–1,5 kW elektrického príkonu, bez ohľadu na vonkajšiu teplotu;
  - pri 2,5–8 °C vonku beží TČ 92–100 % času, pri 11–15 °C 17–50 % (cykluje);
  - nádrž drží ~41–46 °C pri nastavení 45–47 °C (výstup z nádrže ~3 °C pod nastavením) → zatiaľ stíha;
  - každé 3–4 h špička 4–5,8 kW na 15–25 min = ohrev TÚV (TÚV 38 → 45 °C za ~20 min). Používateľ: elektrická špirála nie je nainštalovaná → je to kompresor naplno.
- Záver: kompresor vie odobrať ~5,5 kW, pri kúrení beží na ~1,4 kW (asi blízko spodnej hranice modulácie – pri 11–15 °C už cykluje, cykly ~50–60 min, nie krátke). Pri −12 až −15 °C bude strata domu zhruba 2× vyššia ako pri +3 °C → ~3 kW príkonu, teda s rezervou. TČ nie je poddimenzované, skôr má rezervu; v prechodnom období mierne predimenzované. Presné čísla (tepelný výkon, COP) až s prietokom. Nižšie nastavenie zdroja (krok 2) zlepší COP. Chýba prietok vody (výkon = prietok × 1,163 × (výstup − spiatočka)) a typ/menovitý výkon TČ. S prietokom by integrácia vedela počítať tepelný výkon a COP.

## 2026-10-15 – noc 14./15. 10. a opravy reštartu (0.1.17)
- Noc 22:00–5:45 (oba okruhy celú noc v prevádzke, 0.1.15/0.1.16, kompenzácia od 3 °C, nastavovanie TČ vypnuté):
  - GF: 69 % času v ±0,5 °C, 88 % v ±1 °C; F1: 47 % / 71 %, výkyvy až −2,8 °C. ~15 pohybov za hodinu na zmiešavač (predtým 75–95).
  - Výstup z nádrže kolíše 41–46 °C (cyklovanie TČ); poklesy ~3:00, ~4:45 a 5:30 (37,7 °C, asi ohrev TÚV) → oba zmiešavače naplno, výstup 3–5 °C pod cieľom.
  - F1 je pomalý a poloha nesedí: o 2:40 pri zdroji 45,7 °C dal 37 °C pri 54 %, o 3:25 pri 44,2 °C ten istý výstup až pri 93 %. Podozrenie: skutočný čas dráhy pohonu F1 nie je 125 s, alebo krátke impulzy (2–3 s) pohon nepohnú → odhad polohy uteká. Treba zmerať čas dráhy F1.
  - Štart okruhu so studenou vodou sa v noci nevyskytol (oba bežali celú noc) – neoverené.
- Opravy po reštarte HA o 5:45 (0.1.17):
  - Čerpadlo F1 sa na 4 min vyplo: pri štarte doska relé ešte nebola pripojená, požiadavka začala odpočítavať oneskorenie štartu a keď sa relé ukázalo zapnuté, vyplo ho. Teraz bežiace čerpadlo počas čakania nečaká.
  - „Relé nedostupné“ hneď pri štarte: relé, ktoré sa od štartu ešte neukázalo, nie je výpadok počas ochrannej doby 90 s.
  - Cieľ vody na minútu spadol na minimum krivky (F1 23 °C, GF 26 °C), lebo vonkajšia teplota ešte nebola → posledná známa vonkajšia teplota (ukladá sa).
- Nastavovanie TČ: prepínač vypnutý, rezerva predvolená 5 °C (chcelo by 46 °C); TČ je nastavené na 50 °C. Testy: 208.

## 2026-10-14 – refaktor kódu (0.1.16)
- Používateľ: prejsť kód, zmazať nepotrebné funkcie, sprehľadniť.
- `house.py` (890 riadkov, 6 tried) rozdelený na `house.py`, `source.py`, `circuit.py`, `hot_water.py`, `zone_switcher.py`, `listeners.py`, `schema_layout.py`; `outputs.py` (650 riadkov) na `relay.py`, `pump_control.py`, `mixer_control.py`.
- Zmazané: `core.mixer.advance` (nepoužívaná), staré pole okruhu `source_sensor` z 0.1.3 (nahradil ho zdroj tepla), prehľadové senzory v atribútoch `sensor.climate_circuits_mode` (sú samostatné entity).
- Dlhé metódy rozbité na pomenované kroky: krok zmiešavača (`_relays_ready`, `_forget_position_after_idle_days`, `_read_inputs`, `_log_hold`, `_act`), nastavovanie zdroja (`_heating_targets`, `_log_setpoint`, `_write_setpoint`). Správanie bez zmeny, 205 testov.

## 2026-10-14 – nastavovanie zdroja podľa okruhov (krok 2, 0.1.15)
- Používateľ: poistku vo firmvéri dosky **nerobiť**; riadenie cieľovej teploty TČ **áno, zapínateľné**; ráno overiť, ako to funguje.
- Rozhodnutia: nastavenie = najteplejší cieľ kúriaceho okruhu + rezerva; zmena najviac raz za 15 min a o ≥ 1 °C (šetrí TČ a jeho cloud API); bez požiadavky sa nemení (aby TČ neposkakovalo); iba kúrenie. Predvolená rezerva 5 °C – pre tento dom asi treba viac: pri nastavení 45 °C GF naplno nedosiahol 40,3 °C (rezerva 4,7 °C nestačila).
- Otvorené: prestrelenie pri štarte okruhu so studenou vodou – ráno overiť, či sa ešte deje. Testy: 206.

## 2026-10-14 – karta: zdroj tepla, názov TÚV, nové symboly (0.1.14)
- Používateľ: doplniť zdroj tepla (výstup z tepelka) a spiatočku do tepelka, **voliteľne** – bez nich sa karta prispôsobí; „Hot water tank“ preložiť / pomenovať ako akumulačku; krajšie obrázky zmiešavača a čerpadla.
- Rozhodnutie: zdroj tepla patrí k zdroju (subentry `source`): `heater_name`, `heater_supply`, `heater_return`, iba na zobrazenie. Nádrž TUV dostala vlastný názov (`tank_name`), lebo HA používateľa je v angličtine a akumulačka má vlastný slovenský názov. Karta má voľbu `language`.
- Senzory zásobníka TUV prepnuté z prehľadových kópií na pôvodné entity. Testy: 200.

## 2026-10-13 – výber teplotných senzorov bez device class (0.1.13)
- Používateľ nevedel vybrať `sensor.gf_watertank_bottom_temperature` (zásobník TUV): senzor má jednotku °C, ale nemá `device_class: temperature`, a výber ponúkal iba senzory s ňou. To isté platí pre výstup z nádrže.
- Rozhodnutie: všetky polia teplotných senzorov ponúkajú **každý senzor** (DIY senzory z Modbusu či šablón často device class nemajú).
- Karta schémy: chyba v karte sa zobrazí ako text, nie prázdny čierny rámik (po 0.1.12 stará karta z cache spadla na zmenenom `layout`).

## 2026-10-13 – karta schémy: TÚV namiesto zoznamu teplôt (0.1.12)
- Používateľ: zoznam prehľadových teplôt v karte netreba (dajú sa pridať ručne ako entity); pridať **zásobník TÚV s čerpadlom, prahom a aktuálnou teplotou**.
- Integrácia doteraz poznala len teplotu spiatočky cirkulácie → v sekcii Cirkulácia TUV dve nové nepovinné polia: teplota zásobníka TUV a jeho nastavená teplota, iba na zobrazenie (riadenie TÚV ostáva mimo integrácie).
- Opravené: text na nádrži v tmavom režime (bez obrysu, tmavé písmo), „1 zóna / 2 zóny / 5 zón“. Testy: 199.

## 2026-10-13 – karta schémy kúrenia (0.1.11)
- Používateľ chcel obrázok s teplotami akumulačky, ventilov atď. ako súčasť integrácie. Rozhodnutie: **vlastná karta** dodávaná integráciou (ako karta krivky), nie *picture-elements* s pevným obrázkom – tá by sa musela pre každý dom rozmiestňovať ručne.
- Karta nepotrebuje konfiguráciu: entity zistí z atribútu `layout` na `sensor.climate_circuits_mode` (atribút sa nezapisuje do histórie).
- Overené vykreslením s testovacími dátami (JavaScriptCore + Quick Look), v HA sa overí po update. Testy: 198.

## 2026-10-13 – parametre zmiešavača, nedostupné relé, °C (0.1.10)
- Používateľ: v integrácii sa používajú **°C, nie K** (rozdiel 1 K = 1 °C); parametre zmiešavača sa musia dať meniť; **nedostupné relé treba ošetriť**; popis zmiešavača obrázkom → [mixers.md](mixers.md) + [mixer-schema.svg](mixer-schema.svg).
- Teplota zdroja pre zmiešavače = senzor na **výstupnom potrubí nádrže** (voda, ktorá do zmiešavača prichádza). Horná časť nádrže je ~4 °C teplejšia ako voda pri zmiešavači, so senzorom potrubia výpočet kompenzácie sedí (GF naplno: výstup 40,1, potrubie 39,9, horná časť 44,0 °C). Popis poľa zdroja upravený.
- Prah kompenzácie `min_source_gap` 5 → **3 °C** (pri senzore potrubia je rozdiel zdroj − výstup menší; pod 3 °C by šum senzora robil veľké kroky – pri 2 °C a polohe 63 % by 1 °C zmeny zdroja = 12 % pohyb).
- Nová sekcia okruhu **Regulácia zmiešavača**: dráha, hysteréza, čas ustálenia (presunuté z Výstupov), krok na 1 °C, najmenší a najväčší krok, okno trendu, sledovať zdroj (zap/vyp), najmenší rozdiel zdroj – výstup. Staré hodnoty z `outputs` sa čítajú ďalej a formulár ich ukáže v novej sekcii. Kontrola: najmenší krok ≤ najväčší.
- Nedostupné relé (dlhšie ako 5 s): záznam v Aktivite pri výpadku aj návrate (zmiešavač aj čerpadlo, nie počas štartu HA), zmiešavač nič nespína, stav `unavailable`, poloha ostáva; výpadok počas pohybu → záznam „poloha neznáma“, homing po návrate.
- **Otvorené:** pri strate spojenia počas pohybu relé na doske beží ďalej – pomôže iba poistka vo firmvéri SA8R-011 (max. doba zopnutia relé zmiešavača, napr. 135 s). Čaká na súhlas.
- Texty: „rosný bod + 2 °C“ namiesto „K“. Testy: 197.

## 2026-10-09 – upratanie nepoužívaných helperov v HA
- Pred zmazaním záloha HA `00cd5380` („Before_helpers_cleanup_2026-10-09“).
- Kontrola: automatizácie, skripty, scény, ostatné helpery, všetkých 5 dashboardov, options a subentries Climate Circuits, Energy, HomeKit, Scheduler, lokálne projekty v `~/work`; aj vyhľadávanie podľa častí názvov (dynamicky skladané entity_id). Neoverené: YAML template senzory v `configuration.yaml` (cez MCP sa nedajú čítať).
- **Zmazaných 36 helperov** (125 → 89). Pre tento projekt dôležité: staré helpery kúrenia `binary_sensor.cfg_f1_poziadavka`, `sensor.cfg_hvac_mode`, `input_number.cfg_circular_temperature_threshold` / `cfg_circular_pump_delta` (cirkuláciu riadi integrácia, 36 / 0,5), ekvitermika `minimal_external_temperature`, `max_water_temperature`, `returned_water_temperature`, `parallel_shift`, `expected_room_temperature_cooling`, `thermal_exponent_cooling`, `cfg_zone_heating_sleep_time`, `cycle_start/stop_time`, `switch.gf_sw_bedroom_heat`. Ďalej nepoužívané rolety, zavlažovanie, bazén a skupiny (`terrace_motion`, `f1_presence_sensors`, `ac_monitored_windows`, `f1_kitchen_illumination_all`, `proximity_home`, `home_consumption` atď.).
- Z dashboardu Configuration odstránené karty zmazaných helperov (Rolets, Heating – dlaždice starej cirkulácie, Pool) a badge hibernácie v pohľade Pool hlavného dashboardu.
- Ponechané: zónové termostaty `*_cool`, `climate.gf_thermostat` a jeho pomocné entity (používa ich integrácia), `binary_sensor.f1_occupancy` (nejednoznačné vyhľadávanie).
- **Čaká:** `switch.gf_sw_bedroom_cool` a `light.cfg_wintergarden_stairs` sa nezmazali (zablokované povolením v Claude Code) – zmazať ručne v Settings → Helpers, alebo povoliť nástroj.

## 2026-10-13 – zmiešavače neriešia TÚV
- Hydraulika (používateľ): výstup tepelného čerpadla ide cez **trojcestný ventil** buď do akumulačky, alebo do TÚV; ventil prepína tepelné čerpadlo podľa teploty TÚV. Zmiešavače berú vodu **iba z akumulačky**.
- Rozhodnutie používateľa: **zmiešavače sa starajú len o vodu do zón, TÚV sa vôbec nerieši.** Integrácia nevie, kedy TČ ohrieva TÚV alebo odmrazuje – predchádzajúce riešenie to len odhadovalo z teploty akumulačky.
- Odstránené: držanie zmiešavača pri „studenom“ zdroji (0.1.6, zdroj < cieľ + 1 K) aj rozpracované držanie pri poklese pod nastavenie zdroja; text „(hot water, defrost?)“; výnimka v „zdroj nestačí“. Zmiešavač reguluje podľa prívodu vždy.
- Ostáva: kompenzácia zmeny teploty akumulačky (voda, ktorá do zmiešavača prichádza), ale len pri rozdiele zdroj − prívod **≥ 5 K** (predtým 2 K), aby pri blízkych teplotách nerobila veľké kroky. „Zdroj nestačí“ = zmiešavač 15 min naplno a prívod pod cieľom, bez ohľadu na príčinu.
- Otvorené: prestrelenie pri štarte okruhu so studenou vodou.

## 2026-10-13 – oprava: neprikázaný pohyb zmiešavača po výpadku dosky (0.1.8)
- Kontrola dňa (0.1.7): GF dvakrát zasiahla poistka „emergency stop, the relay ran too long“ (7:04, 18:48). Priebeh 18:45: krok „zatvor 2,5 s“ odoslaný práve pri výpadku dosky SA8R-011; zapnutie relé doručené oneskorene; pri konci kroku stav relé ešte „off“ → `ensure(False)` vypnutie nepošle; doska sa vráti s relé **on**; integrácia to brala ako pohyb, ktorý len sleduje → relé bežalo 142 s do poistky. GF zatvoril 75 → 0 %, prívod 35,4 → 31,5 °C. 7:02 to isté s otváraním (GF naplno).
- Oprava: (1) koniec pohybu **vždy pošle vypnutie** (`Relay.command`), nespolieha sa na stav; (2) relé, ktoré sa zapne, keď integrácia nerobí pohyb (a ovláda okruh), sa **hneď vypne** a zapíše („relay on without a command“) – predtým až pri ďalšom kroku a len ak relé nesledovala ako pohyb; (3) pohyb sa považuje za vlastný ešte pred odoslaním príkazu (zapnutie môže prísť okamžite).
- Ďalšie zistenia z dňa (neriešené): pri poklese zdroja k cieľu (ohrev TÚV) kompenzácia otvára veľkými krokmi, lebo `zdroj − prívod` je malé (18:27–18:31 F1 +~30 %), potom pri návrate zdroja zatvára; pri štarte okruhu so studenou vodou (F1 17:30, prívod 20 °C) dva kroky po 20 % a prestrelenie na +4,8 K. Upozornenie „zdroj nestačí“ sa objavilo (GF 7:17–7:45), držanie pri studenom zdroji tiež (6:29, 8:49, 18:30).
- Testy: 192.

## 2026-10-13 – upozornenie „zdroj nestačí“ podľa skutočnosti
- Po nasadení 0.1.6: GF na 100 %, prívod 39,5 °C pri cieli 40,3 °C, nádrž 44 °C nastavená na 45 °C – rezerva podľa nastavenia 4,7 K, ale pri plne otvorenom zmiešavači je prívod ~4,5 K pod nádržou. Prah 2 K podľa nastavenia nestačí.
- Doplnené: keď je zmiešavač **naplno (≥ 99 %)** a prívod je **pod cieľom o viac ako hysterézu dlhšie ako 15 min** (`STARVED_AFTER`), pri kúrení s požiadavkou, a zdroj **nie je** chvíľkovo studený (ohrev TÚV/odmrazovanie sa nepočíta), Aktivita zapíše „zdroj nestačí“ aj s teplotou a nastavením zdroja; keď sa prívod vráti k cieľu (alebo skončí požiadavka), zapíše „zdroj opäť stačí“. Atribút `source_not_enough` na polohe zmiešavača.
- Funguje v každom dome bez ladenia prahu. Upozornenie podľa nastavenej teploty (2 K) ostáva.
- Krok 2 (riadenie cieľa TČ) zatiaľ vynechaný – rozhodnutie používateľa. Testy: 191.

## 2026-10-13 – zdroj pozná svoju nastavenú teplotu (krok 1)
- Používateľ: treba zahrnúť cieľ ohrevu tepelného čerpadla – `climate.aux_cloud_…_heat_pump_central_heating` má cieľ 45 °C (eco), max 64, krok 1, dá sa nastavovať.
- Zdroj má nepovinné pole **Nastavená teplota** (`setpoint_entity`: climate → jeho cieľová teplota, inak number/input_number/sensor). Entita `sensor.<zdroj>_set_temperature`; atribút `source_headroom` na cieľovej teplote vody okruhu.
- **Upozornenie v Aktivite** (pri cieľovej teplote vody okruhu): keď okruh pri kúrení s požiadavkou chce vodu menej ako `SOURCE_HEADROOM` = 2 K pod nastavenou teplotou zdroja, a keď to opäť stačí.
- **Zmiešavač neotvára pri studenom zdroji:** keď je zdroj teraz chladnejší ako cieľ + 1 K (ohrev TÚV, odmrazovanie), neotvára ani podľa prívodu, ani podľa kompenzácie zdroja; zatvárať smie. Aktivita: „holding – the source … is too cold for the target …“. Proti prestreleniu po návrate tepla (F1 +5 K v noci 12./13. 10.).
- Krok 2 (integrácia nastavuje cieľ TČ = najvyšší cieľ okruhov + rezerva, samostatný prepínač, predvolene vypnutý) – čaká na súhlas.
- Testy: 188.

## 2026-10-13 – vyhodnotenie noci s kompenzáciou zdroja (0.1.5, 12. 10. 21:40 – 13. 10. 5:28)
- **Celkovo (s požiadavkou):** GF |odch.| 0,99 K, v ±0,5 K 45 %, ±1 K 72 %, min −5,3 K; F1 |odch.| 1,00 K, ±0,5 K 52 %, ±1 K 72 %, −9,6/+5,1 K. Zopnutia GF 8,3/h, F1 15,6/h.
- **Veľké odchýlky spôsobil zdroj, nie regulácia:**
  - Ohrev TÚV tepelným čerpadlom (22:10–22:30, 2:25–2:40; TÚV 40 → 47 °C): akumulačka klesla na 33–37 °C, oba zmiešavače naplno, prívod pod cieľom; po návrate zdroja prestrelenie F1 až +5 K.
  - 5:10–5:20 pravdepodobne odmrazovanie (výstup TČ 39 °C pri 5 °C vonku).
  - **GF potrebuje takmer všetko teplo:** cieľ 36,8 → 40,0 °C (vonku 9 → 5 °C), akumulačka 43–47 °C; zmiešavač 80–100 %, 35 % času naplno a pod cieľom. GF termostat je virtuálny s pevnou izbovou teplotou 15 °C → GF kúri stále.
- **Keď bolo z čoho regulovať** (zdroj ≥ cieľ + 3 K, zmiešavač nie naplno): GF |odch.| 0,57 K, ±0,5 K 53 %, ±1 K 89 %; F1 0,57 K, 60 %, 83 %. To je **približne rovnako ako večer bez kompenzácie** (0,57–0,76 K, 41–55 %) – simulácia (97 % v ±0,5 K) sa nepotvrdila. Kompenzácia ide správnym smerom (napr. 23:10–23:30 zdroj −3,3 K → GF prívod −1,5 K namiesto ~−2,6 K bez nej), ale nestačí.
- Otvorené / návrhy: (1) požiadavka na zdroj – nastavovať teplotu vody TČ podľa najvyššieho cieľa okruhov + rezerva; (2) pri slabom zdroji (zdroj < cieľ + rezerva, napr. ohrev TÚV) nenaháňať naplno, aby po návrate zdroja neprestrelilo; (3) rozobrať časovanie senzora nádrže voči prívodu, prečo kompenzácia nestačí; (4) GF krivka/termostat – overiť, či GF naozaj potrebuje 40 °C.

## 2026-10-12 – Aktivita vysvetľuje rozhodnutia zmiešavača; prehľadové senzory ako entity
- Používateľ chce v Aktivite vidieť, **prečo** sa deje, čo sa deje. Doteraz pri zmiešavači len „open 4 % (target 36.8, supply 35.9)“.
- Každý pohyb má dôvod (`MixerAction.why` + hodnoty) a preložený text (`core/texts.mixer_text`): prívod pod/nad cieľom o koľko, zdroj klesol/stúpol z → na a prívod sa drží, okruh nemá požiadavku, dotlak na doraze (prívod stále pod/nad cieľom), dotlak zatvoreného zmiešavača.
- Aj **prečo stojí** (`hold_reason`): prívod v pásme hysterézy, prívod sa už sám blíži k cieľu (trend), chýba teplota prívodu / cieľ. Zapíše sa len pri zmene dôvodu; čakanie po pohybe sa nezapisuje (je po každom pohybe).
- Prehľadové senzory (Zobrazované senzory) majú na zariadení Climate Circuits vlastné entity `sensor.climate_circuits_<názov>` s hodnotou a jednotkou zdrojovej entity; v atribútoch režimu ostávajú.
- Testy: 184.

## 2026-10-12 – zdroj tepla ako samostatná časť integrácie
- Používateľ: akumulačka je spoločný zdroj pre oba okruhy, nemá sa nastavovať pri každom okruhu. Pre univerzálnosť zvolené: **zdroj ako vlastný config subentry** (`source`) s vlastným zariadením; okruh si zdroj vyberie, pri jedinom zdroji ho dostane automaticky.
- Zvažované a zamietnuté: zdroj v nastaveniach domu + výnimka v okruhu (jednoduchšie, ale dva zdroje by boli výnimkou, nastavenia domu by sa miešali s nastaveniami zariadení a požiadavka na zdroj by nemala kam prísť).
- Viac nádrží v praxi: dve za sebou (= jeden zdroj), nádrž na chladenie, dva zdroje pre rôzne okruhy; TUV bojler zdrojom okruhov nie je.
- Pole okruhu `source_sensor` (0.1.3) zostáva len ako dočasná náhrada, z formulára zmizne. Pre dom: zdroj „Akumulačná nádrž“ = `sensor.gf_watertank_up_temperature`, okruhy bez vlastného výberu.

## 2026-10-12 – regulácia zmiešavačov podľa teploty zdroja (akumulačná nádrž)
- **Večer po nasadení 0.1.2:** zopnutí ~10–14/h (predtým ~75/h), prívod v ±1 K 77–88 % času, priemer presne na cieli. Zostávajúce vlnenie ±1 K s periódou ~25 min (prepady až −2,6/−3,0 K) **spôsobuje zdroj**: horná časť akumulačky kolíše 41–48 °C v rytme cyklov tepelného čerpadla a prívod ho s oneskorením kopíruje. Oba okruhy (F1 aj GF) sú **radiátory** (nie podlahovka – opravený predpoklad), takže prepady sú citeľnejšie.
- **Rozhodnutie používateľa:** vidieť teplotu v akumulačke a riadiť podľa nej zmiešavače.
- Riešenie: nepovinný vstup okruhu `source_sensor` (*Source temperature*). Pri zmene zdroja o dT zmiešavač **hneď** (aj počas čakania na ustálenie) pohne o `dp = −p·(1−p)·dT / (zdroj − prívod)` – z modelu miešania `prívod = spiatočka + (zdroj − spiatočka)·p`, bez senzora spiatočky. Menej ako 2 % sa nechá spätnej väzbe; zdroj menej ako 2 K nad prívodom sa nekompenzuje; len pri kúrení. Referencia = teplota zdroja pri poslednom pohybe; pri výpadku senzora sa zahodí a po návrate začne odznova (bez skoku). Bez senzora sa správa ako doteraz.
- Teplota zdroja je atribút `source_temperature` na `sensor.<okruh>_mixer_position`.
- Simulácia s cyklovaním zdroja 41→48→41 °C / 25 min, oneskorením 60–120 s a zotrvačnosťou 120–240 s: bez zdroja 12–15 pohybov/h, |odch.| 0,5–0,7 K, v ±0,5 K 34–50 % (zhoduje sa s domom); **so zdrojom 15–21 pohybov/h, |odch.| ~0,25 K, v ±0,5 K 97–100 %**, aj keď senzor nádrže mešká 2 min za vstupom zmiešavača.
- Testy: 173. Pre dom: oba okruhy nastaviť na `sensor.gf_watertank_up_temperature`.

## 2026-10-12 – ochranná doba po štarte, nasadzovanie cez HACS
- Pri reštarte HA 12:49 integrácia vypla bežiace GF čerpadlo: vyhodnotila skôr, ako sa načítal termostat GF („no demand“), relé sa po pripojení dosky hneď vyplo a po objavení požiadavky čerpadlo čakalo znova 180 s. Rovnako by mohla zbytočne zavrieť zmiešavač.
- Oprava: `START_GRACE` = 90 s po štarte integrácie chýbajúca požiadavka nevypína bežiace čerpadlo a nezatvára zmiešavač. Keď sa požiadavka objaví, bežiace čerpadlo pokračuje bez čakania. Testy: 170.
- **Nasadzovanie odteraz cez HACS** (návrh používateľa): commit → push → zvýšená verzia v `manifest.json` + tag → release na GitHube → update v HACS. Nie ručne cez File editor. Verzia 0.1.1 (regulácia zmiešavačov) bola ešte nahratá ručne a tag `v0.1.1` je pushnutý.

## 2026-10-12 – zmiešavače kmitajú (zistenie z prvej noci kúrenia)
- GF (kúri celú noc, cieľ 32–39 °C): prívod kmitá ±1,5–2,5 K okolo cieľa s periódou ~10–12 min, poloha medzi ~15 a 75 % (ráno 42–100 %). Relé zopína **~75× za hodinu** (oba smery), teda ~1 800 štartov motora za deň.
- F1 počas požiadavky (5:38–8:53) rovnako, ~95 zopnutí za hodinu.
- Príčina: regulácia robí krok (5–10 %, 7,5 s pri zdvihu 125 s) **každých 30 s**, ale teplota za zmiešavačom reaguje až po ~1,5–2,5 min (dopravné oneskorenie vody + senzor). Kým sa prejaví prvý krok, urobí ďalšie 4–5 → prestrelí → to isté opačným smerom (limitný cyklus).
- Popri tom: zatvorený zmiešavač bez požiadavky dostáva dotlak 2 s **každých 10 min** (F1 celú noc 6×/h) – zbytočné opotrebenie.
- **Nová regulácia (schválená, `core/mixer.py`):**
  - po pohybe čaká **čas ustálenia** (nové pole okruhu *Mixer settle time*, predvolene 150 s), kým zmenená voda dotečie k senzoru;
  - **nerobí krok, ak teplota prívodu už sama smeruje k cieľu** a podľa trendu (posledné 2 min) ho dosiahne do času ustálenia;
  - krok úmerný odchýlke: 4 % zdvihu na 1 K, najmenej 2 %, najviac 20 %;
  - zatvorený zmiešavač bez požiadavky dostane dotlak najviac raz za 6 h (na doraze počas regulácie ostáva 10 min).
- Overené simuláciou okruhu (dopravné oneskorenie 60–150 s, zotrvačnosť senzora 40–90 s, kolísanie zdroja). Stará regulácia v simulácii reprodukuje stav z domu (84–99 zopnutí/h, kmit ±2,5 K); nová **3–5 zopnutí/h, ±0,7 K**. Skok cieľa o 5 K dobehne za ~12 min bez prestrelenia. Pri 3× citlivejšom okruhu (zdroj 60 °C) nová ±0,8 K, stará ±7–14 K. Zvažované nastavenia: zisk 2–5 %/K, krok 10–25 %, čakanie 120–180 s; zvolené 4 / 20 / 150.
- Popri tom opravené:
  - **čerpadlo po dobehu znova naskočilo** (F1 8:56 a 8:59): po skončení dobehu sa vyslalo vypnutie, ale kým relé hlásilo `on`, ďalšie vyhodnotenie (o 6 ms) začalo nový dobeh. Dobeh teraz začne len po požiadavke, počas ktorej čerpadlo bežalo (nie po protáčaní ani pri nepotvrdenom vypnutí);
  - `binary_sensor.<okruh>_pump` bol pri každom výpadku dosky na ~0,3 s `unknown`: počas výpadku kratšieho ako 5 s ukazuje posledný známy stav relé (`Relay.shown`). Konštanta `MIXER_RELAY_GRACE` premenovaná na `RELAY_GRACE`.
- Testy: 168. Nasadenie a overenie na reálnej noci čaká.
- **Nápad používateľa – samoučenie:** integrácia by si z vlastných pohybov zmerala oneskorenie (za koľko s sa teplota pohne po kroku) a citlivosť (K na % zdvihu) a podľa toho nastavila čas ustálenia a veľkosť kroku. Zatiaľ nerobené; najprv overiť túto verziu v dome.

## 2026-10-11 – zverejnenie na GitHube
- Repo `github.com/misevcik/ha-climate-circuits`, **public** – HACS súkromné repá nepodporuje, inštalácia pôjde cez HACS (Custom repository).
- Pred prvým pushom **zahodená lokálna história** (35 commitov) a nahradená jedným commitom `Climate Circuits 0.1.0`. Z dokumentov odstránené ID tepelného čerpadla v AUX cloude, IP reléovej dosky a ID config entry v HA. Autor commitov ostáva `misevcik@gmail.com` (rozhodnutie používateľa).
- Stará história je zálohovaná lokálne v `~/work/ha-climate-circuits-history.bundle` (nie na GitHube). **Hashe commitov uvedené v starších záznamoch tohto denníka sú len v tejto zálohe.**
- Prístup: SSH kľúč `~/.ssh/github_ed25519`, remote `origin` = `git@github.com:misevcik/ha-climate-circuits.git`.

## 2026-10-11 – voliteľný homing zmiešavačov pri štarte HA
- Otázka používateľa: „pri reštarte by sa mali vždy zahomovať?“ Doteraz sa pri štarte homovalo len pri neznámej polohe (uložená poloha sa prevezme). Homing trvá jeden zdvih (~125 s) a zatvorí prívod, preto nie vždy.
- Nové nastavenie domu `protection.home_mixers_on_start` (**Homovať zmiešavače pri štarte HA**), predvolene vypnuté. Zapnuté: pri štarte Home Assistanta sa uložená poloha zahodí a zmiešavač sa ~30 s po štarte zahomuje (len okruh, ktorý integrácia ostro ovláda). Pri reloade integrácie (zmena nastavení) nie – rozlišuje sa podľa `hass.is_running` pri vytvorení `House`.
- Zvažovaná alternatíva: homovať len po dlhšom výpadku HA (napr. > 30 min) – zatiaľ nerobené.
- Testy: 161 (3 nové). Nasadenie čaká.

## 2026-10-11 – zmiešavač prežije krátky výpadok relé
- Relé, ktoré je počas pohybu zmiešavača `unavailable`, sa toleruje `MIXER_RELAY_GRACE` = 5 s (doska SA8R-011 vypadáva ~20× denne na ~0,3 s). Vráti sa `on` → pohyb sa počíta ďalej od pôvodného štartu; vráti sa `off` → pohyb končí v čase návratu (chyba ≤ dĺžka výpadku). Poloha sa zahodí (→ homing) až keď je relé preč dlhšie ako 5 s.
- Oprava popri tom: návrat relé `off` po výpadku v kľude už neprepíše `last_move`. Predtým každý výpadok vyzeral ako pohyb, takže protáčanie zmiešavača po 7 dňoch nečinnosti by sa pri ~20 výpadkoch denne nikdy nespustilo.
- Relé, ktoré stálo a po výpadku sa vráti `on`, sa berie ako skutočný štart (niekto ho zapol počas výpadku).
- Testy: 158 (3 nové: výpadok v kľude nie je pohyb, krátky výpadok počas pohybu, návrat `off` po výpadku; test straty relé čaká 5 s). Nasadenie na HA čaká.

## 2026-10-09 – výpadky reléovej dosky SA8R-011 (`unavailable`)
- Doska (ESPHome, `sa8r-011.yaml`, ESP32 + ethernet JL1101, pevná IP s DHCP rezerváciou) je ~20–25× denne na zlomok sekundy `unavailable` (celé zariadenie naraz, ~0,3 s).
- **Doska nereštartuje:** uptime rastie bez prerušenia (~8 dní), `api: reboot_timeout: 0s`. Heap ~319 KB, loop time 25 ms – v poriadku. Ide o krátky výpadok ethernet/API spojenia, nie o pád.
- **Nesúvisí so spínaním relé (podozrenie na zlý HW návrh vyvrátené):** za 40 h 42 výpadkov oproti 479 zopnutiam cirkulačného relé; **0 výpadkov do 5 s od zopnutia**, medián vzdialenosti 112 s, nikdy sa počas výpadku nezmenil stav relé. Kontrolované proti najčastejšie spínanému relé (cirkulácia); zmiešavače v tom čase skoro stáli.
- IP konflikt vylúčený (DHCP rezervácia na routeri).
- **Zmena:** `logger: level` DEBUG → INFO (menej prevádzky cez API). Súbor upravený cez File editor; **flash (OTA) spustí používateľ** v ESPHome.
- **Kontrola konfigurácie vs. oficiálna** ([ESPHome Devices: Dingtian DT-R008](https://devices.esphome.io/devices/dingtian-dt-r008/)): v jadre ESPHome natívna podpora nie je, oficiálna stránka používa externý `dtr0xx_io` (kecajtop), doska beží na jeho forku `lucize` (pripnutý commit „convert to polling“). Ethernet (JL1101, piny 23/18, clk GPIO17 out, power 0, phy 1), piny posuvných registrov, UART 1/3 s `logger baud_rate: 0` a RS485 TX enable GPIO33 – v poriadku.
- Mapovanie relé: R1 cirkulácia TÚV, R2 F1 zatvor, R3 F1 otvor, R4 GF otvor, R5 GF zatvor, R6 voľné, R7 F1 čerpadlo, R8 GF čerpadlo.
- **Rozhodnutie používateľa: firmvér bez `interlock`** – doska ostáva bez riadiacej logiky, blokovanie smerov zmiešavača rieši iba integrácia (jedno miesto, viditeľné v Aktivite, platí aj pre iné domy). Ak bude treba poistku nezávislú od softvéru, spraví sa v zapojení (smer cez NC kontakt opačného relé), nie vo FW. Pozn.: interlock 7↔8 z oficiálnej šablóny by tu blokoval dve čerpadlá.
- **Upravené v `sa8r-011.yaml`** (File editor, overené na serveri): `logger` INFO, `use_input: false` na hube `dtr0xx_io` (podľa kódu pripnutej verzie: `update()` sa vtedy hneď vráti, relé sa zapisujú len pri príkaze, RCK latch ostáva), `restore_mode: ALWAYS_OFF` na všetkých 8 relé. Nič z toho nevysvetľuje výpadky API.
- **Flashnuté 2026-10-09 18:32** (OTA, používateľ). Doska nabehla, všetky relé `off`, teploty z modbusu sa vrátili, integrácia bez straty polohy (zmiešavače stáli, 0 %, `idle`), cirkulácia správne `stopped` pri 36,0 °C. Loop time po štarte 66 ms (predtým stabilne 25 ms) – overiť, či sa ustáli; zajtra porovnať počet výpadkov `unavailable` s ~22/deň pred zmenou. Varovania kompilátora (`minimum_chip_revision`, `sram1_as_iram`) sú len optimalizácie, netreba.
- Otvorené: zostávajúce podozrenie je ethernet PHY/kábel/port switcha. Na strane integrácie navrhnutý debounce – krátky `unavailable` (< 5 s) počas pohybu zmiešavača ignorovať, aby blip nespustil zbytočný homing (čaká na súhlas).

## 2026-10-08 – regulácia cirkulačnej teploty TÚV: nová vs. stará

Porovnanie na žiadosť používateľa.

**Predtým** – `automation.water_heating_cycle`, spúšťač každých 10 s, jediná podmienka: `teplota < (threshold − delta)` → zapni, inak vypni. Pri 37 / 1 to bol **jediný bod prepínania na 36 °C bez pásma** (threshold 37 sa ako bod vypnutia reálne nepoužil).

**Teraz** – [core/circulation.py](custom_components/climate_circuits/core/circulation.py), skutočná hysteréza: zapni pod `threshold − delta` (36), vypni pri `threshold` (37), v pásme 36–37 drž predošlý stav. Udalosťami riadené, pozná suchý beh / vypínač cirkulácie, 60 s odklad po štarte, stav v Aktivite (`cold`/`warming`/`reached`/`waiting`). Relé je pamäť hysterézy (suchý beh zrkadlí cudzí pohon).

**Postreh používateľa (z grafu): predtým to bolo presnejšie.** Potvrdené dátami z histórie:
- Stará regulácia (6.–8. 10.): teplota držaná tesne okolo 36 °C (priemer 35,6 °C, min/max 33,3/37,3), ale **~8,6 štartov čerpadla za hodinu** (460 štartov za 53,8 h) – krátke cyklovanie okolo jedného bodu.
- Nová regulácia: pásmo 1 K (36–37) → **výrazne menej štartov** (od zapnutia integrácie čerpadlo nemuselo naštartovať), ale teplota kolíše v celom pásme → **menšia presnosť držania teploty**.

Je to klasický kompromis hysterézy: užšie pásmo = presnejšia teplota, ale viac štartov a opotrebenia; širšie pásmo = menej štartov, väčší rozkmit. Stará automatizácia mala pásmo prakticky nulové (presné, ale cvakalo).

**Zvolené nastavenie (používateľ, 2026-10-08 večer):** `threshold = 36`, `delta = 0,5` → pásmo **35,5–36 °C**. Bod vypnutia 36 °C je rovnaký ako mala stará automatizácia, ale s malým pásmom 0,5 K proti cvakaniu. Aplikovalo sa za behu bez reštartu (tuning).

**Overené 2026-10-09:** pásmo funguje, teplota sa drží okolo 36 °C. Počet štartov čerpadla klesol z pôvodných ~8,6/h na **~4,8/h** (~85 štartov za 18 h), teda zníženie o ~45 % pri podobnej presnosti. Stále cykluje ~každých 5 min (úzke pásmo 0,5 K, slučka chladne rýchlo). Ďalšie zníženie štartov = širšie pásmo (delta 0,8–1,0) za cenu väčšieho rozkmitu — ponechané na používateľovi. Zatiaľ ostáva 0,5.

**Riešenie/ladenie:** presnosť sa dá vrátiť znížením `delta` v nastaveniach domu (sekcia TÚV). Napr. `delta = 0,3` dá pásmo 36,7–37,0 → tesnejšie držanie okolo 37 °C za cenu častejších štartov; `delta → 0` je de facto správanie starej automatizácie. Bod vypnutia je teraz `threshold` (37), nie `threshold − delta` (36) ako predtým, takže slučka sa drží o ~1 °C teplejšia. **Otvorené: nechať používateľa doladiť `delta` podľa toho, čo preferuje (presnosť vs. opotrebenie čerpadla).**

## 2026-10-08 – stav zmiešavača
- Na stránke zariadenia (F1, GF) nie sú vidieť atribúty, preto je stav zmiešavača aj samostatná entita: `sensor.<okruh>_mixer_state` (enum `idle`, `opening`, `closing`, `homing`, `unknown`) popri `sensor.<okruh>_mixer_position` (%). Atribút `movement` na polohe ostáva. Spolu 2 entity na okruh. Homing sa hlási aj v Aktivite.
- Dashboard: karta „Mixer“ ukazuje polohu a `movement`; k nej pribudne aj karta stavu.

## 2026-10-08 – plány kúrenia už integrácia neriadi
- Pole „Plány kúrenia“ (`schedule_switches`) a ich zapínanie/vypínanie pri zmene režimu sú **zrušené**. Používateľ: plány môže riadiť iná integrácia, preto ich integrácia nemá ovládať; kto chce, spraví si automatizáciu.
- Dôsledok: po vypnutí `HVAC Mode Switch` nikto neprepína `switch.schedule_*` s režimom. Pri chladení by plán mohol poslať kúrenárskym termostatom `heat`; integrácia ho po zapnutí znova vypne (záznam „stray“ v Aktivite), ale je lepšie plány pri chladení vypínať vlastnou automatizáciou.
- Uložené `schedule_switches` v options sa ignorujú.

## 2026-10-08 – ostrý beh F1 aj GF
- Používateľ vypol `On Obehovky Temperatures Change`, `Control Obehovky`, `HVAC Mode Switch`, `Water Circulation Cycle` a `Mixers Homing Guard`. Zapnuté `switch.f1_control_pump_and_mixer` aj `switch.gf_control_pump_and_mixer`; integrácia riadi čerpadlá, zmiešavače, cirkuláciu TUV aj prepínanie termostatov.
- Prvé ostré príkazy overené v logbooku (GF zmiešavač zatváraný pri nulovej požiadavke).
- Otvorené: `OnHomeAssistantStarted` ostáva zapnutá (homing pri štarte HA) – odporúčané vypnúť; F1 minimum krivky 23 °C; ochrana pred mrazom; časovač pre okruh bez zón.

## 2026-10-08 – GF termostat ako zóna prízemia
- GF nemá zóny, takže integrácia považovala požiadavku za stálu a chcela riadiť aj ručné čerpadlo. Riešenie: virtuálna zóna `climate.gf_thermostat` (generic thermostat, režim kúrenie/vypnuté), ovláda ju používateľ ručne.
- Pomocné entity (vytvorené cez MCP): `input_number.gf_room_temperature` (stále 15 °C, „prízemie je chladné“), `sensor.gf_room_temperature_sensor` (template z neho), `input_boolean.gf_thermostat_heater` + `switch.gf_thermostat_heater_switch` (prázdny spínač, nič skutočné nespína).
- `climate.gf_thermostat` pridaný do okruhu GF ako kúrenárska zóna; cieľ 21 °C, režim zatiaľ `off`. Kúriť dole = prepnúť termostat na `heat`.
- `switch.gf_control_pump_and_mixer` zapnutý. GF čerpadlo (`relay_8`) odteraz riadi integrácia podľa termostata.
- Čaká sa na vypnutie `On Obehovky Temperatures Change` (používateľ), kým zmiešavače GF aj F1 riadi ešte aj starý skript.

## 2026-10-08 – prechod na ostrý beh (čiastočný)
- Zapnutý `switch.climate_circuits_control_equipment` (17:3x). Ostro: cirkulácia TUV a prepínanie termostatov pri zmene režimu.
- Vypnuté staré automatizácie: `water_heating_cycle`, `hvac_mode_switch`, `control_obehovky`.
- **Nedokončené:** `automation.on_obehovky_temperatures_change` volá `script.mixerautomation` pre GF aj F1 zmiešavač. Úprava (vyhodiť druhú akciu – F1) bola zamietnutá oprávnením, takže zostala. Kým sa to nezmení, `switch.f1_control_pump_and_mixer` ostáva vypnutý (inak by F1 zmiešavač riadili dva regulátory) a **F1 čerpadlo nikto neriadi** (`control_obehovky` je vypnutá).
- Návrat späť: vypnúť `control_equipment`, zapnúť `water_heating_cycle`, `hvac_mode_switch`, `control_obehovky`.
- GF zostáva na starej regulácii zmiešavača; `switch.gf_control_pump_and_mixer` vypnutý (čerpadlo GF zapína používateľ ručne).

## 2026-10-07 – čerpadlá, zmiešavače a ochrany (príprava na ostrý štart)
- Začína sa vykurovacia sezóna, preto sa míľnik 2 robí hneď. Výstupy ostávajú za `control_equipment`; bez neho sa všetko iba ukazuje (dry run) v Aktivite.
- **Dva zapínače, nie tri:** globálny `control_equipment` ovláda všetko (cirkulácia TUV, prepínanie termostatov, čerpadlá, zmiešavače). `hot_water_circulation_enabled` iba povoľuje/zakazuje cirkuláciu, nie je to „ostrý/skúšobný“ prepínač.
- **Čerpadlo okruhu** (`core/pump.py`, `outputs.py`): štart po 180 s požiadavky (ventily zón sa otvoria), dobeh 180 s iba pri kúrení, pri chladení vypnúť hneď. Entita `binary_sensor.<okruh>_pump` (stav = skutočné relé, atribúty: dôvod, čo chce integrácia, či je ovládané).
- **Zmiešavač** (`core/travel.py`, `MixerController`): poloha sa počíta z behu relé (preberané z `cover_time_based`/xknx, MIT), sleduje relé aj keď ho ovláda iný (dry run ukáže, čo by urobila regulácia). Regulácia po 30 s, krok 5–10 %, hysteréza, dotlak 2 s, homing pri neznámej polohe 30 s po štarte.
- **Bezpečnosť zmiešavača:** nikdy obe relé naraz, strážca max. doby behu (dráha + 2 s + 15 s), relé zapnuté bez príkazu sa vypne, pri vypnutí integrácie/HA sa relé vypnú, poloha sa ukladá.
- **Potvrdzovanie povelov:** po príkaze sa overí, že entita naozaj zmenila stav; opakuje sa po 10 s, po 3 pokusoch jedno hlásenie v Aktivite, po 5 min nový pokus.
- **Ochrany:** pauza kúrenie ↔ chladenie (60 min, nie pri návrate do predošlého režimu; prežije reštart), kondenzácia (stop pod rosný bod + 2 K, uvoľnenie od +3 K a po 5 min; bez vlhkosti sa chladenie neblokuje inak než hlásením „bez rosného bodu“ = chladenie sa nespustí), protáčanie čerpadla (60 s) a zmiešavača (homing) po 7 dňoch nečinnosti.
- **Nie je urobené:** ochrana pred mrazom (potrebuje rozhodnutie, čo presne ovládať).
- Tolerancia 60 s pri nedostupnom senzore cirkulácie po štarte HA – hotovo.
- **Zapínač na okruh** (`switch.<okruh>_circuit_control`, predvolene vypnutý, uložený): čerpadlo a zmiešavač okruhu sa ovládajú iba pri zapnutom `control_equipment` **aj** zapnutom zapínači okruhu, takže sa dá spustiť napr. len F1. Cirkuláciu TUV povoľuje `hot_water_circulation_enabled`.
- **GF čerpadlo** (`relay_8`) ostáva v podokruhu GF (rozhodnutie používateľa). Integrácia ho neovláda, kým je vypnutý `switch.gf_circuit_control`; čerpadlo zapína ručne. Časovač pre okruh bez zón – neskôr.
- Pred ostrým zapnutím: GF čerpadlo (`relay_8`) nemá dnes majiteľa a je vypnuté – z podokruhu GF ho odstrániť; min krivky F1 17,5 °C (cieľ 28,2 °C vs. 35,0 °C v starej šablóne) potvrdiť.
- Rozhodnutia o pauze a protáčaní sú nastaviteľné v options domu (sekcia Ochrany), časy čerpadla vo výstupoch okruhu.

## 2026-10-06 – ikona integrácie
- Od HA 2026.x môže vlastná integrácia dodať ikonu v priečinku `brand/` (`icon.png` 256 px, `icon@2x.png` 512 px; logo a tmavé varianty sa doplnia z ikony). Netreba PR do `home-assistant/brands`.
- Ikona: kruh napoly oranžový (kúrenie) a modrý (chladenie), biela ekvitermická krivka s bodom „teraz“ – rovnaké farby ako karta.
- Nasadenie: File editor cez `/api/save` ukladá len text, PNG sa cez MCP nedá nahrať. Nahrá sa ručne cez File editor (Upload) do `custom_components/climate_circuits/brand/`, neskôr príde s HACS automaticky. HA ju načíta po reštarte.

## 2026-10-06 – viditeľnosť okruhu a názvy v karte
- Okruh ukazuje **volajúce zóny** ako vlastnú entitu (stav = mená termostatov), nielen v atribútoch.
- **Poloha zmiešavača** sa zobrazuje v % ako entita okruhu. Kým integrácia nepočíta polohu sama (míľnik 2), číta ju z existujúcej `cover_time_based` entity (nové voliteľné pole „Mixer position“ vo výstupoch okruhu).
- Popisky v karte podľa želania: Room → Room Temp.:, Design outdoor → Min. External Temp.:, Design water → Water at Min. Ext. Temp.: (sk: Izbová tepl.:, Min. vonkajšia tepl.:, Voda pri min. vonk. tepl.:).
- Nasadenie počká, kým používateľ pridá ďalšie zmeny.

## 2026-10-06 – refaktor: menej kódu
- Na želanie: čo najmenej riadkov, bez zbytočných komentárov, bez obrázka krivky.
- **Zrušené:** `image.<okruh>_weather_curve`, `core/curve_svg.py`, body krivky (`curve_points`, atribút `curve`). Krivku kreslí karta sama z parametrov.
- Kľúče options a subentries sú v `settings.py` a `config_flow.py` ako reťazce namiesto ~50 konštánt `CONF_*`/`SECTION_*`; uložené dáta sa nemenia.
- Jedna základná trieda entít, jeden slovník textov na jazyk, spoločné pomocné funkcie v `house.py`.
- `core/mixer.py` ostáva (logika zmiešavača pre míľnik 2), iba zhustená.
- Validácia formulára pri viacerých chybách ukáže prvú, nie poslednú.
- Výsledok: 3 743 → 2 658 riadkov kódu (Python + karta), 118 testov, ruff OK. Prvý commit `2360205` obsahuje stav po refaktore.
- Pri nasadení zmazať na HA `image.py` a `core/curve_svg.py` a z registra entity `image.f1_weather_curve`, `image.gf_weather_curve`.

## 2026-10-07 – názvy entít cirkulácie TUV
- Názvy `sensor.hot_water_circulation` a `switch.hot_water_circulation` sa pliesli so skutočným čerpadlom (`switch.gf_heating_cycle_pump`).
- Premenované: `sensor.hot_water_circulation_state` („Circulation state“, rozhodnutie integrácie) a `switch.hot_water_circulation_enabled` („Circulation enabled“, povolenie, nie čerpadlo).
- Hysteréza cirkulácie berie pamäť zo skutočného stavu čerpadla, nie z vlastného posledného rozhodnutia (v dry run sa inak rozchádzala s čerpadlom, ktoré riadi stará automatizácia).
- Kľúče entít ostali (`circulation`, `circulation_enabled`), aby sa nevytvárali nové entity; ID entít v HA sa premenovali v registri.
- Otvorené: tolerancia 60 s pri nedostupnom senzore po štarte HA (zatiaľ sa pri štarte zapíše krátke „unavailable“).

## 2026-10-06 – prepínanie termostatov pri zmene režimu
- Požiadavka: pri zmene kúrenie ↔ chladenie sa termostaty opačného režimu musia **spoľahlivo vypnúť**. Preberá to integrácia od automatizácie `HVAC Mode Switch`.
- Dôvod prísnosti: kúrenárske aj chladiace termostaty zóny spínajú to isté zónové relé, aktívna smie byť iba jedna sada.
- Postup pri zmene režimu:
  1. Vypnú sa termostaty opačného režimu (pri `off` všetky).
  2. Termostaty nového režimu sa zapnú až keď **všetky** opačné hlásia `off`.
  3. Pri prechode do kúrenia sa zapnú plány (Climate Scheduler); mimo kúrenia sa držia vypnuté.
- **Stráženie:** termostat opačného režimu, ktorý sa neskôr zapne (plán, človek), sa vypne a zapíše do Aktivity.
- Povel sa opakuje každých 30 s, po 3 neúspešných pokusoch sa chyba zapíše do Aktivity a nová sada sa nezapne.
- Termostat v oboch zoznamoch (jedna `climate` na heat aj cool) sa nevypína, iba prepne režim.
- Bez zdroja režimu (`default`) sa termostaty neprepínajú. Zmena počas výpadku HA sa dobehne po štarte (porovnáva sa s uloženým posledným režimom).
- Iba pri zapnutom `control_equipment`, inak dry run so záznamom v Aktivite. Nastavenie: sekcia domu „Zone thermostats“ (zapnuté predvolene, zoznam plánov).
- Kód: `core/zones.py`, `ZoneSwitcher` v `house.py`; 126 testov.

## 2026-10-05 – cirkulácia TUV v integrácii (zmena rozsahu)
- Pôvodne „TUV nerieši“. Teraz integrácia preberá **cirkulačné čerpadlo TUV** (dnes automatizácia `automation.water_heating_cycle` „Water Circulation Cycle“, každých 10 s).
- Dnešná logika: zapni, ak cirkulácia < prah − delta, inak vypni (`input_number.cfg_circular_temperature_threshold` = 37, `cfg_circular_pump_delta` = 1, `switch.gf_heating_cycle_pump`, `sensor.gf_heating_cycle_temperature`). Okolo 36 °C čerpadlo cvaká.
- **Nové: hysterézia.** Zapne pod prah − delta, vypne pri dosiahnutí prahu, medzi tým drží stav (37/1: zap < 36 °C, vyp ≥ 37 °C).
- **Nastavenie:** samostatné zariadenie „Hot water“ s entitami prah a delta (number), prepínač cirkulácie a senzor stavu s dôvodom. Prepínanie a dôvody idú do Aktivity.
- Modul je voliteľný (dom bez cirkulácie ho nezapne). Čerpadlo sa reálne spína iba pri zapnutom `control_equipment`, inak dry run, takže dnešná automatizácia môže bežať súbežne až do prepnutia.
- Prah a delta: zdroj pravdy sú options domu; zmena sa aplikuje bez reloadu (rovnako ako krivky).

## 2026-10-05 – krivka iba cez kartu, karta ako Lovelace resource
- Number entity parametrov krivky sú **zrušené** (na želanie: krivka sa nastavuje kartou). Karta volá entitnú službu `climate_circuits.set_curve` na `sensor.<okruh>_target_water_temperature` (`mode` heat/cool + zmenené parametre). Služba kontroluje min ≤ max a návrh vonku < izba, zapisuje do subentry, mení bez reloadu a každú zmenu zapíše do Aktivity.
- 25 osirelých `number.*_curve_*` zmazaných z registra.
- Karta sa registruje ako **Lovelace resource** (`/climate_circuits_frontend/climate-circuits-curve-card.js?v=<mtime>`), nie cez `add_extra_js_url`. Ten sa načíta pred výmenou registra custom elementov a karta sa potom nenašla.
- Na dashboard `lovelace-configuration` pribudol pohľad **Climate Circuits** (`/lovelace-configuration/climate-circuits`): dom (režim, stav, override, ovládanie zariadení) a F1/GF (stav, cieľ vody, karta krivky).

## 2026-10-05 – dokumentácia v Markdowne
- Všetky rozhodnutia, architektúra a podklady sa píšu do `.md` súborov v `documents/`, aby sa z nich dali generovať dokumenty (pandoc, MkDocs). Diagramy v Mermaid.
- Architektúra je v [architecture.md](architecture.md) podľa aktuálneho kódu, s označením Hotové / Plánované. Pôvodný dokument v Claude Docs (1. 10.) je zastaraný a ďalej sa neudržiava.
- Rozcestník: [README.md](README.md).

## 2026-10-05 – fyzikálna ekvitermická krivka kúrenia
- Lineárna krivka (dnešná šablóna používa `thermal_exponent = 1,3` ako lineárnu strmosť) nezodpovedá skutočnosti: s 1,3 K/K dosiahne max 50 °C už pri 0 °C vonku.
- **Kúrenie:** T_voda = izba + (T_návrh − izba) · φ^(1/n) + korekcia, kde φ = (izba − vonku) / (izba − vonku_návrh), orezané na [min, max].
  - Parametre: izba, návrhová vonkajšia teplota, návrhová teplota vody, exponent n (1,3 radiátory, 1,1 podlahovka), korekcia, min, max.
  - Krivka prechádza bodom (izba, izba) a návrhovým bodom; pri miernom mraze stúpa rýchlejšie, pri silnom sa ohýba (ako katalógové krivky).
- **Chladenie** ostáva lineárne (izba, strmosť, korekcia, min, max).
- F1: návrh −15 °C → 50 °C, radiátory, n = 1,3. GF rovnako, kým sa neupresní.
- Karta: pri kúrení sa ťahá návrhový bod (mení návrhovú teplotu vody) a bod izby (posúva celú krivku ako krivky 15/20/25 °C); pri chladení bod strmosti a korekcia. Čiary min/max v oboch.

## 2026-10-05 – Aktivita a interaktívna krivka
- **Všetko podstatné má byť vidieť v paneli Aktivita.** Integrácia zapisuje vlastné záznamy naviazané na svoje entity:
  - zmena režimu domu aj s tým, čo rozhodlo,
  - zmena stavu okruhu alebo zón, ktoré žiadajú teplo (s dôvodom),
  - zmena parametra krivky,
  - počiatočný stav po štarte.
  Cieľová teplota vody sa nezapisuje, mení sa príliš často.
- Nový senzor `sensor.<okruh>_state` (kúri / chladí / nečinný / vypnutý) s dôvodom a riadkom pre každú zónu.
- Oprava: pri štarte sa na chvíľu zapísal režim „Off“, lebo entity vznikli pred prvým vyhodnotením. Teraz sa vyhodnotí pred vytvorením entít.
- **Krivka:** kúrenie a chladenie v jednom grafe bolo mätúce, ostávajú oddelené. Integrácia prinesie **vlastnú kartu** `custom:climate-circuits-curve-card`:
  - prepínač Kúrenie / Chladenie, predvolene aktuálny režim,
  - ťahanie čiar max/min, bodu strmosti a otočného bodu (korekcia),
  - po pustení sa zapíšu number entity.
  Karta sa načíta automaticky (`add_extra_js_url`), z HACS sa nič neinštaluje.
- Obrázok `image.<okruh>_weather_curve` kreslí iba krivku aktuálneho režimu.

## 2026-10-04 – ekvitermická krivka ako obrázok a number entity
- Vstavané grafy HA majú na osi X čas, krivku (os X = vonkajšia teplota) nevedia. Plugin (ApexCharts) nechceme. Integrácia preto krivku kreslí sama ako SVG v `image` entite okruhu; zobrazí sa kliknutím na entitu, dashboard karta netreba.
- Kúrenie a chladenie majú **samostatné krivky** s vlastnými parametrami; v jednom obrázku sú len preto, že sa ich rozsahy (−20…20 °C a 20…40 °C) neprekrývajú. Aktívna je plnou farbou, druhá vyblednutá. Ak by to prekážalo, dá sa rozdeliť na dva obrázky.
- Parametre krivky sú `number` entity (5 pre kúrenie, 5 pre chladenie). Zdroj pravdy ostáva subentry okruhu; zmena čisto v krivkách sa aplikuje bez reloadu, iné zmeny reloadujú ako doteraz.
- Obrázok sa obnoví iba pri zmene parametrov, režimu, cieľa vody, vonkajšej teploty o 0,5 °C alebo rosného bodu.
- Dnešné `input_number.expected_room_temperature` / `thermal_exponent` / `thermal_correction` ostávajú iba pre starý template senzor.

## 2026-10-04 – prehľad režimu a krivky
- Senzor režimu ukazuje v atribútoch, čo rozhodlo: zdroj, stav a činnosť climate tepelného čerpadla, záložnú teplotu s prahmi, vonkajšiu teplotu a voliteľné „zobrazované senzory“ (nová sekcia domu `display.info_sensors`). U teba: TUV, cieľ TUV, zásobník TUV, výstup/spiatočka tepelného čerpadla, akumulačka výstup, priemer vonku 2 dni.
- Senzor cieľovej teploty vody okruhu má v atribútoch body krivky (`curve`: −20…20 °C pri kúrení, 20…40 °C pri chladení) a jej parametre, na graf v dashboarde.
- Graf krivky potrebuje kartu, ktorá kreslí X/Y (napr. ApexCharts z HACS); vstavané karty HA kreslia iba priebeh v čase.

## 2026-10-04 – nasadenie míľnika 1 v dome
- Nahraté cez app File editor (`/api/save`), bez GitHubu a HACS, kým nie je commit.
- Dom: zdroj `climate.heat_pump_central_heating`, záloha nádrž `sensor.gf_watertank_up_temperature` 28 / 22 °C, vonku `sensor.outside_temperature`, schopnosti heat + cool.
- F1: 8 kúrenárskych a 8 chladiacich termostatov (zoznamy z `cfg_f1_poziadavka`), 8 vlhkomerov z izieb, krivka kúrenia 22 / 1.3 / 35–50 °C, chladenia 24 / 0.5 / 18–22 °C (ako dnešná ekvitermika), výstupy relay_7, `switch.gf_mixer_up_open/close`, `sensor.gf_mixer_up_temperature`.
- GF: bez zón, relay_8, `switch.gf_mixer_down_open/close`, `sensor.gf_mixer_down_temperature`.
- Rozdiel oproti dnešku: krivka sa zatiaľ nastavuje v okruhu, nie z `input_number.expected_room_temperature` / `thermal_exponent` / `thermal_correction`. Zmena týchto helperov sa do integrácie neprenesie, kým nebudú number entity (míľnik 2).
- Pozor: worst-case rosný bod berie najvyššiu vlhkosť zo všetkých izieb vrátane kúpeľní, sprcha ho pri chladení dočasne zdvihne (konzervatívne).
- Oprava pre HA 2027.8: zariadenie okruhu cez `via_device_id`, HACS minimum 2026.8.0.

## 2026-10-04 – implementácia, míľnik 1
- Kód rozdelený na čisté jadro `core/` (bez importu HA, testované priamo) a HA vrstvu (`house.py`, entity, config flow). Vzor od Hydronicus.
- Míľniky: 1 = iba sledovanie (žiadne povely), 2 = výstupy a potvrdzovanie povelov, 2b = ochrany, 3 = okná.
- Regulácia zmiešavača zachováva dnešný `MixerAutomation`: krok `min(5 + round(|odchýlka|), 10) %`, hysteréza, otváranie znamená „viac“ aj pri chladení. Nové: dotlak na doraze najviac raz za 10 min, pri dosiahnutí dorazu dobeh 2 s.
- Záloha podľa vonkajšej teploty (pre kotly) medzi prahmi vracia `off`; záloha podľa nádrže medzi prahmi drží posledný režim.
- Rosný bod okruhu = rosný bod najvyššej teploty termostatov a najvyššej vlhkosti senzorov okruhu (konzervatívne, senzory nie sú párované po izbách).
- Preklady en + sk. Bez commitu, kým nepovieš.

## 2026-10-04 – čo preberáme z Hydronicus
Podklad: [hydronicus-porovnanie.md](hydronicus-porovnanie.md). Doplnené do architektúry, sekcia „Bezpečnosť a prevádzka“.

**Preberáme:**
- Dry run (`switch.<dom>_control_equipment`) a ozbrojovanie výstupov po jednom v options flow. Nahrádza jednorazový paralelný beh pri migrácii.
- Potvrdzovanie povelov podľa stavu entity, opakovanie (10 s → max 5 min), po 3 pokusoch Repair a stav `degraded`. Nepotvrdené vypnutie relé zmiešavača = neistá poloha → homing.
- Čerpadlo až keď požiadavka trvá dobu otvárania hlavíc (3 min), zdroj až po potvrdenom behu čerpadla, dobeh 3 min po kúrení.
- Pauza pri zmene heat ↔ cool (predvolene 1 h), návrat do posledného režimu bez pauzy.
- Ochrana pred mrazom (< 5 °C, +1 K) cez zapnutie kúrenárskeho termostatu zóny.
- Protáčanie: čerpadlá 1 min po 7 dňoch nečinnosti, zmiešavač homing po 7 dňoch bez pohybu.
- Kondenzácia: rosný bod zóny (najvyššia teplota + najvyššia vlhkosť), cieľ vody ≥ rosný bod + 2 K, blokovanie s hysteréziou 2/3 K, voliteľný kondenzačný spínač.
- Reštart HA neposiela povely, stav a časovače sa ukladajú a obnovia.
- Nový `sensor.<dom>_status` s atribútmi `proposed` a `reason`.

**Nepreberáme:** vlastné digitálne termostaty, ovládanie zónových ventilov (spína ich `generic_thermostat`), plant súbor v YAML, pravidlo „nedostupné okno = zatvorené“ (ostáva správanie Window Climate: nič nemení).
Prečo: nesedí s naším modelom, kde termostat ovláda hlavice a integrácia riadi okruhy.

**Overené (2026-10-04):** na poschodí má každá miestnosť vlhkomer, kondenzačná ochrana sa dá nasadiť.

## 2026-10-04 – okná a Window Climate
- **Jedna integrácia:** otvorené okno je súčasť novej integrácie ako modul, ktorý sa zapína a vypína v nastaveniach domu.
- Modul funguje aj v dome bez okruhov (iba termostaty / AC). Preberá funkcie Window Climate (zóny okien, oneskorenia, štítok, obnovenie režimu, logbook, notifikácie, hlas), každá funkcia je voliteľná.
- `ha-window-climate` sa do novej integrácie zlúči a po prechode sa odstráni.
- Názov integrácie: **Climate Circuits** (`climate_circuits`, repo `ha-climate-circuits`). Porovnanie s podobným projektom [Hydronicus](https://github.com/brumi1024/ha-hydronicus) v [hydronicus-porovnanie.md](hydronicus-porovnanie.md).

## 2026-10-04 – otvorené otázky z architektúry
- **Poloha zmiešavača:** integrácia ju počíta sama priamo nad relé. `cover_time_based` sa po prechode odstráni.
  Prečo: jednoduchšia ochrana motora (interlock, max doba zopnutia) a dotlak.
- **Dotlak na doraze (2 s impulz pri 0 % / 100 %):** najviac raz za 10 min, nie v každom 30 s cykle.
  Prečo: dnes ~2 880 spínaní denne na ventil. Spínanie relé zmiešavačov časovo sedí s výpadkami SA8R-011.
- **Otvorené okno:** rieši integrácia, okenné senzory per zóna pre kúrenárske aj chladiace termostaty.
  Skript `kurenie_pri_okne` sa po prechode odstráni.
- **Prepnutie režimu heat↔cool:** zapne celú sadu termostatov nového režimu, vypnuté zóny si nepamätá (ako dnes).

**Otvorené:**

## 2026-10-01 – architektúra a univerzálnosť
- Cieľ: custom integrácia pre ďalšie domy, nezávislá od typu zdroja tepla.
- Režim domu podľa poradia zdrojov: ručný prepínač → entita zdroja tepla → záložná teplota (nádrž / vonkajšia) → posledný režim.
- I/O dosky (SA8R-011) sú čisté remote I/O. Interlocky, max doba zopnutia a stav po reštarte rieši HA/integrácia, nie firmvér.
- Okruhy ako subentries, konfigurácia iba cez UI, distribúcia cez HACS.
- GF čerpadlo zatiaľ bez vlastníka (prízemie nemá zóny). V integrácii bude zapnuté pri režime heat/cool.

## 2026-09-29 – 2026-10-01 – úpravy v dnešnom dome (HA)
- `binary_sensor.cfg_f1_poziadavka` + `Control Obehovky` riadia F1 čerpadlo.
- `script.mixerautomation` s `demand_sensor`: bez požiadavky sa zmiešavač zatvorí.
- `script.homezmiesavace` + `Mixers Homing Guard`: príznak `cfg_mixers_are_homing` zostáva ako zámok.
- `sensor.cfg_hvac_mode` (heat/cool/off), dva zoznamy termostatov (kúrenie / chladenie).
- SA8R-011: statická IP, diagnostika, pripnutý `dtr0xx_io`, bez `web_server`. Výpadky pravdepodobne spôsobuje rušenie od spínania servopohonov, RC členy ešte nie sú osadené.

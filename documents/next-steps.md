# Ďalšie kroky

## Hotové
- [x] Návrh architektúry (2026-10-01)
- [x] Rozhodnuté otvorené otázky: poloha zmiešavača, dotlak, okno, prepnutie režimu (2026-10-04)
- [x] Okná ako zapínateľný modul, Window Climate sa zlúči (2026-10-04)

## Hotové – krivka (2026-10-04)
- [x] `image.<okruh>_weather_curve` (SVG kreslené integráciou, otvára sa kliknutím na entitu) a 10 `number.<okruh>_heating_curve_*` / `cooling_curve_*` na okruh. Zmena parametra sa zapíše do subentry a prejaví bez reloadu. Nasadené, overené v dome (F1 strmosť 1.3 → 1.5 → 1.3), 84 testov. Plán: [krivka](../documents/decisions.md).

## Hotové (2026-10-05)
- [x] Senzor stavu okruhu s dôvodom a zónami, záznamy v Aktivite – nasadené, overené
- [x] Fyzikálna krivka kúrenia (návrhový bod + exponent), chladenie lineárne – nasadené, overené (F1: −15 °C → 50 °C, n 1,3)
- [x] Interaktívna karta `custom:climate-circuits-curve-card`, obrázok krivky iba pre aktuálny režim – nasadené
- [x] Dokumentácia v Markdowne: [architecture.md](architecture.md), [README.md](README.md)

## Hotové (2026-10-05, večer)
- [x] Number entity kriviek zrušené, krivku mení karta cez službu `climate_circuits.set_curve`; 25 osirelých `number.*_curve_*` zmazaných z registra
- [x] Karta ako Lovelace resource, pohľad **Climate Circuits** na `/lovelace-configuration/climate-circuits` (dom, F1, GF s kartami kriviek)
- [x] Cirkulácia TUV v integrácii: hysteréza, zariadenie Hot water (stav, prah, delta, prepínač), Aktivita, spínanie len pri `control_equipment`. 113 testov, ruff OK. Nahraté na HA.

## Hotové 2026-10-07 (večer, nasadené)
- [x] Hysteréza cirkulácie podľa skutočného čerpadla (v dry run sa už nerozchádza s čerpadlom)
- [x] Premenované entity: `sensor.hot_water_circulation_state`, `switch.hot_water_circulation_enabled`
- [x] Delta, korekcia a hysteréza v °C (nie K)

## Ostrý štart (2026-10-07)
Kód hotový lokálne (151 testov, ruff OK): čerpadlá okruhov, vlastná poloha zmiešavačov a regulácia, ochrany, potvrdzovanie povelov, tolerancia 60 s. Detaily: [decisions.md](decisions.md).

- [x] Tolerancia 60 s pri nedostupnom senzore po štarte HA
- [x] Čerpadlá okruhov (`binary_sensor.<okruh>_pump`)
- [x] Zmiešavače: poloha z behu relé, regulácia, interlock, strážca, homing, uloženie polohy
- [x] Potvrdzovanie povelov (Relay)
- [x] Ochrany: pauza kúrenie/chladenie, kondenzácia, protáčanie
- [x] Súbory nahrané na HA (2026-10-07, 16 súborov, veľkosti sedia); reštart robí používateľ
- [ ] Po reštarte kontrola v dry run (návrhy v Aktivite, poloha zmiešavača sedí s `cover`)
- [x] Zapínač okruhu `circuit_control` (F1 sa dá spustiť samostatne)
- [ ] GF: `switch.gf_circuit_control` ostáva vypnutý (čerpadlo `relay_8` v okruhu ostáva, ručne ho zapína používateľ); časovač pre okruh bez zón až neskôr
- [ ] Min krivky F1 (17,5 °C) potvrdiť
- [x] 2026-10-08: `control_equipment` zapnutý; vypnuté `water_heating_cycle`, `hvac_mode_switch`, `control_obehovky`
- [x] F1 aj GF ostro (2026-10-08): staré automatizácie vypnuté, prepínače okruhov zapnuté, GF zóna = `climate.gf_thermostat`
- [ ] Vypnúť `OnHomeAssistantStarted` (homing robí integrácia)
- [ ] Sledovať prvé reálne kúrenie F1 a GF v Aktivite
- [ ] Pôvodný zoznam starých na vypnutie: `water_heating_cycle`, `hvac_mode_switch`, `control_obehovky`, `on_obehovky_temperatures_change`, `script.mixerautomation`, `script.homezmiesavace`, `mixers_homing_guard`, `onhomeassistantstarted`
- [ ] Návrat späť: vypnúť `control_equipment`, zapnúť staré automatizácie
- [ ] Ochrana pred mrazom (nerobené, čaká na zadanie)

## Prevádzka po štarte (2026-10-09)
- [x] Cirkulácia TÚV: porovnanie so starou automatizáciou; nastavené prah 36 / delta 0,5 (pásmo 35,5–36 °C), overené ~4,8 štartu/h oproti ~8,6/h
- [x] Výpadky dosky SA8R-011 rozobraté: nereštartuje, nesúvisia so spínaním relé, IP konflikt vylúčený
- [x] `sa8r-011.yaml`: logger INFO, `use_input: false`, `restore_mode: ALWAYS_OFF`, bez interlocku (rozhodnutie). Flashnuté 18:32, všetko nabehlo
- [ ] Skontrolovať loop time dosky (po štarte 66 ms, predtým 25 ms) a počet výpadkov za deň (predtým ~22)
- [x] Debounce krátkeho `unavailable` relé počas pohybu zmiešavača (5 s) + oprava `last_move` pri výpadku v kľude – kód a testy hotové (2026-10-11)
- [x] `const.py`, `outputs.py` nahraté na HA (2026-10-11, veľkosti a riadky sedia)
- [x] Nastavenie „Homovať zmiešavače pri štarte HA“ – kód, preklady, testy (2026-10-11)
- [x] Nahraté (6 súborov, obsah overený) a HA reštartovaný 2026-10-11 16:03: integrácia `ok`, log bez chýb, zmiešavače bez homingu (0 %, `idle`), nové pole v Ochranách viditeľné
- [ ] Zapnúť „Homovať zmiešavače pri štarte HA“, ak ho chceš (prejaví sa pri ďalšom štarte HA)
- [ ] Ak výpadky ostanú: skúsiť iný kábel/port switcha

## Čaká na teba
- [x] Reštart HA (2026-10-05), log čistý
- [ ] Vyskúšať ťahanie kriviek na `/lovelace-configuration/climate-circuits` (prvýkrát Ctrl+Shift+R)

## Prepínanie termostatov pri zmene režimu (2026-10-06)
- [x] Kód a testy hotové lokálne (`core/zones.py`, `ZoneSwitcher`, sekcia „Zone thermostats“), 126 testov, ruff OK
- [x] Refaktor (6. 10.): menej kódu, bez obrázka krivky – 118 testov
- [x] Karta: bod izby ostáva v grafe aj pri vyššej izbovej teplote (os X sa rozširuje) – čaká na nasadenie spolu s ostatným
- [x] Karta: hodnoty pod grafom sa menia kliknutím, chyby služby sa zobrazia na karte – čaká na nasadenie
- [x] Nasadené 2026-10-06: všetky súbory, zmazané `image.py` a `core/curve_svg.py`, reštart, log čistý, z registra odstránené `image.f1_weather_curve` a `image.gf_weather_curve`
- [x] Plány kúrenia doplnené v options domu (5× `switch.schedule_*`)
- [x] Skúška v dry run (6. 10.): override cool → Aktivita „Switching to cooling: turning off 8 (…), then turning on 8 (…) (dry run)“, nič sa fyzicky nepohlo; vrátené na auto
- [ ] Ostrý test až s tvojím súhlasom (zapína `control_equipment`, ten ovláda aj cirkuláciu TUV); potom vypnúť `automation.hvac_mode_switch`

## Hotové 2026-10-07 (nasadené)
- [x] Okruh: `sensor.<okruh>_calling_zones` a `sensor.<okruh>_mixer_position`; pole „Mixer position“ nastavené (F1 → `cover.gf_mixer_up`, GF → `cover.gf_mixer_down`)
- [x] Popisky v karte: Room Temp.:, Min. External Temp.:, Water at Min. Ext. Temp.:
- [x] Teplota cirkulácie TUV ako vlastný senzor na zariadení Hot water
- [x] Reštart HA, log čistý, 122 testov

## Čaká na teba
- [ ] Ikona integrácie (`brand/icon.png`, `icon@2x.png`): cez MCP sa nedá nahrať (binárny súbor). Nahrať ručne cez File editor (Upload) do `/homeassistant/custom_components/climate_circuits/brand/`, reštart HA

## Po reštarte
- [x] Cirkulácia nastavená v options domu (`sensor.gf_heating_cycle_temperature`, `switch.gf_heating_cycle_pump`, 37 / 1); entity zariadenia Hot water existujú, prvý záznam v Aktivite: „On – circulation 35.9 °C is below 36.0 °C (dry run)“
- [ ] Pár dní porovnať `sensor.hot_water_circulation_state` (dry run) s dnešnou automatizáciou `Water Circulation Cycle`
- [ ] Potom: vypnúť `automation.water_heating_cycle` a zapnúť `control_equipment` – pozor, ten zatiaľ ovláda iba cirkuláciu, okruhy ešte nie

## Čaká na rozhodnutie
- [x] Názov: Climate Circuits (2026-10-04)
- [x] Porovnanie s Hydronicus: [hydronicus-porovnanie.md](hydronicus-porovnanie.md) (2026-10-04)
- [x] Mechanizmy z Hydronicus doplnené do architektúry (2026-10-04)
- [x] Vlhkomery: na poschodí v každej miestnosti (2026-10-04)

## Ďalej
- [x] Míľnik 1 – kostra a sledovanie (2026-10-04): config flow domu, subentry okruhu, režim + override, status, control_equipment, požiadavka a cieľ vody okruhu; jadro `core/` (režim, krivky, rosný bod, požiadavka, model a regulácia zmiešavača). 69 testov, ruff OK. Necommitnuté.
- [x] Nasadený míľnik 1 v dome (2026-10-04): súbory cez File editor do `/homeassistant/custom_components/climate_circuits/`, reštart HA, entry `<entry_id>`, okruhy F1 a GF. Prvé hodnoty sa zhodujú s dnešnou logikou (režim heat, F1 požiadavka off, cieľ 35 °C).
- [ ] Oprava `via_device` → `via_device_id` je nahratá na HA, prejaví sa pri najbližšom reštarte HA
- [ ] Pár dní porovnávať `sensor.climate_circuits_mode` / `binary_sensor.f1_demand` / `sensor.f1_target_water_temperature` s `sensor.cfg_hvac_mode` / `binary_sensor.cfg_f1_poziadavka` / `sensor.ekvitermicka_teplota_vody_radiatorov`
- [ ] Nasadzovanie: zatiaľ ručne cez File editor; neskôr GitHub repo + HACS
- [ ] Míľnik 2 – výstupy: čerpadlá, zmiešavač nad relé (vlastná poloha, interlock, max doba), potvrdzovanie povelov, dry run s `proposed`, ozbrojovanie výstupov, homing, number entity kriviek
- [ ] Míľnik 2b – bezpečnosť: pauza heat↔cool, kondenzačný guard, mráz, protáčanie, zdroj tepla
- [ ] Míľnik 3 – modul okien z ha-window-climate
- [ ] Dry run v dnešnom dome, porovnanie navrhovaných povelov s dnešnou logikou, potom ozbrojovanie výstupov po jednom
- [ ] Prepnutie dnešného domu na integráciu a odstránenie starých automatizácií

## Súvisiace, mimo integrácie
- [ ] SA8R-011: overiť po novom firmvéri, či sa pri výpadkoch nuluje `Uptime`, počet výpadkov za deň
- [ ] SA8R-011: osadiť RC členy na servopohony zmiešavačov

## GitHub a HACS (2026-10-11)
- [x] Verejné repo `misevcik/ha-climate-circuits`, história zlúčená do jedného commitu, citlivé údaje z dokumentov odstránené
- [x] Repo pridané do HACS ako Custom repository (typ Integration), inštalácia cez HACS – 2026-10-12
- [x] Release `v0.1.0` vydaný 2026-10-11 (tag pushnutý, release vytvorený na webe)
- [x] `README.md` prepísaný do angličtiny podľa aktuálneho stavu (funkcie, inštalácia cez HACS, nastavenie, entity, karta, zmiešavač, vývoj) – 2026-10-11
- [ ] Popis a topics repa na GitHube (napr. `home-assistant`, `hacs`, `heating`)

## Regulácia zmiešavačov (2026-10-12)
- [x] Zistené kmitanie GF aj F1 (~75–95 zopnutí/h, ±2,5 K), príčina: krok každých 30 s pri oneskorení 1,5–2,5 min
- [x] Nová regulácia (čas ustálenia, trend, krok úmerný odchýlke, zriedkavý dotlak) + simulácia + testy
- [x] Oprava: čerpadlo znova naskočilo po dobehu; `binary_sensor.<okruh>_pump` `unknown` pri výpadku dosky
- [x] Nahraté na HA (ručne) a reštart 2026-10-12 12:49; push + tag `v0.1.1`
- [x] Ochranná doba 90 s po štarte (čerpadlo vypnuté pri reštarte HA)
- [ ] Release `v0.1.1` na GitHube (odkaz od Clauda) a odteraz update cez HACS
- [x] Ochranná doba po štarte: push + tag `v0.1.2`
- [x] Release `v0.1.2` vydaný; repo pridané do HACS ako custom repository a v0.1.2 nainštalovaná cez HACS (vrátane `brand/` ikon) – 2026-10-12
- [x] Reštart HA 12:57 s v0.1.2 z HACS: GF čerpadlo ostalo bežať (požiadavka chýbala 12:57:31–12:57:59, ochranná doba ju preklenula), log čistý, HACS eviduje v0.1.2
- [ ] Overiť ikonu integrácie v Nastaveniach a správanie zmiešavačov cez noc
- [ ] Opraviť popis repa na GitHube (`Control of heating unde home assistant`), HACS ho zobrazuje
- [ ] Overiť jednu noc: počet zopnutí za hodinu, rozkmit prívodu GF, prípadne doladiť *Mixer settle time*
- [ ] Samoučenie oneskorenia a citlivosti okruhu (nápad používateľa)

## Regulácia podľa zdroja (2026-10-12)
- [x] Analýza večera: vlnenie spôsobuje cyklovanie akumulačky 41–48 °C; okruhy sú radiátory
- [x] `source_sensor` + kompenzácia zmeny zdroja, simulácia, 173 testov
- [x] `v0.1.3` vydaná, nainštalovaná cez HACS, reštart 21:00 (GF čerpadlo ostalo bežať)
- [x] F1 aj GF: *Source temperature* = `sensor.gf_watertank_up_temperature` (21:02), integrácia `ok`, atribút `source_temperature` 44,0 °C
- [ ] Overiť noc: % času v ±0,5 K, zopnutia za hodinu

## Zdroj tepla ako časť integrácie (2026-10-12)
- [x] Návrh v architektúre a denníku
- [x] Subentry `source` (názov, senzor teploty), zariadenie + `sensor.<zdroj>_temperature`, výber zdroja v okruhu (jediný zdroj sa použije automaticky), `source_sensor` okruhu len ako dočasná náhrada; 178 testov
- [x] `v0.1.4` vydaná, nainštalovaná cez HACS, reštart
- [x] V dome: zdroj „Akumulačná nádrž“ = `sensor.gf_watertank_up_temperature` (`sensor.akumulacna_nadrz_temperature`), `source_sensor` z F1 aj GF odstránený; oba okruhy berú zdroj automaticky (41,3 °C)
- [x] Prehľadové senzory ako entity na zariadení Climate Circuits (0.1.5)
- [x] Aktivita: dôvod každého pohybu zmiešavača aj prečo stojí (0.1.5)
- [x] `v0.1.5` vydaná, cez HACS, reštart 21:34; Aktivita píše dôvody, 7 prehľadových entít `sensor.climate_circuits_*`
- [ ] Overiť noc: kompenzácia zdroja o 21:30–21:35 nestačila (zdroj 41,3→45,3 °C, zatvorené ~11 %, prívod aj tak 38,3 °C pri cieli 36,8) – zistiť, či je krok podľa zdroja malý (charakteristika ventilu) alebo senzor nádrže predbieha/mešká
- [ ] Neskôr: požiadavka na zdroj; záložný senzor režimu presunúť k zdroju

## Zdroj a tepelné čerpadlo (2026-10-13)
- [x] Krok 1: nastavená teplota zdroja, upozornenie pri nedostatočnej rezerve, zmiešavač neotvára pri studenom zdroji (0.1.6)
- [x] `v0.1.6` cez HACS, reštart; zdroj „Akumulačná nádrž“ má *Nastavená teplota* = cieľ TČ (45 °C), `sensor.akumulacna_nadrz_set_temperature`; rezerva GF 4,7 K, F1 7,5 K
- [x] Upozornenie „zdroj nestačí“ podľa skutočnosti (zmiešavač naplno, prívod pod cieľom > 15 min) – 0.1.7
- [x] `v0.1.7` vydaná a nainštalovaná (používateľ cez HACS)
- [x] Oprava neprikázaného pohybu po výpadku dosky (0.1.8)
- [x] Zmiešavače neriešia TÚV; kompenzácia len pri zdroj − prívod ≥ 5 K (0.1.9)
- [ ] Vydať `v0.1.9` (obsahuje aj opravu 0.1.8), update, reštart
- [ ] Štart okruhu so studenou vodou (prestrelenie)
- [x] Príčina slabej kompenzácie: horná časť nádrže je ~4 °C nad vodou pri zmiešavači → zdroj = senzor výstupného potrubia
- [x] 0.1.10 lokálne: sekcia *Regulácia zmiešavača* (všetky parametre), ošetrenie nedostupného relé, prah kompenzácie 3 °C, °C namiesto K, [mixers.md](mixers.md) s obrázkom
- [x] Commit afb347c, tag `v0.1.10` pushnutý
- [ ] Release `v0.1.10` na GitHube, update cez HACS, reštart
- [x] Karta schémy `custom:climate-circuits-schema-card` (0.1.11), tag pushnutý
- [x] `v0.1.11` vydaná, nainštalovaná cez HACS, reštart; obe karty registrované, atribút `layout` OK, log bez chýb
- [x] Karta v dashboarde (screenshot 2026-10-13): funguje, pripomienky → 0.1.12
- [x] 0.1.12: zásobník TÚV s cirkuláciou, bez zoznamu teplôt; tag pushnutý
- [x] `v0.1.12` nainštalovaná; karta čierna = stará karta z cache
- [x] 0.1.13: teplotné polia ponúkajú každý senzor, chyba karty ako text; tag pushnutý
- [x] `v0.1.13` nainštalovaná, senzory zásobníka TUV nastavené
- [x] 0.1.14: zdroj tepla v karte (voliteľne), názov nádrže TUV, nové symboly zmiešavača a čerpadla; tag pushnutý
- [x] `v0.1.14` nainštalovaná, zdroj tepla a názov TÚV nádrže nastavené, karta funguje (2026-10-14)
- [x] Poistka vo firmvéri SA8R-011 – rozhodnutie: nerobiť (2026-10-14)
- [x] Krok 2: nastavovanie zdroja podľa okruhov, zapínateľné (0.1.15), tag pushnutý
- [ ] Release `v0.1.15`, update, reštart; nastaviť rezervu (návrh 8 °C), zapnúť prepínač
- [x] Noc 14./15. 10. overená (GF 69 % v ±0,5 °C, F1 47 %), opravy reštartu v 0.1.17, tag pushnutý
- [ ] Release `v0.1.17`, update, reštart
- [ ] Zmerať skutočný čas dráhy pohonu F1 (odhad polohy uteká)
- [x] Pravidlá nastavovania TČ (učiaca sa rezerva, ručná rezerva, pauza 4 h po ručnej zmene, bez kúrenia nemení) + `binary_sensor.<okruh>_source_not_enough` – 0.1.18, tag pushnutý
- [x] Karta: riadok Nastavovanie tepelka na ladenie (0.1.19), tag pushnutý
- [x] Režim rezervy Učí sa / Ručne (0.1.20), tag pushnutý
- [x] `v0.1.20` nainštalovaná, entity rezervy vznikli
- [x] Prahy a konštanty ako entity, pripojené entity, climate Zdroj tepla, pauza 1 min (0.1.21), tag pushnutý
- [x] `v0.1.21` nainštalovaná, hodnoty z formulárov prevzaté (prah TUV 36, delta 1)
- [x] Prepínač premenovaný na *Heat pump controlled by integration* (0.1.22), tag pushnutý
- [x] Pripojené entity jednotlivo na zariadení (0.1.23), tag pushnutý
- [x] `v0.1.23` nainštalovaná
- [x] Zoznam pripojených entít skrátený na „prvá +N“ (0.1.24), tag pushnutý
- [x] `v0.1.24` nainštalovaná, prepínač zapnutý (22:06)
- [x] Ohrev TÚV: rozpoznanie, učenie rezervy počas neho stojí (0.1.25), tag pushnutý
- [x] `v0.1.25` nainštalovaná
- [x] Karta: tok podľa polohy zmiešavača; dotlak po reštarte; log pri vypínaní (0.1.26), tag pushnutý
- [x] `v0.1.26` nainštalovaná
- [x] Učenie rezervy z vody z nádrže, odmrazovanie, krivka podľa termostatov (0.1.27), tag pushnutý
- [x] Plán nastavovania tepelka: [heat-source-setting.md](heat-source-setting.md) – schválený
- [x] Meraný pokles nádrže namiesto učiacej sa rezervy, rezerva 2 °C, krivka podľa termostatov (jeden prepínač na okruh)
- [x] Code review pred commitom (9 bodov, 8 opravených), 225 testov, ruff OK, commit (bez pushu)
- [x] `v0.1.28` – tag pushnutý (0.1.27 ostáva nevydaný)
- [x] `v0.1.28` nainštalovaná (7. 11. 21:55) – pokles nádrže sa zamkol na strope 55 °C
- [x] Nastavenie tepelka = najteplejší cieľ + 2 °C (0.1.29), hysteréza TÚV/odmrazovania; 220 testov, review
- [x] `v0.1.29` – tag pushnutý
- [x] `v0.1.29` nainštalovaná (8. 11. 8:23), tepelko 48 °C
- [x] Kompenzácia zdroja neprivrie zmiešavač pri nedostatku vody (0.1.30, lokálne)
- [x] `v0.1.30` schválená: kompenzácia zdroja, karta krivky, climate API
- [ ] Release `v0.1.30` (odkaz), update cez HACS, reštart; overiť, že HA už nehlási zastarané climate API
- [x] Karta krivky: jedna krivka podľa termostatov (0.1.31)
- [ ] Release `v0.1.31`, update; overiť na karte F1 bod izby 23 °C (Entry) a „Teraz“ = cieľ vody
- [ ] Stav zmiešavača s dôvodom a časom ďalšieho kroku (karta, senzor) – návrh čaká na súhlas
- [ ] Vypnúť *Homovať zmiešavače pri štarte* – čaká na súhlas
- [x] Karta krivky: pád pri ťahaní do 3 s po uložení (0.1.30)
- [ ] F1 max 50 → 55,5 °C a návrh 55 → 55,5 °C z 8. 11. 22:15 – potvrdiť s používateľom
- [x] `HeatGenerator`: `native_*` API (0.1.30)
- [x] Povinné code review pred commitom – hook `~/.claude/hooks/require-code-review.sh`
- [ ] Stav 9. 11. 14:12: rezerva 5 °C (používateľ), *Zdroj nestačí* F1 ~3,5 h/deň (ráno 6:22–8:01, krátko po TÚV/odmrazovaní), oba zmiešavače naplno pri prívode ≈ cieľ
- [ ] Sledovať *Zdroj nestačí* pri cieli + 2 °C; prípadne zvýšiť rezervu
- [ ] Overiť senzory nádrže: vrch 57,7 °C > výstup TČ 54,6 °C, výstup k zmiešavačom 48,7 °C (8. 11. 4:48)
- [ ] GF termostat má izbovú teplotu z `input_number.gf_room_temperature` (pevne 15 °C) – riadi ho len čas
- [ ] Rýchlejší senzor vonkajšej teploty (`sensor.outside_temperature` sa mení raz za ~64 min)
- [ ] Senzor trojcestného ventilu cez Modbus (používateľ zváži) → pole *Ohrev TÚV* pri zdroji
- [x] Typ TČ: AUX ACHP-H14/5R2HA-M(NE), 14 kW, R290, bez špirály; výkon podľa tabuliek AUX ([heat-pump-modbus.md](heat-pump-modbus.md))
- [ ] Štart okruhu so studenou vodou – overiť pri najbližšom štarte

## 2026-11-11 – zdroj nestačí, tepelko, cirkulácia
- [x] Štatistika *Zdroj nestačí* (7 dní) a príčina: ráno beží tepelko naplno. Bivalentný bod je ~−3 až −5 °C, pri −15 °C chýba ~6 kW ([source-shortfall-2026-11-11.md](source-shortfall-2026-11-11.md))
- [x] 0.1.32: cirkulácia – najdlhší chod a pauza (10/30 min), limit podľa zásobníka (−5 °C), voliteľný rozvrh
- [x] 0.1.32: karta schémy – klik na teplotu za zmiešavačom otvára senzor prívodu, „cieľ …“ cieľ (2026-11-16)
- [x] Code review 0.1.32 (4 kolá), opravy – 257 testov, ruff OK (2026-11-17)
- [ ] Release `v0.1.32`, update, vytvoriť rozvrh (helper *Cirkulácia TÚV*) a vybrať ho v nastaveniach TUV
- [ ] Špirála do akumulačky: používateľ meria kábel (4 × 1,5 mm², istič 16 A, napája tepelko) a závit nátrubky; kábel na vložku nestačí
- [ ] Modbus tepelka: CN12 „Modbus“ (CN23 overiť), mapa registrov od AUX alebo zistiť čítaním. Nie CN13
- [ ] Ranný nábeh: rozložiť útlm spální, Entry 23 → 22 °C – čaká na používateľa

## 2026-12-21 – karta rýchlosady
- [x] Karta `climate-circuits-station-card` a pole okruhu Teplota spiatočky – kód, preklady, testy, dokumentácia (259 testov, ruff OK)
- [x] Schválenie používateľa, code review, vydanie 0.1.33
- [ ] Kontrola karty v HA (v dome, potom u zákazníka po nastavení okruhov)

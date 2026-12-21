# Climate Circuits

A Home Assistant integration for hydronic heating and cooling: it decides whether the house heats, cools or rests, and runs each circuit's pump and three-point mixing valve to the water temperature of its weather curve. Every decision is written to the Activity log with its reason.

Everything is set up in the UI. It works with the relays, sensors and thermostats you already have in Home Assistant.

## Features

- **House mode** – heat, cool or off, taken from a heat pump or any other entity (climate, select, sensor, switch), with a fallback sensor (buffer tank or outdoor temperature) and a manual override.
- **Weather curves** per circuit – a heating curve from the design point and the emitter exponent, a linear cooling curve that never goes below the dew point + 2 °C. By default the curve aims at the warmest set temperature of the circuit's heating thermostats instead of its own room temperature (switch *Curve from the thermostats*). A dashboard card shows the curve and lets you drag it; another one shows the whole system as a live diagram.
- **Circuit demand** from the circuit's thermostats, with the calling zones shown.
- **Circuit pumps** with a start delay (so the zone valves can open) and a run-on after heating.
- **Three-point mixing valves** – the position is calculated from the relay run times, the supply temperature is regulated in steps, the valve is homed against its end stop when the position is unknown, and the motor is protected: never both relays at once, a run-time watchdog, stray relays switched off, short relay dropouts tolerated.
- **Hot water circulation** pump with hysteresis on the return temperature, a longest run followed by a pause, a stop below the hot water tank and an optional schedule.
- **Zone thermostats** – on a mode change the other mode's thermostats are turned off before the new ones are turned on.
- **Protections** – a pause between heating and cooling, a condensation guard while cooling, and exercise of idle pumps and valves.
- **Safe start** – nothing is switched until you turn on *Control equipment*; until then every decision is a dry run shown in Activity. Each circuit has its own switch as well, so circuits can go live one by one.
- **Confirmed commands** – a relay or thermostat command counts only once its state confirms it; otherwise it is repeated and reported.
- English and Slovak.

## Requirements

- Home Assistant 2026.8 or newer.
- Per circuit, whatever it has: thermostats (`climate`), a pump relay, two mixing-valve relays (open / close) and a supply temperature sensor after the valve. Relays can be any `switch` or `input_boolean`.

## Installation

### HACS

1. HACS → ⋮ → **Custom repositories** → add `https://github.com/misevcik/ha-climate-circuits`, type **Integration**.
2. Install **Climate Circuits** and restart Home Assistant.

### Manual

Copy `custom_components/climate_circuits` into the `custom_components` folder of your Home Assistant configuration and restart.

## Setup

1. **Settings → Devices & services → Add integration → Climate Circuits.** Set up the house: where the mode comes from, the fallback, the outdoor temperature sensor and, if you have one, the hot water circulation.
2. **Add a circuit** (*Add circuit* on the integration's page) for every pump or mixing valve: its heating and cooling thermostats, humidity sensors for cooling, both curves and the outputs (heat source, pump, mixer relays, supply sensor). The forms only choose entities: every threshold and constant (mixer travel time and regulation, pump delays, limits, pauses) is a number or switch on the device it belongs to, under *Configuration*, and applies at once. Each device also lists what it reads and switches as diagnostic sensors, one per role (e.g. *Mixer open relay* showing the relay's name).
3. Watch the **Activity** log and the entities in **dry run**: the integration says what it would switch and why.
4. When it matches what you expect, turn on **Control equipment** and then each circuit's **Control pump and mixer** switch.

Turning *Control equipment* off at any time stops all switching; the integration goes back to a dry run.

## Entities

House:

| Entity | What it shows |
|---|---|
| `sensor.climate_circuits_mode` | heat / cool / off, with the source and reason in its attributes |
| `select.climate_circuits_mode_override` | auto / heat / cool / off |
| `sensor.climate_circuits_status` | dry run / ok |
| `switch.climate_circuits_control_equipment` | outputs are switched only while this is on |

Per circuit (`<circuit>` is the circuit's name, e.g. `f1`):

| Entity | What it shows |
|---|---|
| `binary_sensor.<circuit>_demand` | whether the circuit's zones call for heat or cold |
| `sensor.<circuit>_state` | heating / cooling / idle / off, with the reason |
| `sensor.<circuit>_calling_zones` | the thermostats that call |
| `sensor.<circuit>_target_water_temperature` | water temperature from the weather curve |
| `binary_sensor.<circuit>_pump` | the real pump relay; what the integration wants and why in its attributes |
| `sensor.<circuit>_mixer_position` | valve position in %, calculated from the relay run times |
| `sensor.<circuit>_mixer_state` | idle / opening / closing / homing / position unknown |
| `switch.<circuit>_control_pump_and_mixer` | the circuit's own switch, next to *Control equipment* |

Hot water circulation:

| Entity | What it shows |
|---|---|
| `sensor.hot_water_circulation_state` | running / stopped / paused / outside_schedule / disabled / unavailable, with the reason |
| `sensor.hot_water_circulation_temperature` | return temperature of the circulation loop |
| `switch.hot_water_circulation_enabled` | allows the circulation pump to run |
| `number.hot_water_circulation_threshold`, `number.hot_water_circulation_delta` | the pump starts below threshold − delta and stops at the threshold |
| `number.hot_water_circulation_longest_run`, `number.hot_water_circulation_pause` | a run that does not reach the stop within the longest run (min) rests for the pause (min); 0 in either turns this off |
| `number.hot_water_circulation_below_the_tank` | with a tank sensor: the pump stops no higher than the tank temperature less this, as the water coming back can not be warmer than the tank |

With *Circulation schedule* set in the hot water options (a `schedule` helper, or any on/off entity) the circulation runs only while it is on, e.g. mornings and evenings.

## Curve card

The integration registers a dashboard card that draws a circuit's weather curve with the current point; drag the points or click the values to change the curve.

```yaml
type: custom:climate-circuits-curve-card
entity: sensor.f1_target_water_temperature
```

The same change is available as an action, `climate_circuits.set_curve`, targeting a circuit's target water temperature sensor.

## Setting the heat source from the circuits

A heat source whose *set temperature* is a climate or a number (a heat pump's target) gets the switch **Heat pump controlled by integration** (off by default). With it and *Control equipment* on, the source is set to **the warmest water a heating circuit wants after its mixer, plus a reserve** (2 °C, `number.<source>_reserve_above_the_warmest_circuit`), rounded up to the source's step, at most every 15 minutes and by at least 1 °C; without heating demand it is left alone. The circuit target comes from its weather curve, with the room temperature taken from its heating thermostats, so when a thermostat schedule (outside this integration) raises a zone, the heat pump setting follows.

- Hot water heating (`binary_sensor.<source>_hot_water_heating`) and defrosts (`binary_sensor.<source>_defrosting`: the heat pump's supply colder than its return) are recognised, shown on the card and written to Activity; they do not change the setting.
- A change of the setting made elsewhere (e.g. the heat pump's app, or the *Heat generator* climate entity on the source's device that mirrors it) pauses the automatic setting – 1 minute by default, set on the source's device.
- Every change and its reason is written to Activity.

## Schema card

A live diagram of the heating: the heat source with its temperature and set temperature, the hot water tank with its circulation (return temperature, start and stop limits, pump), and for every circuit the mixer position (and whether it moves), the water after the mixer against its target, the pump with flowing water while it runs, and the zones calling. Warnings (relay unavailable, source not enough, dry run) show in place; the hot water tank temperature and set temperature come from two optional fields in *Hot water circulation*; click any part for its details. It needs no configuration – the integration tells the card which entities to show.

```yaml
type: custom:climate-circuits-schema-card
language: sk   # optional, the card's language when it differs from Home Assistant's
```

Optional, only for the card: a heat source can name what heats it (heat pump, boiler) with its supply and return temperatures – the card then draws it left of the source, with the diverting valve to the hot water tank. The hot water tank can have its own name.

## Station card

One circuit drawn as its pump station: dial thermometers for the return and the supply, the pump (its impeller is green and turns while the pump runs) and the mixing valve with its position in %. A circuit without a pump, a mixer or one of the sensors shows a blank cover or a single dial. The return temperature is an optional sensor in the circuit's *Outputs*, only for this card. Click any part for its details; the card switches nothing.

![Station card](documents/station-card.png)

```yaml
type: custom:climate-circuits-station-card
circuit: F1       # the circuit's name; without it the first circuit
title: Ground floor   # optional, default the circuit's name
max: 80           # optional dial range, default 0–120 °C (min, max)
mirror: true      # optional, the supply on the left
language: sk      # optional
```

## How the mixing valve is driven

The valve has no position feedback, so the integration counts how long each relay runs, whoever switches it. Every 30 s it compares the supply temperature with the target. Outside the hysteresis it moves the valve by a step proportional to the difference (4 % per °C, 2–20 %), then waits for the settle time until the water reaches the sensor, and skips a move while the temperature is already heading for the target. When the heat source temperature changes, the valve is moved at once so the supply stays the same. All of this is set per circuit with numbers on the circuit's device; without demand the valve closes. At an end stop it adds a short pulse at most every 10 minutes. The position is saved across restarts. The valve is homed (closed for one full travel) when the position is unknown: on the first start, when a move was cut off, after a relay was unavailable for more than 5 s during a move, and after 7 days without moving. A relay unavailable for longer stops the mixer and is logged in Activity, as is its return. Homing on every Home Assistant start is a switch on the house device.

## Documentation

Design notes, the decision log and the plan are in [documents/](documents/README.md) (in Slovak).

## Development

```bash
uv venv --python 3.14 .venv
uv pip install --python .venv -r requirements-dev.txt
.venv/bin/pytest
.venv/bin/ruff check . && .venv/bin/ruff format --check .
```

The decision logic lives in `custom_components/climate_circuits/core/` and has no Home Assistant imports, so it is tested on its own.

## License

MIT

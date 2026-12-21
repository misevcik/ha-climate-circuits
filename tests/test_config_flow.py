"""Config, options and circuit subentry flows."""

from __future__ import annotations

import pytest
from homeassistant.config_entries import SOURCE_USER
from homeassistant.core import HomeAssistant
from homeassistant.data_entry_flow import FlowResultType

from custom_components.climate_circuits.const import DOMAIN, SUBENTRY_TYPE_CIRCUIT

from .conftest import HOUSE_OPTIONS


async def test_user_flow_creates_entry(hass: HomeAssistant) -> None:
    result = await hass.config_entries.flow.async_init(DOMAIN, context={"source": SOURCE_USER})
    assert result["type"] is FlowResultType.FORM

    # The form only chooses entities; the thresholds are numbers on the house device.
    options = {**HOUSE_OPTIONS, "fallback": {"kind": "tank", "sensor": "sensor.tank"}}
    result = await hass.config_entries.flow.async_configure(result["flow_id"], options)
    assert result["type"] is FlowResultType.CREATE_ENTRY
    assert result["options"]["mode"]["capabilities"] == ["heat", "cool"]


async def test_user_flow_requires_fallback_sensor(hass: HomeAssistant) -> None:
    result = await hass.config_entries.flow.async_init(DOMAIN, context={"source": SOURCE_USER})
    options = {**HOUSE_OPTIONS, "fallback": {"kind": "tank"}}
    result = await hass.config_entries.flow.async_configure(result["flow_id"], options)
    assert result["type"] is FlowResultType.FORM
    assert result["errors"] == {"base": "fallback_sensor_required"}


@pytest.mark.parametrize(
    ("hot_water", "error"),
    [
        (
            {"circulation_schedule": "schedule.circulation"},
            "circulation_schedule_needs_circulation",
        ),
        (
            {
                "circulation_sensor": "sensor.circulation_return",
                "circulation_pump": "switch.circulation_pump",
                "circulation_schedule": "switch.circulation_pump",
            },
            "circulation_schedule_is_pump",
        ),
    ],
)
async def test_circulation_schedule_is_checked(hass: HomeAssistant, hot_water, error) -> None:
    result = await hass.config_entries.flow.async_init(DOMAIN, context={"source": SOURCE_USER})
    fallback = {"kind": "tank", "sensor": "sensor.tank"}
    options = {**HOUSE_OPTIONS, "fallback": fallback, "hot_water": hot_water}
    result = await hass.config_entries.flow.async_configure(result["flow_id"], options)
    assert result["type"] is FlowResultType.FORM
    assert result["errors"] == {"base": error}


async def test_add_circuit(hass: HomeAssistant, make_entry) -> None:
    entry = make_entry()
    result = await hass.config_entries.subentries.async_init(
        (entry.entry_id, SUBENTRY_TYPE_CIRCUIT), context={"source": SOURCE_USER}
    )
    assert result["type"] is FlowResultType.FORM

    data = {
        "name": "F1",
        "zones": {"heating_zones": ["climate.office"]},
        "heat_curve": {
            "room": 22,
            "design_outdoor": -15,
            "design_supply": 50,
            "exponent": 1.3,
            "minimum": 35,
            "maximum": 50,
            "correction": 0,
        },
        "cool_curve": {"room": 24, "slope": 0.5, "minimum": 16, "maximum": 22, "correction": 0},
        "outputs": {"mixer_open": "switch.open"},
    }
    result = await hass.config_entries.subentries.async_configure(result["flow_id"], data)
    assert result["errors"] == {"base": "mixer_needs_both_relays"}

    data["outputs"] |= {
        "mixer_close": "switch.close",
        "supply_sensor": "sensor.supply",
        "return_sensor": "sensor.return",
    }
    result = await hass.config_entries.subentries.async_configure(result["flow_id"], data)
    assert result["type"] is FlowResultType.CREATE_ENTRY
    subentry = next(iter(entry.subentries.values()))
    assert subentry.title == "F1"
    assert subentry.data["outputs"]["return_sensor"] == "sensor.return"

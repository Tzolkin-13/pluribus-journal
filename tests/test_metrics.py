import pandas as pd

from src.economy_radar.metrics import add_monthly_changes
from src.economy_radar.validation import validate_observations


def test_monthly_and_annual_changes_use_exact_calendar_periods():
    frame = pd.DataFrame(
        {
            "indicator_code": ["X", "X", "X"],
            "country_code": ["TR", "TR", "TR"],
            "period": ["2025-01", "2025-12", "2026-01"],
            "value": [100.0, 110.0, 120.0],
        }
    )
    result = add_monthly_changes(frame)
    january_2026 = result[result["period"] == "2026-01"].iloc[0]
    assert round(january_2026["mom_pct"], 2) == 9.09
    assert round(january_2026["yoy_pct"], 2) == 20.00


def test_missing_month_is_not_filled_or_interpolated():
    frame = pd.DataFrame(
        {
            "indicator_code": ["X", "X"],
            "country_code": ["TR", "TR"],
            "period": ["2025-01", "2025-03"],
            "value": [100.0, 120.0],
        }
    )
    result = add_monthly_changes(frame)
    march = result[result["period"] == "2025-03"].iloc[0]
    assert pd.isna(march["mom_pct"])


def test_validation_accepts_well_formed_monthly_observations():
    frame = pd.DataFrame(
        {
            "indicator_code": ["TR_RETAIL_VOLUME"],
            "country_code": ["TR"],
            "period": ["2026-01"],
            "value": [100.0],
            "unit": ["index"],
            "frequency": ["monthly"],
            "source": ["TUIK"],
            "status": ["verified"],
            "seasonal_adjustment": ["calendar_adjusted"],
            "price_basis": ["real"],
        }
    )
    assert validate_observations(frame) == []


def test_validation_rejects_non_monthly_rows():
    frame = pd.DataFrame(
        {
            "indicator_code": ["TR_GDP"],
            "country_code": ["TR"],
            "period": ["2026-01"],
            "value": [100.0],
            "unit": ["index"],
            "frequency": ["quarterly"],
            "source": ["TUIK"],
            "status": ["verified"],
        }
    )
    assert any("monthly rows only" in error for error in validate_observations(frame))

"""Reproducible monthly change calculations."""

from __future__ import annotations

import pandas as pd


def add_monthly_changes(frame: pd.DataFrame) -> pd.DataFrame:
    """Add MoM and YoY percentage changes using exact calendar-month matches.

    Missing prior months remain missing; no interpolation or forward filling is done.
    """
    result = frame.copy()
    result["period_key"] = pd.PeriodIndex(result["period"].astype(str), freq="M")
    result["value"] = pd.to_numeric(result["value"], errors="coerce")
    result["mom_pct"] = pd.NA
    result["yoy_pct"] = pd.NA

    group_columns = ["indicator_code", "country_code"]
    for _, group in result.groupby(group_columns, sort=False):
        index_by_period = {
            row.period_key: row.value
            for row in group.itertuples()
            if pd.notna(row.value)
        }
        for row_index, row in group.iterrows():
            current = row["value"]
            period = row["period_key"]
            if pd.isna(current):
                continue
            previous_month = index_by_period.get(period - 1)
            previous_year = index_by_period.get(period - 12)
            if previous_month is not None and previous_month != 0:
                result.at[row_index, "mom_pct"] = (current / previous_month - 1) * 100
            if previous_year is not None and previous_year != 0:
                result.at[row_index, "yoy_pct"] = (current / previous_year - 1) * 100

    return result.drop(columns=["period_key"])

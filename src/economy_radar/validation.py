"""Input validation for Economy Radar observation CSV files."""

from __future__ import annotations

import pandas as pd

REQUIRED_COLUMNS = {
    "indicator_code",
    "country_code",
    "period",
    "value",
    "unit",
    "frequency",
    "source",
    "status",
}
ALLOWED_STATUS = {"verified", "provisional", "needs_review", "missing", "illustrative"}


def validate_observations(frame: pd.DataFrame) -> list[str]:
    """Return validation errors. Empty list means the file passed structural checks."""
    errors: list[str] = []
    missing = sorted(REQUIRED_COLUMNS - set(frame.columns))
    if missing:
        return [f"Missing required columns: {', '.join(missing)}"]

    if frame.empty:
        return ["The uploaded file contains no observations."]

    if frame["indicator_code"].isna().any():
        errors.append("indicator_code contains empty values.")
    if frame["country_code"].isna().any():
        errors.append("country_code contains empty values.")
    if frame["source"].isna().any():
        errors.append("source contains empty values.")

    periods = pd.to_datetime(frame["period"].astype(str) + "-01", errors="coerce")
    if periods.isna().any():
        errors.append("period must use YYYY-MM format.")
    if (frame["frequency"].astype(str).str.lower() != "monthly").any():
        errors.append("V1 dashboard accepts monthly rows only; preserve other native frequencies separately.")

    numeric = pd.to_numeric(frame["value"], errors="coerce")
    if numeric.isna().any():
        errors.append("value must contain numeric observations; use blank cells for missing values.")

    invalid_status = sorted(set(frame["status"].dropna().astype(str)) - ALLOWED_STATUS)
    if invalid_status:
        errors.append(f"Unknown status values: {', '.join(invalid_status)}")

    key_columns = ["indicator_code", "country_code", "period", "source"]
    if all(column in frame.columns for column in key_columns):
        if frame.duplicated(key_columns).any():
            errors.append("Duplicate observations found for indicator, country, period and source.")

    if "price_basis" in frame.columns:
        allowed_basis = {"nominal", "real", "not_applicable"}
        invalid_basis = sorted(set(frame["price_basis"].dropna().astype(str)) - allowed_basis)
        if invalid_basis:
            errors.append(f"Unknown price_basis values: {', '.join(invalid_basis)}")

    return errors

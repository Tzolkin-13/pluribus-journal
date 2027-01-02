# Running the Economy Radar prototype

## Requirements
- Python 3.10 or newer
- Internet access only if you choose to retrieve external source files manually; the current dashboard itself does not fetch live data.

## Local setup

From the repository root:

```bash
python -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
streamlit run app.py
```

On Windows PowerShell, activate with:

```powershell
.venv\Scripts\Activate.ps1
```

## Load data

1. Open the local Streamlit address printed in the terminal.
2. Select **Download CSV template**.
3. Populate the template with observations exported from official sources.
4. Preserve each source's native frequency and metadata.
5. Upload the completed CSV.
6. Review validation messages, select an indicator and country, and inspect the chart and calculated changes.

Required columns:
- indicator_code
- country_code
- period (YYYY-MM)
- value
- unit
- frequency (monthly for this dashboard)
- source
- status

Optional but recommended:
- seasonal_adjustment
- price_basis

Allowed status values: verified, provisional, needs_review, missing, illustrative.

The dashboard refuses non-monthly records and duplicate observations. Blank numeric values remain missing and are not converted to zero. It does not interpolate gaps.

## Tests

```bash
python -m pip install -r requirements.txt
python -m pytest -q
```

## Live source connections

Live EVDS integration is not included in this first UI prototype. The official TCMB EVDS guide requires an individual API key sent in the HTTP request header. Do not commit this key. A dedicated adapter will be added only after exact series identifiers and response formats are verified.

TÜİK monthly retail volume series must retain the correct adjustment status: monthly change uses seasonally and calendar-adjusted data; annual change uses calendar-adjusted data. Do not calculate both from an arbitrary single series.

## Important
The dashboard is a local prototype. No production hosting, scheduled collection, investment recommendation or automated forecast is included.

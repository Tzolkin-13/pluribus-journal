# ECONOMY RADAR — PLB-STRATEGOS-001

Status: Conditionally accepted; prototype design authorized  
Version: Technical Design v1.0  
Initial universe: Türkiye  
Analysis cadence: Monthly  
Retail Intelligence: Included  
International comparison: Included  
Deployment: Local-first prototype; no production deployment authorized

## Purpose
A source-traceable economic intelligence workspace focused first on Türkiye and its retail sector, with a limited international comparison layer.

## V1 scope
- Türkiye macroeconomic indicator dashboard
- Monthly and annual changes for compatible monthly series
- Retail trade volume and retail sub-sector indicators
- International comparison for selected reference economies
- Source, observation period, unit, frequency, retrieval date and revision provenance
- Reproducible calculations and exportable research tables

## Reference economies
Germany, France, Italy, Spain, United Kingdom, Poland, United States and China. A country-indicator pair is displayed only when compatible official series and methodology are documented.

## V1 exclusions
- Forecasting and automated investment recommendations
- Store-level or private company data
- Treating revenue, profit and sales volume as equivalent
- Silent interpolation or imputation of missing observations
- Presenting illustrative values as real observations

## Proposed free/local-first stack
Python, Pandas, SQLite, Plotly, Streamlit, Pytest and GitHub.

## Delivery gates
1. Indicator dictionary and source registry
2. SQLite schema and validation rules
3. Türkiye official-data ingestion adapters
4. Retail analytics module
5. International comparability mapping
6. Dashboard and reproducible report export
7. Dual Review by LOGOS and OBSERVER perspectives

## Acceptance principles
Every observation retains source, reference period, publication/retrieval metadata, unit, frequency and revision state. Nominal and real measures are separate. Seasonally adjusted and unadjusted series are not mixed. Quarterly and annual series remain at native frequency.

## Current implementation state
This commit establishes documentation only. It does not claim that ingestion, database, dashboard, tests or deployment already exist.

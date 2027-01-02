# Economy Radar — Technical Design v1.0

## Product boundaries
Primary reporting geography is Türkiye. International comparison is supporting functionality. The reporting calendar is monthly, but each source series retains native observation frequency.

## Logical architecture
1. Source registry: institution, dataset ID, access method, terms, update cadence and documentation URL.
2. Ingestion adapters: API, CSV, XLSX and documented manual import.
3. Raw landing layer: immutable payload or file reference, retrieval timestamp and checksum where feasible.
4. Normalization: country, indicator, period, value, unit, frequency, seasonal-adjustment status and price basis.
5. Validation: schema, duplicate, outlier, frequency and source-reconciliation checks.
6. Analytical layer: compatible MoM/YoY calculations, index-base metadata, documented deflation and comparison tables.
7. Presentation: Streamlit dashboard and exportable reports.

## Suggested data model

### sources
id, institution, dataset_code, dataset_title, source_url, access_method, licence_note, update_frequency, last_checked_at.

### indicators
id, indicator_code, name, definition, domain, unit, native_frequency, seasonal_adjustment, price_basis, methodology_note.

### observations
id, indicator_id, source_id, country_code, period_start, period_end, period_label, value_numeric, unit, native_frequency, seasonal_adjustment, price_basis, publication_date, retrieved_at, source_observation_id, revision_status, raw_record_hash, validation_status.

### revisions
id, observation_id, previous_value, revised_value, detected_at, source_publication_date, revision_note.

### calculations
id, indicator_code, country_code, period_label, calculation_code, result_value, input_observation_ids, formula_version, calculated_at.

### audit_logs
id, event_type, entity_type, entity_id, event_timestamp, details.

## Data integrity rules
- Missing is NULL, never silently zero.
- Every observation references a source and preserves native frequency.
- Duplicate source observations are detected with stable identifiers and natural keys.
- Revisions are appended; historical values are not silently overwritten.
- Units and index base years are explicit.
- Seasonal-adjustment and price-basis metadata are mandatory when relevant.
- No cross-country ranking unless definitions, units, periods and methodology align.

## Calculation rules
For a compatible positive-valued monthly series:
MoM (%) = 100 * (x_t / x_(t-1) - 1)
YoY (%) = 100 * (x_t / x_(t-12) - 1)

Do not compute ratio growth where mathematically invalid. Store formula version and input observation references. Real/nominal conversion requires an appropriate documented deflator.

## Initial indicator families
Türkiye: CPI, producer prices, policy rate, exchange rates, industrial production, labour, GDP, retail volume, retail turnover and foreign trade.
International: comparable CPI/HICP, retail volume, industrial production, unemployment, GDP and policy rates.

Potential institutions include TÜİK, TCMB, Eurostat, IMF, World Bank and FRED. Verify each dataset's availability, definitions, access conditions and cadence before integration.

## International comparability
Maintain a country-indicator mapping with source, local definition, harmonized concept, unit, index base, seasonal-adjustment status, period, transformation and caveats. If series are not comparable, show them separately with a warning.

## Retail Intelligence
Distinguish retail trade volume, retail turnover/value, retail sub-sector indices and food/non-food only where source categories support it. Revenue, profit and volume are separate concepts. V1 uses official sector-level data.

## Proposed repository layout
- projects/economy-radar/README.md
- projects/economy-radar/TECHNICAL_DESIGN.md
- projects/economy-radar/DATA_DICTIONARY.md
- projects/economy-radar/DATA_SOURCES.md
- projects/economy-radar/IMPLEMENTATION_PLAN.md
- projects/economy-radar/schemas/
- projects/economy-radar/src/ingestion/
- projects/economy-radar/src/validation/
- projects/economy-radar/src/analytics/
- projects/economy-radar/src/reporting/
- projects/economy-radar/tests/

## Security and operation
Prototype runs locally by default. Never commit secrets, credentials, private datasets or personal data. Hosted deployment, scheduled collection, external paid services or production release require separate review.

## Open design questions
- Which exact TÜİK and TCMB datasets have stable machine-readable access?
- Which international retail series are comparable to Türkiye's series?
- How are revisions and seasonal-adjustment changes represented?
- Which indicators are monthly and which remain quarterly or annual?

Resolve these questions during source inventory. A source portal homepage does not prove a specific series is available through an API.

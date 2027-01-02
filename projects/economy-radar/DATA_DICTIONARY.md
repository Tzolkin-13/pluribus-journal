# Economy Radar — Initial Data Dictionary

Candidate dictionary only. Verify exact identifiers, definitions, units and availability against official documentation before ingestion.

| Code | Indicator family | Geography | Native frequency | Measurement notes |
|---|---|---|---|---|
| TR_CPI | Consumer price index | Türkiye | Monthly | Separate index from inflation rates |
| TR_PPI | Producer price index | Türkiye | Monthly | Preserve definition and base |
| TR_POLICY_RATE | Policy rate | Türkiye | Event/daily or monthly snapshot | Define effective-date convention |
| TR_FX_USD | USD/TRY reference rate | Türkiye | Daily | Monthly average differs from month-end |
| TR_FX_EUR | EUR/TRY reference rate | Türkiye | Daily | Monthly average differs from month-end |
| TR_IPI | Industrial production | Türkiye | Monthly | Adjusted and unadjusted series separate |
| TR_LABOUR | Labour indicators | Türkiye | Source-native | Preserve survey and period definition |
| TR_GDP | Gross domestic product | Türkiye | Quarterly | Never fabricate monthly observations |
| TR_RETAIL_VOLUME | Retail trade volume | Türkiye | Monthly | Volume index, not nominal revenue |
| TR_RETAIL_TURNOVER | Retail turnover/value | Türkiye | Monthly where available | Nominal unless appropriately deflated |
| TR_TRADE | Foreign trade | Türkiye | Monthly | Separate value, quantity and balance |

## Required metadata
Indicator code, country code, reference period, value, unit, native frequency, source institution and dataset ID, source URL, publication date where available, retrieval timestamp, adjustment status, price basis, validation status and revision information.

## Status vocabulary
- verified: source and metadata checked; observation passed validation
- provisional: source-published but subject to revision
- needs_review: discrepancy or metadata gap
- missing: expected observation unavailable
- illustrative: synthetic example only; never presented as observed economic data

Internal codes do not imply that source APIs are already connected.

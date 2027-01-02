# Economy Radar — Source Verification Notes

Verification performed during initial prototype planning.

## TÜİK retail sales volume

Official metadata for the monthly Trade Sales Volume Index describes the index as measuring monthly sales volume for businesses in trade. Retail sales volume is a volume measure at constant prices. The metadata distinguishes:
- annual change: calendar-adjusted index compared with the same month of the previous year
- monthly change: seasonally and calendar-adjusted index compared with the previous month

Official example metadata:
- https://veriportali.tuik.gov.tr/tr/press/58266/metadata
- https://veriportali.tuik.gov.tr/tr/press/58265

Implementation consequence: retain adjustment status as metadata and do not calculate or label monthly and annual rates from the same adjustment variant without checking the official series definition.

## TCMB EVDS

The official EVDS Python guide states that a registered EVDS user obtains an individual API key from the profile page and sends the key in the HTTP request header. The guide documents JSON, CSV and XML responses and the native frequency options.

Official documentation:
- https://evds3.tcmb.gov.tr/igmevdsms-dis/documents/showDocument?docId=4
- https://evds3.tcmb.gov.tr/igmevdsms-dis/documents/showDocument?docId=17

Implementation consequence: do not hard-code or commit an API key. A future adapter must read the key from a local environment variable or secret store. Exact series identifiers and response schemas must be checked against the current EVDS catalogue before production ingestion.

## Current verification boundary

This source check confirms the published definitions and access requirements cited above. It does not confirm that every proposed indicator has a stable API series ID, nor does it establish a live connection. Those checks remain Phase 1 work.

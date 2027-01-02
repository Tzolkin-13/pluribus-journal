# TÜİK SDMX Integration — Source Verification

Status: verified integration path; retail dataflow mapping still requires authenticated metadata discovery.

## Primary source

- Dataset: TÜİK, Ticaret Satış Hacim Endeksi (2021=100)
- Latest verified release at this research checkpoint: October 2026, published 11 December 2026.
- Next release announced by TÜİK: 11 January 2027.
- Series begins in January 2010.
- Geographic scope: Türkiye.
- Official bulletin: https://veriportali.tuik.gov.tr/tr/press/58268
- Official metadata: https://veriportali.tuik.gov.tr/tr/press/58268/metadata
- Official SDMX service documentation: https://veriportali.tuik.gov.tr/en/sdmx-web-service-documentation

## Indicator semantics

The retail sales volume index is a constant-price volume measure intended to remove price effects. It is not nominal turnover and it is not profit.

TÜİK publishes:
- Year-on-year changes using calendar-adjusted index observations.
- Month-on-month changes using seasonally and calendar-adjusted index observations.

These adjusted series must remain distinct in the data model. Do not derive both rates from one unadjusted series or mix adjustment statuses.

The bulletin provides retail trade and subgroups including food, beverages and tobacco; non-food excluding automotive fuel; selected non-food groups; mail/internet sales; and automotive fuel.

## Authentication

The current TÜİK SDMX service documentation specifies authenticated access:
1. A Data Portal user completes SMS phone verification and generates an API key from User Information.
2. Exchange the API key for an access token at:
   https://giris.tuik.gov.tr/realms/web/protocol/openid-connect/token
3. Token request form fields:
   - grant_type=password
   - client_id=nsi-ws-consumer
   - api_key=<API_KEY>
4. Send the returned token as Authorization: Bearer <access_token> on SDMX requests.

Do not commit API keys, access tokens, or credentials. Do not request that secrets be pasted into chat. Use a local environment variable or local secret store. Token refresh and expiry handling must be implemented before scheduled ingestion.

## Metadata-first discovery — required before hardcoding

The official documentation describes the REST base:
https://nsiws.tuik.gov.tr/rest/

The service supports dataflow, data structure definition (DSD), codelist, and data queries. The documentation's example for listing all dataflows is:
https://nsiws.tuik.gov.tr/rest/dataflow/TR/latest

This project must search the authenticated dataflow inventory for the official retail/trade sales volume dataset, then:
1. Record the exact dataflow ID, agency, and version.
2. Retrieve the linked DSD and preserve dimension order.
3. Retrieve the relevant codelists and content constraints.
4. Identify the exact dimension combination for total retail trade and each subgroup.
5. Query monthly observations with explicit startPeriod/endPeriod.
6. Preserve the source's adjustment status and observation flags.

Do not infer or invent a dataflow ID from the bulletin title or an older table identifier.

## Data query and formats

The documented SDMX data-query pattern is:
https://nsiws.tuik.gov.tr/rest/data/TR,{DATAFLOW_ID},{VERSION}/{SERIES_KEY}

The series key must follow the dimension order defined in the DSD. Time bounds use startPeriod and endPeriod. Documented output formats include SDMX-ML 2.1, SDMX-CSV, and JSON-stat.

## Prototype integration requirements

- Add a TÜİK SDMX adapter only after the exact retail dataflow and DSD are verified.
- Store source URL, retrieval timestamp, reference period, unit, base year, adjustment status, dataflow/version, and observation flags with each imported observation.
- Preserve missing observations; never interpolate or silently convert missing values to zero.
- Keep nominal turnover, real sales volume, and profit as separate metric families.
- Record revisions and retrieval snapshots; never overwrite historical source snapshots without an audit trail.
- Keep CSV upload available as a fallback when credentials or the official service are unavailable.

## Verification checkpoint

Verified from the official TÜİK bulletin and service documentation:
- October 2026 is the latest bulletin available at this checkpoint.
- Retail volume: +5.6% year-on-year and -0.4% month-on-month in October 2026.
- The two rates use different adjustment bases as described above.
- Authenticated SDMX access uses an API key to obtain a bearer access token.

Not yet verified:
- Exact retail/trade sales volume dataflow ID and version.
- Exact DSD dimension order and code values for the total retail series and subgroups.
- Successful authenticated API response and the current response schema for this dataset.
- Any production ingestion or scheduled refresh.

No live ingestion is claimed until these remaining checks pass.

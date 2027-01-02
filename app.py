"""Local-first Economy Radar CSV dashboard prototype."""

from __future__ import annotations

import io

import pandas as pd
import plotly.express as px
import streamlit as st

from src.economy_radar.metrics import add_monthly_changes
from src.economy_radar.validation import validate_observations

st.set_page_config(page_title="ECONOMY RADAR", page_icon="📊", layout="wide")
st.title("ECONOMY RADAR")
st.caption("PLB-STRATEGOS-001 · Türkiye-first monthly economic intelligence prototype")

st.info(
    "This prototype does not fetch live data yet. Upload a source-traceable CSV. "
    "Do not treat illustrative or unverified observations as official economic data."
)

template = (
    "indicator_code,country_code,period,value,unit,frequency,source,status,"
    "seasonal_adjustment,price_basis\n"
    "TR_RETAIL_VOLUME,TR,2026-01,,index,monthly,TUIK,verified,calendar_adjusted,real\n"
)
st.download_button(
    "Download CSV template",
    data=template,
    file_name="economy_radar_observations_template.csv",
    mime="text/csv",
)

uploaded = st.file_uploader("Upload monthly observations (CSV)", type=["csv"])
if uploaded is None:
    st.subheader("Prototype modules")
    left, right = st.columns(2)
    with left:
        st.markdown("**Türkiye Radar**")
        st.write("Official macroeconomic indicators with source and period metadata.")
        st.markdown("**Retail Intelligence**")
        st.write("Retail volume and nominal turnover remain separate measures.")
    with right:
        st.markdown("**Global Comparison**")
        st.write("Country comparisons appear only when methodology and units are compatible.")
        st.markdown("**Evidence & revisions**")
        st.write("Source status and revision history are part of each observation.")
    st.stop()

try:
    raw = uploaded.getvalue()
    observations = pd.read_csv(io.BytesIO(raw), dtype={"period": "string"})
except Exception as exc:  # Streamlit should explain malformed user files.
    st.error(f"CSV could not be read: {exc}")
    st.stop()

errors = validate_observations(observations)
if errors:
    st.error("The uploaded file did not pass validation.")
    for error in errors:
        st.write(f"- {error}")
    st.stop()

observations["value"] = pd.to_numeric(observations["value"], errors="coerce")
observations = observations[observations["value"].notna()].copy()
if observations.empty:
    st.warning("No numeric observations are available. Blank values are treated as missing, not zero.")
    st.stop()

observations["period_date"] = pd.to_datetime(observations["period"] + "-01")
indicators = sorted(observations["indicator_code"].unique())
countries = sorted(observations["country_code"].unique())

filter_a, filter_b = st.columns(2)
with filter_a:
    selected_indicator = st.selectbox("Indicator", indicators)
with filter_b:
    selected_country = st.selectbox("Country", countries)

filtered = observations[
    (observations["indicator_code"] == selected_indicator)
    & (observations["country_code"] == selected_country)
].sort_values("period_date")

calculated = add_monthly_changes(filtered)
latest = calculated.iloc[-1]
metric_a, metric_b, metric_c = st.columns(3)
metric_a.metric("Latest observation", f"{latest['value']:,.3f} {latest['unit']}", latest["period"])
metric_b.metric(
    "Monthly change",
    "—" if pd.isna(latest["mom_pct"]) else f"{latest['mom_pct']:.2f}%",
)
metric_c.metric(
    "Annual change",
    "—" if pd.isna(latest["yoy_pct"]) else f"{latest['yoy_pct']:.2f}%",
)

figure = px.line(
    filtered,
    x="period_date",
    y="value",
    markers=True,
    title=f"{selected_indicator} · {selected_country}",
    labels={"period_date": "Reference month", "value": filtered["unit"].iloc[0]},
)
st.plotly_chart(figure, use_container_width=True)

st.subheader("Observation provenance")
provenance_columns = [
    column for column in [
        "period", "value", "unit", "source", "status",
        "seasonal_adjustment", "price_basis",
    ] if column in calculated.columns
]
st.dataframe(calculated[provenance_columns], use_container_width=True, hide_index=True)

csv_bytes = calculated.to_csv(index=False).encode("utf-8")
st.download_button(
    "Download calculated observations",
    data=csv_bytes,
    file_name="economy_radar_calculated.csv",
    mime="text/csv",
)

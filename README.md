# Prince Albert TSA — dashboard data package

Prepared from the user's validated December 2026 Saskatchewan forest landscape project exports. Original inputs are unchanged.

## Contents
- `data/spatial/`: six geographic GeoJSON layers, plus three transparent categorical image overlays for Leaflet.
- `data/spatial_manifest.json`: relative paths, image bounds (latitude, longitude), source classes, colours and original pixel-area totals.
- `data/results/`: original summary CSVs, plus final assessed Fire 238 class statistics derived from the masked raster. The preliminary GEE severity CSV is intentionally excluded from this public-facing package. Keep the original in the local project archive. Individual flagged FRI records are also excluded; the QA summary remains included.
- `maps/`: four original 300 dpi maps, unchanged.
- `22_prepare_dashboard_data.py`: reproducible preparation script (GDAL/OGR, NumPy, Pillow).

## Use
Copy the contents into the local `08_portfolio/dashboard` folder. The static HTML/JavaScript dashboard is the next development step; this package contains prepared data, not the website itself. When using Leaflet use the raster image bounds in the manifest with the default EPSG:3857 map and the GeoJSON coordinates as supplied.

## Accuracy and limitations
- GeoJSON simplification tolerances: TSA 30 m, province 250 m, ecoregions 150 m, FRI 45 m, Fire 238 outline 20 m, 2025 fires 30 m; FRI footprint clipped to the TSA before simplification. Geometries are visualization-only, not authoritative analysis inputs.
- Raster display overlays reprojected to EPSG:3857 using nearest-neighbour resampling. Output display cells are 35 m (severity) or 70 m (historical disturbance) in Web Mercator, not ground distances. Original projected 20 m and 30 m cells determine statistics. NoData is transparent. Historical palettes are adjusted for web visibility; the original static maps retain their own colours.
- Fire 238 validated total 1,480,078 pixels, 59,203.12 ha. Classes 6 and 7 combined 39,237.52 ha (66.27610166%, displayed 66.28%). Preliminary dNBR classification: 2024 vs 2026 imagery, no field validation, post-fire recovery may influence spectral response.
- Harvest 840,557 pixels = 75,650.13 ha; wildfire 1,472,166 pixels = 132,494.94 ha. Historical denominator is 3,160,058.94 ha (rasterized projected TSA), different from the vector-based 3,272,349.43 ha used for FRI and NBAC summaries.
- 2025 wildfire features: 19 records, not necessarily 19 unique fire events (one ID repeats). Only the fire ID, year, cause and version are exposed in GeoJSON. Use the original summary CSV for analysis; do not calculate statistics from simplified web geometries.
- Ecoregions: seven source features representing three named ecoregions. Regional statistics correspond to the full respective analyzed ecoregions, not the TSA alone.
- Source attribution: Government of Saskatchewan (FRI and Timber Supply Areas); Statistics Canada (provincial boundary, exact edition to confirm); Natural Resources Canada (National Burned Area Composite 2025 and NTEMS 1985–2020 harvest/fire products accessed via GEE community catalog); Copernicus Sentinel-2 (2024, 2026). Ecoregion boundaries: use the original project data register to confirm exact edition/provider attribution before publication. Full methodological references and publication conditions should be documented in the technical report.

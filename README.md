
# Prince Albert Boreal Forest Landscape Explorer

An interactive geospatial assessment of forest resources, historical disturbance, wildfire extent and satellite-derived burn severity within the Prince Albert Timber Supply Area (TSA), Saskatchewan, Canada.

**Author:** Oluwaseyi Ezekiel  
**Completed:** December 2026  
**Project type:** Independent Geospatial Portfolio Project

## Project Overview

This project integrates forest inventory datasets, ecological boundaries, historical disturbance products and multispectral satellite imagery to characterize boreal forest landscapes and support environmental monitoring and forest resource assessment.

## Project Objectives

- Assess forest composition, structure, growing stock and inventory coverage.
- Quantify historical harvesting and wildfire disturbance between 2011 and 2020.
- Evaluate the spatial extent of 2025 wildfires and their overlap with available forest inventory.
- Assess satellite-derived burn severity for Fire 238 using Sentinel-2 imagery.
- Communicate analytical findings through an interactive geospatial dashboard.

## Dashboard Sections

- Overview
- Forest Inventory
- Historical Disturbance
- 2025 Wildfires
- Fire 238 Burn Severity
- Maps and Methodology

## Tools and Technologies

### Geospatial Analysis

- QGIS
- Google Earth Engine
- Python
- GDAL, OGR and OSR
- NumPy and SciPy

### Web Development and Visualization

- HTML, CSS and JavaScript
- Leaflet
- Chart.js
- Papa Parse
- Git and GitHub Pages

## Repository Structure

- `data/spatial/` — Geographic vector layers and classified raster overlays.
- `data/results/` — Statistical summaries and quality assurance outputs.
- `data/spatial_manifest.json` — Spatial metadata, raster bounds and classification information.
- `maps/` — Static cartographic outputs.
- HTML, CSS and JavaScript files — Interactive dashboard interface and functionality.

Original source datasets and analytical processing scripts are maintained separately in the local project archive.

## Data Sources and Acknowledgments

- Government of Saskatchewan — Forest Resource Inventory and Timber Supply Areas.
- Agriculture and Agri-Food Canada — National Ecological Framework, Ecoregions.
- Statistics Canada — Province and Territory 2026, published November 2026. Licensed under the Open Government Licence – Canada.
- Natural Resources Canada — National Burned Area Composite, 2025.
- Hermosilla et al. — Canada Landsat-derived forest harvest and wildfire disturbance products, accessed through the Google Earth Engine community catalog curated by Samapriya Roy.
- European Union Copernicus Programme — Modified Copernicus Sentinel data (2024 and 2026).
- Google Earth Engine — Cloud Score+, licensed under Creative Commons Attribution 4.0 International.
- OpenStreetMap contributors — Web map basemap.

Detailed source links, analytical parameters and quality assurance procedures are documented on the Maps and Methodology page.

Third-party datasets remain subject to their respective licenses and attribution requirements. Original source data have been processed, clipped, summarized or simplified for this project.

## Analytical Limitations

- Forest inventory coverage is incomplete and does not represent current conditions throughout the entire study area.
- Historical disturbance patches represent connected raster pixels rather than independently verified disturbance events.
- Wildfire perimeter intersections indicate spatial exposure rather than confirmed forest damage.
- Satellite-derived burn severity represents spectral change and has not been locally field-validated.
- Web map geometries and raster overlays are intended for visualization rather than authoritative spatial analysis.
- Numerical reconciliation establishes internal consistency, not independent thematic or spatial accuracy.

## Running Locally

From the repository directory, start a local web server:

```bash
python -m http.server 8000
```

Open `http://localhost:8000` in a web browser.

## Copyright and Reuse

Copyright © 2026 Oluwaseyi Ezekiel. All rights reserved.

This project is publicly accessible for professional review, educational reference and portfolio demonstration.

Original project content is subject to the terms in the LICENSE file. Third-party datasets and software remain subject to their respective licenses.

## Disclaimer

This independent portfolio project is not an official Government of Saskatchewan product and is not endorsed by the referenced data providers.

The findings are intended for educational and professional demonstration rather than operational forest management decisions.

## Author

Oluwaseyi Ezekiel

Master of Geomatics for Environmental Management  
University of British Columbia

[Geospatial Portfolio](https://oluwaseyigezekiel.github.io/portfolio/)

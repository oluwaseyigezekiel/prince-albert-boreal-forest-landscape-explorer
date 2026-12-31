
/* ==========================================
   INTERACTIVE LEAFLET MAP
   ========================================== */

const landscapeMap = L.map("map", {
    zoomSnap: 0.25,
    zoomDelta: 0.5
}).setView([54.0, -106.0], 6);


/* ==========================================
   MOBILE SCREEN DETECTION
   ========================================== */

const mobileScreen = window.matchMedia(
    "(max-width: 768px)"
);

let legendCollapsed = mobileScreen.matches;


/* ==========================================
   BASEMAPS
   ========================================== */

const osmBasemap = L.tileLayer(
    "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    {
        attribution: "&copy; OpenStreetMap contributors",
        maxZoom: 19
    }
);

const lightBasemap = L.tileLayer(
    "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    {
        attribution: "&copy; OpenStreetMap contributors",
        maxZoom: 19,
        className: "grayscale-basemap"
    }
);

const satelliteBasemap = L.tileLayer(
    "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    {
        attribution: "Tiles &copy; Esri",
        maxZoom: 19
    }
);

lightBasemap.addTo(landscapeMap);

const baseMaps = {
    "Light Gray": lightBasemap,
    "OpenStreetMap": osmBasemap,
    "Satellite Imagery": satelliteBasemap
};

const layerControl = L.control.layers(baseMaps, {}, {
    collapsed: true,
    position: "topright"
}).addTo(landscapeMap);

L.control.scale({
    metric: true,
    imperial: false
}).addTo(landscapeMap);


/* ==========================================
   MAP COLOUR PALETTE
   ========================================== */

const colors = {
    uplands: "#A3B89B",
    lowlands: "#B3CBD1",
    transition: "#E5D6AE",
    province: "#737B80",
    tsa: "#173F35",
    fri: "#64748B",
    fire238: "#B45309",
    wildfires2025: "#DC2626",
    unknown: "#B0B0B0"
};


/* ==========================================
   MAP DRAWING ORDER
   ========================================== */

const panes = {
    ecoregionPane: 410,
    friPane: 420,
    historicalDisturbancePane: 425,
    wildfirePane: 430,
    burnSeverityPane: 435,
    provincePane: 440,
    tsaPane: 450,
    fire238Pane: 460
};

Object.entries(panes).forEach(([name, order]) => {

    landscapeMap.createPane(name);

    landscapeMap.getPane(name).style.zIndex = order;

});


/* ==========================================
   ECOREGION COLOUR CLASSIFICATION
   ========================================== */

function getEcoregionColor(name) {

    switch (String(name).trim().toLowerCase()) {

        case "mid-boreal upland":
        case "mid-boreal uplands":
            return colors.uplands;

        case "mid-boreal lowland":
        case "mid-boreal lowlands":
            return colors.lowlands;

        case "boreal transition":
            return colors.transition;

        default:
            return colors.unknown;
    }
}


/* ==========================================
   POPUP AND TOOLTIP HELPER
   ========================================== */

function bindFeatureInfo(layer, title, description = "") {

    const popup = document.createElement("div");

    popup.className = "feature-popup";

    const heading = document.createElement("strong");

    heading.textContent = title;

    popup.appendChild(heading);

    if (description) {

        const detail = document.createElement("p");

        detail.textContent = description;

        popup.appendChild(detail);
    }

    const tooltip = document.createElement("span");

    tooltip.textContent = title;

    layer.bindPopup(popup);

    layer.bindTooltip(tooltip, {

        sticky: true,

        className: "landscape-tooltip"

    });
}


/* ==========================================
   SPATIAL LAYER CONFIGURATION
   ========================================== */

const layerDefinitions = [

    /* HISTORICAL HARVEST */

    {
        key: "harvest",

        name: "Historical Harvest (2011–2020)",

        type: "raster",

        manifestKey: "harvest",

        visible: false,

        options: {

            pane: "historicalDisturbancePane",

            opacity: 1.0,

            interactive: false,

            alt: "Historical forest harvesting from 2011 to 2020"
        },

        legend: []
    },


    /* HISTORICAL WILDFIRE */

    {
        key: "historicalWildfire",

        name: "Historical Wildfire (2011–2020)",

        type: "raster",

        manifestKey: "wildfire",

        visible: false,

        options: {

            pane: "historicalDisturbancePane",

            opacity: 1.0,

            interactive: false,

            alt: "Historical wildfire disturbance from 2011 to 2020"
        },

        legend: []
    },


    /* FIRE 238 BURN SEVERITY */

    {
        key: "burnSeverity",

        name: "Fire 238 Burn Severity",

        type: "raster",

        manifestKey: "burn_severity",

        visible: false,

        options: {

            pane: "burnSeverityPane",

            opacity: 0.85,

            interactive: false,

            alt: "Fire 238 spectral burn severity classification"
        },

        legend: []
    },


    /* SASKATCHEWAN BOUNDARY */

    {
        key: "province",

        name: "Saskatchewan Boundary",

        type: "vector",

        manifestKey: "province",

        visible: true,

        options: {

            pane: "provincePane",

            interactive: false,

            style: {

                color: colors.province,

                weight: 1.5,

                fill: false
            }
        },

        legend: [

            {
                label: "Saskatchewan Boundary",

                color: colors.province,

                type: "line"
            }
        ]
    },


    /* BOREAL ECOREGIONS */

    {
        key: "ecoregions",

        name: "Boreal Ecoregions",

        type: "vector",

        manifestKey: "ecoregions",

        visible: true,

        options: {

            pane: "ecoregionPane",

            style: feature => ({

                color: "#FFFFFF",

                weight: 1,

                fillColor: getEcoregionColor(
                    feature.properties?.name || "Unknown"
                ),

                fillOpacity: 0.75

            }),

            onEachFeature: (feature, layer) => {

                const name =
                    feature.properties?.name || "Unknown";

                bindFeatureInfo(

                    layer,

                    name,

                    "Boreal ecoregion"

                );
            }
        },

        legend: [

            {
                label: "Mid-Boreal Uplands",

                color: colors.uplands,

                type: "fill"
            },

            {
                label: "Mid-Boreal Lowlands",

                color: colors.lowlands,

                type: "fill"
            },

            {
                label: "Boreal Transition",

                color: colors.transition,

                type: "fill"
            }
        ]
    },


    /* PRINCE ALBERT TIMBER SUPPLY AREA */

    {
        key: "tsa",

        name: "Prince Albert TSA",

        type: "vector",

        manifestKey: "tsa",

        visible: true,

        options: {

            pane: "tsaPane",

            style: {

                color: colors.tsa,

                weight: 3,

                opacity: 1,

                fill: false,

                dashArray: "8, 4"
            },

            onEachFeature: (feature, layer) => {

                bindFeatureInfo(

                    layer,

                    "Prince Albert Timber Supply Area",

                    "Primary study area"

                );
            }
        },

        legend: [

            {
                label: "Prince Albert TSA",

                color: colors.tsa,

                type: "dashed"
            }
        ]
    },


    /* FOREST RESOURCE INVENTORY COVERAGE */

    {
        key: "fri",

        name: "FRI Coverage",

        type: "vector",

        manifestKey: "fri",

        visible: false,

        options: {

            pane: "friPane",

            style: {

                color: colors.fri,

                weight: 1.5,

                fillColor: colors.fri,

                fillOpacity: 0.25
            },

            onEachFeature: (feature, layer) => {

                bindFeatureInfo(

                    layer,

                    "Forest Resource Inventory",

                    "Mapped inventory coverage"

                );
            }
        },

        legend: [

            {
                label: "FRI Coverage",

                color: colors.fri,

                type: "fill"
            }
        ]
    },


    /* FIRE 238 BOUNDARY */

    {
        key: "fire238",

        name: "Fire 238 Boundary",

        type: "vector",

        manifestKey: "fire238",

        visible: false,

        options: {

            pane: "fire238Pane",

            style: {

                color: colors.fire238,

                weight: 2,

                fill: false
            },

            onEachFeature: (feature, layer) => {

                bindFeatureInfo(

                    layer,

                    "Fire 238",

                    "Burn severity assessment perimeter"

                );
            }
        },

        legend: [

            {
                label: "Fire 238 Boundary",

                color: colors.fire238,

                type: "line"
            }
        ]
    },


    /* 2025 WILDFIRE BOUNDARIES */

    {
        key: "wildfires2025",

        name: "2025 Wildfire Boundaries",

        type: "vector",

        manifestKey: "nbac",

        visible: false,

        options: {

            pane: "wildfirePane",

            style: {

                color: colors.wildfires2025,

                weight: 1.2,

                fillColor: colors.wildfires2025,

                fillOpacity: 0.30
            },

            onEachFeature: (feature, layer) => {

                bindFeatureInfo(

                    layer,

                    "2025 Wildfire",

                    "Mapped wildfire perimeter"

                );
            }
        },

        legend: [

            {
                label: "2025 Wildfire Boundaries",

                color: colors.wildfires2025,

                type: "fill"
            }
        ]
    }

];


/* ==========================================
   SPATIAL DATA STORAGE
   ========================================== */

const spatialLayers = {};

let spatialManifest = null;


/* ==========================================
   LOAD JSON DATA
   ========================================== */

async function loadJSON(url) {

    const response = await fetch(url);

    if (!response.ok) {

        throw new Error(
            `HTTP ${response.status}: ${url}`
        );
    }

    return response.json();
}


/* ==========================================
   DYNAMIC MAP LEGEND
   ========================================== */

const mapLegend = L.control({

    position: "bottomleft"

});

let legendContainer;


mapLegend.onAdd = function () {

    legendContainer = L.DomUtil.create(

        "div",

        "leaflet-map-legend"

    );

    L.DomEvent.disableClickPropagation(
        legendContainer
    );

    L.DomEvent.disableScrollPropagation(
        legendContainer
    );

    return legendContainer;
};


mapLegend.addTo(landscapeMap);


/* ==========================================
   UPDATE MAP LEGEND
   ========================================== */

function updateLegend() {

    if (!legendContainer) return;

    const isMobile = mobileScreen.matches;

    const collapsed = isMobile && legendCollapsed;

    legendContainer.classList.toggle(
        "mobile-legend-collapsed",
        collapsed
    );

    legendContainer.innerHTML = `
        <div class="legend-title">
            Map Legend
        </div>
    `;


    /* MOBILE LEGEND TOGGLE */

    const legendToggle = document.createElement("button");

    legendToggle.type = "button";

    legendToggle.className = "mobile-legend-toggle";

    legendToggle.textContent = collapsed
        ? "Show legend +"
        : "Hide legend −";

    legendToggle.setAttribute(
        "aria-expanded",
        String(!collapsed)
    );

    legendToggle.setAttribute(
        "aria-controls",
        "overview-legend-items"
    );

    legendToggle.addEventListener("click", function () {

        legendCollapsed = !legendCollapsed;

        legendContainer.classList.toggle(
            "mobile-legend-collapsed",
            legendCollapsed
        );

        legendToggle.textContent = legendCollapsed
            ? "Show legend +"
            : "Hide legend −";

        legendToggle.setAttribute(
            "aria-expanded",
            String(!legendCollapsed)
        );

        legendItems.hidden = legendCollapsed;

    });

    legendContainer.appendChild(legendToggle);


    /* LEGEND CONTENT CONTAINER */

    const legendItems = document.createElement("div");

    legendItems.id = "overview-legend-items";

    legendItems.hidden = collapsed;

    legendContainer.appendChild(legendItems);

    let visibleItems = 0;


    /* GENERATE LEGEND FROM ACTIVE LAYERS */

    layerDefinitions.forEach(definition => {

        const layer = spatialLayers[definition.key];

        if (!layer || !landscapeMap.hasLayer(layer)) {

            return;
        }

        definition.legend.forEach(item => {

            const row = document.createElement("div");

            row.className = "legend-row";

            const symbol = document.createElement("span");

            symbol.className =
                `legend-symbol legend-${item.type}`;

            symbol.style.setProperty(

                "--symbol-color",

                item.color

            );

            const label = document.createElement("span");

            label.textContent = item.label;

            row.appendChild(symbol);

            row.appendChild(label);

            legendItems.appendChild(row);

            visibleItems++;

        });

    });


    /* EMPTY LEGEND MESSAGE */

    if (visibleItems === 0) {

        const message = document.createElement("div");

        message.className = "legend-empty";

        message.textContent =
            "No thematic layers selected";

        legendItems.appendChild(message);
    }
}


landscapeMap.on(

    "overlayadd overlayremove",

    updateLegend

);


/* ==========================================
   RESPONSIVE LEGEND BEHAVIOUR
   ========================================== */

mobileScreen.addEventListener("change", function (event) {

    legendCollapsed = event.matches;

    updateLegend();

    landscapeMap.invalidateSize();

});


updateLegend();


/* ==========================================
   BUILD RASTER LEGEND FROM MANIFEST
   ========================================== */

function buildRasterLegend(raster) {

    if (!raster.classes) {

        return [];
    }

    return Object.entries(raster.classes)

        .map(([key, item]) => {

            if (!item || typeof item !== "object") {

                return null;
            }

            const color = item.color;

            if (!color) {

                return null;
            }

            return {

                label: item.label || item.name || String(key),

                color: color,

                type: "fill"

            };

        })

        .filter(Boolean);
}


/* ==========================================
   LOAD VECTOR AND RASTER DATASETS
   ========================================== */

async function loadSpatialLayer(definition) {

    try {

        /* RASTER IMAGE OVERLAYS */

        if (definition.type === "raster") {

            const raster =
                spatialManifest?.rasters?.[
                    definition.manifestKey
                ];

            if (!raster || !raster.url || !raster.bounds) {

                throw new Error(

                    `Missing raster metadata: ${definition.manifestKey}`

                );
            }

            const layer = L.imageOverlay(

                raster.url,

                raster.bounds,

                definition.options

            );

            definition.legend =
                buildRasterLegend(raster);

            layer.on("error", () => {

                console.error(

                    `Error loading ${definition.name}: ${raster.url}`

                );

            });

            return layer;
        }


        /* VECTOR GEOJSON LAYERS */

        const vector =
            spatialManifest?.vectors?.[
                definition.manifestKey
            ];

        const vectorUrl =
            typeof vector === "string"
                ? vector
                : vector?.url;

        if (!vectorUrl) {

            throw new Error(

                `Missing vector metadata: ${definition.manifestKey}`

            );
        }

        const data = await loadJSON(vectorUrl);

        return L.geoJSON(

            data,

            definition.options

        );

    } catch (error) {

        console.error(

            `Error loading ${definition.name}:`,

            error

        );

        return null;
    }
}


/* ==========================================
   FOCUS ON PRIMARY STUDY AREA
   ========================================== */

function returnToStudyArea(animate = false) {

    const studyArea = spatialLayers.tsa;

    const ecoregions = spatialLayers.ecoregions;

    let bounds = null;

    if (studyArea && studyArea.getBounds().isValid()) {

        bounds = studyArea.getBounds();

    } else if (
        ecoregions &&
        ecoregions.getBounds().isValid()
    ) {

        bounds = ecoregions.getBounds();
    }

    if (!bounds) return;

    landscapeMap.closePopup();

    const options = {

        padding: mobileScreen.matches
            ? [30, 45]
            : [60, 60],

        maxZoom: 9

    };

    if (animate) {

        landscapeMap.flyToBounds(bounds, {

            ...options,

            duration: 1.2

        });

    } else {

        landscapeMap.fitBounds(

            bounds,

            options

        );
    }
}


/* ==========================================
   INITIALIZE SPATIAL LAYERS
   ========================================== */

async function initializeSpatialLayers() {

    try {

        spatialManifest = await loadJSON(

            "data/spatial_manifest.json"

        );

        if (
            !spatialManifest.vectors ||
            !spatialManifest.rasters
        ) {

            throw new Error(

                "Spatial manifest is missing vector or raster metadata."

            );
        }

        const loadedLayers = await Promise.all(

            layerDefinitions.map(loadSpatialLayer)

        );

        layerDefinitions.forEach((definition, index) => {

            const layer = loadedLayers[index];

            if (!layer) return;

            spatialLayers[definition.key] = layer;

            layerControl.addOverlay(

                layer,

                definition.name

            );

            if (definition.visible) {

                layer.addTo(landscapeMap);
            }

        });

        returnToStudyArea();

        updateLegend();

        const loadedCount =
            Object.keys(spatialLayers).length;

        console.info(

            `Spatial layers initialized: ${loadedCount}/${layerDefinitions.length}`

        );

    } catch (error) {

        console.error(

            "Unable to initialize landscape map:",

            error

        );

        const errorControl = L.control({

            position: "bottomright"

        });

        errorControl.onAdd = function () {

            const container = L.DomUtil.create(

                "div",

                "leaflet-map-legend"

            );

            container.textContent =
                "Thematic datasets could not be loaded. Please refresh the page.";

            return container;
        };

        errorControl.addTo(landscapeMap);
    }
}


/* ==========================================
   RESET STUDY AREA EXTENT BUTTON
   ========================================== */

const ResetExtentControl = L.Control.extend({

    options: {

        position: "topleft"

    },

    onAdd: function () {

        const container = L.DomUtil.create(

            "div",

            "leaflet-bar reset-extent-control"

        );

        const button = L.DomUtil.create(

            "button",

            "reset-extent-button",

            container

        );

        button.type = "button";

        button.innerHTML = "&#8962;";

        button.title = "Zoom to study area";

        button.setAttribute(

            "aria-label",

            "Zoom to Prince Albert study area"

        );

        L.DomEvent.disableClickPropagation(container);

        L.DomEvent.on(button, "click", function (event) {

            L.DomEvent.stop(event);

            returnToStudyArea(true);

        });

        return container;
    }
});


landscapeMap.addControl(

    new ResetExtentControl()

);


/* ==========================================
   AUTOMATIC MAP EXTENT MANAGEMENT
   ========================================== */

// Focus on Fire 238 when burn severity is enabled.

landscapeMap.on("overlayadd", function (event) {

    if (event.layer === spatialLayers.burnSeverity) {

        const bounds = event.layer.getBounds();

        if (bounds.isValid()) {

            landscapeMap.closePopup();

            landscapeMap.flyToBounds(

                bounds,

                {
                    padding: mobileScreen.matches
                        ? [25, 40]
                        : [40, 40],

                    duration: 1.2
                }

            );
        }
    }

});


// Return to the study area when burn severity is disabled.

landscapeMap.on("overlayremove", function (event) {

    if (event.layer === spatialLayers.burnSeverity) {

        returnToStudyArea(true);
    }

});


/* ==========================================
   INITIALIZE MAP
   ========================================== */

initializeSpatialLayers();

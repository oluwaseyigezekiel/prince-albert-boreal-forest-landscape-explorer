/* ==========================================
   PRINCE ALBERT BOREAL FOREST LANDSCAPE EXPLORER
   MAPS AND METHODOLOGY
   ========================================== */

async function loadJSON(path) {

    const response = await fetch(path);

    if (!response.ok) {
        throw new Error(`Failed to load: ${path}`);
    }

    return response.json();

}


/* ==========================================
   INITIALIZE LANDSCAPE MAP
   ========================================== */

async function initializeLandscapeMap() {

    try {

        const manifest = await loadJSON(
            "data/spatial_manifest.json"
        );

        /* Mobile screen detection */

        const mobileScreen = window.matchMedia(
            "(max-width: 768px)"
        );

        let legendCollapsed = mobileScreen.matches;


        /* Initialize map */

        const map = L.map("landscapeMap", {
            preferCanvas: true,
            zoomSnap: 0.25,
            zoomDelta: 0.5
        });


        /* Custom rendering panes */

        map.createPane("landscapeVectorPane");
        map.getPane("landscapeVectorPane").style.zIndex = 410;

        map.createPane("landscapeRasterPane");
        map.getPane("landscapeRasterPane").style.zIndex = 420;

        map.createPane("landscapeBoundaryPane");
        map.getPane("landscapeBoundaryPane").style.zIndex = 430;


        /* ==========================================
           BASEMAPS
           ========================================== */

        const osm = L.tileLayer(
            "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
            {
                attribution: "&copy; OpenStreetMap contributors",
                maxZoom: 19
            }
        );

        const light = L.tileLayer(
            "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
            {
                attribution: "&copy; OpenStreetMap contributors",
                maxZoom: 19,
                className: "wildfire-grayscale-basemap"
            }
        ).addTo(map);


        /* ==========================================
           LOAD SPATIAL DATASETS
           ========================================== */

        const [
            tsaData,
            provinceData,
            ecoregionData,
            friData,
            fire238Data,
            wildfireData
        ] = await Promise.all([

            loadJSON(manifest.vectors.tsa),

            loadJSON(manifest.vectors.province),

            loadJSON(manifest.vectors.ecoregions),

            loadJSON(manifest.vectors.fri),

            loadJSON(manifest.vectors.fire238),

            loadJSON(manifest.vectors.nbac)

        ]);


        /* ==========================================
           VECTOR LAYERS
           ========================================== */

        /* Saskatchewan boundary */

        const provinceLayer = L.geoJSON(provinceData, {

            pane: "landscapeBoundaryPane",

            style: {
                color: "#555555",
                weight: 2,
                fillOpacity: 0
            },

            interactive: false

        });


        /* Prince Albert Timber Supply Area */

        const tsaLayer = L.geoJSON(tsaData, {

            pane: "landscapeBoundaryPane",

            style: {
                color: "#173F35",
                weight: 2,
                dashArray: "6 4",
                fillOpacity: 0
            },

            interactive: false

        }).addTo(map);


        /* Ecological regions */

        const ecoregionLayer = L.geoJSON(ecoregionData, {

            pane: "landscapeVectorPane",

            style: {
                color: "#36745D",
                weight: 1,
                fillColor: "#82AC91",
                fillOpacity: 0.15
            }

        });


        /* Forest inventory coverage */

        const friLayer = L.geoJSON(friData, {

            pane: "landscapeVectorPane",

            style: {
                color: "#3276B1",
                weight: 1,
                fillColor: "#739BC3",
                fillOpacity: 0.25
            },

            interactive: false

        });


        /* 2025 wildfire perimeters */

        const wildfireLayer = L.geoJSON(wildfireData, {

            pane: "landscapeVectorPane",

            style: {
                color: "#BF692F",
                weight: 1,
                fillColor: "#E69A55",
                fillOpacity: 0.45
            }

        });


        /* Fire 238 perimeter */

        const fire238Layer = L.geoJSON(fire238Data, {

            pane: "landscapeVectorPane",

            style: {
                color: "#454545",
                weight: 1.5,
                dashArray: "4 3",
                fillOpacity: 0
            },

            interactive: false

        });


        /* ==========================================
           RASTER OVERLAYS
           ========================================== */

        const rasterLayers = {};

        Object.entries(manifest.rasters).forEach(
            ([key, raster]) => {

                rasterLayers[key] = L.imageOverlay(

                    raster.url,

                    raster.bounds,

                    {
                        pane: "landscapeRasterPane",
                        opacity: 0.85,
                        interactive: false,
                        alt: key.replace(/_/g, " ")
                    }

                );

                rasterLayers[key].on("error", () => {

                    console.error(
                        "Raster failed to load:",
                        raster.url
                    );

                });

            }
        );


        /* Keep burn severity above historical rasters */

        rasterLayers.harvest.setZIndex(1);

        rasterLayers.wildfire.setZIndex(2);

        rasterLayers.burn_severity.setZIndex(3);


        /* ==========================================
           RESPONSIVE LAYER SELECTION PANEL
           ========================================== */

        const baseMaps = {

            "Light basemap": light,

            "OpenStreetMap": osm

        };


        const overlayMaps = {

            "Saskatchewan boundary": provinceLayer,

            "Prince Albert TSA": tsaLayer,

            "Ecoregions": ecoregionLayer,

            "Forest inventory coverage": friLayer,

            "Historical harvest (2011–2020)":
                rasterLayers.harvest,

            "Historical wildfire (2011–2020)":
                rasterLayers.wildfire,

            "2025 wildfire perimeters":
                wildfireLayer,

            "Fire 238 burn severity":
                rasterLayers.burn_severity,

            "Fire 238 perimeter":
                fire238Layer

        };


        let layerControl;


        function configureLayerControl() {

            if (layerControl) {

                layerControl.remove();

            }

            layerControl = L.control.layers(

                baseMaps,

                overlayMaps,

                {
                    collapsed: mobileScreen.matches,
                    autoZIndex: false,
                    position: "topright"
                }

            ).addTo(map);

        }


        configureLayerControl();


        /* ==========================================
           MAP SCALE
           ========================================== */

        L.control.scale({

            imperial: false,

            metric: true,

            position: "bottomleft"

        }).addTo(map);


        /* ==========================================
           MAP EXTENT CONTROL
           ========================================== */

        const focusSelector = document.getElementById(
            "landscapeFocus"
        );


        function zoomToExtent(selected, animate = true) {

            let bounds;

            if (selected === "tsa") {

                bounds = tsaLayer.getBounds();

            } else if (selected === "fire238") {

                bounds = L.latLngBounds(
                    manifest.rasters.burn_severity.bounds
                );

            } else if (selected === "province") {

                bounds = provinceLayer.getBounds();

            }

            if (!bounds || !bounds.isValid()) return;

            map.stop();

            if (animate) {

                map.flyToBounds(bounds, {

                    padding: [25, 25],

                    duration: 1.2

                });

            } else {

                map.fitBounds(bounds, {

                    padding: [25, 25]

                });

            }

            if (focusSelector) {

                focusSelector.value = selected;

            }

        }


        if (focusSelector) {

            focusSelector.addEventListener("change", () => {

                zoomToExtent(focusSelector.value);

            });

        }


        /* ==========================================
           RASTER OPACITY CONTROL
           ========================================== */

        const opacitySlider = document.getElementById(
            "landscapeOpacity"
        );

        const opacityValue = document.getElementById(
            "landscapeOpacityValue"
        );


        function updateRasterOpacity() {

            if (!opacitySlider) return;

            const value = Number(opacitySlider.value);

            Object.values(rasterLayers).forEach(layer => {

                layer.setOpacity(value / 100);

            });

            if (opacityValue) {

                opacityValue.textContent = `${value}%`;

            }

        }


        if (opacitySlider) {

            opacitySlider.addEventListener(

                "input",

                updateRasterOpacity

            );

            updateRasterOpacity();

        }


        /* ==========================================
           DYNAMIC LANDSCAPE LEGEND DEFINITIONS
           ========================================== */

        const legendDefinitions = [

            {
                layer: provinceLayer,
                title: "Saskatchewan boundary",
                classes: [
                    {
                        label: "Provincial boundary",
                        color: "#555555",
                        outline: true
                    }
                ]
            },

            {
                layer: tsaLayer,
                title: "Study area",
                classes: [
                    {
                        label: "Prince Albert TSA",
                        color: "#173F35",
                        outline: true
                    }
                ]
            },

            {
                layer: ecoregionLayer,
                title: "Ecological regions",
                classes: [
                    {
                        label: "Ecoregion extent",
                        color: "#82AC91"
                    }
                ]
            },

            {
                layer: friLayer,
                title: "Forest inventory",
                classes: [
                    {
                        label: "FRI coverage",
                        color: "#739BC3"
                    }
                ]
            },

            {
                layer: rasterLayers.harvest,
                title: "Historical harvest",
                classes: manifest.rasters.harvest.classes
            },

            {
                layer: rasterLayers.wildfire,
                title: "Historical wildfire",
                classes: manifest.rasters.wildfire.classes
            },

            {
                layer: wildfireLayer,
                title: "2025 wildfires",
                classes: [
                    {
                        label: "Wildfire perimeter",
                        color: "#E69A55"
                    }
                ]
            },

            {
                layer: rasterLayers.burn_severity,
                title: "Fire 238 burn severity",
                classes:
                    manifest.rasters.burn_severity.classes
            },

            {
                layer: fire238Layer,
                title: "Fire 238",
                classes: [
                    {
                        label: "Fire perimeter",
                        color: "#454545",
                        outline: true
                    }
                ]
            }

        ];


        /* ==========================================
           RESPONSIVE DYNAMIC MAP LEGEND
           ========================================== */

        const landscapeLegend = L.control({

            position: "bottomleft"

        });


        landscapeLegend.onAdd = function () {

            this.container = L.DomUtil.create(

                "div",

                "landscape-map-legend"

            );

            this.container.style.overflowY = "auto";

            L.DomEvent.disableClickPropagation(
                this.container
            );

            L.DomEvent.disableScrollPropagation(
                this.container
            );

            this.update();

            return this.container;

        };


        landscapeLegend.update = function () {

            if (!this.container) return;

            const activeLegends = legendDefinitions.filter(

                item => map.hasLayer(item.layer)

            );


            this.container.style.display =
                activeLegends.length ? "block" : "none";


            this.container.style.maxHeight =
                mobileScreen.matches ? "140px" : "280px";


            const isCollapsed =
                mobileScreen.matches && legendCollapsed;


            this.container.classList.toggle(

                "mobile-legend-collapsed",

                isCollapsed

            );


            const legendContent = activeLegends.map(

                item => `

                    <div class="landscape-legend-group">

                        <strong>${item.title}</strong>

                        ${item.classes.map(entry => `

                            <div class="landscape-legend-row">

                                <span style="
                                    background:
                                        ${entry.outline
                                            ? "transparent"
                                            : entry.color};

                                    border:
                                        ${entry.outline
                                            ? "2px dashed " + entry.color
                                            : "1px solid #BFC9C3"};
                                "></span>

                                ${entry.label}

                            </div>

                        `).join("")}

                    </div>

                `

            ).join("");


            this.container.innerHTML = `

                <button
                    type="button"
                    class="mobile-legend-toggle"
                    aria-expanded="${!isCollapsed}"
                    aria-controls="landscape-legend-items"
                >

                    ${isCollapsed
                        ? "Legend ▸"
                        : "Legend ▾"}

                </button>

                <div
                    id="landscape-legend-items"
                    ${isCollapsed ? "hidden" : ""}
                >

                    ${legendContent}

                </div>

            `;


            const toggleButton =
                this.container.querySelector(
                    ".mobile-legend-toggle"
                );


            if (toggleButton) {

                L.DomEvent.on(

                    toggleButton,

                    "click",

                    event => {

                        L.DomEvent.stop(event);

                        legendCollapsed = !legendCollapsed;

                        this.update();

                    }

                );

            }

        };


        landscapeLegend.addTo(map);


        /* ==========================================
           AUTOMATIC ZOOM ON LAYER ACTIVATION
           ========================================== */

        map.on("overlayadd", event => {

            landscapeLegend.update();


            /* Zoom to Fire 238 perimeter */

            if (event.layer === fire238Layer) {

                const bounds = fire238Layer.getBounds();

                if (bounds.isValid()) {

                    map.stop();

                    map.flyToBounds(bounds, {

                        padding: [25, 25],

                        duration: 1.2

                    });

                    if (focusSelector) {

                        focusSelector.value = "fire238";

                    }

                }

            }


            /* Zoom to burn severity raster */

            else if (
                event.layer === rasterLayers.burn_severity
            ) {

                zoomToExtent("fire238");

            }

        });


        /* ==========================================
           LAYER REMOVAL AND EXTENT RESET
           ========================================== */

        map.on("overlayremove", event => {

            landscapeLegend.update();

            const removedFire238Layer =

                event.layer === fire238Layer ||

                event.layer === rasterLayers.burn_severity;


            if (

                removedFire238Layer &&

                !map.hasLayer(fire238Layer) &&

                !map.hasLayer(rasterLayers.burn_severity) &&

                focusSelector?.value === "fire238"

            ) {

                zoomToExtent("tsa");

            }

        });


        /* ==========================================
           RESPONSIVE SCREEN SIZE CHANGES
           ========================================== */

        function handleScreenChange() {

            legendCollapsed = mobileScreen.matches;

            configureLayerControl();

            landscapeLegend.update();

            map.invalidateSize();

        }


        if (mobileScreen.addEventListener) {

            mobileScreen.addEventListener(

                "change",

                handleScreenChange

            );

        } else {

            mobileScreen.addListener(
                handleScreenChange
            );

        }


        /* ==========================================
           INITIAL MAP EXTENT
           ========================================== */

        zoomToExtent("tsa", false);


        console.info(
            "Landscape map initialized successfully."
        );

        console.info(
            "Spatial overlays configured:",
            legendDefinitions.length
        );


    } catch (error) {

        console.error(
            "Landscape map initialization failed:",
            error
        );

        const container = document.getElementById(
            "landscapeMap"
        );

        if (container) {

            const message = document.createElement("p");

            message.style.padding = "15px";

            message.style.color = "#A12626";

            message.textContent =
                "Unable to initialize the landscape map. " +
                error.message;

            container.appendChild(message);

        }

    }

}


/* ==========================================
   PAGE INITIALIZATION
   ========================================== */

if (document.readyState === "loading") {

    document.addEventListener(

        "DOMContentLoaded",

        initializeLandscapeMap

    );

} else {

    initializeLandscapeMap();

}
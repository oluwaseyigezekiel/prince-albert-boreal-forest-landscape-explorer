/* ==========================================
   FIRE 238 — DATA PATHS
   ========================================== */

const fire238Paths = {

    severity:
        "data/results/fire238_burn_severity/fire238_severity_statistics_final.csv",

    coverage:
        "data/results/fire238_fri_integration/fire238_fri_coverage.csv",

    landCover:
        "data/results/fire238_fri_integration/severity_by_land_cover.csv",

    speciesGroups:
        "data/results/fire238_fri_integration/severity_by_species_group.csv"

};


/* ==========================================
   HELPER FUNCTIONS
   ========================================== */

function formatNumber(value, decimals = 0) {

    return Number(value).toLocaleString("en-CA", {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals
    });

}


function setText(id, value) {

    const element = document.getElementById(id);

    if (element) {
        element.textContent = value;
    }

}


async function loadCSV(path) {

    const response = await fetch(path);

    if (!response.ok) {
        throw new Error(`Failed to load: ${path}`);
    }

    const text = await response.text();

    const result = Papa.parse(text, {
        header: true,
        dynamicTyping: true,
        skipEmptyLines: true
    });

    if (result.errors.length > 0) {
        throw new Error(`CSV parsing failed: ${path}`);
    }

    return result.data;

}

/* ==========================================
   FIRE 238 KEY STATISTICS
   ========================================== */

function populateFire238KPIs(severity, coverage) {

    const totalArea = severity.reduce(
        (sum, row) => sum + Number(row.area_ha),
        0
    );

    const highSeverityArea = severity
        .filter(row => [6, 7].includes(Number(row.class_id)))
        .reduce(
            (sum, row) => sum + Number(row.area_ha),
            0
        );

    const highSeverityPct =
        highSeverityArea / totalArea * 100;

    const fri = coverage[0];

    setText(
        "fire238-assessed-area",
        formatNumber(totalArea) + " ha"
    );

    setText(
        "fire238-high-severity",
        formatNumber(highSeverityPct, 2) + "%"
    );

    setText(
        "fire238-fri-area",
        formatNumber(fri.fri_covered_area_ha) + " ha"
    );

    setText(
        "fire238-fri-percent",
        formatNumber(fri.fri_coverage_pct, 2) + "%"
    );

}

/* ==========================================
   BURN SEVERITY DISTRIBUTION
   ========================================== */

const fire238SeverityColors = {

    1: "#006837",
    2: "#78C679",
    3: "#EEEEEE",
    4: "#FFFFB2",
    5: "#FECC5C",
    6: "#FD8D3C",
    7: "#BD0026"

};


function createFire238SeverityChart(rows) {

    const canvas = document.getElementById(
        "fire238SeverityChart"
    );

    const selector = document.getElementById(
        "fire238SeverityMetric"
    );

    if (!canvas || !selector) return;

    const sorted = [...rows].sort(
        (a, b) => Number(a.class_id) - Number(b.class_id)
    );

    let chart;

    function renderChart() {

        const metric = selector.value;

        const isArea = metric === "area_ha";

        if (chart) chart.destroy();

        chart = new Chart(canvas, {

            type: "bar",

            data: {

                labels: sorted.map(
                    row => row.class_name
                ),

                datasets: [{

                    data: sorted.map(
                        row => Number(row[metric])
                    ),

                    backgroundColor: sorted.map(
                        row => fire238SeverityColors[row.class_id]
                    ),

                    borderRadius: 4,

                    maxBarThickness: 32

                }]

            },

            options: {

                indexAxis: "y",

                responsive: true,

                maintainAspectRatio: false,

                layout: {

                    padding: {
                        right: 100
                    }

                },

                plugins: {

                    legend: {
                        display: false
                    },

                    datalabels: {

                        anchor: "end",

                        align: "end",

                        offset: 5,

                        color: "#173F35",

                        font: {
                            weight: "bold",
                            size: 12
                        },

                        formatter: value =>
                            formatNumber(value, 2) +
                            (isArea ? " ha" : "%")

                    },

                    tooltip: {

                        callbacks: {

                            label: context =>
                                formatNumber(context.raw, 2) +
                                (isArea ? " ha" : "%")

                        }

                    }

                },

                scales: {

                    x: {

                        beginAtZero: true,

                        title: {

                            display: true,

                            text: isArea
                                ? "Assessed area (ha)"
                                : "Assessed area (%)"

                        },

                        ticks: {

                            callback: value =>
                                formatNumber(value)

                        }

                    },

                    y: {

                        grid: {
                            display: false
                        }

                    }

                }

            },

            plugins: [ChartDataLabels]

        });

    }

    selector.addEventListener(
        "change",
        renderChart
    );

    renderChart();

}

function populateFire238SeverityTable(rows) {

    const tbody = document.querySelector(
        "#fire238SeverityTable tbody"
    );

    if (!tbody) return;

    tbody.replaceChildren();

    const sorted = [...rows].sort(
        (a, b) => Number(a.class_id) - Number(b.class_id)
    );

    sorted.forEach(record => {

        const row = document.createElement("tr");

        const values = [

            record.class_name,

            formatNumber(record.pixel_count),

            formatNumber(record.area_ha, 2),

            formatNumber(record.percentage, 2) + "%"

        ];

        values.forEach(value => {

            const cell = document.createElement("td");

            cell.textContent = value;

            row.appendChild(cell);

        });

        tbody.appendChild(row);

    });

}

function populateFire238SeverityInsight(rows) {

    const totalArea = rows.reduce(
        (sum, row) => sum + Number(row.area_ha),
        0
    );

    const severeArea = rows
        .filter(row =>
            [6, 7].includes(Number(row.class_id))
        )
        .reduce(
            (sum, row) => sum + Number(row.area_ha),
            0
        );

    const severePct =
        severeArea / totalArea * 100;

    const dominantClass = [...rows].sort(
        (a, b) => Number(b.area_ha) - Number(a.area_ha)
    )[0];

    setText(

        "fire238-severity-insight",

        `Moderate-high and high severity classes ` +
        `collectively accounted for ` +
        `${formatNumber(severeArea, 2)} ha ` +
        `(${formatNumber(severePct, 2)}%) of the ` +
        `assessed landscape. The largest individual ` +
        `severity class was ${dominantClass.class_name.toLowerCase()}, ` +
        `representing ${formatNumber(dominantClass.percentage, 2)}% ` +
        `of the assessed area. The predominance of ` +
        `higher severity classes supports prioritizing ` +
        `these areas for field validation, post-fire ` +
        `regeneration assessments and recovery monitoring.`

    );

}

/* ==========================================
   FOREST RESOURCE INVENTORY COVERAGE
   ========================================== */

function createFire238CoverageChart(rows) {

    const record = rows[0];

    const totalArea = Number(
        record.total_fire_area_ha
    );

    const coveredArea = Number(
        record.fri_covered_area_ha
    );

    const uncoveredArea =
        totalArea - coveredArea;

    const canvas = document.getElementById(
        "fire238CoverageChart"
    );

    if (!canvas) return;

    new Chart(canvas, {

        type: "doughnut",

        data: {

            labels: [
                "FRI-covered area",
                "Outside FRI coverage"
            ],

            datasets: [{

                data: [
                    coveredArea,
                    uncoveredArea
                ],

                backgroundColor: [
                    "#36745D",
                    "#DCE5DF"
                ],

                borderColor: "#FFFFFF",

                borderWidth: 2

            }]

        },

        options: {

            responsive: true,

            maintainAspectRatio: false,

            cutout: "55%",

            plugins: {

                legend: {
                    position: "bottom"
                },

                datalabels: {

                    color: context =>
                        context.dataIndex === 0
                            ? "#FFFFFF"
                            : "#173F35",

                    font: {
                        weight: "bold",
                        size: 14
                    },

                    formatter: value =>
                        (value / totalArea * 100)
                            .toFixed(2) + "%"

                },

                tooltip: {

                    callbacks: {

                        label: context =>
                            context.label + ": " +
                            formatNumber(context.raw, 2) +
                            " ha"

                    }

                }

            }

        },

        plugins: [

            ChartDataLabels,

            {
                id: "fire238CoverageCenter",

                afterDraw(chart) {

                    const { ctx, chartArea } = chart;

                    const x =
                        (chartArea.left + chartArea.right) / 2;

                    const y =
                        (chartArea.top + chartArea.bottom) / 2;

                    ctx.save();

                    ctx.textAlign = "center";
                    ctx.textBaseline = "middle";

                    ctx.fillStyle = "#173F35";
                    ctx.font = "bold 28px Arial";

                    ctx.fillText(
                        (coveredArea / totalArea * 100)
                            .toFixed(2) + "%",
                        x,
                        y - 10
                    );

                    ctx.font = "13px Arial";

                    ctx.fillText(
                        "FRI Coverage",
                        x,
                        y + 15
                    );

                    ctx.restore();

                }
            }

        ]

    });

}

function populateFire238CoverageTable(rows) {

    const record = rows[0];

    const tbody = document.querySelector(
        "#fire238CoverageTable tbody"
    );

    if (!tbody) return;

    tbody.replaceChildren();

    const totalPixels = Number(
        record.total_fire_pixels
    );

    const coveredPixels = Number(
        record.fri_covered_pixels
    );

    const uncoveredPixels = Number(
        record.uncovered_pixels
    );

    const ambiguousPixels = Number(
        record.ambiguous_pixels
    );

    const pixelDifference =
        totalPixels -
        coveredPixels -
        uncoveredPixels;

    const values = [

        [
            "Total assessed pixels",
            formatNumber(totalPixels)
        ],

        [
            "FRI-covered pixels",
            formatNumber(coveredPixels)
        ],

        [
            "Uncovered pixels",
            formatNumber(uncoveredPixels)
        ],

        [
            "Ambiguous pixels",
            formatNumber(ambiguousPixels)
        ],

        [
            "Pixel count discrepancy",
            formatNumber(pixelDifference)
        ],

        [
            "Total assessed area",
            formatNumber(
                record.total_fire_area_ha, 2
            ) + " ha"
        ],

        [
            "FRI-covered area",
            formatNumber(
                record.fri_covered_area_ha, 2
            ) + " ha"
        ],

        [
            "Inventory coverage",
            formatNumber(
                record.fri_coverage_pct, 2
            ) + "%"
        ]

    ];

    values.forEach(item => {

        const row = document.createElement("tr");

        item.forEach(value => {

            const cell = document.createElement("td");

            cell.textContent = value;

            row.appendChild(cell);

        });

        tbody.appendChild(row);

    });

}

function populateFire238CoverageInsight(rows) {

    const record = rows[0];

    const totalArea = Number(
        record.total_fire_area_ha
    );

    const coveredArea = Number(
        record.fri_covered_area_ha
    );

    const coveredPct =
        coveredArea / totalArea * 100;

    const uncoveredArea =
        totalArea - coveredArea;

    const uncoveredPct =
        100 - coveredPct;

    setText(

        "fire238-coverage-insight",

        `Of the ${formatNumber(totalArea, 2)} ha ` +
        `assessed for burn severity, ` +
        `${formatNumber(coveredArea, 2)} ha ` +
        `(${coveredPct.toFixed(2)}%) were covered ` +
        `by the available Forest Resource Inventory. ` +
        `The remaining ` +
        `${formatNumber(uncoveredArea, 2)} ha ` +
        `(${uncoveredPct.toFixed(2)}%) were outside ` +
        `available inventory coverage. The raster ` +
        `integration recorded ` +
        `${formatNumber(record.ambiguous_pixels)} ` +
        `ambiguous pixels. Consequently, subsequent ` +
        `inventory-based severity comparisons describe ` +
        `a spatially limited subset of the overall ` +
        `assessed landscape.`

    );

}

/* ==========================================
   COMPARATIVE BURN SEVERITY CHARTS
   ========================================== */

function createFire238ComparisonChart(
    canvasId,
    rows,
    metric,
    axisTitle,
    color,
    decimals,
    suffix = ""
) {

    const canvas = document.getElementById(canvasId);

    if (!canvas) return;

    const sorted = [...rows].sort(
        (a, b) => Number(b[metric]) - Number(a[metric])
    );

    new Chart(canvas, {

        type: "bar",

        data: {

            labels: sorted.map(row => row.category),

            datasets: [{

                data: sorted.map(
                    row => Number(row[metric])
                ),

                backgroundColor: color,

                borderRadius: 4,

                maxBarThickness: 48

            }]

        },

        options: {

            responsive: true,

            maintainAspectRatio: false,

            layout: {
                padding: {
                    top: 20
                }
            },

            plugins: {

                legend: {
                    display: false
                },

                datalabels: {

                    anchor: "end",

                    align: "end",

                    offset: 4,

                    color: "#173F35",

                    font: {
                        weight: "bold",
                        size: 11
                    },

                    formatter: value =>
                        formatNumber(value, decimals) +
                        suffix

                },

                tooltip: {

                    callbacks: {

                        label: context =>
                            axisTitle + ": " +
                            formatNumber(
                                context.raw,
                                decimals
                            ) + suffix

                    }

                }

            },

            scales: {

                y: {

                    beginAtZero: true,

                    grace: "15%",

                    title: {
                        display: true,
                        text: axisTitle
                    }

                },

                x: {

                    grid: {
                        display: false
                    }

                }

            }

        },

        plugins: [ChartDataLabels]

    });

}

function createFire238LandCoverCharts(rows) {

    createFire238ComparisonChart(

        "fire238LandCoverDNBRChart",

        rows,

        "mean_dnbr",

        "Mean dNBR",

        "#36745D",

        3

    );

    createFire238ComparisonChart(

        "fire238LandCoverHighChart",

        rows,

        "moderate_high_high_pct",

        "Moderate-high and high severity (%)",

        "#BF692F",

        2,

        "%"

    );

}

function populateFire238LandCoverTable(rows) {

    const tbody = document.querySelector(
        "#fire238LandCoverTable tbody"
    );

    if (!tbody) return;

    tbody.replaceChildren();

    const sorted = [...rows].sort(
        (a, b) =>
            Number(b.total_area_ha) -
            Number(a.total_area_ha)
    );

    sorted.forEach(record => {

        const row = document.createElement("tr");

        const values = [

            record.category,

            formatNumber(record.total_pixels),

            formatNumber(record.total_area_ha, 2),

            formatNumber(record.mean_dnbr, 3),

            formatNumber(
                record.moderate_high_high_pct, 2
            ) + "%"

        ];

        values.forEach(value => {

            const cell = document.createElement("td");

            cell.textContent = value;

            row.appendChild(cell);

        });

        tbody.appendChild(row);

    });

}

function populateFire238LandCoverInsight(rows) {

    const forest = rows.find(
        row => row.category === "FOR"
    );

    const treedWetland = rows.find(
        row => row.category === "TWL"
    );

    if (!forest || !treedWetland) return;

    const wetlandSevereArea =
        Number(treedWetland.class_6_area_ha) +
        Number(treedWetland.class_7_area_ha);

    const forestSevereArea =
        Number(forest.class_6_area_ha) +
        Number(forest.class_7_area_ha);

    setText(

        "fire238-land-cover-insight",

        `Treed wetlands recorded the highest ` +
        `proportion of moderate-high and high severity ` +
        `among the assessed land cover classes ` +
        `(${formatNumber(treedWetland.moderate_high_high_pct, 2)}%), ` +
        `with a mean dNBR of ` +
        `${formatNumber(treedWetland.mean_dnbr, 3)}. ` +
        `Approximately ${formatNumber(wetlandSevereArea, 2)} ha ` +
        `of assessed treed wetlands were classified ` +
        `within these severity categories. ` +
        `The forest land cover class recorded ` +
        `${formatNumber(forestSevereArea, 2)} ha ` +
        `of moderate-high and high severity, representing ` +
        `${formatNumber(forest.moderate_high_high_pct, 2)}% ` +
        `of its assessed area. These findings support ` +
        `targeted post-fire assessments of both forest ` +
        `and treed wetland ecosystems.`

    );

}

/* ==========================================
   BURN SEVERITY BY FOREST SPECIES GROUP
   ========================================== */

const fire238SpeciesNames = {

    H: "Hardwood",

    HS: "Hardwood-leading mixedwood",

    OP: "Open productive",

    S: "Softwood",

    SH: "Softwood-leading mixedwood"

};


function createFire238SpeciesCharts(rows) {

    createFire238ComparisonChart(

        "fire238SpeciesDNBRChart",

        rows,

        "mean_dnbr",

        "Mean dNBR",

        "#36745D",

        3

    );

    createFire238ComparisonChart(

        "fire238SpeciesHighChart",

        rows,

        "moderate_high_high_pct",

        "Moderate-high and high severity (%)",

        "#BF692F",

        2,

        "%"

    );

}

function populateFire238SpeciesTable(rows) {

    const tbody = document.querySelector(
        "#fire238SpeciesTable tbody"
    );

    if (!tbody) return;

    tbody.replaceChildren();

    const sorted = [...rows].sort(
        (a, b) =>
            Number(b.total_area_ha) -
            Number(a.total_area_ha)
    );

    sorted.forEach(record => {

        const row = document.createElement("tr");

        const speciesName =
            fire238SpeciesNames[record.category] ||
            record.category;

        const values = [

            `${speciesName} (${record.category})`,

            formatNumber(record.total_pixels),

            formatNumber(record.total_area_ha, 2),

            formatNumber(record.mean_dnbr, 3),

            formatNumber(
                record.moderate_high_high_pct, 2
            ) + "%"

        ];

        values.forEach(value => {

            const cell = document.createElement("td");

            cell.textContent = value;

            row.appendChild(cell);

        });

        tbody.appendChild(row);

    });

}

function populateFire238SpeciesInsight(rows) {

    const hardwood = rows.find(
        row => row.category === "H"
    );

    const softwood = rows.find(
        row => row.category === "S"
    );

    if (!hardwood || !softwood) return;

    const totalArea = rows.reduce(

        (sum, row) =>
            sum + Number(row.total_area_ha),

        0

    );

    const softwoodShare =
        Number(softwood.total_area_ha) /
        totalArea * 100;

    const softwoodSevereArea =
        Number(softwood.class_6_area_ha) +
        Number(softwood.class_7_area_ha);

    setText(

        "fire238-species-insight",

        `Hardwood recorded the highest proportion ` +
        `of moderate-high and high severity ` +
        `(${formatNumber(hardwood.moderate_high_high_pct, 2)}%), ` +
        `although its assessed area was limited to ` +
        `${formatNumber(hardwood.total_area_ha, 2)} ha. ` +
        `Softwood represented ` +
        `${formatNumber(softwoodShare, 2)}% of the ` +
        `assessed species group area, with ` +
        `${formatNumber(softwoodSevereArea, 2)} ha ` +
        `classified as moderate-high or high severity. ` +
        `The extensive area of affected softwood ` +
        `supports prioritizing these stands for ` +
        `post-fire regeneration assessments. ` +
        `Unequal assessed areas should be considered ` +
        `when interpreting differences among species groups.`

    );

}

/* ==========================================
   FIRE 238 INTERACTIVE MAP
   ========================================== */

async function loadFire238JSON(path) {

    const response = await fetch(path);

    if (!response.ok) {
        throw new Error(`Failed to load: ${path}`);
    }

    return response.json();

}


async function initializeFire238Map() {

    const container = document.getElementById(
        "fire238Map"
    );

    if (!container) return;


    /* Load spatial manifest */

    const manifest = await loadFire238JSON(
        "data/spatial_manifest.json"
    );

    const raster = manifest.rasters.burn_severity;

    /* Initialize map */

    const map = L.map(container, {

        zoomSnap: 0.25,

        zoomDelta: 0.5,

        preferCanvas: true

    });


    /* Basemaps */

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


    /* Load vector datasets */

    const [fireData, friData, tsaData] =
        await Promise.all([

            loadFire238JSON(manifest.vectors.fire238),

            loadFire238JSON(manifest.vectors.fri),

            loadFire238JSON(manifest.vectors.tsa)

        ]);


    /* Burn severity raster */

    const severityLayer = L.imageOverlay(

        raster.url,

        raster.bounds,

        {
            opacity: 0.85,
            interactive: false,
            alt: "Fire 238 classified burn severity"
        }

    ).addTo(map);

    severityLayer.on("error", () => {

        console.error(
            "Burn severity raster failed to load:",
            raster.url
        );

    });


    /* Timber Supply Area boundary */

    const tsaLayer = L.geoJSON(tsaData, {

        style: {
            color: "#173F35",
            weight: 2,
            dashArray: "6 4",
            fillOpacity: 0
        },

        interactive: false

    });


    /* Forest inventory coverage */

    const friLayer = L.geoJSON(friData, {

        style: {
            color: "#3276B1",
            weight: 1.5,
            fillColor: "#739BC3",
            fillOpacity: 0.15
        },

        interactive: false

    });


    /* Fire 238 boundary */

    const fireLayer = L.geoJSON(fireData, {

        style: {
            color: "#454545",
            weight: 1,
            opacity: 0.7,
            fillOpacity: 0,
            dashArray: "4 3"
        },

        interactive: false

    }).addTo(map);


    /* Layer controls */

    L.control.layers(

        {
            "Light basemap": light,
            "OpenStreetMap": osm
        },

        {
            "Burn severity": severityLayer,
            "Fire 238 boundary": fireLayer,
            "Forest inventory coverage": friLayer,
            "Timber Supply Area": tsaLayer
        },

        {
            collapsed: window.matchMedia("(max-width: 768px)").matches
        }

    ).addTo(map);


    /* Map scale */

    L.control.scale({

        imperial: false,

        metric: true

    }).addTo(map);

    /* Raster opacity control */

    const opacitySlider = document.getElementById(
        "fire238Opacity"
    );

    const opacityValue = document.getElementById(
        "fire238OpacityValue"
    );

    opacitySlider.addEventListener("input", () => {

        const value = Number(opacitySlider.value);

        severityLayer.setOpacity(value / 100);

        opacityValue.textContent = `${value}%`;

    });


    /* Reset map extent */

    document.getElementById(
        "resetFire238Map"
    ).addEventListener("click", () => {

        map.fitBounds(raster.bounds, {

            padding: [25, 25]

        });

    });

    /* Dynamic burn severity legend */
    const mobileScreen = window.matchMedia("(max-width: 768px)");
    let legendCollapsed = mobileScreen.matches;
    const legend = L.control({ position: "bottomright" });
    let refreshLegend = () => {};

    legend.onAdd = function () {
        const div = L.DomUtil.create("div", "fire238-map-legend");
        div.innerHTML = `
            <strong>Burn Severity</strong>
            <button type="button" class="mobile-legend-toggle"
                aria-controls="fire238-legend-items"></button>
            <div id="fire238-legend-items">
                ${raster.classes.map(item => `
                    <div class="fire238-legend-row">
                        <span style="background: ${item.color};"></span>
                        ${item.label}
                    </div>
                `).join("")}
            </div>
        `;
        const button = div.querySelector("button");
        const items = div.querySelector("#fire238-legend-items");
        refreshLegend = function () {
            const collapsed = mobileScreen.matches && legendCollapsed;
            items.hidden = collapsed;
            button.textContent = collapsed ? "Show legend +" : "Hide legend −";
            button.setAttribute("aria-expanded", String(!collapsed));
        };
        button.addEventListener("click", () => {
            legendCollapsed = !legendCollapsed;
            refreshLegend();
        });
        L.DomEvent.disableClickPropagation(div);
        L.DomEvent.disableScrollPropagation(div);
        refreshLegend();
        return div;
    };
    legend.addTo(map);
    mobileScreen.addEventListener("change", event => {
        legendCollapsed = event.matches;
        refreshLegend();
        map.invalidateSize();
    });

    /* Synchronize legend with raster visibility */

    map.on("overlayremove", event => {

        if (event.layer === severityLayer) {

            legend.remove();

        }

    });

    map.on("overlayadd", event => {

        if (event.layer === severityLayer) {

            legend.addTo(map);

        }

    });

    /* Initial map extent */

    map.fitBounds(raster.bounds, {

        padding: [25, 25]

    });


    console.log(
        "Fire 238 map initialized successfully."
    );

}

/* ==========================================
   FIRE 238 SPATIAL INTERPRETATION
   ========================================== */

function populateFire238SpatialInsight(rows) {

    const totalArea = rows.reduce(
        (sum, row) => sum + Number(row.area_ha),
        0
    );

    const severeArea = rows
        .filter(row => Number(row.class_id) >= 6)
        .reduce(
            (sum, row) => sum + Number(row.area_ha),
            0
        );

    const severePercentage =
        severeArea / totalArea * 100;

    setText(

        "fire238-spatial-insight",

        `The spatial distribution of burn severity ` +
        `reveals a heterogeneous disturbance pattern, ` +
        `with extensive areas of moderate-high and ` +
        `high severity interspersed with areas of ` +
        `lower spectral change. Together, the two ` +
        `highest severity classes account for ` +
        `${formatNumber(severeArea, 2)} ha ` +
        `(${formatNumber(severePercentage, 2)}% ` +
        `of the assessed area). The spatial variability ` +
        `provides a basis for identifying potential ` +
        `field assessment locations, monitoring forest ` +
        `regeneration and investigating differences ` +
        `in post-fire recovery across the landscape.`

    );

}

/* ==========================================
   PAGE INITIALIZATION
   ========================================== */

async function initializeFire238() {

    try {

        const [severity, coverage, landCover, speciesGroups] =
            await Promise.all([

                loadCSV(fire238Paths.severity),

                loadCSV(fire238Paths.coverage),

                loadCSV(fire238Paths.landCover),

                loadCSV(fire238Paths.speciesGroups)

            ]);

        populateFire238KPIs(severity, coverage);
        createFire238SeverityChart(severity);
        populateFire238SeverityTable(severity);
        populateFire238SeverityInsight(severity);
        createFire238CoverageChart(coverage);
        populateFire238CoverageTable(coverage);
        populateFire238CoverageInsight(coverage);
        createFire238LandCoverCharts(landCover);
        populateFire238LandCoverTable(landCover);
        populateFire238LandCoverInsight(landCover);
        createFire238SpeciesCharts(speciesGroups);
        populateFire238SpeciesTable(speciesGroups);
        populateFire238SpeciesInsight(speciesGroups);
        await initializeFire238Map();
        populateFire238SpatialInsight(severity);

        console.log("Burn severity statistics:");
        console.table(severity);

        console.log("FRI coverage:");
        console.table(coverage);

        console.log("Severity by land cover:");
        console.table(landCover);

        console.log("Severity by species group:");
        console.table(speciesGroups);

        console.log(
            "Fire 238 results loaded successfully."
        );

    } catch (error) {

        console.error(
            "Fire 238 analysis loading failed:",
            error
        );

    }

}

document.addEventListener(
    "DOMContentLoaded",
    initializeFire238
);
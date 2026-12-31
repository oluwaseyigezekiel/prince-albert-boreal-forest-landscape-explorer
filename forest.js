/* ==========================================
   PRINCE ALBERT FOREST INVENTORY DASHBOARD
   Author: Oluwaseyi Ezekiel
   ========================================== */

const dataFolder =
    "data/results/prince_albert_forest_structure/";


/* ==========================================
   COLOUR PALETTE AND METRIC LABELS
   ========================================== */

const forestColors = {
    upland: "#39765C",
    wetland: "#548BA5",
    H: "#39765C",
    HS: "#39765C",
    SH: "#39765C",
    S: "#39765C",
    OP: "#9CA3AF"
};

const metricNames = {
    BA: "Basal area (m²/ha)",
    CC: "Canopy closure (%)",
    GBVOL: "Gross biological volume (m³/ha)",
    GMVOL8: "Gross merchantable volume (m³/ha)",
    HEIGHT: "Mean height (m)",
    SWD: "Softwood basal area contribution (%)"
};

let structureChart;
let groupChart;


/* ==========================================
   CSV PARSER
   ========================================== */

function parseCSV(text) {

    const rows = [];

    let row = [];
    let field = "";
    let quoted = false;

    text = text.replace(/^\uFEFF/, "");

    for (let i = 0; i < text.length; i++) {

        const character = text[i];

        if (character === '"') {

            if (quoted && text[i + 1] === '"') {

                field += '"';
                i++;

            } else {

                quoted = !quoted;

            }

        } else if (character === "," && !quoted) {

            row.push(field.trim());
            field = "";

        } else if (
            !quoted &&
            (character === "\n" || character === "\r")
        ) {

            if (
                character === "\r" &&
                text[i + 1] === "\n"
            ) {
                i++;
            }

            row.push(field.trim());

            if (row.some(value => value !== "")) {

                rows.push(row);

            }

            row = [];
            field = "";

        } else {

            field += character;

        }
    }

    if (quoted) {

        throw new Error("Unclosed quoted CSV field.");

    }

    if (field.length || row.length) {

        row.push(field.trim());

        if (row.some(value => value !== "")) {

            rows.push(row);

        }
    }

    if (!rows.length) {

        throw new Error("CSV file is empty.");

    }

    const headers = rows.shift();

    return rows.map(values =>

        Object.fromEntries(

            headers.map((header, index) => [

                header,

                values[index] ?? ""

            ])

        )

    );
}


/* ==========================================
   CSV DATA LOADER
   ========================================== */

async function loadCSV(filename, folder = dataFolder) {

    const response = await fetch(folder + filename);

    if (!response.ok) {

        throw new Error(
            `${filename}: HTTP ${response.status}`
        );
    }

    const text = await response.text();

    return parseCSV(text);
}


/* ==========================================
   FORMATTING HELPERS
   ========================================== */

function numeric(value) {

    if (
        value === null ||
        value === undefined ||
        String(value).trim() === ""
    ) {

        return null;

    }

    const result = Number(value);

    return Number.isFinite(result)
        ? result
        : null;
}


function formatNumber(value, decimals = 2) {

    const number = numeric(value);

    if (number === null) return "—";

    return number.toLocaleString("en-CA", {

        minimumFractionDigits: decimals,

        maximumFractionDigits: decimals

    });
}


function formatUnit(value, unit, decimals = 2) {

    if (numeric(value) === null) {

        return "—";

    }

    return `${formatNumber(value, decimals)} ${unit}`;
}


function setText(id, value) {

    const element = document.getElementById(id);

    if (element) {

        element.textContent = value;

    } else {

        console.warn(`Missing HTML element: ${id}`);

    }
}


/* ==========================================
   CHART VALUE LABEL PLUGIN
   ========================================== */

const valueLabelPlugin = {

    id: "valueLabels",

    afterDatasetsDraw(chart, args, options) {

        if (chart.config.type !== "bar") return;

        const { ctx } = chart;

        const horizontal =
            chart.options.indexAxis === "y";

        const suffix = options.suffix || "";

        ctx.save();

        ctx.font =
            '600 13px "Segoe UI", Arial, sans-serif';

        ctx.fillStyle = "#243B35";

        chart.data.datasets.forEach(
            (dataset, datasetIndex) => {

                if (!chart.isDatasetVisible(datasetIndex)) {

                    return;

                }

                const meta =
                    chart.getDatasetMeta(datasetIndex);

                meta.data.forEach((bar, index) => {

                    const number =
                        numeric(dataset.data[index]);

                    if (number === null) return;

                    const label =
                        formatNumber(number) + suffix;

                    if (horizontal) {

                        ctx.textAlign = "left";

                        ctx.textBaseline = "middle";

                        ctx.fillText(
                            label,
                            bar.x + 8,
                            bar.y
                        );

                    } else {

                        ctx.textAlign = "center";

                        ctx.textBaseline = "bottom";

                        ctx.fillText(
                            label,
                            bar.x,
                            bar.y - 7
                        );

                    }

                });

            }
        );

        ctx.restore();
    }

};


/* ==========================================
   PROFESSIONAL CHART DEFAULTS
   ========================================== */

function chartOptions(axisTitle, horizontal = false) {

    const valueAxis = horizontal ? "x" : "y";

    const categoryAxis = horizontal ? "y" : "x";

    const percentageMetric = axisTitle.includes("%");

    return {

        responsive: true,

        maintainAspectRatio: false,

        devicePixelRatio: Math.min(
            3,
            Math.max(2, window.devicePixelRatio || 1)
        ),

        animation: false,

        indexAxis: horizontal ? "y" : "x",

        layout: {

            padding: {

                top: 25,

                right: horizontal ? 80 : 15,

                bottom: 5,

                left: 5

            }

        },

        datasets: {

            bar: {

                maxBarThickness: horizontal ? 26 : 80,

                categoryPercentage: 0.75,

                barPercentage: 0.85,

                borderRadius: 3

            }

        },

        plugins: {

            legend: {

                display: false,

                labels: {

                    color: "#34443D",

                    padding: 20,

                    font: {

                        size: 13,

                        weight: "500"

                    },

                    usePointStyle: true,

                    pointStyle: "rectRounded"

                }

            },

            valueLabels: {

                suffix: percentageMetric ? "%" : ""

            },

            datalabels: {

                display: false

            },

            tooltip: {

                backgroundColor: "#173F35",

                titleColor: "#FFFFFF",

                bodyColor: "#FFFFFF",

                padding: 12,

                cornerRadius: 6,

                displayColors: false,

                titleFont: {

                    size: 14,

                    weight: "600"

                },

                bodyFont: {

                    size: 13

                },

                callbacks: {

                    label(context) {

                        const value =
                            context.parsed[valueAxis];

                        return (
                            `${context.dataset.label}: ` +
                            formatNumber(value) +
                            (percentageMetric ? "%" : "")
                        );

                    }

                }

            }

        },

        scales: {

            [valueAxis]: {

                beginAtZero: true,

                ...(percentageMetric
                    ? { max: 100 }
                    : { grace: "20%" }),

                border: {

                    display: false

                },

                title: {

                    display: true,

                    text: axisTitle,

                    color: "#34443D",

                    font: {

                        size: 13,

                        weight: "500"

                    },

                    padding: 12

                },

                ticks: {

                    color: "#52645A",

                    padding: 8,

                    maxTicksLimit: 6,

                    font: {

                        size: 12

                    }

                },

                grid: {

                    color: "#E5EAE6",

                    lineWidth: 1,

                    drawTicks: false

                }

            },

            [categoryAxis]: {

                border: {

                    display: false

                },

                grid: {

                    display: false

                },

                ticks: {

                    color: "#243B35",

                    padding: 10,

                    autoSkip: false,

                    maxRotation: 0,

                    font: {

                        size: 13,

                        weight: "500"

                    }

                }

            }

        }

    };
}


/* ==========================================
   CALCULATE ANALYZED LAND CLASS AREA
   ========================================== */

function getAnalyzedArea(record) {

    if (!record) return null;

    const validArea = numeric(record.valid_area_ha);

    const missingArea = numeric(record.missing_area_ha);

    const invalidArea = numeric(record.invalid_area_ha);

    if (
        validArea === null ||
        missingArea === null ||
        invalidArea === null
    ) {

        return null;

    }

    return validArea + missingArea + invalidArea;
}


/* ==========================================
   HEADLINE STATISTICS
   ========================================== */

function populateIndicators(structure) {

    const upland = structure.find(row =>

        row.land_class === "Upland Forest" &&

        row.CSG === "ALL" &&

        row.metric === "HEIGHT"

    );

    const wetland = structure.find(row =>

        row.land_class === "Treed Wetland" &&

        row.CSG === "ALL" &&

        row.metric === "HEIGHT"

    );

    setText(

        "upland-area",

        formatUnit(getAnalyzedArea(upland), "ha", 0)

    );

    setText(

        "wetland-area",

        formatUnit(getAnalyzedArea(wetland), "ha", 0)

    );

    setText(

        "upland-height",

        formatUnit(upland?.area_weighted_mean, "m")

    );

    setText(

        "wetland-height",

        formatUnit(wetland?.area_weighted_mean, "m")

    );
}


/* ==========================================
   SPECIES GROUP COMPOSITION
   ========================================== */

function createSpeciesChart(species) {

    const upland = species

        .filter(row =>

            row.land_class === "Upland Forest" &&

            numeric(row.percentage_of_land_class) !== null

        )

        .sort((a, b) =>

            Number(b.percentage_of_land_class) -

            Number(a.percentage_of_land_class)

        );

    if (!upland.length) {

        setText(
            "species-insight",
            "No upland species composition records available."
        );

        return;
    }

    new Chart(

        document.getElementById("speciesChart"),

        {

            type: "bar",

            data: {

                labels: upland.map(row =>

                    row.species_group

                ),

                datasets: [{

                    label: "Share of upland area (%)",

                    data: upland.map(row =>

                        numeric(row.percentage_of_land_class)

                    ),

                    backgroundColor: upland.map(row =>

                        forestColors[row.CSG] || "#999999"

                    ),

                    borderRadius: 4

                }]

            },

            options: chartOptions(

                "Percentage of upland forest area (%)",

                true

            )

        }

    );


    // Summarize the leading species group and mixedwoods.

    const leading = upland[0];

    const mixedwood = upland

        .filter(row =>

            row.CSG === "HS" || row.CSG === "SH"

        )

        .reduce(

            (sum, row) =>

                sum + Number(row.percentage_of_land_class),

            0

        );

    setText(

        "species-insight",

        `${leading.species_group} is the largest individual ` +

        `group (${formatNumber(leading.percentage_of_land_class)}%). ` +

        `Mixedwoods collectively account for ` +

        `${formatNumber(mixedwood)}% of analyzed upland forest.`

    );


    // Document missing treed wetland classifications.

    const missingWetland = species.find(row =>

        row.land_class === "Treed Wetland" &&

        row.CSG === "MISSING"

    );

    if (missingWetland) {

        setText(

            "wetland-csg-note",

            `Species group classification is missing for ` +

            `${formatNumber(missingWetland.percentage_of_land_class)}% ` +

            `of analyzed treed wetlands. This represents an ` +

            `inventory attribute limitation, not an absence of trees.`

        );

    }
}


/* ==========================================
   INTERACTIVE FOREST STRUCTURE CHARTS
   ========================================== */

function updateStructureCharts(structure, species) {

    const metric = document

        .getElementById("metric-select").value;

    const label = metricNames[metric] || metric;


    // Overall land class summaries.

    const overall = structure.filter(row =>

        row.CSG === "ALL" &&

        row.metric === metric

    );


    // Upland species group summaries.

    const groups = structure.filter(row =>

        row.land_class === "Upland Forest" &&

        row.CSG !== "ALL" &&

        row.metric === metric

    );


    const groupLabels = Object.fromEntries(

        species

            .filter(row =>

                row.land_class === "Upland Forest"

            )

            .map(row => [

                row.CSG,

                row.species_group

            ])

    );


    // Remove previous chart instances.

    if (structureChart) {

        structureChart.destroy();

    }

    if (groupChart) {

        groupChart.destroy();

    }


    // Compare upland forests and treed wetlands.

    structureChart = new Chart(

        document.getElementById("structureChart"),

        {

            type: "bar",

            data: {

                labels: overall.map(row =>

                    row.land_class

                ),

                datasets: [{

                    label: label,

                    data: overall.map(row =>

                        numeric(row.area_weighted_mean)

                    ),

                    backgroundColor: overall.map(row =>

                        row.land_class === "Upland Forest"

                            ? forestColors.upland

                            : forestColors.wetland

                    ),

                    borderRadius: 5

                }]

            },

            options: chartOptions(label)

        }

    );


    // Compare upland species groups.

    groupChart = new Chart(

        document.getElementById("groupChart"),

        {

            type: "bar",

            data: {

                labels: groups.map(row =>

                    groupLabels[row.CSG] || row.CSG

                ),

                datasets: [{

                    label: label,

                    data: groups.map(row =>

                        numeric(row.area_weighted_mean)

                    ),

                    backgroundColor: groups.map(row =>

                        forestColors[row.CSG] || "#999999"

                    ),

                    borderRadius: 4

                }]

            },

            options: chartOptions(label, true)

        }

    );
}


/* ==========================================
   INVENTORY REFERENCE YEAR DISTRIBUTION
   ========================================== */

function createInventoryChart(inventory) {

    const years = [...new Set(

        inventory

            .map(row => row.inventory_year)

            .filter(year => year !== "")

    )].sort();


    const landClasses = [

        "Upland Forest",

        "Treed Wetland"

    ];


    const datasets = landClasses.map(landClass => ({

        label: landClass,

        data: years.map(year => {

            const row = inventory.find(item =>

                item.land_class === landClass &&

                item.inventory_year === year

            );

            return row

                ? numeric(row.percentage)

                : null;

        }),

        backgroundColor:

            landClass === "Upland Forest"

                ? forestColors.upland

                : forestColors.wetland,

        borderRadius: 4

    }));


    const options = chartOptions(

        "Percentage of analyzed land class (%)"

    );

    options.plugins.legend.display = true;

    options.plugins.legend.position = "bottom";


    new Chart(

        document.getElementById("inventoryChart"),

        {

            type: "bar",

            data: {

                labels: years,

                datasets: datasets

            },

            options: options

        }

    );


    // Identify the dominant inventory reference year.

    const dominantYears = landClasses.map(landClass => {

        const records = inventory

            .filter(row =>

                row.land_class === landClass &&

                row.inventory_year !== "" &&

                numeric(row.percentage) !== null

            )

            .sort((a, b) =>

                Number(b.percentage) -

                Number(a.percentage)

            );

        const top = records[0];

        if (!top) return null;

        return `${landClass}: ${top.inventory_year} ` +

            `(${formatNumber(top.percentage)}%).`;

    }).filter(Boolean);


    setText(

        "inventory-insight",

        dominantYears.length

            ? "Dominant inventory reference years — " +

              dominantYears.join(" ")

            : "Inventory reference year information is unavailable."

    );
}


/* ==========================================
   FOREST DATA QUALITY SUMMARY TABLE
   ========================================== */

function populateSummaryTable(structure) {

    const tbody = document.getElementById(

        "forest-summary-table"

    );

    tbody.replaceChildren();

    structure

        .filter(row => row.CSG === "ALL")

        .forEach(row => {

            const tr = document.createElement("tr");

            const values = [

                row.land_class,

                metricNames[row.metric] || row.metric,

                formatNumber(row.area_weighted_mean),

                formatNumber(row.valid_area_ha),

                formatNumber(row.missing_area_ha),

                formatNumber(row.invalid_area_ha),

                numeric(row.valid_coverage_pct) === null

                    ? "—"

                    : formatNumber(row.valid_coverage_pct) + "%"

            ];

            values.forEach(value => {

                const td = document.createElement("td");

                td.textContent = value;

                tr.appendChild(td);

            });

            tbody.appendChild(tr);

        });
}


/* ==========================================
   INITIALIZE FOREST INVENTORY DASHBOARD
   ========================================== */

async function initializeForestDashboard() {

    try {

        if (typeof Chart === "undefined") {

            throw new Error(

                "Chart.js could not be loaded."

            );

        }


        Chart.register(valueLabelPlugin);

        Chart.defaults.font.family =

            '"Segoe UI", Arial, sans-serif';

        Chart.defaults.font.size = 13;

        Chart.defaults.color = "#34443D";


        // Load analytical results.

        const [

            structure,

            inventory,

            species

        ] = await Promise.all([

            loadCSV("forest_structure_summary.csv"),

            loadCSV("inventory_year_summary.csv"),

            loadCSV("species_group_composition.csv")

        ]);


        console.info("Forest inventory records loaded:", {

            structure: structure.length,

            inventory: inventory.length,

            species: species.length

        });


        // Populate dashboard components.

        populateIndicators(structure);

        createSpeciesChart(species);

        updateStructureCharts(structure, species);

        createInventoryChart(inventory);

        populateSummaryTable(structure);


        // Interactive forest structure metric selector.

        document

            .getElementById("metric-select")

            .addEventListener("change", () => {

                updateStructureCharts(

                    structure,

                    species

                );

            });


        document.getElementById(

            "forest-status"

        ).hidden = true;


        console.info(

            "Forest inventory dashboard initialized."

        );

    } catch (error) {

        console.error(

            "Forest dashboard initialization failed:",

            error

        );

        const status = document.getElementById(

            "forest-status"

        );

        if (status) {

            status.hidden = false;

            status.textContent =

                "Unable to load forest inventory results: " +

                error.message;

        }
    }
}


/* ==========================================
   FRI SPATIAL COVERAGE ASSESSMENT
   ========================================== */

async function initializeCoverageDashboard() {

    try {

        const coverage = await loadCSV(

            "coverage_summary.csv",

            "data/results/prince_albert_coverage/"

        );


        const row = coverage.find(item =>

            item.management_area === "Prince Albert TSA"

        );


        if (!row) {

            throw new Error(

                "TSA coverage record not found."

            );

        }


        const totalArea = numeric(row.total_ha);

        const coveredArea = numeric(row.covered_ha);

        const uncoveredArea = numeric(row.uncovered_ha);

        const covered = numeric(row.coverage_pct);


        if (

            totalArea === null ||

            coveredArea === null ||

            uncoveredArea === null ||

            covered === null ||

            totalArea <= 0 ||

            coveredArea < 0 ||

            uncoveredArea < 0 ||

            covered < 0 ||

            covered > 100

        ) {

            throw new Error(

                "Invalid inventory coverage statistics."

            );

        }


        const uncovered = 100 - covered;


        // Headline coverage statistics.

        setText(

            "tsa-total-area",

            formatNumber(totalArea, 0)

        );

        setText(

            "fri-covered-area",

            formatNumber(coveredArea, 0)

        );

        setText(

            "fri-uncovered-area",

            formatNumber(uncoveredArea, 0)

        );

        setText(

            "fri-coverage-percent",

            formatNumber(covered) + "%"

        );


        // Proportional coverage bar.

        const coveredBar = document.getElementById(

            "coverage-covered"

        );

        const uncoveredBar = document.getElementById(

            "coverage-uncovered"

        );


        coveredBar.style.width = covered + "%";

        uncoveredBar.style.width = uncovered + "%";


        coveredBar.textContent =

            formatNumber(covered) + "%";

        uncoveredBar.textContent =

            formatNumber(uncovered) + "%";


        document.getElementById("coverage-bar")

            .setAttribute(

                "aria-label",

                `${formatNumber(covered)}% covered and ` +

                `${formatNumber(uncovered)}% uncovered`

            );


        // Concise analytical interpretation.

        setText(

            "coverage-interpretation",

            `Forest inventory covers ${formatNumber(covered)}% ` +

            `of the TSA. Composition, structure and volume ` +

            `estimates therefore apply to analyzed inventory ` +

            `areas rather than the entire TSA.`

        );


        // Numerical reconciliation.

        const areaDifference =

            totalArea - (coveredArea + uncoveredArea);


        console.info("FRI coverage reconciliation:", {

            totalAreaHa: totalArea,

            coveredAreaHa: coveredArea,

            uncoveredAreaHa: uncoveredArea,

            differenceHa: areaDifference.toFixed(2),

            coveragePercentage: covered

        });


        if (Math.abs(areaDifference) > 0.02) {

            console.warn(

                "Coverage areas do not fully reconcile."

            );

        }


        const calculatedCoverage =

            coveredArea / totalArea * 100;


        if (Math.abs(calculatedCoverage - covered) > 0.01) {

            console.warn(

                "Reported and calculated coverage percentages differ."

            );

        }


        document.getElementById(

            "coverage-content"

        ).hidden = false;


        document.getElementById(

            "coverage-status"

        ).hidden = true;


        console.info(

            "FRI spatial coverage assessment initialized."

        );

    } catch (error) {

        console.error(

            "Coverage analysis loading failed:",

            error

        );

        const status = document.getElementById(

            "coverage-status"

        );

        if (status) {

            status.hidden = false;

            status.textContent =

                "Unable to load coverage results: " +

                error.message;

        }
    }
}


/* ==========================================
   INITIALIZE DASHBOARD
   ========================================== */

function initializeDashboard() {

    initializeForestDashboard();

    initializeCoverageDashboard();

}


if (document.readyState === "loading") {

    document.addEventListener(

        "DOMContentLoaded",

        initializeDashboard

    );

} else {

    initializeDashboard();

}
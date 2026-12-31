/* =====================================================
   HISTORICAL FOREST DISTURBANCE
   Prince Albert Boreal Forest Landscape Explorer
   Oluwaseyi Ezekiel | 2026
   ===================================================== */

const disturbancePath =
    "data/results/natural_disturbance_patterns/";

const disturbanceColors = {
    Harvest: "#36745B",
    Wildfire: "#C46A32"
};

const disturbanceTypes = ["Harvest", "Wildfire"];

let comparisonChart;


/* =====================================================
   CSV PARSER AND DATA LOADER
   ===================================================== */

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


async function loadCSV(filename) {

    const response = await fetch(
        disturbancePath + filename
    );

    if (!response.ok) {

        throw new Error(
            `Unable to load ${filename}: HTTP ${response.status}`
        );

    }

    return parseCSV(await response.text());
}


/* =====================================================
   HELPER FUNCTIONS
   ===================================================== */

function numeric(value) {

    if (
        value === null ||
        value === undefined ||
        String(value).trim() === ""
    ) {

        return null;

    }

    const number = Number(value);

    return Number.isFinite(number)
        ? number
        : null;
}


function formatNumber(value, decimals = 0) {

    const number = numeric(value);

    if (number === null) return "—";

    return number.toLocaleString("en-CA", {

        minimumFractionDigits: decimals,

        maximumFractionDigits: decimals

    });
}


function formatArea(value, decimals = 0) {

    return numeric(value) === null

        ? "—"

        : `${formatNumber(value, decimals)} ha`;
}


function safeRatio(numerator, denominator) {

    const a = numeric(numerator);
    const b = numeric(denominator);

    if (a === null || b === null || b <= 0) {

        return null;

    }

    return a / b;
}


function percentage(numerator, denominator) {

    const ratio = safeRatio(numerator, denominator);

    return ratio === null
        ? null
        : ratio * 100;
}


function formatPercent(value, decimals = 1) {

    return numeric(value) === null

        ? "—"

        : `${formatNumber(value, decimals)}%`;
}


function sumValues(values) {

    return values.reduce(

        (sum, value) => sum + value,

        0

    );
}


function setText(id, value) {

    const element = document.getElementById(id);

    if (element) {

        element.textContent = value;

    } else {

        console.warn(`Missing HTML element: ${id}`);

    }
}


function getDisturbance(rows, type) {

    const record = rows.find(

        row => row.disturbance_type === type

    );

    if (!record) {

        throw new Error(

            `Missing disturbance summary: ${type}`

        );

    }

    return record;
}


/* =====================================================
   PROFESSIONAL CHART DEFAULTS
   ===================================================== */

function configureCharts() {

    if (typeof Chart === "undefined") {

        throw new Error("Chart.js could not be loaded.");

    }

    if (typeof ChartDataLabels !== "undefined") {

        Chart.register(ChartDataLabels);

    } else {

        console.warn(

            "ChartDataLabels unavailable. Charts will display without value labels."

        );

    }

    Chart.defaults.font.family =
        '"Segoe UI", Arial, sans-serif';

    Chart.defaults.font.size = 13;

    Chart.defaults.color = "#34483F";

    Chart.defaults.plugins.datalabels = {

        anchor: "end",

        align: "end",

        offset: 3,

        color: "#34483F",

        font: {

            size: 11,

            weight: "500"

        },

        display: context => {

            const value = numeric(

                context.dataset.data[context.dataIndex]

            );

            return value !== null && value > 0

                ? "auto"

                : false;
        },

        formatter: value => {

            const number = numeric(value);

            if (number === null) return "";

            return number.toLocaleString("en-CA", {

                maximumFractionDigits: 2

            });
        }

    };
}


function chartOptions(axisTitle, showLegend = false) {

    return {

        responsive: true,

        maintainAspectRatio: false,

        animation: false,

        devicePixelRatio: Math.min(

            3,

            Math.max(2, window.devicePixelRatio || 1)

        ),

        layout: {

            padding: {

                top: 20,

                right: 10,

                left: 5,

                bottom: 5

            }

        },

        plugins: {

            legend: {

                display: showLegend,

                position: "bottom",

                labels: {

                    usePointStyle: true,

                    pointStyle: "rectRounded",

                    padding: 18

                }

            },

            tooltip: {

                backgroundColor: "#173F35",

                titleColor: "#FFFFFF",

                bodyColor: "#FFFFFF",

                padding: 12,

                cornerRadius: 6,

                callbacks: {

                    label: context => {

                        const value = context.parsed.y;

                        const decimals =
                            axisTitle.toLowerCase().includes("count") ||
                            axisTitle.toLowerCase().includes("number")
                                ? 0
                                : 2;

                        return (

                            `${context.dataset.label}: ` +

                            formatNumber(value, decimals)

                        );
                    }

                }

            }

        },

        scales: {

            x: {

                border: {

                    display: false

                },

                grid: {

                    display: false

                },

                ticks: {

                    color: "#34483F",

                    font: {

                        size: 12

                    }

                }

            },

            y: {

                beginAtZero: true,

                grace: "20%",

                border: {

                    display: false

                },

                title: {

                    display: true,

                    text: axisTitle

                },

                ticks: {

                    maxTicksLimit: 7,

                    callback: value =>

                        Number(value).toLocaleString("en-CA", {

                            maximumFractionDigits: 2

                        })

                },

                grid: {

                    color: "#E4E9E5"

                }

            }

        }

    };
}


/* =====================================================
   HEADLINE STATISTICS
   ===================================================== */

function populateIndicators(summary) {

    const harvest = getDisturbance(summary, "Harvest");

    const wildfire = getDisturbance(summary, "Wildfire");

    setText(

        "harvest-area",

        formatArea(harvest.total_area_ha)

    );

    setText(

        "wildfire-area",

        formatArea(wildfire.total_area_ha)

    );

    setText(

        "harvest-patches",

        formatNumber(harvest.patch_count)

    );

    setText(

        "wildfire-patches",

        formatNumber(wildfire.patch_count)

    );
}


/* =====================================================
   ANNUAL DISTURBANCE CHARTS
   ===================================================== */

function createAnnualChart(canvasID, annualData, type) {

    const rows = annualData

        .filter(row =>

            row.disturbance_type === type

        )

        .sort((a, b) =>

            Number(a.year) - Number(b.year)

        );


    new Chart(

        document.getElementById(canvasID),

        {

            type: "bar",

            data: {

                labels: rows.map(row => row.year),

                datasets: [{

                    label: type + " area (ha)",

                    data: rows.map(row =>

                        numeric(row.total_area_ha)

                    ),

                    backgroundColor:

                        disturbanceColors[type],

                    borderRadius: 4,

                    maxBarThickness: 55

                }]

            },

            options: chartOptions(

                "Disturbance area (ha)"

            )

        }

    );
}


/* =====================================================
   ANNUAL DISTURBANCE INTERPRETATION
   ===================================================== */

function populateAnnualInsight(annualData) {

    const wildfire = annualData.filter(row =>

        row.disturbance_type === "Wildfire" &&

        numeric(row.total_area_ha) !== null &&

        numeric(row.total_area_ha) >= 0

    );

    const harvest = annualData.filter(row =>

        row.disturbance_type === "Harvest" &&

        numeric(row.total_area_ha) !== null &&

        numeric(row.total_area_ha) >= 0

    );


    if (!wildfire.length || !harvest.length) {

        setText(

            "annual-disturbance-insight",

            "Insufficient annual records for disturbance comparison."

        );

        return;
    }


    const wildfireTotal = sumValues(

        wildfire.map(row =>

            numeric(row.total_area_ha)

        )

    );


    const peakWildfire = wildfire.reduce(

        (largest, row) =>

            numeric(row.total_area_ha) >

            numeric(largest.total_area_ha)

                ? row

                : largest

    );


    const peakShare = percentage(

        peakWildfire.total_area_ha,

        wildfireTotal

    );


    const harvestAreas = harvest.map(row =>

        numeric(row.total_area_ha)

    );


    const harvestInsight =

        `Annual harvested area ranged from ` +

        `${formatArea(Math.min(...harvestAreas))} to ` +

        `${formatArea(Math.max(...harvestAreas))}.`;


    const wildfireInsight = peakShare === null

        ? "No positive wildfire area was recorded."

        : `Approximately ${formatPercent(peakShare)} ` +

          `of mapped wildfire area occurred in ` +

          `${peakWildfire.year} alone.`;


    setText(

        "annual-disturbance-insight",

        `${harvestInsight} ${wildfireInsight}`

    );
}


/* =====================================================
   DISTURBANCE COMPARISON METRICS
   ===================================================== */

const comparisonMetrics = {

    area: {

        field: "total_area_ha",

        label: "Total disturbance area (ha)"

    },

    count: {

        field: "patch_count",

        label: "Mapped patch count"

    },

    mean: {

        field: "mean_patch_ha",

        label: "Mean patch size (ha)"

    },

    median: {

        field: "median_patch_ha",

        label: "Median patch size (ha)"

    },

    maximum: {

        field: "largest_patch_ha",

        label: "Largest patch size (ha)"

    }

};


/* =====================================================
   INTERACTIVE DISTURBANCE COMPARISON
   ===================================================== */

function updateComparisonChart(summary, metricKey) {

    const metric = comparisonMetrics[metricKey];

    if (!metric) {

        console.warn(

            `Unknown comparison metric: ${metricKey}`

        );

        return;
    }


    const values = disturbanceTypes.map(type =>

        numeric(

            getDisturbance(summary, type)[metric.field]

        )

    );


    if (comparisonChart) {

        comparisonChart.destroy();

    }


    comparisonChart = new Chart(

        document.getElementById(

            "disturbanceComparisonChart"

        ),

        {

            type: "bar",

            data: {

                labels: disturbanceTypes,

                datasets: [{

                    label: metric.label,

                    data: values,

                    backgroundColor: [

                        disturbanceColors.Harvest,

                        disturbanceColors.Wildfire

                    ],

                    borderRadius: 5,

                    maxBarThickness: 120

                }]

            },

            options: chartOptions(metric.label)

        }

    );


    updateComparisonInsight(summary, metricKey);
}


/* =====================================================
   DYNAMIC COMPARISON INTERPRETATION
   ===================================================== */

function updateComparisonInsight(summary, metricKey) {

    const harvest = getDisturbance(summary, "Harvest");

    const wildfire = getDisturbance(summary, "Wildfire");

    const metric = comparisonMetrics[metricKey];


    if (!metric) return;


    const harvestValue = numeric(

        harvest[metric.field]

    );

    const wildfireValue = numeric(

        wildfire[metric.field]

    );


    if (harvestValue === null || wildfireValue === null) {

        setText(

            "disturbance-comparison-insight",

            "Insufficient data for the selected comparison."

        );

        return;
    }


    const ratio = safeRatio(

        wildfireValue,

        harvestValue

    );


    let insight = "";


    switch (metricKey) {

        case "area":

            if (ratio !== null) {

                insight =

                    `Mapped wildfire area was ` +

                    `${formatNumber(ratio, 2)} times ` +

                    `the mapped harvested area during 2011–2020.`;

            } else {

                insight =

                    `Mapped harvest and wildfire areas were ` +

                    `${formatArea(harvestValue)} and ` +

                    `${formatArea(wildfireValue)}, respectively.`;

            }

            break;


        case "count":

            insight =

                `The analysis identified ` +

                `${formatNumber(harvestValue)} harvest patches ` +

                `and ${formatNumber(wildfireValue)} wildfire patches. ` +

                `Patch counts represent mapped spatial features, ` +

                `not independent disturbance events.`;

            break;


        case "mean":

            insight =

                `Mean patch size was ` +

                `${formatArea(harvestValue, 2)} for harvest ` +

                `and ${formatArea(wildfireValue, 2)} for wildfire. ` +

                `Large patches can strongly influence the mean.`;

            break;


        case "median":

            insight =

                `Median patch size was ` +

                `${formatArea(harvestValue, 2)} for harvest ` +

                `and ${formatArea(wildfireValue, 2)} for wildfire. ` +

                `The median is less sensitive to unusually large patches.`;

            break;


        case "maximum":

            if (ratio !== null) {

                insight =

                    `The largest mapped wildfire patch was ` +

                    `${formatNumber(ratio, 1)} times as large ` +

                    `as the largest mapped harvest patch.`;

            } else {

                insight =

                    `Maximum mapped patch sizes were ` +

                    `${formatArea(harvestValue, 2)} for harvest ` +

                    `and ${formatArea(wildfireValue, 2)} for wildfire.`;

            }

            break;

    }


    setText(

        "disturbance-comparison-insight",

        insight

    );
}


/* =====================================================
   PATCH SIZE CLASSIFICATION
   ===================================================== */

const patchClasses = [

    { label: "<1 ha", min: 0, max: 1 },

    { label: "1–<5 ha", min: 1, max: 5 },

    { label: "5–<10 ha", min: 5, max: 10 },

    { label: "10–<50 ha", min: 10, max: 50 },

    { label: "50–<100 ha", min: 50, max: 100 },

    { label: "100–<1,000 ha", min: 100, max: 1000 },

    { label: "≥1,000 ha", min: 1000, max: Infinity }

];


/* =====================================================
   CALCULATE PATCH DISTRIBUTIONS
   ===================================================== */

function calculatePatchStatistics(patches, type) {

    const counts = patchClasses.map(() => 0);

    const areas = patchClasses.map(() => 0);

    let excludedRecords = 0;


    patches

        .filter(row =>

            row.disturbance_type === type

        )

        .forEach(row => {

            const area = numeric(row.area_ha);


            if (area === null || area <= 0) {

                excludedRecords++;

                return;
            }


            const classIndex = patchClasses.findIndex(

                group =>

                    area >= group.min &&

                    area < group.max

            );


            if (classIndex === -1) {

                excludedRecords++;

                return;
            }


            counts[classIndex]++;

            areas[classIndex] += area;

        });


    return {

        counts,

        areas,

        totalCount: sumValues(counts),

        totalArea: sumValues(areas),

        excludedRecords

    };
}


/* =====================================================
   PATCH FREQUENCY CHART
   ===================================================== */

function createPatchChart(statistics) {

    new Chart(

        document.getElementById(

            "patchDistributionChart"

        ),

        {

            type: "bar",

            data: {

                labels: patchClasses.map(

                    group => group.label

                ),

                datasets: disturbanceTypes.map(type => ({

                    label: type,

                    data: statistics[type].counts,

                    backgroundColor:

                        disturbanceColors[type],

                    borderRadius: 3

                }))

            },

            options: chartOptions(

                "Number of mapped patches",

                true

            )

        }

    );
}


/* =====================================================
   PATCH AREA CHART
   ===================================================== */

function createPatchAreaChart(statistics) {

    new Chart(

        document.getElementById("patchAreaChart"),

        {

            type: "bar",

            data: {

                labels: patchClasses.map(

                    group => group.label

                ),

                datasets: disturbanceTypes.map(type => ({

                    label: type,

                    data: statistics[type].areas,

                    backgroundColor:

                        disturbanceColors[type],

                    borderRadius: 3

                }))

            },

            options: chartOptions(

                "Total mapped disturbance area (ha)",

                true

            )

        }

    );
}


/* =====================================================
   PATCH DISTRIBUTION INTERPRETATION
   ===================================================== */

function populatePatchInsight(statistics) {

    const harvest = statistics.Harvest;

    const wildfire = statistics.Wildfire;


    if (

        harvest.totalCount <= 0 ||

        wildfire.totalCount <= 0 ||

        harvest.totalArea <= 0 ||

        wildfire.totalArea <= 0

    ) {

        setText(

            "patch-distribution-insight",

            "Insufficient valid patch records for distribution analysis."

        );

        return;
    }


    const harvestSmall = percentage(

        harvest.counts[0],

        harvest.totalCount

    );

    const wildfireSmall = percentage(

        wildfire.counts[0],

        wildfire.totalCount

    );


    const harvestSmallArea = percentage(

        harvest.areas[0],

        harvest.totalArea

    );

    const wildfireSmallArea = percentage(

        wildfire.areas[0],

        wildfire.totalArea

    );


    const wildfireLargeArea = percentage(

        wildfire.areas[6],

        wildfire.totalArea

    );


    const harvestMediumArea = percentage(

        harvest.areas[5],

        harvest.totalArea

    );


    setText(

        "patch-distribution-insight",

        `Patches smaller than 1 ha represented ` +

        `${formatPercent(harvestSmall)} of harvest patches ` +

        `and ${formatPercent(wildfireSmall)} of wildfire patches, ` +

        `but accounted for only ` +

        `${formatPercent(harvestSmallArea, 2)} and ` +

        `${formatPercent(wildfireSmallArea, 2)} ` +

        `of their respective mapped areas. ` +

        `${formatNumber(wildfire.counts[6])} wildfire patches ` +

        `of at least 1,000 ha accounted for ` +

        `${formatPercent(wildfireLargeArea)} of wildfire area. ` +

        `Harvest patches of 100–<1,000 ha accounted for ` +

        `${formatPercent(harvestMediumArea)} of harvested area.`

    );
}


/* =====================================================
   NUMERICAL QUALITY ASSURANCE
   ===================================================== */

function validateDisturbanceResults(

    annualData,

    summary,

    statistics

) {

    const validationResults = [];


    disturbanceTypes.forEach(type => {

        const record = getDisturbance(summary, type);

        const patchStats = statistics[type];


        const annualRows = annualData.filter(row =>

            row.disturbance_type === type

        );


        const annualValues = annualRows.map(row =>

            numeric(row.total_area_ha)

        );


        const validAnnualValues = annualValues.filter(

            value => value !== null && value >= 0

        );


        const annualTotal =

            validAnnualValues.length > 0

                ? sumValues(validAnnualValues)

                : null;


        const reportedArea = numeric(

            record.total_area_ha

        );

        const reportedCount = numeric(

            record.patch_count

        );


        const annualDifference =

            reportedArea !== null && annualTotal !== null

                ? annualTotal - reportedArea

                : null;


        const patchAreaDifference =

            reportedArea !== null

                ? patchStats.totalArea - reportedArea

                : null;


        const patchCountDifference =

            reportedCount !== null

                ? patchStats.totalCount - reportedCount

                : null;


        validationResults.push({

            disturbance: type,

            reportedAreaHa: reportedArea,

            annualAreaHa: annualTotal,

            patchAreaHa: patchStats.totalArea,

            annualDifferenceHa:

                annualDifference === null

                    ? null

                    : Number(annualDifference.toFixed(2)),

            patchDifferenceHa:

                patchAreaDifference === null

                    ? null

                    : Number(patchAreaDifference.toFixed(2)),

            reportedPatchCount: reportedCount,

            classifiedPatchCount: patchStats.totalCount,

            patchCountDifference,

            excludedPatchRecords:

                patchStats.excludedRecords,

            invalidAnnualRecords:

                annualValues.length - validAnnualValues.length

        });


        // Flag discrepancies for investigation.
        // Do not modify the original analytical results.

        if (

            annualDifference !== null &&

            Math.abs(annualDifference) > 0.1

        ) {

            console.warn(

                `${type}: annual area totals differ from the overall summary.`

            );

        }


        if (

            patchAreaDifference !== null &&

            Math.abs(patchAreaDifference) > 0.1

        ) {

            console.warn(

                `${type}: patch area totals differ from the overall summary.`

            );

        }


        if (

            patchCountDifference !== null &&

            patchCountDifference !== 0

        ) {

            console.warn(

                `${type}: classified patch count differs from the overall summary.`

            );

        }


        if (patchStats.excludedRecords > 0) {

            console.warn(

                `${type}: ${patchStats.excludedRecords} invalid patch records excluded.`

            );

        }


        if (validAnnualValues.length !== annualValues.length) {

            console.warn(

                `${type}: invalid annual area records detected.`

            );

        }

    });


    console.info(

        "Historical disturbance numerical reconciliation:"

    );

    console.table(validationResults);
}


/* =====================================================
   INITIALIZE HISTORICAL DISTURBANCE PAGE
   ===================================================== */

async function initializeDisturbance() {

    try {

        configureCharts();


        // Load analytical outputs.

        const [

            annualData,

            summary,

            patches

        ] = await Promise.all([

            loadCSV(

                "annual_disturbance_summary.csv"

            ),

            loadCSV(

                "disturbance_comparison_summary.csv"

            ),

            loadCSV(

                "disturbance_patch_inventory.csv"

            )

        ]);


        console.info(

            "Historical disturbance records loaded:",

            {

                annualRecords: annualData.length,

                summaryRecords: summary.length,

                patchRecords: patches.length

            }

        );


        // Calculate patch statistics once for both charts.

        const statistics = Object.fromEntries(

            disturbanceTypes.map(type => [

                type,

                calculatePatchStatistics(patches, type)

            ])

        );


        // Populate headline statistics.

        populateIndicators(summary);


        // Annual disturbance charts.

        createAnnualChart(

            "annualHarvestChart",

            annualData,

            "Harvest"

        );

        createAnnualChart(

            "annualWildfireChart",

            annualData,

            "Wildfire"

        );

        populateAnnualInsight(annualData);


        // Interactive comparison chart.

        const metricSelector = document.getElementById(

            "disturbance-metric"

        );

        updateComparisonChart(

            summary,

            metricSelector.value || "area"

        );


        // Patch size distribution charts.

        createPatchChart(statistics);

        createPatchAreaChart(statistics);

        populatePatchInsight(statistics);


        // Numerical reconciliation.

        validateDisturbanceResults(

            annualData,

            summary,

            statistics

        );


        // Respond to metric selection.

        metricSelector.addEventListener(

            "change",

            event => {

                updateComparisonChart(

                    summary,

                    event.target.value

                );

            }

        );


        const status = document.getElementById(

            "disturbance-status"

        );

        if (status) {

            status.hidden = true;

        }


        console.info(

            "Historical disturbance results loaded successfully."

        );

    } catch (error) {

        console.error(

            "Historical disturbance loading failed:",

            error

        );


        const status = document.getElementById(

            "disturbance-status"

        );


        if (status) {

            status.hidden = false;

            status.textContent =

                "Unable to load disturbance results: " +

                error.message;

        }

    }
}


/* =====================================================
   INITIALIZE DASHBOARD
   ===================================================== */

if (document.readyState === "loading") {

    document.addEventListener(

        "DOMContentLoaded",

        initializeDisturbance

    );

} else {

    initializeDisturbance();

}
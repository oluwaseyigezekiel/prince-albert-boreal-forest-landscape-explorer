/* =========================================
   DATA PATHS
   ========================================= */

const wildfirePaths = {
    summary:
        "data/results/prince_albert_wildfire/burned_area_summary.csv",

    features:
        "data/results/prince_albert_wildfire/fire_feature_summary.csv",

    landCover:
        "data/results/wildfire_forest_composition/burned_land_cover.csv",

    speciesGroups:
        "data/results/wildfire_forest_composition/burned_species_groups.csv"
};


/* =========================================
   HELPER FUNCTIONS
   ========================================= */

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


function formatWildfireDate(value) {

    if (!value) return "Not available";

    const match = String(value).match(
        /QDate\((\d+),\s*(\d+),\s*(\d+)\)/
    );

    if (!match) return String(value);

    const [, year, month, day] = match;

    const date = new Date(
        Number(year),
        Number(month) - 1,
        Number(day)
    );

    return date.toLocaleDateString("en-CA", {
        year: "numeric",
        month: "short",
        day: "numeric"
    });

}


/* =========================================
   CSV DATA LOADER
   ========================================= */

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
        throw new Error(
            `CSV parsing failed: ${path}`
        );
    }

    return result.data;

}


/* =========================================
   WILDFIRE KEY INDICATORS
   ========================================= */

function populateWildfireKPIs(summary, features) {

    const indicators = Object.fromEntries(
        summary.map(row => [
            row.indicator,
            Number(row.value)
        ])
    );

    const uniqueFireIDs = new Set(
        features
            .map(row => String(row.fire_id ?? "").trim())
            .filter(id => id !== "")
    );

    setText(
        "wildfire-total-area",
        formatNumber(indicators.burned_area_ha) + " ha"
    );

    setText(
        "wildfire-tsa-percent",
        formatNumber(indicators.tsa_burned_pct, 2) + "%"
    );

    setText(
        "wildfire-unique-count",
        formatNumber(uniqueFireIDs.size)
    );

    setText(
        "wildfire-fri-area",
        formatNumber(indicators.burned_fri_area_ha) + " ha"
    );

}


/* =========================================
   WILDFIRE EXTENT
   ========================================= */

function createWildfireExtentChart(summaryRows) {

    const summary = Object.fromEntries(
        summaryRows.map(row => [
            row.indicator,
            Number(row.value)
        ])
    );

    const totalArea = summary.tsa_area_ha;
    const burnedArea = summary.burned_area_ha;
    const remainingArea = totalArea - burnedArea;

    const burnedPct = burnedArea / totalArea * 100;
    const remainingPct = 100 - burnedPct;

    const ctx = document.getElementById(
        "wildfireExtentChart"
    );

    if (!ctx) return;

    new Chart(ctx, {

        type: "doughnut",

        data: {

            labels: [
                "Mapped wildfire area",
                "Outside mapped wildfire area"
            ],

            datasets: [{
                data: [burnedArea, remainingArea],

                backgroundColor: [
                    "#BF692F",
                    "#DCE5DF"
                ],

                borderColor: "#FFFFFF",
                borderWidth: 2
            }]
        },

        options: {

            responsive: true,
            maintainAspectRatio: false,
            cutout: "50%",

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
                            `${context.label}: ` +
                            `${formatNumber(context.raw, 2)} ha`

                    }
                }
            }
        },

        plugins: [

            ChartDataLabels,

            {
                id: "wildfireCenterText",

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
                        (totalArea / 1000000).toFixed(2) + "M",
                        x,
                        y - 10
                    );

                    ctx.font = "13px Arial";
                    ctx.fillStyle = "#34483F";

                    ctx.fillText(
                        "Total TSA (ha)",
                        x,
                        y + 16
                    );

                    ctx.restore();

                }
            }

        ]

    });

    setText(
        "wildfire-extent-insight",

        `Approximately ${burnedPct.toFixed(2)}% ` +
        `of the Prince Albert Timber Supply Area ` +
        `was within mapped wildfire boundaries in 2025, ` +
        `while ${remainingPct.toFixed(2)}% remained ` +
        `outside these boundaries. This substantial ` +
        `disturbance extent highlights the importance ` +
        `of post-fire forest assessment, regeneration ` +
        `monitoring and long-term forest management planning.`
    );

}


/* =========================================
   INDIVIDUAL WILDFIRE ANALYSIS
   ========================================= */


/* -----------------------------------------
   Aggregate mapped features by wildfire ID
   ----------------------------------------- */

function aggregateWildfireRecords(features) {

    const fireMap = new Map();

    features.forEach(row => {

        const fireId = String(row.fire_id ?? "").trim();

        if (!fireId) return;

        if (!fireMap.has(fireId)) {

            fireMap.set(fireId, {

                fire_id: fireId,
                cause: row.cause,
                start_date: row.start_date,
                end_date: row.end_date,
                area_inside_tsa_ha: 0,
                fri_overlap_ha: 0,
                feature_count: 0

            });

        }

        const fire = fireMap.get(fireId);

        fire.area_inside_tsa_ha +=
            Number(row.area_inside_tsa_ha) || 0;

        fire.fri_overlap_ha +=
            Number(row.fri_overlap_ha) || 0;

        fire.feature_count += 1;

    });

    return Array.from(fireMap.values())
        .sort((a, b) =>
            b.area_inside_tsa_ha - a.area_inside_tsa_ha
        );

}


/* -----------------------------------------
   Five largest wildfires
   ----------------------------------------- */

function createWildfireRankingChart(fires) {

    const ctx = document.getElementById(
        "wildfireRankingChart"
    );

    if (!ctx) return;

    new Chart(ctx, {

        type: "bar",

        data: {

            labels: fires.map(fire =>
                `Fire ${fire.fire_id}`
            ),

            datasets: [{

                label: "Area within TSA (ha)",

                data: fires.map(fire =>
                    fire.area_inside_tsa_ha
                ),

                backgroundColor: fires.map(fire => {

                    if (fire.cause === "Human") {
                        return "#BF692F";
                    }

                    if (fire.cause === "Natural") {
                        return "#36745D";
                    }

                    return "#9CA3AF";

                }),

                borderRadius: 4,
                maxBarThickness: 30

            }]
        },

        options: {

            indexAxis: "y",
            responsive: true,
            maintainAspectRatio: false,
            onClick: (event, elements) => {

    if (!elements.length) return;

    const fire = fires[elements[0].index];

    document.dispatchEvent(
        new CustomEvent("wildfireSelected", {
            detail: fire.fire_id
        })
    );

},

onHover: (event, elements) => {

    event.native.target.style.cursor =
        elements.length ? "pointer" : "default";

},

            layout: {

                padding: {
                    right: 110
                }

            },

            plugins: {

                legend: {
                    display: false
                },

                datalabels: {

                    display: true,
                    anchor: "end",
                    align: "end",
                    offset: 6,
                    color: "#173F35",

                    font: {
                        weight: "bold",
                        size: 12
                    },

                    formatter: value =>
                        formatNumber(value) + " ha"

                },

                tooltip: {

                    callbacks: {

                        label: context =>
                            `Area: ${formatNumber(context.raw, 2)} ha`,

                        afterLabel: context =>
                            `Cause: ${fires[context.dataIndex].cause}`

                    }
                }
            },

            scales: {

                x: {

                    beginAtZero: true,

                    title: {
                        display: true,
                        text: "Mapped wildfire area (ha)"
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

function populateWildfireRankingInsight(fires) {

    if (!fires.length) return;

    const totalArea = fires.reduce(
        (total, fire) => total + fire.area_inside_tsa_ha,
        0
    );

    if (totalArea <= 0) return;

    const largestFire = fires[0];

    const topFiveArea = fires.slice(0, 5).reduce(
        (total, fire) => total + fire.area_inside_tsa_ha,
        0
    );

    const largestFirePct =
        largestFire.area_inside_tsa_ha / totalArea * 100;

    const topFivePct =
        topFiveArea / totalArea * 100;

    setText(
        "wildfire-ranking-insight",

        `Fire ${largestFire.fire_id} was the largest ` +
        `mapped wildfire within the Timber Supply Area, ` +
        `accounting for ${largestFirePct.toFixed(2)}% ` +
        `of the summed wildfire feature area. ` +
        `Collectively, the five largest wildfires ` +
        `accounted for ${topFivePct.toFixed(2)}% ` +
        `of this area, indicating that landscape-level ` +
        `disturbance was concentrated among a small ` +
        `number of large wildfire events. This pattern ` +
        `supports prioritizing post-fire assessment and ` +
        `regeneration monitoring within extensively ` +
        `affected landscapes.`
    );

}

function createWildfireCauseCharts(fires) {

    const causeSummary = {};

    fires.forEach(fire => {

        const cause = fire.cause || "Unknown";

        if (!causeSummary[cause]) {
            causeSummary[cause] = {
                count: 0,
                area: 0
            };
        }

        causeSummary[cause].count += 1;
        causeSummary[cause].area += fire.area_inside_tsa_ha;

    });

    const causes = Object.keys(causeSummary);

    const labels = causes.map(cause =>
        cause === "Human" ? "Human-caused" : cause
    );

    const counts = causes.map(cause =>
        causeSummary[cause].count
    );

    const areas = causes.map(cause =>
        causeSummary[cause].area
    );

    const colors = causes.map(cause => {

        if (cause === "Human") return "#BF692F";
        if (cause === "Natural") return "#36745D";

        return "#9CA3AF";

    });

    function createCauseChart(canvasId, values, unit) {

        const ctx = document.getElementById(canvasId);

        if (!ctx) return;

        const total = values.reduce(
            (sum, value) => sum + value, 0
        );

        new Chart(ctx, {

            type: "bar",

            data: {
                labels: labels,

                datasets: [{
                    data: values,
                    backgroundColor: colors,
                    borderRadius: 4,
                    maxBarThickness: 100
                }]
            },

            options: {

                responsive: true,
                maintainAspectRatio: false,

                layout: {
                    padding: {
                        top: 35
                    }
                },

                plugins: {

                    legend: {
                        display: false
                    },

                    datalabels: {

                        labels: {

                            value: {

                                anchor: "end",
                                align: "end",
                                offset: 6,
                                color: "#173F35",

                                font: {
                                    weight: "bold",
                                    size: 12
                                },

                                formatter: value =>
                                    formatNumber(value) + " " + unit

                            },

                            percentage: {

                                anchor: "center",
                                align: "center",
                                color: "#FFFFFF",

                                font: {
                                    weight: "bold",
                                    size: 15
                                },

                                formatter: value =>
                                    total > 0
                                        ? (value / total * 100).toFixed(1) + "%"
                                        : "0.0%"

                            }

                        }

                    },

                    tooltip: {
                        callbacks: {
                            label: context =>
                                formatNumber(
                                    context.raw,
                                    unit === "ha" ? 2 : 0
                                ) + " " + unit
                        }
                    }
                },

                scales: {

                    y: {
                        beginAtZero: true,
                        grace: "15%",

                        title: {
                            display: true,
                            text: unit === "ha"
                                ? "Mapped wildfire area (ha)"
                                : "Number of wildfires"
                        },

                        ticks: {
                            precision: 0,
                            callback: value =>
                                formatNumber(value)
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

    createCauseChart(
        "wildfireCauseCountChart",
        counts,
        "fires"
    );

    createCauseChart(
        "wildfireCauseAreaChart",
        areas,
        "ha"
    );
    const totalFires = fires.length;

    const totalArea = areas.reduce(
        (sum, area) => sum + area,
        0
    );

    const human = causeSummary["Human"] || {
        count: 0,
        area: 0
    };

    const natural = causeSummary["Natural"] || {
        count: 0,
        area: 0
    };

    const humanCountPct =
        human.count / totalFires * 100;

    const naturalCountPct =
        natural.count / totalFires * 100;

    const humanAreaPct =
        human.area / totalArea * 100;

    const naturalAreaPct =
        natural.area / totalArea * 100;

    setText(
        "wildfire-cause-insight",

        `Naturally caused wildfires represented ` +
        `${naturalCountPct.toFixed(1)}% of recorded wildfire events ` +
        `but accounted for ${naturalAreaPct.toFixed(1)}% ` +
        `of the summed mapped wildfire area. In contrast, ` +
        `human-caused wildfires represented ` +
        `${humanCountPct.toFixed(1)}% of events and accounted for ` +
        `${humanAreaPct.toFixed(1)}% of the mapped feature area. ` +
        `This disparity was strongly influenced by Fire 273 ` +
        `and highlights the importance of considering both ` +
        `wildfire frequency and disturbance extent when ` +
        `evaluating landscape-level impacts.`
    );

}

/* -----------------------------------------
   Individual wildfire records table
   ----------------------------------------- */

function populateWildfireRecordsTable(fires) {

    const tbody = document.querySelector(
        "#wildfireRecordsTable tbody"
    );

    if (!tbody) return;

    tbody.replaceChildren();

    fires.forEach(fire => {

        const row = document.createElement("tr");

        const values = [

            fire.fire_id,

            fire.cause === "Human"
                ? "Human-caused"
                : fire.cause || "Unknown",

            formatWildfireDate(fire.start_date),

            formatWildfireDate(fire.end_date),

            formatNumber(
                fire.area_inside_tsa_ha, 2
            ),

            formatNumber(
                fire.fri_overlap_ha, 2
            )

        ];

        values.forEach(value => {

            const cell = document.createElement("td");

            cell.textContent = value;

            row.appendChild(cell);

        });

        tbody.appendChild(row);

    });

}

/* =========================================
   FOREST RESOURCE INVENTORY OVERLAP
   ========================================= */

function populateWildfireInventoryOverlap(summaryRows) {

    const summary = Object.fromEntries(
        summaryRows.map(row => [
            row.indicator,
            Number(row.value)
        ])
    );

    const friArea = summary.fri_coverage_ha;
    const burnedArea = summary.burned_area_ha;
    const overlapArea = summary.burned_fri_area_ha;

    const friBurnedPct =
        overlapArea / friArea * 100;

    const fireInventoryPct =
        overlapArea / burnedArea * 100;

    const outsideInventoryPct =
        100 - fireInventoryPct;


    /* Populate percentage indicators */

    setText(
        "fri-burned-percentage",
        friBurnedPct.toFixed(2) + "%"
    );

    setText(
        "fire-inventory-percentage",
        fireInventoryPct.toFixed(2) + "%"
    );


    /* Update proportion bars */

    const friBar = document.getElementById(
        "fri-burned-bar"
    );

    const inventoryBar = document.getElementById(
        "fire-inventory-bar"
    );

    if (friBar) {

        friBar.style.width =
            friBurnedPct + "%";

    }

    if (inventoryBar) {

        inventoryBar.style.width =
            fireInventoryPct + "%";

    }


    /* Populate area descriptions */

    setText(
        "fri-burned-description",

        `${formatNumber(overlapArea, 2)} ha of the ` +
        `${formatNumber(friArea, 2)} ha covered by ` +
        `the available forest inventory intersected ` +
        `mapped wildfire boundaries.`
    );

    setText(
        "fire-inventory-description",

        `${formatNumber(overlapArea, 2)} ha of the ` +
        `${formatNumber(burnedArea, 2)} ha within ` +
        `mapped wildfire boundaries intersected ` +
        `the available forest inventory.`
    );


    /* Analytical interpretation */

    setText(
        "wildfire-overlap-insight",

        `Although ${formatNumber(burnedArea, 2)} ha ` +
        `of the Timber Supply Area was within mapped ` +
        `wildfire boundaries, only ` +
        `${fireInventoryPct.toFixed(2)}% of this area ` +
        `intersected the available Forest Resource Inventory. ` +
        `The remaining ${outsideInventoryPct.toFixed(2)}% ` +
        `was outside the available inventory coverage. ` +
        `Consequently, inventory-based assessments of ` +
        `affected forest composition and stand characteristics ` +
        `represent a spatially limited subset of the ` +
        `overall wildfire-affected landscape.`
    );

}
/* ==========================================
   WILDFIRE-AFFECTED LAND COVER
   ========================================== */

function createWildfireLandCoverChart(rows) {

    const canvas = document.getElementById(
        "wildfireLandCoverChart"
    );

    const selector = document.getElementById(
        "wildfireLandCoverMetric"
    );

    if (!canvas || !selector) return;

    const metrics = {

        burned_overlap_ha: {
            label: "Affected area",
            unit: "ha"
        },

        pct_of_burned_inventory: {
            label: "Share of affected inventory",
            unit: "%"
        },

        pct_of_baseline_class_affected: {
            label: "Baseline class affected",
            unit: "%"
        }

    };

    let chart;

    function renderChart() {

        const metric = selector.value;
        const config = metrics[metric];

        const sorted = [...rows].sort(
            (a, b) => Number(b[metric]) - Number(a[metric])
        );

        if (chart) chart.destroy();

        chart = new Chart(canvas, {

            type: "bar",

            data: {

                labels: sorted.map(
                    row => row.land_class
                ),

                datasets: [{

                    label: config.label,

                    data: sorted.map(
                        row => Number(row[metric])
                    ),

                    backgroundColor: "#BF692F",

                    borderRadius: 4,

                    maxBarThickness: 28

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
                            config.unit === "ha"
                                ? formatNumber(value, 2) + " ha"
                                : formatNumber(value, 2) + "%"

                    },

                    tooltip: {

                        callbacks: {

                            label: context =>
                                config.label + ": " +
                                formatNumber(context.raw, 2) +
                                (config.unit === "ha"
                                    ? " ha"
                                    : "%")

                        }

                    }

                },

                scales: {

                    x: {

                        beginAtZero: true,

                        title: {
                            display: true,
                            text: `${config.label} (${config.unit})`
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

function populateWildfireLandCoverTable(rows) {

    const tbody = document.querySelector(
        "#wildfireLandCoverTable tbody"
    );

    if (!tbody) return;

    tbody.replaceChildren();

    const sorted = [...rows].sort(
        (a, b) =>
            Number(b.burned_overlap_ha) -
            Number(a.burned_overlap_ha)
    );

    sorted.forEach(record => {

        const row = document.createElement("tr");

        const values = [

            record.land_class,

            formatNumber(
                record.baseline_area_ha, 2
            ),

            formatNumber(
                record.burned_overlap_ha, 2
            ),

            formatNumber(
                record.pct_of_burned_inventory, 2
            ) + "%",

            formatNumber(
                record.pct_of_baseline_class_affected, 2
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

function populateWildfireLandCoverInsight(rows) {

    const forest = rows.find(
        row => row.land_class === "FOR"
    );

    const treedWetland = rows.find(
        row => row.land_class === "TWL"
    );

    if (!forest || !treedWetland) return;

    const combinedArea =
        Number(forest.burned_overlap_ha) +
        Number(treedWetland.burned_overlap_ha);

    const totalArea = rows.reduce(
        (sum, row) =>
            sum + Number(row.burned_overlap_ha),
        0
    );

    const combinedPct =
        combinedArea / totalArea * 100;

    const highestRelative = [...rows].sort(
        (a, b) =>
            Number(b.pct_of_baseline_class_affected) -
            Number(a.pct_of_baseline_class_affected)
    )[0];

    setText(
        "wildfire-land-cover-insight",

        `Forest and treed wetland classes collectively ` +
        `accounted for ${formatNumber(combinedArea, 2)} ha ` +
        `(${combinedPct.toFixed(2)}%) of the ` +
        `wildfire-affected inventory area. ` +
        `However, ${highestRelative.land_class} recorded ` +
        `the highest proportional overlap with wildfire ` +
        `boundaries relative to its baseline class area ` +
        `(${formatNumber(highestRelative.pct_of_baseline_class_affected, 2)}%). ` +
        `These results demonstrate the importance of ` +
        `considering both absolute disturbance extent ` +
        `and relative land cover exposure when ` +
        `prioritizing post-fire monitoring.`
    );

}

/* ==========================================
   WILDFIRE-AFFECTED FOREST COMPOSITION
   ========================================== */

const wildfireSpeciesNames = {

    H: "Hardwood",

    HS: "Hardwood-leading mixedwood",

    OP: "Open productive",

    S: "Softwood",

    SH: "Softwood-leading mixedwood"

};

function createWildfireSpeciesCharts(rows) {

    const sorted = [...rows].sort(
        (a, b) =>
            Number(b.baseline_area_ha) -
            Number(a.baseline_area_ha)
    );

    const totalBaseline = sorted.reduce(
        (sum, row) =>
            sum + Number(row.baseline_area_ha),
        0
    );

    const labels = sorted.map(row => row.CSG);

    const baselinePct = sorted.map(
        row =>
            Number(row.baseline_area_ha) /
            totalBaseline * 100
    );

    const affectedPct = sorted.map(
        row => Number(
            row.pct_of_burned_upland_forest
        )
    );

    const exposurePct = sorted.map(
        row => Number(
            row.pct_of_baseline_group_affected
        )
    );


    /* Baseline versus affected composition */

    new Chart(
        document.getElementById(
            "wildfireSpeciesCompositionChart"
        ),

        {

            type: "bar",

            data: {

                labels: labels,

                datasets: [

                    {
                        label: "Baseline composition",
                        data: baselinePct,
                        backgroundColor: "#36745D",
                        borderRadius: 4,
                        maxBarThickness: 35
                    },

                    {
                        label: "Affected composition",
                        data: affectedPct,
                        backgroundColor: "#BF692F",
                        borderRadius: 4,
                        maxBarThickness: 35
                    }

                ]

            },

            options: {

                responsive: true,

                maintainAspectRatio: false,

                layout: {
                    padding: {
                        top: 15
                    }
                },

                plugins: {

                    legend: {
                        position: "bottom"
                    },

                    datalabels: {

                        anchor: "end",
                        align: "end",
                        offset: 3,
                        color: "#173F35",

                        font: {
                            weight: "bold",
                            size: 10
                        },

                        formatter: value =>
                            value.toFixed(1) + "%"

                    },

                    tooltip: {

                        callbacks: {

                            title: items =>
                                wildfireSpeciesNames[
                                items[0].label
                                ] || items[0].label,

                            label: context =>
                                context.dataset.label +
                                ": " +
                                context.raw.toFixed(2) +
                                "%"

                        }

                    }

                },

                scales: {

                    y: {

                        beginAtZero: true,

                        grace: "15%",

                        title: {
                            display: true,
                            text: "Forest composition (%)"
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

        }

    );


    /* Relative wildfire exposure */

    new Chart(
        document.getElementById(
            "wildfireSpeciesExposureChart"
        ),

        {

            type: "bar",

            data: {

                labels: labels,

                datasets: [{

                    label: "Baseline group affected",

                    data: exposurePct,

                    backgroundColor: "#BF692F",

                    borderRadius: 4,

                    maxBarThickness: 55

                }]

            },

            options: {

                responsive: true,

                maintainAspectRatio: false,

                layout: {
                    padding: {
                        top: 15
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
                            size: 12
                        },

                        formatter: value =>
                            value.toFixed(2) + "%"

                    },

                    tooltip: {

                        callbacks: {

                            title: items =>
                                wildfireSpeciesNames[
                                items[0].label
                                ] || items[0].label,

                            label: context =>
                                "Baseline group affected: " +
                                context.raw.toFixed(2) +
                                "%"

                        }

                    }

                },

                scales: {

                    y: {

                        beginAtZero: true,

                        grace: "15%",

                        title: {
                            display: true,
                            text: "Baseline area affected (%)"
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

        }

    );

}

function populateWildfireSpeciesTable(rows) {

    const tbody = document.querySelector(
        "#wildfireSpeciesTable tbody"
    );

    if (!tbody) return;

    tbody.replaceChildren();

    const sorted = [...rows].sort(
        (a, b) =>
            Number(b.burned_overlap_ha) -
            Number(a.burned_overlap_ha)
    );

    sorted.forEach(record => {

        const row = document.createElement("tr");

        const values = [

            `${wildfireSpeciesNames[record.CSG] || record.CSG} (${record.CSG})`,

            formatNumber(
                record.baseline_area_ha, 2
            ),

            formatNumber(
                record.burned_overlap_ha, 2
            ),

            formatNumber(
                record.pct_of_burned_upland_forest, 2
            ) + "%",

            formatNumber(
                record.pct_of_baseline_group_affected, 2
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

function populateWildfireSpeciesInsight(rows) {

    const softwood = rows.find(
        row => row.CSG === "S"
    );

    if (!softwood) return;

    const totalBaseline = rows.reduce(
        (sum, row) =>
            sum + Number(row.baseline_area_ha),
        0
    );

    const totalAffected = rows.reduce(
        (sum, row) =>
            sum + Number(row.burned_overlap_ha),
        0
    );

    const baselineShare =
        Number(softwood.baseline_area_ha) /
        totalBaseline * 100;

    const affectedShare =
        Number(softwood.burned_overlap_ha) /
        totalAffected * 100;

    const representationRatio =
        affectedShare / baselineShare;

    setText(
        "wildfire-species-insight",

        `Softwood stands represented ` +
        `${baselineShare.toFixed(2)}% of the baseline ` +
        `upland forest composition but accounted for ` +
        `${affectedShare.toFixed(2)}% of the ` +
        `wildfire-affected upland forest area ` +
        `(${formatNumber(softwood.burned_overlap_ha, 2)} ha). ` +
        `Their proportional representation within the ` +
        `affected forest was approximately ` +
        `${representationRatio.toFixed(2)} times their ` +
        `baseline representation. Furthermore, ` +
        `${formatNumber(softwood.pct_of_baseline_group_affected, 2)}% ` +
        `of the baseline softwood area intersected ` +
        `mapped wildfire boundaries. These findings ` +
        `support prioritizing affected softwood stands ` +
        `for post-fire regeneration assessments and ` +
        `long-term forest recovery monitoring.`
    );

}

/* ==========================================
   INTERACTIVE WILDFIRE MAP
   ========================================== */

const wildfireSpatialPaths = {

    tsa: "data/spatial/tsa.geojson",

    wildfires: "data/spatial/wildfires_2025.geojson",

    fri: "data/spatial/fri_coverage.geojson"

};


async function loadWildfireGeoJSON(path) {

    const response = await fetch(path);

    if (!response.ok) {
        throw new Error(`Failed to load: ${path}`);
    }

    return response.json();

}

async function initializeWildfireMap(fires) {

    const container = document.getElementById(
        "wildfireMap"
    );

    if (!container) return;

    const map = L.map(container, {

        zoomSnap: 0.25,

        zoomDelta: 0.5,

        preferCanvas: true

    }).setView([54.0, -106.0], 7);


    /* Base maps */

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


    /* Load spatial datasets */

    const [tsaData, wildfireData, friData] =
        await Promise.all([

            loadWildfireGeoJSON(
                wildfireSpatialPaths.tsa
            ),

            loadWildfireGeoJSON(
                wildfireSpatialPaths.wildfires
            ),

            loadWildfireGeoJSON(
                wildfireSpatialPaths.fri
            )

        ]);


    /* Timber Supply Area boundary */

    const tsaLayer = L.geoJSON(tsaData, {

        style: {

            color: "#173F35",

            weight: 2.5,

            fillOpacity: 0,

            dashArray: "6 4"

        },

        interactive: false

    }).addTo(map);


    /* Forest Resource Inventory coverage */

    const friLayer = L.geoJSON(friData, {

        style: {

            color: "#527FA6",

            weight: 1,

            fillColor: "#739BC3",

            fillOpacity: 0.25

        },

        interactive: false

    });


    /* Join aggregated CSV records by wildfire ID */

    const fireLookup = new Map(

        fires.map(fire => [
            String(fire.fire_id).trim(),
            fire
        ])

    );


    /* Wildfire boundaries */

    const wildfireLayer = L.geoJSON(wildfireData, {

        style: feature => {

            const cause = feature.properties.cause;

            const color =
                cause === "Human"
                    ? "#BF692F"
                    : cause === "Natural"
                        ? "#36745D"
                        : "#9CA3AF";

            return {

                color: color,

                weight: 1.2,

                fillColor: color,

                fillOpacity: 0.65

            };

        },

        onEachFeature: (feature, layer) => {

            const properties = feature.properties;

            const fireId = String(
                properties.fire_id
            ).trim();

            const record = fireLookup.get(fireId);

            const cause =
                properties.cause === "Human"
                    ? "Human-caused"
                    : properties.cause || "Unknown";

            let popup = `

                <strong>Fire ${fireId}</strong>

                <hr>

                <strong>Year:</strong>
                ${properties.year}<br>

                <strong>Reported cause:</strong>
                ${cause}<br>

            `;

            if (record) {

                popup += `

                    <strong>Start date:</strong>
                    ${formatWildfireDate(record.start_date)}<br>

                    <strong>End date:</strong>
                    ${formatWildfireDate(record.end_date)}<br>

                    <strong>Area within TSA:</strong>
                    ${formatNumber(record.area_inside_tsa_ha, 2)} ha<br>

                    <strong>FRI overlap:</strong>
                    ${formatNumber(record.fri_overlap_ha, 2)} ha<br>

                `;

            }

            layer.bindPopup(popup);

        }

    }).addTo(map);


    /* Layer controls */

    const mobileScreen = window.matchMedia("(max-width: 768px)");

    const layerControl = L.control.layers(

        {
            "Light basemap": light,
            "OpenStreetMap": osm
        },

        {
            "Timber Supply Area": tsaLayer,
            "2025 wildfires": wildfireLayer,
            "Forest inventory coverage": friLayer
        },

        {
            collapsed: mobileScreen.matches
        }

    ).addTo(map);


    /* Map scale */

    L.control.scale({

        imperial: false,

        metric: true

    }).addTo(map);

/* ==========================================
   WILDFIRE MAP INTERACTION
   ========================================== */

const selector = document.getElementById(
    "wildfireMapSelector"
);

/* Populate dropdown */

selector.replaceChildren(
    new Option("All wildfires", "all")
);

fires.forEach(fire => {

    const option = document.createElement("option");

    option.value = fire.fire_id;

    option.textContent =
        `Fire ${fire.fire_id} — ` +
        `${formatNumber(fire.area_inside_tsa_ha)} ha`;

    selector.appendChild(option);

});


/* Select and highlight wildfire */

function focusWildfire(fireId) {

    wildfireLayer.resetStyle();

    map.closePopup();

    if (!map.hasLayer(wildfireLayer)) {
        wildfireLayer.addTo(map);
    }

    if (fireId === "all") {

        map.fitBounds(tsaLayer.getBounds(), {
            padding: [20, 20]
        });

        return;

    }

    const selectedBounds = L.latLngBounds([]);

    let selectedLayer = null;

    wildfireLayer.eachLayer(layer => {

        const layerFireId = String(
            layer.feature.properties.fire_id
        ).trim();

        if (layerFireId === String(fireId)) {

            layer.setStyle({
                color: "#172B23",
                weight: 3,
                fillOpacity: 0.85
            });

            selectedBounds.extend(layer.getBounds());

            layer.bringToFront();

            if (!selectedLayer) {
                selectedLayer = layer;
            }

        } else {

            layer.setStyle({
                weight: 0.8,
                fillOpacity: 0.15
            });

        }

    });

    if (selectedBounds.isValid()) {

        map.fitBounds(selectedBounds, {
            padding: [40, 40],
            maxZoom: 13
        });

        if (selectedLayer) {
            selectedLayer.openPopup();
        }

    }

}


/* Dropdown event */

selector.addEventListener("change", () => {

    focusWildfire(selector.value);

});


/* Reset button */

document.getElementById(
    "resetWildfireMap"
).addEventListener("click", () => {

    selector.value = "all";

    focusWildfire("all");

});


/* Map legend */

const legend = L.control({
    position: "bottomright"
});

legend.onAdd = function () {

    const div = L.DomUtil.create(
        "div",
        "wildfire-map-legend"
    );

    const items = L.DomUtil.create("div", "wildfire-legend-items");
    items.id = "wildfire-legend-items";
    items.innerHTML = `


        <i style="background:#BF692F"></i>
        Human-caused wildfire<br>

        <i style="background:#36745D"></i>
        Natural wildfire<br>

        <i style="background:#9CA3AF"></i>
        Unknown cause<br>

        <i style="background:#739BC3"></i>
        Forest inventory coverage<br>

        <i style="border:2px dashed #173F35;
                  box-sizing:border-box"></i>
        Timber Supply Area

    `;

    const title = L.DomUtil.create("strong", "", div);
    title.textContent = "Map Legend";

    const toggle = L.DomUtil.create("button", "mobile-legend-toggle", div);
    toggle.type = "button";
    toggle.setAttribute("aria-controls", items.id);
    div.appendChild(items);

    let collapsed = mobileScreen.matches;

    function renderLegend() {
        const hidden = mobileScreen.matches && collapsed;
        items.hidden = hidden;
        toggle.textContent = hidden ? "Show legend +" : "Hide legend −";
        toggle.setAttribute("aria-expanded", String(!hidden));
    }

    toggle.addEventListener("click", () => {
        collapsed = !collapsed;
        renderLegend();
    });

    mobileScreen.addEventListener("change", event => {
        collapsed = event.matches;
        renderLegend();
        layerControl.options.collapsed = event.matches;
        if (event.matches) layerControl.collapse();
        else layerControl.expand();
        map.invalidateSize();
    });

    renderLegend();
    L.DomEvent.disableClickPropagation(div);
    L.DomEvent.disableScrollPropagation(div);

    return div;

};

legend.addTo(map);
setText(
    "wildfire-spatial-insight",

    "Mapped wildfire disturbance in 2025 was " +
    "spatially concentrated across the northern, " +
    "central and eastern portions of the Timber " +
    "Supply Area. Human-caused wildfires accounted " +
    "for extensive mapped areas, particularly " +
    "within the eastern portion of the study area. " +
    "The spatial relationship between wildfire " +
    "boundaries and available forest inventory " +
    "coverage highlights opportunities for targeted " +
    "post-fire assessments, regeneration monitoring " +
    "and supplementary inventory acquisition."
);
/* Connect ranking chart to spatial map */

document.addEventListener(
    "wildfireSelected",
    event => {

        const fireId = String(event.detail);

        selector.value = fireId;

        document.getElementById(
            "spatial-patterns"
        ).scrollIntoView({
            behavior: "smooth",
            block: "start"
        });

        focusWildfire(fireId);

    }
);

    /* Initial map extent */

    map.fitBounds(tsaLayer.getBounds(), {

        padding: [20, 20]

    });

    console.log(
        "2025 wildfire spatial layers loaded successfully."
    );

}

/* =========================================
   PAGE INITIALIZATION
   ========================================= */

async function initializeWildfires() {

    try {

        const [summary, features, landCover, speciesGroups] =
            await Promise.all([

                loadCSV(wildfirePaths.summary),

                loadCSV(wildfirePaths.features),

                loadCSV(wildfirePaths.landCover),

                loadCSV(wildfirePaths.speciesGroups)

            ]);


        /* Populate key indicators */

        populateWildfireKPIs(summary, features);


        /* Create wildfire extent chart */

        createWildfireExtentChart(summary);


        /* Aggregate individual wildfire records */

        const individualFires =
            aggregateWildfireRecords(features);


        /* Display five largest wildfires */

        createWildfireRankingChart(
            individualFires.slice(0, 5)
        );

        populateWildfireRankingInsight(individualFires);
        createWildfireCauseCharts(individualFires);
        populateWildfireRecordsTable(individualFires);
        populateWildfireInventoryOverlap(summary);
        createWildfireLandCoverChart(landCover);
        populateWildfireLandCoverTable(landCover);
        populateWildfireLandCoverInsight(landCover);
        createWildfireSpeciesCharts(speciesGroups);
        populateWildfireSpeciesTable(speciesGroups);
        populateWildfireSpeciesInsight(speciesGroups);
        await initializeWildfireMap(individualFires);


        /* Data quality and area reconciliation */

        console.log(
            "Original mapped features:",
            features.length
        );

        console.log(
            "Unique wildfire records:",
            individualFires.length
        );

        console.table(individualFires);

        const totalFeatureArea = individualFires.reduce(
            (total, fire) =>
                total + fire.area_inside_tsa_ha,
            0
        );

        const reportedBurnedArea = Number(
            summary.find(row =>
                row.indicator === "burned_area_ha"
            )?.value
        );

        console.log(
            "Aggregated wildfire area:",
            totalFeatureArea.toFixed(2)
        );

        console.log(
            "Reported burned area:",
            reportedBurnedArea.toFixed(2)
        );

        console.log(
            "Area difference (ha):",
            (totalFeatureArea - reportedBurnedArea).toFixed(2)
        );


        console.log(
            "2025 wildfire results loaded successfully."
        );

    } catch (error) {

        console.error(
            "Wildfire analysis loading failed:",
            error
        );

    }

}


document.addEventListener(
    "DOMContentLoaded",
    initializeWildfires
);
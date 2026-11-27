
const API_URL = "http://127.0.0.1:5000";

let inventoryChart = null;
let expiryChart = null;
let donationChart = null;

const $ = (id) => document.getElementById(id);

function getValue(obj, keys, fallback = "-") {
    for (const key of keys) {
        if (obj && obj[key] !== undefined && obj[key] !== null) {
            return obj[key];
        }
    }
    return fallback;
}

function getRows(response) {
    if (Array.isArray(response)) return response;
    if (Array.isArray(response?.data)) return response.data;
    if (Array.isArray(response?.result)) return response.result;
    if (Array.isArray(response?.results)) return response.results;
    return [];
}

function escapeHTML(value) {
    return String(value ?? "-").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

async function fetchAPI(endpoint) {
    try {
        const response = await fetch(`${API_URL}${endpoint}`);

        if (!response.ok) {
            throw new Error(`Request failed: ${endpoint} (${response.status})`);
        }

        return await response.json();
    } catch (error) {
        console.error(error);
        return [];
    }
}

function showMessage(tableId, columns, message) {
    $(tableId).innerHTML =
        `<tr><td colspan="${columns}">${escapeHTML(message)}</td></tr>`;
}

function statusBadge(status) {
    const value = String(status).toLowerCase();

    let className = "neutral";

    if (value.includes("complete") || value.includes("resolved") ||
        value.includes("sent") || value.includes("available")) {
        className = "";
    } else if (value.includes("pending") || value.includes("soon")) {
        className = "warning";
    } else if (value.includes("expired") || value.includes("cancel") ||
        value.includes("overdue")) {
        className = "danger";
    }

    return `<span class="status ${className}">${escapeHTML(status)}</span>`;
}

/* FOOD ITEMS */

function renderFoodItems(items) {
    $("totalItems").textContent = items.length;

    if (!items.length) {
        showMessage("foodTable", 4, "No food items found.");
        return;
    }

    $("foodTable").innerHTML = items.map(item => `
        <tr>
            <td>${escapeHTML(getValue(item, ["item_id", "id"]))}</td>
            <td><strong>${escapeHTML(getValue(item, ["item_name", "food_name", "name"]))}</strong></td>
            <td>${escapeHTML(getValue(item, ["category_name", "category"]))}</td>
            <td>${escapeHTML(getValue(item, ["unit"]))}</td>
        </tr>
    `).join("");
}

/* INVENTORY */

function renderInventory(items) {
    $("totalBatches").textContent = items.length;

    if (!items.length) {
        showMessage("inventoryTable", 5, "No inventory records found.");
        return;
    }

    $("inventoryTable").innerHTML = items.map(item => {
        const expiry = getValue(item, ["expiry_date"], "");
        const remaining = Number(getValue(
            item, ["quantity_remaining", "remaining_quantity"], 0
        ));

        let status = "Available";

        if (expiry) {
            const days = Math.ceil(
                (new Date(expiry) - new Date()) / (1000 * 60 * 60 * 24)
            );

            if (days < 0) status = "Expired";
            else if (days <= 7) status = "Expiring Soon";
        }

        if (remaining <= 0) status = "Out of Stock";

        return `
            <tr>
                <td>${escapeHTML(getValue(item, ["item_name", "food_name"]))}</td>
                <td>${escapeHTML(getValue(item, ["batch_number"]))}</td>
                <td>${escapeHTML(remaining)}</td>
                <td>${escapeHTML(expiry || "-")}</td>
                <td>${statusBadge(status)}</td>
            </tr>
        `;
    }).join("");
}

/* EXPIRY ALERTS */

function renderAlerts(alerts) {
    $("totalAlerts").textContent = alerts.length;

    if (!alerts.length) {
        showMessage("expiryTable", 4, "No expiry alerts found.");
        return;
    }

    $("expiryTable").innerHTML = alerts.map(alert => `
        <tr>
            <td>${escapeHTML(getValue(alert, ["alert_id", "id"]))}</td>
            <td>${escapeHTML(getValue(alert, ["batch_number", "batch_id"]))}</td>
            <td>${escapeHTML(getValue(alert, ["alert_message", "message"]))}</td>
            <td>${statusBadge(getValue(alert, ["alert_status", "status"]))}</td>
        </tr>
    `).join("");
}

/* DONATIONS */

function renderDonations(donations) {
    $("totalDonations").textContent = donations.length;

    if (!donations.length) {
        showMessage("donationTable", 3, "No donation records found.");
        return;
    }

    $("donationTable").innerHTML = donations.map(donation => `
        <tr>
            <td>${escapeHTML(getValue(donation, ["donation_id", "id"]))}</td>
            <td>${escapeHTML(getValue(donation, ["ngo_name", "name", "ngo_id"]))}</td>
            <td>${statusBadge(getValue(donation, ["donation_status", "status"]))}</td>
        </tr>
    `).join("");
}

/* WASTAGE */

function renderWastage(records) {
    if (!records.length) {
        showMessage("wastageTable", 4, "No wastage records found.");
        return;
    }

    $("wastageTable").innerHTML = records.map(record => `
        <tr>
            <td>${escapeHTML(getValue(record, ["wastage_id", "record_id", "id"]))}</td>
            <td>${escapeHTML(getValue(record, ["batch_id"]))}</td>
            <td>${escapeHTML(getValue(record, ["quantity_wasted"]))}</td>
            <td>${escapeHTML(getValue(record, ["reason"]))}</td>
        </tr>
    `).join("");
}

/* CHARTS */

function createInventoryChart(items) {
    const totals = {};

    items.forEach(item => {
        const name = getValue(item, ["item_name", "food_name"], "Unknown");
        const quantity = Number(getValue(
            item, ["quantity_remaining", "remaining_quantity"], 0
        ));

        totals[name] = (totals[name] || 0) + quantity;
    });

    if (inventoryChart) inventoryChart.destroy();

    inventoryChart = new Chart($("inventoryChart"), {
        type: "bar",
        data: {
            labels: Object.keys(totals),
            datasets: [{
                label: "Remaining Quantity",
                data: Object.values(totals),
                backgroundColor: [
                    "#16834b", "#55ae78", "#8ac99f",
                    "#b1dfbd", "#d1edda"
                ],
                borderRadius: 7,
                borderSkipped: false
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    grid: { color: "#edf2ee" }
                },
                x: {
                    grid: { display: false }
                }
            }
        }
    });
}

function createExpiryChart(alerts) {
    const counts = {
        Pending: 0,
        Sent: 0,
        Resolved: 0
    };

    alerts.forEach(alert => {
        const status = String(getValue(
            alert, ["alert_status", "status"], "Pending"
        )).toLowerCase();

        if (status === "sent") counts.Sent++;
        else if (status === "resolved") counts.Resolved++;
        else counts.Pending++;
    });

    if (expiryChart) expiryChart.destroy();

    expiryChart = new Chart($("expiryChart"), {
        type: "doughnut",
        data: {
            labels: Object.keys(counts),
            datasets: [{
                data: Object.values(counts),
                backgroundColor: ["#e8a23b", "#3989d6", "#25a568"],
                borderWidth: 3,
                borderColor: "#ffffff",
                hoverOffset: 8
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: "68%",
            plugins: {
                legend: {
                    position: "bottom",
                    labels: {
                        usePointStyle: true,
                        padding: 18
                    }
                }
            }
        }
    });
}

function createDonationChart(donations) {
    const counts = {};

    donations.forEach(donation => {
        const name = getValue(
            donation, ["ngo_name", "name"], "NGO"
        );
        counts[name] = (counts[name] || 0) + 1;
    });

    if (donationChart) donationChart.destroy();

    donationChart = new Chart($("donationChart"), {
        type: "bar",
        data: {
            labels: Object.keys(counts),
            datasets: [{
                label: "Number of Donations",
                data: Object.values(counts),
                backgroundColor: "#45a875",
                borderRadius: 8,
                barThickness: 45
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: { precision: 0 },
                    grid: { color: "#edf2ee" }
                },
                x: {
                    grid: { display: false }
                }
            }
        }
    });
}

/* LOAD DASHBOARD */

async function loadDashboard() {
    const [foodData, inventoryData, alertData, donationData, wastageData] =
        await Promise.all([
            fetchAPI("/api/food-items"),
            fetchAPI("/api/inventory"),
            fetchAPI("/api/expiry-alerts"),
            fetchAPI("/api/donations"),
            fetchAPI("/api/wastage")
        ]);

    const foods = getRows(foodData);
    const inventory = getRows(inventoryData);
    const alerts = getRows(alertData);
    const donations = getRows(donationData);
    const wastage = getRows(wastageData);

    renderFoodItems(foods);
    renderInventory(inventory);
    renderAlerts(alerts);
    renderDonations(donations);
    renderWastage(wastage);

    createInventoryChart(inventory);
    createExpiryChart(alerts);
    createDonationChart(donations);
}

/* SIDEBAR ACTIVE LINK */

document.querySelectorAll(".nav-link").forEach(link => {
    link.addEventListener("click", () => {
        document.querySelectorAll(".nav-link").forEach(item => {
            item.classList.remove("active");
        });

        link.classList.add("active");
    });
});

/* START */

document.addEventListener("DOMContentLoaded", loadDashboard);

let leaveData = [];
let currentFilter = "ALL";
let searchQuery = "";
let currentPage = 1;
let rowsPerPage = 10;

$(document).ready(function () {

    let saved = localStorage.getItem("leaveData");
    if (saved) {
        leaveData = JSON.parse(saved);
        refreshUI();
    } else {
       
        $.getJSON("data.json")
            .done(function (data) {
                leaveData = data || [];
                saveData();
                refreshUI();
            })
            .fail(function () {
                leaveData = [];
                saveData();
                refreshUI();
            });
    }

    
    initDatepickers();
    initFormValidationBindings();
    initSearchBinding();
    initFilterButtons(); 
});



function saveData() {
    localStorage.setItem("leaveData", JSON.stringify(leaveData));
}


function initDatepickers() {
    
    $("#fromDate").datepicker({
        dateFormat: "yy-mm-dd",
        // minDate: 0,
        onSelect: function (selectedDate) {
            const fromDate = $(this).datepicker("getDate");
            
            $("#toDate").datepicker("option", "minDate", fromDate);
        }
    });

    $("#toDate").datepicker({
        dateFormat: "yy-mm-dd",
        // minDate: 0
    });
}


function initFormValidationBindings() {
    
    $("#empName").off("keydown.nameFilter").on("keydown.nameFilter", function (e) {
        const key = e.key;
        const regex = /^[a-zA-Z ]$/;

        // allow navigation keys, control combos etc.
        if (e.key.length > 1 || e.ctrlKey || e.metaKey || e.altKey) {
            return;
        }

        if (!regex.test(key)) {
            $.toast({
                text: "Please enter letters A-Z only",
                heading: 'Note',
                icon: 'error',
                showHideTransition: 'fade',
                allowToastClose: true,
                hideAfter: 3000,
                stack: 5,
                position: 'top-right',
                textAlign: 'left',
                loader: true,
                loaderBg: '#9EC600',
            });
            e.preventDefault();
        }
    });

    
    $("#empName").off("change.nameLen").on("change.nameLen", function (e) {
        let name = $(this).val().trim();
        if (name && name.length < 3) {
            $.toast({
                text: "Please enter a valid Employee Name (min 3 characters)",
                heading: 'Warning',
                icon: 'warning',
                showHideTransition: 'fade',
                allowToastClose: true,
                hideAfter: 3000,
                stack: 5,
                position: 'top-right',
                textAlign: 'left'
            });
        }
    });
}


function loadDashboard() {
    $("#totalRequests").text(leaveData.length);
    $("#approvedCount").text(leaveData.filter(l => l.status === "Approved").length);
    $("#pendingCount").text(leaveData.filter(l => l.status === "Pending").length);
    $("#rejectedCount").text(leaveData.filter(l => l.status === "Rejected").length);
}



function loadTable() {
    let tbody = $("#leaveTable tbody");
    tbody.empty();

    
    let filteredData = currentFilter === "ALL"
        ? leaveData.slice() // clone
        : leaveData.filter(l => l.status === currentFilter);

    
    if (searchQuery && searchQuery.trim() !== "") {
        const q = searchQuery.trim().toLowerCase();
        filteredData = filteredData.filter(item =>
            (item.employee || "").toLowerCase().includes(q) ||
            (item.reason || "").toLowerCase().includes(q) ||
            (item.type || "").toLowerCase().includes(q)  ||
            (item.from || "").toLowerCase().includes(q) ||
            (item.to || "").toLowerCase().includes(q) ||
            (item.status || "").toLowerCase().includes(q)
        );
    }

    
    const totalRows = filteredData.length;
    const totalPages = Math.ceil(totalRows / rowsPerPage);

    
    if (totalPages === 0) {
        currentPage = 1;
    } else {
        if (currentPage > totalPages) currentPage = totalPages;
        if (currentPage < 1) currentPage = 1;
    }

    const start = (currentPage - 1) * rowsPerPage;
    const end = start + rowsPerPage;
    const paginatedData = filteredData.slice(start, end);

    
    if (paginatedData.length === 0) {
        tbody.append(`<tr><td colspan="6" style="text-align:center;color:#666">No records found</td></tr>`);
    } else {
        $.each(paginatedData, function (index, item) {
           
            const realIndex = leaveData.indexOf(item);
            const row = `
                <tr>
                    <td>${htmlEscape(item.employee || "")}</td>
                    <td>${htmlEscape(item.reason || "")}</td>
                    <td>${htmlEscape(item.type || "")}</td>
                    <td>${htmlEscape(item.from || "")}</td>
                    <td>${htmlEscape(item.to || "")}</td>
                    <td style="background-color: ${
                    item.status === "Approved"
                     ? "green"
                    : item.status === "Rejected"
                    ? "red"
                    
                    : item.status === "Pending"
                    ? "blue"
                    : "transparent"
                    
                }; color:white !important;">
                 ${htmlEscape(item.status || "")}
                </td>


                </tr>`;
            tbody.append(row);
        });
    }

    
    loadPagination(totalPages);
}


function htmlEscape(str) {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}


function initSearchBinding() {
    $("#searchInput").off("keyup.search").on("keyup.search", function () {
        searchQuery = $(this).val();
        currentPage = 1;  // reset to first page when searching
        loadTable();
    });
}


function loadPagination(totalPages) {
    const pagination = $("#pagination");
    pagination.empty();

    if (!totalPages || totalPages <= 1) {
        // hide or show a single page indicator if you want
        return;
    }

    
    const prevDisabled = (currentPage <= 1) ? 'disabled' : '';
    pagination.append(`<button class="page-btn prev-btn" ${prevDisabled} onclick="gotoPage(${currentPage - 1})">Prev</button>`);

    
    for (let i = 1; i <= totalPages; i++) {
        const active = (i === currentPage) ? 'active' : '';
        pagination.append(`<button class="page-btn ${active}" onclick="gotoPage(${i})">${i}</button>`);
    }

    
    const nextDisabled = (currentPage >= totalPages) ? 'disabled' : '';
    pagination.append(`<button class="page-btn next-btn" ${nextDisabled} onclick="gotoPage(${currentPage + 1})">Next</button>`);
}

function gotoPage(page) {
    if (page < 1) return;
    currentPage = page;
    loadTable();
}
function updateHeading(status) {
    let text = "";
    console.log(status)

    if (status === "ALL") text = "Total Requests";
    else if (status === "Approved") text = "Approved Requests";
    else if (status === "Pending") text = "Pending Requests";
    else if (status === "Rejected") text = "Rejected Requests";
    else text = "Leave Requests";

    $("#pageHeading").text(text);
}


function openApplyForm() {
    $("#applyForm").show();
}

function closeApplyForm() {
    $("#applyForm").hide();
    // optional: clear form fields if desired
     $("#empName, #leaveType, #fromDate, #toDate, #comments").val("");
}

function submitLeave() {
    const employee = $("#empName").val().trim();
    const type = $("#leaveType").val();
    const from = $("#fromDate").val();
    const to = $("#toDate").val();
    const comments = $("#comments").val().trim();

    let toastArr = [];

    if (!employee) toastArr.push("Employee Name");
    if (!comments) toastArr.push("Reason");
    if (!from) toastArr.push("From Date");
    if (!to) toastArr.push("To Date");

    if (toastArr.length > 0) {
        $.toast({
            text: `<div style="font-size: 16px;">Please enter: <br>${toastArr.join("<br>")}</div>`,
            heading: 'Please Enter Required Fields',
            icon: 'error',
            showHideTransition: 'fade',
            allowToastClose: true,
            hideAfter: 5000,
            stack: 5,
            position: 'top-right',
            textAlign: 'left',
            loader: true,
            loaderBg: '#9EC600',
        });
        return;
    }

    
    const fromDateObj = new Date(from);
    const toDateObj = new Date(to);
    if (toDateObj < fromDateObj) {
        $.toast({
            text: "To Date cannot be earlier than From Date. Please select a valid date range.",
            heading: 'Warning',
            icon: 'warning',
            showHideTransition: 'fade',
            allowToastClose: true,
            hideAfter: 3000,
            stack: 5,
            position: 'top-right',
            textAlign: 'left'
        });
        return;
    }

    
    const overlap = leaveData.find(l =>
        l.employee.toLowerCase() === employee.toLowerCase() &&
        (
            (new Date(l.from) <= toDateObj) &&
            (new Date(l.to) >= fromDateObj)
        )
    );

    if (overlap) {
        $.toast({
            text: `Leave overlaps with existing leave (status: ${overlap.status}).`,
            heading: 'Warning',
            icon: 'warning',
            showHideTransition: 'fade',
            allowToastClose: true,
            hideAfter: 3000,
            stack: 5,
            position: 'top-right',
            textAlign: 'left'
        });
        return;
    }

    
    Swal.fire({
        title: "Do you want to apply for the leave?",
        showDenyButton: true,
        showCancelButton: true,
        confirmButtonText: "Save",
        denyButtonText: `Don't save`
    }).then((result) => {
        if (result.isConfirmed) {
            leaveData.push({
                employee: employee,
                reason: comments,
                type: type,
                from: from,
                to: to,
                status: "Pending"
            });
            saveData();
            refreshUI();
            closeApplyForm();
            Swal.fire("Saved!", "", "success");
        } else if (result.isDenied) {
            closeApplyForm();
            Swal.fire("Changes are not saved", "", "info");
        }
    });
}

function toggleSelectAll() {
    const isChecked = $("#selectAll").prop("checked");
    $(".selectRow").prop("checked", isChecked);
}
function openApprovalSection() {
    $("#approvalSection").show();
    loadPendingApprovals();
}

function closeApprovalSection() {
    $("#approvalSection").hide();
}

function loadPendingApprovals() {
    const tbody = $("#approvalTable");
    tbody.empty();

    leaveData.forEach((item, index) => {
        if (item.status === "Pending") {
            const row = `
                <tr>
                    <td><input type="checkbox" class="selectRow" data-index="${index}"></td>
                    <td>${htmlEscape(item.employee || "")}</td>
                    <td>${htmlEscape(item.type || "")}</td>
                    <td>${htmlEscape(item.reason || "")}</td>
                    <td>${htmlEscape(item.from || "")}</td>
                    <td>${htmlEscape(item.to || "")}</td>
                    <td>
                        <button class="btn btn-sm btn-success" onclick="approveLeave(${index})">Approve</button>
                        <button class="btn btn-sm btn-danger" onclick="rejectLeave(${index})">Reject</button>
                    </td>
                </tr>`;
            tbody.append(row);
        }
    });

    if ($("#approvalTable tr").length === 0) {
        tbody.append(`<tr><td colspan="7" style="text-align:center;color:#666">No pending approvals</td></tr>`);
    }
}
function bulkApprove() {
    const selected = $(".selectRow:checked");

    if (selected.length === 0) {
        Swal.fire("Please select at least one leave", "", "warning");
        return;
    }

    selected.each(function () {
        let index = $(this).data("index");
        leaveData[index].status = "Approved";
    });

    saveData();
    refreshUI();
    loadPendingApprovals();
    Swal.fire("Selected leaves approved!", "", "success");
}
function bulkReject() {
    const selected = $(".selectRow:checked");

    if (selected.length === 0) {
        Swal.fire("Please select at least one leave", "", "warning");
        return;
    }

    selected.each(function () {
        let index = $(this).data("index");
        leaveData[index].status = "Rejected";
    });

    saveData();
    refreshUI();
    loadPendingApprovals();
    Swal.fire("Selected leaves rejected!", "", "success");
}


function approveLeave(index) {
    if (typeof leaveData[index] === 'undefined') return;
    leaveData[index].status = "Approved";
    saveData();
    refreshUI();
    loadPendingApprovals();
}

function rejectLeave(index) {
    if (typeof leaveData[index] === 'undefined') return;
    leaveData[index].status = "Rejected";
    saveData();
    refreshUI();
    loadPendingApprovals();
}



function filterRequests(status) {
    currentFilter = status;
    updateHeading(status);
    currentPage = 1;
    loadTable();
}


function initFilterButtons() {
   
    $(".filter-btn").off("click.filter").on("click.filter", function () {
        const status = $(this).data("status") || "ALL";
        filterRequests(status);
    });
}


function refreshUI() {
    loadDashboard();
    loadTable();
}


function clearAllData() {
    if (!confirm("Clear all saved leave data?")) return;
    localStorage.removeItem("leaveData");
    leaveData = [];
    refreshUI();
}

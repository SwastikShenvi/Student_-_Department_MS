/*
 * 
 * Loads live KPI numbers and the department breakdown from
 * /api/dashboard/summary/ — nothing here is hardcoded.
 */
document.addEventListener("DOMContentLoaded", loadDashboard);

async function loadDashboard() {
  setLoading("dashboard-state", "Loading dashboard...");
  try {
    const summary = await apiGet("/dashboard/summary/");
    document.getElementById("kpi-departments").textContent = summary.total_departments;
    document.getElementById("kpi-students").textContent = summary.total_students;
    document.getElementById("kpi-active").textContent = summary.active_students;
    document.getElementById("kpi-inactive").textContent = summary.inactive_students;

    const tbody = document.getElementById("dept-breakdown-body");
    tbody.innerHTML = "";
    const rows = summary.department_wise_student_counts || [];
    setState("dashboard-state", rows.length === 0 ? "No departments found yet." : "", rows.length === 0 ? "empty" : "info");

    rows.forEach((dept, index) => {
      const tr = document.createElement("tr");
      tr.className = "row-enter";
      tr.style.animationDelay = `${index * 25}ms`;
      tr.innerHTML = `
        <td>${escapeHtml(dept.department_name)}</td>
        <td>${escapeHtml(dept.department_code)}</td>
        <td>${dept.is_active ? '<span class="badge badge-active">Active</span>' : '<span class="badge badge-inactive">Inactive</span>'}</td>
        <td>${dept.student_count}</td>
      `;
      tbody.appendChild(tr);
    });
  } catch (err) {
    setState("dashboard-state", err.data?.detail || "Could not load dashboard data.", "error");
  }
}
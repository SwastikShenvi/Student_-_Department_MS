/*
 *
 * Student list: search + department/status filters, all combinable,
 * matching the backend's ?search=&department=&status= params. The
 * department filter is populated from the API, never hardcoded.
 */
document.addEventListener("DOMContentLoaded", async () => {
  await populateDepartmentFilter();
  loadStudents();
  document.getElementById("student-search").addEventListener("input", debounce(loadStudents, 300));
  document.getElementById("student-department-filter").addEventListener("change", loadStudents);
  document.getElementById("student-status-filter").addEventListener("change", loadStudents);
});

async function populateDepartmentFilter() {
  const select = document.getElementById("student-department-filter");
  try {
    const data = await apiGet("/departments/");
    const list = Array.isArray(data) ? data : data.results || [];
    list.forEach((dept) => {
      const option = document.createElement("option");
      option.value = dept.id;
      option.textContent = dept.department_name;
      select.appendChild(option);
    });
  } catch (err) {
    /* filter dropdown staying empty isn't fatal — the table still loads */
  }
}

async function loadStudents() {
  setLoading("student-state", "Loading students...");
  const search = document.getElementById("student-search").value.trim();
  const department = document.getElementById("student-department-filter").value;
  const status = document.getElementById("student-status-filter").value;

  const params = new URLSearchParams();
  if (search) params.set("search", search);
  if (department) params.set("department", department);
  if (status) params.set("status", status);

  try {
    const data = await apiGet(`/students/?${params.toString()}`);
    renderStudents(Array.isArray(data) ? data : data.results || []);
  } catch (err) {
    setState("student-state", err.data?.detail || "Could not load students.", "error");
  }
}

function renderStudents(students) {
  const tbody = document.getElementById("student-table-body");
  tbody.innerHTML = "";
  if (students.length === 0) {
    setState("student-state", "No students match your search/filters.", "empty");
    return;
  }
  setState("student-state", "", "info");

  const badgeClass = { Active: "badge-active", Inactive: "badge-inactive", Graduated: "badge-graduated" };

  students.forEach((student, index) => {
    const tr = document.createElement("tr");
    tr.className = "row-enter";
    tr.style.animationDelay = `${index * 25}ms`;
    tr.innerHTML = `
      <td>${escapeHtml(student.roll_number)}</td>
      <td>${escapeHtml(student.first_name)} ${escapeHtml(student.last_name)}</td>
      <td>${escapeHtml(student.email)}</td>
      <td>${escapeHtml(student.phone_number)}</td>
      <td>${escapeHtml(student.department_name)}</td>
      <td>${escapeHtml(student.course_name)}</td>
      <td>${student.percentage}</td>
      <td>${escapeHtml(student.admission_date)}</td>
      <td><span class="badge ${badgeClass[student.student_status] || ""}">${escapeHtml(student.student_status)}</span></td>
      <td class="row-actions">
        <a class="link-action" href="/students/${student.id}/edit/">View / Edit</a>
        <button type="button" class="link-action link-danger" data-delete-id="${student.id}">Delete</button>
      </td>
    `;
    tbody.appendChild(tr);
  });

  tbody.querySelectorAll("[data-delete-id]").forEach((btn) => {
    btn.addEventListener("click", () => handleDelete(btn.dataset.deleteId));
  });
}

async function handleDelete(id) {
  if (!confirm("Delete this student? This cannot be undone.")) return;
  try {
    await apiDelete(`/students/${id}/`);
    showToast("Student deleted.", "success");
    loadStudents();
  } catch (err) {
    showToast(err.data?.detail || "Could not delete this student.", "error");
  }
}

function debounce(fn, delay) {
  let timer;
  return (...args) => { clearTimeout(timer); timer = setTimeout(() => fn(...args), delay); };
}
/*
 * 
 * Department list: live search by name/code, delete with a clear error
 * when the backend blocks it (students still linked, via PROTECT).
 */
document.addEventListener("DOMContentLoaded", () => {
  loadDepartments();
  document.getElementById("dept-search").addEventListener("input", debounce((e) => loadDepartments(e.target.value.trim()), 300));
});

async function loadDepartments(query = "") {
  setLoading("department-state", "Loading departments...");
  try {
    const path = query ? `/departments/?search=${encodeURIComponent(query)}` : "/departments/";
    const data = await apiGet(path);
    const departments = Array.isArray(data) ? data : data.results || [];
    renderDepartments(departments);
  } catch (err) {
    setState("department-state", err.data?.detail || "Could not load departments.", "error");
  }
}

function renderDepartments(departments) {
  const tbody = document.getElementById("department-table-body");
  tbody.innerHTML = "";
  if (departments.length === 0) {
    setState("department-state", "No departments match your search.", "empty");
    return;
  }
  setState("department-state", "", "info");

  departments.forEach((dept, index) => {
    const tr = document.createElement("tr");
    tr.className = "row-enter";
    tr.style.animationDelay = `${index * 25}ms`;
    tr.innerHTML = `
      <td>${escapeHtml(dept.department_code)}</td>
      <td>${escapeHtml(dept.department_name)}</td>
      <td>${escapeHtml(dept.hod_name)}</td>
      <td>${escapeHtml(dept.email)}</td>
      <td>${escapeHtml(dept.contact_number)}</td>
      <td>${dept.student_count ?? 0}</td>
      <td>${dept.is_active ? '<span class="badge badge-active">Active</span>' : '<span class="badge badge-inactive">Inactive</span>'}</td>
      <td class="row-actions">
        <a class="link-action" href="/departments/${dept.id}/edit/">Edit</a>
        <button type="button" class="link-action link-danger" data-delete-id="${dept.id}">Delete</button>
      </td>
    `;
    tbody.appendChild(tr);
  });

  tbody.querySelectorAll("[data-delete-id]").forEach((btn) => {
    btn.addEventListener("click", () => handleDelete(btn.dataset.deleteId));
  });
}

async function handleDelete(id) {
  if (!confirm("Delete this department? This cannot be undone.")) return;
  try {
    await apiDelete(`/departments/${id}/`);
    showToast("Department deleted.", "success");
    loadDepartments(document.getElementById("dept-search").value.trim());
  } catch (err) {
    showToast(err.data?.detail || "Could not delete — students may still be linked to this department.", "error");
  }
}

function debounce(fn, delay) {
  let timer;
  return (...args) => { clearTimeout(timer); timer = setTimeout(() => fn(...args), delay); };
}
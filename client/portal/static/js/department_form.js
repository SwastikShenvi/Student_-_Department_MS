/*
 *
 * Handles both Add and Edit from one template: data-department-id
 * (empty on add, a real id on edit) decides POST vs PATCH, and whether
 * to pre-fill the form from a GET first.
 */
document.addEventListener("DOMContentLoaded", async () => {
  const form = document.getElementById("department-form");
  const departmentId = form.dataset.departmentId;

  if (departmentId) await prefillForm(departmentId);
  form.addEventListener("submit", (event) => handleSubmit(event, departmentId));
});

async function prefillForm(id) {
  setState("form-state", "Loading department...", "info");
  try {
    const dept = await apiGet(`/departments/${id}/`);
    document.getElementById("department_name").value = dept.department_name || "";
    document.getElementById("department_code").value = dept.department_code || "";
    document.getElementById("hod_name").value = dept.hod_name || "";
    document.getElementById("email").value = dept.email || "";
    document.getElementById("contact_number").value = dept.contact_number || "";
    document.getElementById("established_date").value = dept.established_date || "";
    document.getElementById("description").value = dept.description || "";
    document.getElementById("is_active").checked = !!dept.is_active;
    setState("form-state", "", "info");
  } catch (err) {
    setState("form-state", "Could not load this department.", "error");
  }
}

async function handleSubmit(event, departmentId) {
  event.preventDefault();
  const form = event.target;
  const payload = {
    department_name: form.department_name.value.trim(),
    department_code: form.department_code.value.trim().toUpperCase(),
    hod_name: form.hod_name.value.trim(),
    email: form.email.value.trim(),
    contact_number: form.contact_number.value.trim(),
    established_date: form.established_date.value,
    description: form.description.value.trim(),
    is_active: form.is_active.checked,
  };

  const saveBtn = document.getElementById("department-save-btn");
  saveBtn.disabled = true;
  setState("form-state", "Saving...", "info");

  try {
    if (departmentId) {
      await apiPatch(`/departments/${departmentId}/`, payload);
      showToast("Department updated.", "success");
    } else {
      await apiPost("/departments/", payload);
      showToast("Department created.", "success");
    }
    window.location.href = "/departments/";
  } catch (err) {
    setState("form-state", "", "info");
    renderFieldErrors(form, err.data);
  } finally {
    saveBtn.disabled = false;
  }
}
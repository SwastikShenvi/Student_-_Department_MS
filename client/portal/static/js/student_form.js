/*
 * 
 * Handles both Student registration (add) and Student profile/edit from
 * one template. Two things specific to students:
 *  1) the department dropdown is always populated from the *active*
 *     departments endpoint, never hardcoded;
 *  2) if an existing student's current department has since been
 *     deactivated, that option is added back in (flagged) instead of
 *     silently disappearing, with a note explaining why.
 */
document.addEventListener("DOMContentLoaded", async () => {
  const form = document.getElementById("student-form");
  const studentId = form.dataset.studentId;

  let currentStudent = null;
  if (studentId) currentStudent = await prefillBasicFields(studentId);

  await populateDepartmentDropdown(currentStudent);
  form.addEventListener("submit", (event) => handleSubmit(event, studentId));
});

async function prefillBasicFields(id) {
  setLoading("form-state", "Loading student...");
  try {
    const student = await apiGet(`/students/${id}/`);
    document.getElementById("roll_number").value = student.roll_number || "";
    document.getElementById("first_name").value = student.first_name || "";
    document.getElementById("last_name").value = student.last_name || "";
    document.getElementById("email").value = student.email || "";
    document.getElementById("phone_number").value = student.phone_number || "";
    document.getElementById("date_of_birth").value = student.date_of_birth || "";
    document.getElementById("gender").value = student.gender || "";
    document.getElementById("address").value = student.address || "";
    document.getElementById("admission_date").value = student.admission_date || "";
    document.getElementById("course_name").value = student.course_name || "";
    document.getElementById("percentage").value = student.percentage || "";
    document.getElementById("student_status").value = student.student_status || "Active";
    setState("form-state", "", "info");
    return student;
  } catch (err) {
    setState("form-state", "Could not load this student.", "error");
    return null;
  }
}

async function populateDepartmentDropdown(currentStudent) {
  const select = document.getElementById("department");
  select.innerHTML = '<option value="">Select department...</option>';
  try {
    const data = await apiGet("/departments/?is_active=true");
    const list = Array.isArray(data) ? data : data.results || [];
    list.forEach((dept) => {
      const option = document.createElement("option");
      option.value = dept.id;
      option.textContent = `${dept.department_name} (${dept.department_code})`;
      select.appendChild(option);
    });

    if (currentStudent && currentStudent.department) {
      const alreadyActive = list.some((d) => d.id === currentStudent.department);
      if (!alreadyActive) {
        const option = document.createElement("option");
        option.value = currentStudent.department;
        option.textContent = `${currentStudent.department_name} (inactive — currently assigned)`;
        select.appendChild(option);
        document.getElementById("department-inactive-note").classList.remove("hidden");
      }
      select.value = currentStudent.department;
    }
  } catch (err) {
    select.innerHTML = '<option value="">Could not load departments</option>';
  }
}

async function handleSubmit(event, studentId) {
  event.preventDefault();
  const form = event.target;
  const payload = {
    roll_number: form.roll_number.value.trim(),
    first_name: form.first_name.value.trim(),
    last_name: form.last_name.value.trim(),
    email: form.email.value.trim(),
    phone_number: form.phone_number.value.trim(),
    date_of_birth: form.date_of_birth.value,
    gender: form.gender.value,
    address: form.address.value.trim(),
    admission_date: form.admission_date.value,
    course_name: form.course_name.value.trim(),
    percentage: form.percentage.value,
    student_status: form.student_status.value,
    department: form.department.value ? Number(form.department.value) : null,
  };

  const saveBtn = document.getElementById("student-save-btn");
  saveBtn.disabled = true;
  setState("form-state", "Saving...", "info");

  try {
    if (studentId) {
      await apiPatch(`/students/${studentId}/`, payload);
      showToast("Student updated.", "success");
    } else {
      await apiPost("/students/", payload);
      showToast("Student registered.", "success");
    }
    window.location.href = "/students/";
  } catch (err) {
    setState("form-state", "", "info");
    renderFieldErrors(form, err.data);
  } finally {
    saveBtn.disabled = false;
  }
}
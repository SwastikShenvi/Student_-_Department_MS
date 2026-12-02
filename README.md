# Student & Department Management System

A two-project Django system: a **backend** that owns all data (MySQL + Django REST Framework) and a completely separate **client** that only renders screens and talks to the backend over HTTP. 

```
+-----------------------------+        REST API (JSON over HTTP)        +-------------------------------+
|   StudentManagementClient    |  ------------------------------------> |   StudentManagementBackend    |
|   Django templates + views   |  <------------------------------------ |   Django + DRF + MySQL        |
|   http://127.0.0.1:8001      |                                        |   http://127.0.0.1:8000       |
+-----------------------------+                                        +-------------------------------+
```

> **Backend is the single source of truth.** Every rule - required fields, format checks, uniqueness, the Department <-> Student relationship - is enforced in the backend's serializers/models. The client only adds convenience validation in forms; it is never trusted as the real gatekeeper.

---

## Table of Contents

1. [Tech Stack](#tech-stack)
2. [Features](#features)
3. [Project Structure](#project-structure)
4. [Prerequisites](#prerequisites)
5. [Setup - Ubuntu, from zero](#setup---ubuntu-from-zero)
6. [Environment Variables](#environment-variables)
7. [Database Schema](#database-schema)
8. [API Reference](#api-reference)
9. [Validation Rules (Backend)](#validation-rules-backend)
10. [Client Application](#client-application)
11. [Testing with Postman](#testing-with-postman)
12. [Screenshots](#screenshots)
13. [Troubleshooting](#troubleshooting)
14. [Future Enhancements](#future-enhancements)

---

## Tech Stack

| Layer | Technology |
|---|---|
| Backend framework | Django 6.x + Django REST Framework |
| Database | MySQL (schema created and evolved entirely through Django migrations) |
| Client framework | Django (templates + views only - no models, no DB access) |
| Client <-> Backend communication | REST API, JSON over HTTP, called via Python `requests` from the client's views |
| API testing | Postman (collection + Collection Runner) |
| Styling | Responsive CSS (mobile-first, works down to phone width) |

---

## Features

- Two fully independent Django projects - only the backend touches MySQL or defines models.
- `Department` and `Student` models with required fields, field-level constraints, and a One-to-Many relationship (`Student.department -> Department`).
- MySQL schema created and verified entirely through `makemigrations` / `migrate` - no hand-written SQL.
- Full DRF CRUD for both resources, plus search, filtering, and a cross-app dashboard summary endpoint.
- Backend-enforced validation on every field (see Validation Rules section).
- Client renders every required screen (list, create, edit, delete, dashboard) and never talks to MySQL directly - only to the REST API.
- Dynamic dropdowns in the client (e.g. Department picker) populated live from the API, not hardcoded.
- User-facing notifications for success/failure of every action.
- Responsive layout across screen sizes.
- Postman collection covering success and failure paths for every endpoint, included in this repo.
- Screenshots of every screen (see Screenshots section).

---

## Project Structure

```
student-management-system/
|-- StudentManagementBackend/
|   |-- manage.py
|   |-- config/
|   |   |-- settings.py
|   |   |-- urls.py
|   |   `-- wsgi.py
|   |-- departments/
|   |   |-- models.py
|   |   |-- serializers.py
|   |   |-- views.py
|   |   |-- urls.py
|   |   `-- migrations/
|   |-- students/
|   |   |-- models.py
|   |   |-- serializers.py
|   |   |-- views.py
|   |   |-- urls.py
|   |   `-- migrations/
|   `-- dashboard/
|       |-- views.py
|       `-- urls.py
|
|-- StudentManagementClient/
|   |-- manage.py
|   |-- config/
|   |   |-- settings.py
|   |   `-- urls.py
|   |-- core/
|   |   |-- views.py
|   |   |-- urls.py
|   |   |-- services/
|   |   |   `-- api_client.py
|   |   `-- templates/
|   |       |-- departments/
|   |       `-- students/
|   `-- static/
|       `-- css/
|
|-- postman/
|   `-- StudentManagementSystem.postman_collection.json
|
|-- imgs/
|
|
`-- README.md
```


## Database Schema

### Department

| Field | Type | Constraints |
|---|---|---|
| department_name | CharField | required |
| department_code | CharField | required, unique |
| description | TextField | optional |
| hod_name | CharField | required |
| email | EmailField | required, unique, valid email format |
| contact_number | CharField | required, 10-digit numeric pattern |
| established_date | DateField | required, cannot be in the future |
| is_active | BooleanField | default True |

### Student

| Field | Type | Constraints |
|---|---|---|
| roll_number | CharField | required, unique |
| first_name / last_name | CharField | required |
| email | EmailField | required, unique |
| phone_number | CharField | required, 10-digit numeric pattern |
| date_of_birth | DateField | required, student must be 16+ |
| gender | CharField (choices) | required |
| address | TextField | required, non-empty |
| admission_date | DateField | required, cannot be in the future |
| course_name | CharField | required |
| percentage | DecimalField | required, 0 to 100 |
| student_status | CharField (choices: Active / Inactive / Graduated) | required |
| department | ForeignKey -> Department (related_name="students", on_delete=PROTECT) | required, must reference an active department |

One Department has Many Students. `on_delete=PROTECT` stops a department from being deleted while students are still linked to it.

---

## API Reference

Base URL: `http://127.0.0.1:8000/api`

### Departments

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /departments/ | List all departments |
| GET | /departments/?search=<text> | Search by name/code |
| GET | /departments/?is_active=true | Active-only list |
| GET | /departments/<id>/ | Retrieve one department |
| POST | /departments/ | Create a department |
| PATCH | /departments/<id>/ | Partially update |
| PUT | /departments/<id>/ | Fully update |
| DELETE | /departments/<id>/ | Delete - blocked (400) if students are linked |
| GET | /departments/<id>/students/ | List students in one department |

### Students

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /students/ | List all students |
| GET | /students/?search=<text> | Search by name/roll number |
| GET | /students/?department=<id> | Filter by department |
| GET | /students/?status=Active | Filter by status |
| GET | /students/<id>/ | Retrieve one student |
| POST | /students/ | Create a student |
| PATCH | /students/<id>/ | Partially update / transfer |
| DELETE | /students/<id>/ | Delete a student |

### Dashboard

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /dashboard/summary/ | Aggregated KPIs |

All other verbs on `/dashboard/summary/` return 405 Method Not Allowed.

---

## Validation Rules (Backend)

- Department code, department email, student roll number, and student email must all be unique.
- Contact/phone numbers must match a 10-digit numeric pattern.
- Email fields must be valid email addresses.
- established_date and admission_date cannot be set in the future.
- Student date_of_birth must put the student at 16 years or older.
- percentage must fall between 0 and 100 inclusive.
- address cannot be blank.
- A student cannot be created in, or transferred into, an inactive department.
- A department cannot be deleted while it still has students linked to it.

---

## Client Application

- Every page view calls the backend API via a small requests-based wrapper and renders the JSON response into a template.
- Dynamic dropdowns: the Department selector is populated by calling GET /departments/?is_active=true on page load.
- Notifications: every create/update/delete action shows a success or error banner with the backend's actual validation message.
- Responsive styling: flexbox/grid layouts reflow on narrower screens.
- Client-side form checks are convenience only - the backend remains the real authority.

---

## Testing with Postman

The full collection lives at `postman/StudentManagementSystem.postman_collection.json` - 43 requests across four folders:

1. 01 - Departments - CRUD, search/filter, 6 rejected-creation cases.
2. 02 - Students - CRUD, search/filter, transfer, 8 rejected-creation cases.
3. 03 - Relationships & Cleanup - proves the PROTECT delete rule, tears down test data.
4. 04 - Dashboard - KPI summary + the 405 check.



---



| Screen | Preview |
|---|---|
| Dashboard | ![Dashboard](imgs/dashboard.png) |
| Department list | ![Department list](imgs/department-list.png) |
| Add/Edit student | ![Add student](imgs/add-student.png) |
| Student list | ![Student list](imgs/student-list.png) |
| Edit department | ![Edit department](imgs/edit-department.png) |

---
![Login Screen](imgs/login.png)


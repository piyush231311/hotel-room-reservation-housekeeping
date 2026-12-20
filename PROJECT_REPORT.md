# Hotel Room Reservation and Housekeeping System — Project Report

**Domain:** Hospitality

## 1. Team and Project Details

| Field | Details |
| --- | --- |
| Group / Team Name | **Group Number 4** |
| Team Members & USNs | **Piyush Gupta** (`1BM25AI114`)<br>**Ritesh Kumar Vishwakarma** (`1BM25AI139`)<br>**Madhav S Undekhod** (`1BM26AI435`)<br>**Preetham CP** (`1BM25AI125`) |
| Project Title | **7. Hotel Room Reservation and Housekeeping System** |
| Course / Lab | **Java Skill Lab** |

## 2. Problem Statement and Proposed Solution

- **Problem statement:** Independent hotels often manage room inventory, guest details, reservations, and housekeeping using paper logs or separate spreadsheets. Staff need real-time visibility into which rooms are available (`READY`), `OCCUPIED`, under `CLEANING`, or `OUT_OF_SERVICE`.
- **Proposed solution:** A single-hotel full-stack web application built with **Angular 22 + Bootstrap 5**, **Spring Boot 3.3.5**, and **MySQL 8.4.3** to maintain room types, rooms, guests, reservations, and housekeeping tasks with overlap prevention and automated room-readiness workflows.
- **Scope:** Single hotel front-desk reservation and housekeeping workflows. Excludes payment gateway, channel-manager integration, dynamic pricing, authentication/security, and multi-property support.
- **Target users:** Front-desk staff, housekeeping coordinators, and hotel operations managers.
- **Core modules:**
  - Room type and room inventory management
  - Guest registration and profile search
  - Reservation booking and date modification (with live date-range availability check)
  - Check-in / check-out status tracking
  - Housekeeping task and room readiness management

## 2B. UX Design Process & Use Case Diagram

### 5-Stage UX Design Process
1. **Discover (Empathize & Audit):** Identified independent hotel pain points—double-bookings, unclear room status, and paper cleaning logs.
2. **Define (Personas & IA):** Defined 3 user personas (Front-Desk Staff, Housekeeping Coordinator, Operations Manager), 5 core entities, and 6 Angular routes.
3. **Ideate & Flow (Use Cases):** Modeled availability-first booking and 1-click check-out → auto-cleaning task workflows.
4. **Prototype (UI System & Forms):** Built Bootstrap 5 layout with semantic status badges, reusable confirmation dialogs, and inline reactive form validation.
5. **Validate (Test Live):** Verified 21/21 automated API scenarios and all 6 live Angular pages end-to-end against MySQL 8.4.3.

### Use Case Diagram in UX Process

```mermaid
flowchart LR
    FD([Front-Desk Staff])
    OM([Operations Manager])
    HK([Housekeeping Coordinator])

    subgraph SYS["Hotel Room Reservation & Housekeeping System"]
        UC1((View Operations Dashboard))
        UC2((Register & Search Guests))
        UC3((Book / Modify / Cancel Reservation))
        UC4((Check Date-Range Availability))
        UC5((Check-In / Check-Out Guest))
        UC6((Auto-Create Cleaning Task))
        UC7((Manage Room Types & Inventory))
        UC8((Complete Cleaning -> Set READY))
    end

    FD --- UC1
    FD --- UC2
    FD --- UC3
    FD --- UC5
    OM --- UC1
    OM --- UC7
    HK --- UC1
    HK --- UC6
    HK --- UC8

    UC3 -. "<<include>>" .-> UC4
    UC5 -. "<<include>>" .-> UC6
```

## 3. Webpage Design and Frontend Implementation

| Angular/UI Area | Implementation |
| --- | --- |
| Dashboard (`/dashboard`) | Live KPI cards (occupancy rate, ready, occupied, cleaning, out of service, guests, today's arrivals/departures, open tasks), rooms requiring cleaning, recent reservations |
| Master Data Pages | `/room-types`, `/rooms`, `/guests` — search, filter, add, edit, details panel (with guest reservation history), activate/deactivate, permitted delete |
| Transaction Pages | `/reservations`, `/reservations/new`, `/reservations/:id/edit`, `/reservations/:id`, `/housekeeping` — availability check, booking/modify forms, check-in/out/cancel workflows, live room status tile grid + task board |
| Reusable Components | `NavbarComponent`, `StatusBadgeComponent`, `ConfirmDialogComponent`, `AlertBannerComponent` |
| Angular Services | `DashboardService`, `RoomTypeService`, `RoomService`, `GuestService`, `ReservationService`, `HousekeepingService` (typed `HttpClient` calls + `extractErrorMessage`) |
| Forms & Validation | Reactive Forms with required, minlength, maxlength, email, phone regex, min/max numeric, and cross-field date range (`checkOutDate > checkInDate`) validation |
| Styling & Navigation | Bootstrap 5 + Bootstrap Icons + custom CSS theme, responsive Angular Router layout |

## 4. Entities, Database Schema & ER Diagram

Five MySQL InnoDB tables in `hotel_ops_db` ([schema.sql](file:///d:/skill%20lab/database/schema.sql), [sample-data.sql](file:///d:/skill%20lab/database/sample-data.sql)):

```mermaid
erDiagram
    ROOM_TYPE ||--o{ ROOM : "classifies"
    GUEST ||--o{ RESERVATION : "books"
    ROOM ||--o{ RESERVATION : "reserved_in"
    ROOM ||--o{ HOUSEKEEPING_TASK : "requires"
    RESERVATION |o--o{ HOUSEKEEPING_TASK : "triggers_optional"

    ROOM_TYPE {
        bigint room_type_id PK
        varchar type_name UK "NOT NULL"
        varchar description
        decimal base_rate "NOT NULL, > 0"
        int max_occupancy "NOT NULL, 1..20"
    }
    ROOM {
        bigint room_id PK
        varchar room_number UK "NOT NULL"
        int floor "NOT NULL, >= 0"
        bigint room_type_id FK "NOT NULL"
        varchar room_status "NOT NULL"
        boolean active "NOT NULL"
    }
    GUEST {
        bigint guest_id PK
        varchar guest_code UK "NOT NULL"
        varchar full_name "NOT NULL"
        varchar phone "NOT NULL"
        varchar email UK "NOT NULL"
        varchar address "NOT NULL"
        varchar identity_type "NOT NULL"
        varchar identity_reference UK "NOT NULL"
    }
    RESERVATION {
        bigint reservation_id PK
        varchar reservation_number UK "NOT NULL"
        bigint guest_id FK "NOT NULL"
        bigint room_id FK "NOT NULL"
        date check_in_date "NOT NULL"
        date check_out_date "NOT NULL"
        int guest_count "NOT NULL, >= 1"
        varchar booking_status "NOT NULL"
        decimal total_amount "NOT NULL, > 0"
    }
    HOUSEKEEPING_TASK {
        bigint task_id PK
        bigint room_id FK "NOT NULL"
        bigint reservation_id FK "NULLABLE"
        date task_date "NOT NULL"
        varchar task_type "NOT NULL"
        varchar assigned_to "NOT NULL"
        varchar task_status "NOT NULL"
        varchar remarks
    }
```

### Verified MySQL Tables, Sample Row Counts & Foreign Keys

```text
Tables_in_hotel_ops_db
guests
housekeeping_tasks
reservations
room_types
rooms

tbl                 cnt
room_types          4
rooms               8
guests              5
reservations        4
housekeeping_tasks  3

TABLE_NAME          COLUMN_NAME     CONSTRAINT_NAME              REFERENCED_TABLE_NAME  REFERENCED_COLUMN_NAME
housekeeping_tasks  reservation_id  fk_housekeeping_reservation  reservations           reservation_id
housekeeping_tasks  room_id         fk_housekeeping_room         rooms                  room_id
reservations        guest_id        fk_reservations_guest        guests                 guest_id
reservations        room_id         fk_reservations_room         rooms                  room_id
rooms               room_type_id    fk_rooms_room_type           room_types             room_type_id
```

## 5. REST API Endpoint Summary

| Resource | Methods & Paths |
| --- | --- |
| Dashboard | `GET /api/dashboard/summary` |
| Room Types | `GET /api/room-types`, `GET /api/room-types/{id}`, `POST`, `PUT /{id}`, `DELETE /{id}` |
| Rooms | `GET /api/rooms`, `GET /api/rooms/{id}`, `POST`, `PUT /{id}`, `PATCH /{id}/active?active=`, `DELETE /{id}` |
| Availability | `GET /api/rooms/availability?from={date}&to={date}&roomTypeId=&excludeReservationId=` |
| Guests | `GET /api/guests`, `GET /api/guests/{id}`, `POST`, `PUT /{id}`, `DELETE /{id}` |
| Reservations | `GET /api/reservations`, `GET /api/reservations/{id}`, `POST`, `PUT /{id}`, `PUT /{id}/check-in`, `PUT /{id}/check-out`, `PUT /{id}/cancel`, `DELETE /{id}` |
| Housekeeping | `GET /api/housekeeping-tasks`, `GET /api/housekeeping-tasks/{id}`, `POST`, `PUT /{id}`, `PUT /{id}/complete`, `DELETE /{id}` |

Postman collection: [hotel-reservation-api.postman_collection.json](file:///d:/skill%20lab/postman/hotel-reservation-api.postman_collection.json) (7 folders, 35 requests).

## 6. Running the Stack

- Start all services (MySQL 8.4.3 on `:3306`, Spring Boot on `:8080`, Angular on `:4200`): `.\start-all.ps1`
- Stop all services: `.\stop-all.ps1`
- Source code and configuration contain **no hardcoded database passwords** (`${DB_PASSWORD:}`).

## 7. Screenshots Checklist (Capture from Live Running App)

1. **Project setup:** Explorer view of `d:\skill lab\{database,backend,frontend,postman}` and config files.
2. **Home/dashboard:** Open `http://localhost:4200/dashboard`.
3. **Create:** Create a Room Type, Room, or Guest and capture the saved record.
4. **Read/list:** Capture searchable list + Details panel on `/guests` or `/rooms`.
5. **Update:** Edit an existing record and show the updated value after refresh.
6. **Delete/status:** Cancel/delete a booking or deactivate a room and capture the updated list.
7. **API/backend:** Import `postman/hotel-reservation-api.postman_collection.json` in Postman and capture GET, POST, PUT, DELETE/409 responses.
8. **Database:** Open `hotel_ops_db` in MySQL Workbench or CLI and show tables, rows, and FK constraints (output above).

## 8. Source Code Structure & GitHub Repository

- **Public GitHub Repository:** https://github.com/piyush231311/hotel-room-reservation-housekeeping
- `database/` — `schema.sql`, `sample-data.sql`, `er-diagram.md`
- `backend/` — `pom.xml`, `application.properties`, 38 Java classes (`config`, `controller`, `dto`, `entity`, `enums`, `exception`, `repository`, `service`)
- `frontend/` — Angular 22 + Bootstrap 5 (`package.json`, `angular.json`, `src/app/...`)
- `postman/` — `hotel-reservation-api.postman_collection.json`

## 9. Testing and Results (Verified Live Against Spring Boot + MySQL 8.4.3)

Automated end-to-end API verification executed on `http://127.0.0.1:8080/api`: **21 / 21 PASSED**.

| Test Case | Steps / Input | Expected Result | Actual Result |
| --- | --- | --- | --- |
| Create / Read | `POST /api/room-types` (id=5), `GET /api/room-types/5`, `POST /api/rooms` (901), `POST /api/guests` (auto code) | Records persist in MySQL and are returned | **Pass** (HTTP `201` / `200`, `id=5`, `room=901`, `code=GST-DEAAEC`) |
| Update | `PUT /api/room-types/5` (baseRate `4500 → 5000`), `PUT /api/guests/6` (name updated) | Updated values persist in MySQL | **Pass** (HTTP `200`, `baseRate=5000`, `name=E2E Test Guest Updated`) |
| Delete / Status | Delete referenced room type (`409`); delete unreferenced temp room type (`204`); cancel + delete temp reservation (`200` + `204`) | FK-protected rows blocked; permitted deletes succeed | **Pass** (`409` on referenced, `204` on unreferenced and cancelled) |
| Invalid Input | Invalid guest (blank name, bad email, short phone); reservation with `checkOutDate <= checkInDate` | HTTP `400` validation error; no row saved | **Pass** (HTTP `400` with `fieldErrors`: `phone,identityReference,fullName,address,email`) |
| Business Rule — Availability | Reserve Room `901` (`2026-12-25` to `2026-12-28`); query overlapping (`26–27`) & adjacent (`28–30`) | Excluded for overlap; included on checkout day | **Pass** (present=`false` for `26–27`, `true` for `28–30`, `totalAmount=15000`) |
| Business Rule — Overlap Rejection | `POST /api/reservations` for Room `901` (`2026-12-26` to `2026-12-29`) | HTTP `409 Conflict` | **Pass** (`409`: `Room 901 is already booked for overlapping dates.`) |
| Business Rule — Check-In / Check-Out | `PUT /check-in` then `PUT /check-out` on reservation | Check-in: `OCCUPIED`; Check-out: `CLEANING` + auto `CHECKOUT_CLEANING` task | **Pass** (`CHECKED_IN`/`OCCUPIED`, then `CHECKED_OUT`/`CLEANING`, taskId=`4` `PENDING`) |
| Business Rule — Complete Housekeeping | `PUT /api/housekeeping-tasks/4/complete` | Task `COMPLETED`; room automatically becomes `READY` | **Pass** (`HTTP 200`, `task=COMPLETED`, `room=READY`) |

## 10. Final Submission Checklist

- [x] Problem, objective, target users, scope, and workflow documented.
- [x] Angular UI uses reusable components, routing, reactive forms, and typed `HttpClient` services.
- [x] Spring Boot uses controller, service, repository, DTO, and global exception layers.
- [x] MySQL InnoDB schema, PK/FK/UK constraints, sample data, and Mermaid ER diagram included.
- [x] Full CRUD implemented for all 5 entities with documented status and deletion rules.
- [x] REST APIs verified end-to-end against MySQL (`21/21` pass) and Postman collection included.
- [x] Team details (Group Number 4, all 4 members & USNs, Java Skill Lab) completed in Section 1 and Cover Page.
- [x] UX Design Process and Use Case Diagram included.
- [x] Styled PDF report (`Hotel_Room_Reservation_Housekeeping_Report.pdf`) with all 10 live screenshots generated.

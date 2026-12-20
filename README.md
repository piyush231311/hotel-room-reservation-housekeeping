# Hotel Room Reservation and Housekeeping System

Single-hotel operations web application built with **Angular**, **Spring Boot**, and **MySQL** for managing room types, room inventory, guest profiles, reservations (with date-range overlap protection), check-in/check-out workflows, and housekeeping readiness.

> Out of scope (by design): payment gateways, channel-manager integration, dynamic pricing, authentication/security, and multi-property support.

**Public GitHub Repository:** https://github.com/piyush231311/hotel-room-reservation-housekeeping

**Full Project Report (PDF):** [Hotel_Room_Reservation_Housekeeping_Report.pdf](Hotel_Room_Reservation_Housekeeping_Report.pdf)

## Project Structure

```
d:\skill lab\
├── database\
│   ├── schema.sql          # MySQL InnoDB schema (5 entities, PK/FK/UK/CHECK constraints)
│   ├── sample-data.sql     # Sample seed rows for immediate testing
│   └── er-diagram.md       # Mermaid ER diagram & status/deletion rules
├── backend\                # Spring Boot 3.3.5 REST API (Java 17, Maven, Spring Data JPA)
│   ├── pom.xml
│   └── src\main\
│       ├── resources\application.properties
│       └── java\com\hotel\reservation\
│           ├── config\     # CORS configuration for http://localhost:4200
│           ├── controller\ # REST controllers (/api/**)
│           ├── dto\        # Request/response DTOs with Bean Validation
│           ├── entity\     # 5 JPA entities matching schema.sql
│           ├── enums\      # RoomStatus, BookingStatus, TaskType, TaskStatus
│           ├── exception\  # GlobalExceptionHandler & structured ApiErrorResponse
│           ├── repository\ # Spring Data JPA repositories & JPQL overlap/availability queries
│           └── service\    # Business rules & transactional workflows
├── frontend\               # Angular + Bootstrap 5 + Bootstrap Icons
│   ├── package.json
│   └── src\app\
│       ├── config\         # API base URL
│       ├── models\         # TypeScript interfaces & error extractor
│       ├── services\       # Centralized typed HttpClient services
│       ├── shared\         # Navbar, StatusBadge, ConfirmDialog, AlertBanner
│       └── pages\          # Dashboard, Room Types, Rooms, Guests, Reservations, Housekeeping
└── postman\
    └── hotel-reservation-api.postman_collection.json
```

## Prerequisites

- **JDK 17+**
- **Apache Maven 3.9+**
- **MySQL 8.0+** (or MySQL Workbench)
- **Node.js 20+ / npm**
- **Postman** (for API verification)

## Setup & Run Instructions

### 1. Database Setup (MySQL)

Run the schema and sample data scripts in MySQL Workbench or the MySQL CLI:

```sql
SOURCE d:/skill lab/database/schema.sql;
SOURCE d:/skill lab/database/sample-data.sql;
```

### 2. Backend Setup (Spring Boot)

Set your MySQL credentials as environment variables (no passwords are stored in source control) and start the API:

**PowerShell:**
```powershell
cd "d:\skill lab\backend"
$env:DB_USERNAME="root"
$env:DB_PASSWORD="your_mysql_password"
mvn spring-boot:run
```

The backend runs on `http://localhost:8080`.

### 3. Frontend Setup (Angular)

```powershell
cd "d:\skill lab\frontend"
npm.cmd install
npm.cmd start
```

Open `http://localhost:4200` in your browser.

## REST API Summary

| Resource | Endpoints | Notes |
| --- | --- | --- |
| Dashboard | `GET /api/dashboard/summary` | KPI counts, rooms needing cleaning, recent reservations |
| Room Types | `GET/POST/PUT/DELETE /api/room-types`, `GET /api/room-types/{id}` | `?search=` supported; blocks delete if rooms exist |
| Rooms | `GET/POST/PUT/DELETE /api/rooms`, `GET /api/rooms/{id}`, `PATCH /api/rooms/{id}/active?active=true\|false` | Filters: `search`, `status`, `roomTypeId`, `active` |
| Availability | `GET /api/rooms/availability?from=YYYY-MM-DD&to=YYYY-MM-DD&roomTypeId=&excludeReservationId=` | Calculated from overlapping `CONFIRMED`/`CHECKED_IN` reservations |
| Guests | `GET/POST/PUT/DELETE /api/guests`, `GET /api/guests/{id}` | `?search=` supported; auto-generates `guestCode` if blank |
| Reservations | `GET/POST/PUT/DELETE /api/reservations`, `GET /api/reservations/{id}`, `PUT /{id}/check-in`, `PUT /{id}/check-out`, `PUT /{id}/cancel` | Overlap protection (`409`), auto `totalAmount`, checkout creates/updates cleaning task |
| Housekeeping | `GET/POST/PUT/DELETE /api/housekeeping-tasks`, `GET /api/housekeeping-tasks/{id}`, `PUT /{id}/complete` | Completing last open task returns `CLEANING` room to `READY` |

## Key Business Rules

- **Availability**: Uses interval overlap `existing.checkInDate < toDate AND existing.checkOutDate > fromDate` over active (`CONFIRMED`, `CHECKED_IN`) reservations, excluding `OUT_OF_SERVICE` and inactive rooms.
- **Check-In**: Requires reservation `CONFIRMED` and room `active = true` and `roomStatus = READY`; transitions to `CHECKED_IN` / `OCCUPIED`.
- **Check-Out**: Requires reservation `CHECKED_IN`; transitions to `CHECKED_OUT`, sets room to `CLEANING`, and creates (or updates) a linked `CHECKOUT_CLEANING` housekeeping task.
- **Task Completion**: When the last open (`PENDING`/`IN_PROGRESS`) task for a room is marked `COMPLETED`, the room status returns to `READY`.
- **Deletion & Deactivation**: Parent rows referenced by child rows return `409 Conflict`. Rooms with active bookings cannot be deactivated. `CHECKED_IN`/`CHECKED_OUT` reservations and `IN_PROGRESS` tasks cannot be deleted.

## Verification Scenarios (Section 9)

1. **Create Master Data**: Add a new Room Type, Room, and Guest via UI or Postman and confirm MySQL persistence across refresh.
2. **Reserve & Verify Unavailability**: Book the room for a date range, then check `/api/rooms/availability` for overlapping dates and confirm it is excluded.
3. **Overlap Rejection**: Attempt another reservation on the same room for overlapping dates and verify HTTP `409 Conflict`.
4. **Check-In & Check-Out**: Check in the reservation (room → `OCCUPIED`), then check out (room → `CLEANING`, `CHECKOUT_CLEANING` task created).
5. **Complete Housekeeping**: Complete the cleaning task and confirm the room automatically becomes `READY`.

# Database ER Diagram & Data Rules

## Entity-Relationship Diagram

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
        varchar room_status "NOT NULL: READY|OCCUPIED|CLEANING|OUT_OF_SERVICE"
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
        varchar booking_status "NOT NULL: CONFIRMED|CHECKED_IN|CHECKED_OUT|CANCELLED"
        decimal total_amount "NOT NULL, > 0"
    }

    HOUSEKEEPING_TASK {
        bigint task_id PK
        bigint room_id FK "NOT NULL"
        bigint reservation_id FK "NULLABLE"
        date task_date "NOT NULL"
        varchar task_type "NOT NULL: CHECKOUT_CLEANING|ROUTINE_CLEANING|DEEP_CLEANING|MAINTENANCE"
        varchar assigned_to "NOT NULL"
        varchar task_status "NOT NULL: PENDING|IN_PROGRESS|COMPLETED"
        varchar remarks
    }
```

## Relationships

- **RoomType (1) → Room (0..N)**: Each room belongs to exactly one room type.
- **Guest (1) → Reservation (0..N)**: A guest can hold multiple reservations over time.
- **Room (1) → Reservation (0..N)**: A room can have multiple reservations across non-overlapping date ranges.
- **Room (1) → HousekeepingTask (0..N)**: Each housekeeping task targets one room.
- **Reservation (0..1) → HousekeepingTask (0..N)**: Optional relationship. Checkout cleaning tasks link to the departing reservation (`ON DELETE SET NULL`), while routine/deep-cleaning/maintenance tasks can have `reservation_id = NULL`.

## Status Transition Rules

### Room Status
- `READY` → `OCCUPIED` (when a reservation is checked in)
- `OCCUPIED` → `CLEANING` (when a reservation is checked out; also creates or updates a `CHECKOUT_CLEANING` task)
- `READY` → `CLEANING` (when a non-maintenance housekeeping task is created or moved to `PENDING`/`IN_PROGRESS`)
- `CLEANING` → `READY` (when the last open housekeeping task for that room is marked `COMPLETED`)
- `OUT_OF_SERVICE` → `READY` (when a `MAINTENANCE` task is completed and no other open tasks remain for that room, or via room update)

### Reservation Status
- Created as `CONFIRMED`
- `CONFIRMED` → `CHECKED_IN` (requires room `active = true` and `roomStatus = READY`)
- `CHECKED_IN` → `CHECKED_OUT` (sets room to `CLEANING` and creates/updates checkout cleaning task)
- `CONFIRMED` → `CANCELLED` (releases date range for new bookings)

### Housekeeping Task Status
- `PENDING` → `IN_PROGRESS` → `COMPLETED`

## Deletion & Deactivation Rules

| Entity | Rule |
| --- | --- |
| **RoomType** | Cannot be deleted if any `Room` references it (`409 Conflict`). |
| **Room** | Cannot be deleted if referenced by any `Reservation` or `HousekeepingTask` (`409 Conflict`). Cannot be deactivated (`active = false`) while it has active (`CONFIRMED` or `CHECKED_IN`) reservations. |
| **Guest** | Cannot be deleted if any `Reservation` references the guest (`409 Conflict`). |
| **Reservation** | Cannot be deleted if status is `CHECKED_IN` or `CHECKED_OUT` (`409 Conflict`). Deleting a `CONFIRMED` or `CANCELLED` reservation detaches any linked housekeeping task (`reservation_id = NULL`). |
| **HousekeepingTask** | Cannot be deleted while status is `IN_PROGRESS` (`409 Conflict`). `PENDING` and `COMPLETED` tasks may be deleted. |

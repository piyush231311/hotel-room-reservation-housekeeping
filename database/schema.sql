CREATE DATABASE IF NOT EXISTS hotel_ops_db
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE hotel_ops_db;

CREATE TABLE IF NOT EXISTS room_types (
    room_type_id   BIGINT AUTO_INCREMENT PRIMARY KEY,
    type_name      VARCHAR(80)    NOT NULL,
    description    VARCHAR(500)   NULL,
    base_rate      DECIMAL(10, 2) NOT NULL,
    max_occupancy  INT            NOT NULL,
    CONSTRAINT uk_room_types_type_name UNIQUE (type_name),
    CONSTRAINT chk_room_types_base_rate CHECK (base_rate > 0),
    CONSTRAINT chk_room_types_max_occupancy CHECK (max_occupancy >= 1 AND max_occupancy <= 20)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS rooms (
    room_id       BIGINT AUTO_INCREMENT PRIMARY KEY,
    room_number   VARCHAR(20) NOT NULL,
    floor         INT         NOT NULL,
    room_type_id  BIGINT      NOT NULL,
    room_status   VARCHAR(20) NOT NULL DEFAULT 'READY',
    active        BOOLEAN     NOT NULL DEFAULT TRUE,
    CONSTRAINT uk_rooms_room_number UNIQUE (room_number),
    CONSTRAINT fk_rooms_room_type
        FOREIGN KEY (room_type_id) REFERENCES room_types (room_type_id)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT chk_rooms_floor CHECK (floor >= 0),
    CONSTRAINT chk_rooms_status CHECK (room_status IN ('READY', 'OCCUPIED', 'CLEANING', 'OUT_OF_SERVICE'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS guests (
    guest_id            BIGINT AUTO_INCREMENT PRIMARY KEY,
    guest_code          VARCHAR(30)  NOT NULL,
    full_name           VARCHAR(120) NOT NULL,
    phone               VARCHAR(25)  NOT NULL,
    email               VARCHAR(120) NOT NULL,
    address             VARCHAR(255) NOT NULL,
    identity_type       VARCHAR(40)  NOT NULL,
    identity_reference  VARCHAR(60)  NOT NULL,
    CONSTRAINT uk_guests_guest_code UNIQUE (guest_code),
    CONSTRAINT uk_guests_email UNIQUE (email),
    CONSTRAINT uk_guests_identity_reference UNIQUE (identity_reference)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS reservations (
    reservation_id      BIGINT AUTO_INCREMENT PRIMARY KEY,
    reservation_number  VARCHAR(30)    NOT NULL,
    guest_id            BIGINT         NOT NULL,
    room_id             BIGINT         NOT NULL,
    check_in_date       DATE           NOT NULL,
    check_out_date      DATE           NOT NULL,
    guest_count         INT            NOT NULL,
    booking_status      VARCHAR(20)    NOT NULL DEFAULT 'CONFIRMED',
    total_amount        DECIMAL(10, 2) NOT NULL,
    CONSTRAINT uk_reservations_number UNIQUE (reservation_number),
    CONSTRAINT fk_reservations_guest
        FOREIGN KEY (guest_id) REFERENCES guests (guest_id)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_reservations_room
        FOREIGN KEY (room_id) REFERENCES rooms (room_id)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT chk_reservations_dates CHECK (check_out_date > check_in_date),
    CONSTRAINT chk_reservations_guest_count CHECK (guest_count >= 1),
    CONSTRAINT chk_reservations_total_amount CHECK (total_amount > 0),
    CONSTRAINT chk_reservations_status CHECK (booking_status IN ('CONFIRMED', 'CHECKED_IN', 'CHECKED_OUT', 'CANCELLED'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_reservations_room_dates_status
    ON reservations (room_id, booking_status, check_in_date, check_out_date);

CREATE TABLE IF NOT EXISTS housekeeping_tasks (
    task_id         BIGINT AUTO_INCREMENT PRIMARY KEY,
    room_id         BIGINT       NOT NULL,
    reservation_id  BIGINT       NULL,
    task_date       DATE         NOT NULL,
    task_type       VARCHAR(30)  NOT NULL,
    assigned_to     VARCHAR(100) NOT NULL,
    task_status     VARCHAR(20)  NOT NULL DEFAULT 'PENDING',
    remarks         VARCHAR(500) NULL,
    CONSTRAINT fk_housekeeping_room
        FOREIGN KEY (room_id) REFERENCES rooms (room_id)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_housekeeping_reservation
        FOREIGN KEY (reservation_id) REFERENCES reservations (reservation_id)
        ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT chk_housekeeping_type CHECK (task_type IN ('CHECKOUT_CLEANING', 'ROUTINE_CLEANING', 'DEEP_CLEANING', 'MAINTENANCE')),
    CONSTRAINT chk_housekeeping_status CHECK (task_status IN ('PENDING', 'IN_PROGRESS', 'COMPLETED'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_housekeeping_room_status
    ON housekeeping_tasks (room_id, task_status);

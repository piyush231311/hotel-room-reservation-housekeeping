USE hotel_ops_db;

-- Room Types (4)
INSERT INTO room_types (type_name, description, base_rate, max_occupancy) VALUES
    ('Standard Single', 'Compact room with one single bed, work desk, and private bath.', 2200.00, 1),
    ('Deluxe Queen', 'Spacious room with queen bed, city view, and complimentary breakfast.', 3800.00, 2),
    ('Executive Suite', 'Separate living area, king bed, mini-bar, and balcony access.', 6500.00, 3),
    ('Family Room', 'Two queen beds suitable for families with extra seating space.', 5200.00, 4);

-- Rooms (8 across floors 1 to 3)
INSERT INTO rooms (room_number, floor, room_type_id, room_status, active) VALUES
    ('101', 1, (SELECT room_type_id FROM room_types WHERE type_name = 'Standard Single'), 'READY', TRUE),
    ('102', 1, (SELECT room_type_id FROM room_types WHERE type_name = 'Standard Single'), 'CLEANING', TRUE),
    ('103', 1, (SELECT room_type_id FROM room_types WHERE type_name = 'Deluxe Queen'), 'READY', TRUE),
    ('201', 2, (SELECT room_type_id FROM room_types WHERE type_name = 'Deluxe Queen'), 'OCCUPIED', TRUE),
    ('202', 2, (SELECT room_type_id FROM room_types WHERE type_name = 'Deluxe Queen'), 'READY', TRUE),
    ('203', 2, (SELECT room_type_id FROM room_types WHERE type_name = 'Family Room'), 'READY', TRUE),
    ('301', 3, (SELECT room_type_id FROM room_types WHERE type_name = 'Executive Suite'), 'READY', TRUE),
    ('302', 3, (SELECT room_type_id FROM room_types WHERE type_name = 'Executive Suite'), 'OUT_OF_SERVICE', FALSE);

-- Guests (5)
INSERT INTO guests (guest_code, full_name, phone, email, address, identity_type, identity_reference) VALUES
    ('GST-100001', 'Aarav Mehta', '+91-9820011122', 'aarav.mehta@example.com', '14 MG Road, Bengaluru', 'AADHAAR', 'AAD-4421-8890-1122'),
    ('GST-100002', 'Priya Nair', '+91-9845022233', 'priya.nair@example.com', '28 Marine Drive, Kochi', 'PASSPORT', 'P-88451209'),
    ('GST-100003', 'Rohan Kulkarni', '+91-9765033344', 'rohan.k@example.com', '7 FC Road, Pune', 'DRIVING_LICENSE', 'MH-12-2021-009876'),
    ('GST-100004', 'Sneha Iyer', '+91-9884044455', 'sneha.iyer@example.com', '91 Anna Nagar, Chennai', 'PASSPORT', 'P-55210934'),
    ('GST-100005', 'Vikram Sharma', '+91-9811055566', 'vikram.sharma@example.com', '45 Connaught Place, New Delhi', 'NATIONAL_ID', 'NID-7781-3345');

-- Reservations (4: CHECKED_IN, CONFIRMED, CHECKED_OUT, CANCELLED)
INSERT INTO reservations (reservation_number, guest_id, room_id, check_in_date, check_out_date, guest_count, booking_status, total_amount) VALUES
    (
        'RES-2026-1001',
        (SELECT guest_id FROM guests WHERE guest_code = 'GST-100001'),
        (SELECT room_id FROM rooms WHERE room_number = '201'),
        DATE_SUB(CURDATE(), INTERVAL 1 DAY),
        DATE_ADD(CURDATE(), INTERVAL 2 DAY),
        2,
        'CHECKED_IN',
        11400.00
    ),
    (
        'RES-2026-1002',
        (SELECT guest_id FROM guests WHERE guest_code = 'GST-100002'),
        (SELECT room_id FROM rooms WHERE room_number = '301'),
        CURDATE(),
        DATE_ADD(CURDATE(), INTERVAL 3 DAY),
        2,
        'CONFIRMED',
        19500.00
    ),
    (
        'RES-2026-1003',
        (SELECT guest_id FROM guests WHERE guest_code = 'GST-100003'),
        (SELECT room_id FROM rooms WHERE room_number = '102'),
        DATE_SUB(CURDATE(), INTERVAL 3 DAY),
        CURDATE(),
        1,
        'CHECKED_OUT',
        6600.00
    ),
    (
        'RES-2026-1004',
        (SELECT guest_id FROM guests WHERE guest_code = 'GST-100004'),
        (SELECT room_id FROM rooms WHERE room_number = '203'),
        DATE_ADD(CURDATE(), INTERVAL 5 DAY),
        DATE_ADD(CURDATE(), INTERVAL 7 DAY),
        3,
        'CANCELLED',
        10400.00
    );

-- Housekeeping Tasks (3: PENDING, IN_PROGRESS, COMPLETED)
INSERT INTO housekeeping_tasks (room_id, reservation_id, task_date, task_type, assigned_to, task_status, remarks) VALUES
    (
        (SELECT room_id FROM rooms WHERE room_number = '102'),
        (SELECT reservation_id FROM reservations WHERE reservation_number = 'RES-2026-1003'),
        CURDATE(),
        'CHECKOUT_CLEANING',
        'Meena Rao',
        'PENDING',
        'Standard checkout turnover, linen replacement and bath sanitization.'
    ),
    (
        (SELECT room_id FROM rooms WHERE room_number = '302'),
        NULL,
        CURDATE(),
        'MAINTENANCE',
        'Suresh Patel',
        'IN_PROGRESS',
        'Air conditioning unit servicing and thermostat calibration.'
    ),
    (
        (SELECT room_id FROM rooms WHERE room_number = '101'),
        NULL,
        DATE_SUB(CURDATE(), INTERVAL 1 DAY),
        'DEEP_CLEANING',
        'Kavita Das',
        'COMPLETED',
        'Monthly deep clean completed and inspected.'
    );

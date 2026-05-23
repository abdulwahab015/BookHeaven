-- Run against bookstore_db if you already have data and only need working login passwords.
-- Admin: Admin123!  |  Demo users (alice, bob, sara): User123!
-- (Same bcrypt hashes as in schema.sql sample data.)

use bookstore_db;
go

update users set password = '$2a$10$FukipIqmK4UlQTxrjUDP8.TDpmrmP5tCR4TnJca9j6e7lJ4pu6Zve' where email = 'admin@bookstore.com';
update users set password = '$2a$10$YZzGyaeW6JAq1/H6g90XAOQKMhUvrRPX6hh9/a2Mpueq1WaawIjg.' where email in ('alice@example.com', 'bob@example.com', 'sara@example.com');
go

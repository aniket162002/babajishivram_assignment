-- Event Management Portal SQL Dump
-- Generated at 2026-12-30T14:09:53.883Z
-- Note: Primary SQLite database file is located at backend/prisma/dev.db

-- Users
INSERT INTO User (id, username, email, fullName, passwordHash, role, timezone, createdAt, updatedAt) VALUES (1, 'admin', 'admin@babajishivram.com', 'Portal Administrator', '$2a$10$zj1JI1AG5DnQmMI14O2mdehu44mDsaxNNKU7jtGiHHtHOa6R.oklK', 'ADMIN', 'Asia/Kolkata', '2026-12-30T14:09:52.329Z', '2026-12-30T14:09:52.329Z');
INSERT INTO User (id, username, email, fullName, passwordHash, role, timezone, createdAt, updatedAt) VALUES (2, 'usera', 'usera@example.com', 'Aarav Sharma', '$2a$10$Gfs/E4UU7OrVEp8I.08UVOq24oc0lN1hd5MIT4mYpSMmT2oXfavxK', 'USER', 'Asia/Kolkata', '2026-12-30T14:09:52.347Z', '2026-12-30T14:09:52.347Z');
INSERT INTO User (id, username, email, fullName, passwordHash, role, timezone, createdAt, updatedAt) VALUES (3, 'userb', 'userb@example.com', 'Sophia Miller', '$2a$10$Gfs/E4UU7OrVEp8I.08UVOq24oc0lN1hd5MIT4mYpSMmT2oXfavxK', 'USER', 'America/New_York', '2026-12-30T14:09:52.356Z', '2026-12-30T14:09:52.356Z');

-- Categories
INSERT INTO Category (id, name, slug, description, parentId, createdAt, updatedAt) VALUES (1, 'Technology', 'technology', 'Tech conferences, meetups, and workshops', NULL, '2026-12-30T14:09:52.363Z', '2026-12-30T14:09:52.363Z');
INSERT INTO Category (id, name, slug, description, parentId, createdAt, updatedAt) VALUES (2, 'Software Engineering', 'software-engineering', 'Backend, frontend, and architecture sessions', 1, '2026-12-30T14:09:52.368Z', '2026-12-30T14:09:52.368Z');
INSERT INTO Category (id, name, slug, description, parentId, createdAt, updatedAt) VALUES (3, 'Node.js & APIs', 'nodejs-apis', 'REST, GraphQL, real-time sockets, and performance', 2, '2026-12-30T14:09:52.375Z', '2026-12-30T14:09:52.375Z');
INSERT INTO Category (id, name, slug, description, parentId, createdAt, updatedAt) VALUES (4, 'Logistics & Supply Chain', 'logistics-supply-chain', 'Freight forwarding, customs, and warehousing events', NULL, '2026-12-30T14:09:52.381Z', '2026-12-30T14:09:52.381Z');
INSERT INTO Category (id, name, slug, description, parentId, createdAt, updatedAt) VALUES (5, 'Maritime & Freight', 'maritime-freight', 'Port operations, shipping corridors, and trade expos', 4, '2026-12-30T14:09:52.388Z', '2026-12-30T14:09:52.388Z');
INSERT INTO Category (id, name, slug, description, parentId, createdAt, updatedAt) VALUES (6, 'Customs & Compliance', 'customs-compliance', 'Regulatory updates and international trade compliance', 4, '2026-12-30T14:09:52.394Z', '2026-12-30T14:09:52.394Z');

-- Events
INSERT INTO Event (id, title, description, publishAt, categoryId, createdById, isDeleted, deletedAt, createdAt, updatedAt) VALUES (1, 'Global Logistics Summit 2026', 'Annual flagship summit bringing together freight forwarders, port authorities, and digital supply chain leaders to discuss automation, customs digitization, and sustainable corridors.', '2026-12-28T14:09:52.400Z', 4, 1, 0, NULL, '2026-12-30T14:09:52.404Z', '2026-12-30T14:09:52.404Z');
INSERT INTO Event (id, title, description, publishAt, categoryId, createdById, isDeleted, deletedAt, createdAt, updatedAt) VALUES (2, 'Node.js & Real-Time Architecture Meetup', 'Deep dive into building single-session authentication with Socket.IO, Prisma ORM optimization, rate limiting, and multi-timezone event scheduling in production Node.js apps.', '2026-12-30T08:09:52.400Z', 3, 2, 0, NULL, '2026-12-30T14:09:52.411Z', '2026-12-30T14:09:52.411Z');
INSERT INTO Event (id, title, description, publishAt, categoryId, createdById, isDeleted, deletedAt, createdAt, updatedAt) VALUES (3, 'Maritime Trade & Smart Port Expo 2027', 'Upcoming international expo showcasing IoT container tracking, AI vessel routing, and automated customs clearance. Scheduled to publish automatically in the future.', '2027-01-02T14:09:52.400Z', 5, 3, 0, NULL, '2026-12-30T14:09:52.419Z', '2026-12-30T14:09:52.419Z');
INSERT INTO Event (id, title, description, publishAt, categoryId, createdById, isDeleted, deletedAt, createdAt, updatedAt) VALUES (4, 'API Security & Rate Limiting Workshop', 'Hands-on workshop covering JWT rotation, session revocation, Zod schema validation, and protecting authentication endpoints against brute-force attacks.', '2026-12-31T02:09:52.400Z', 2, 2, 0, NULL, '2026-12-30T14:09:52.424Z', '2026-12-30T14:09:52.424Z');

-- EventMedia
INSERT INTO EventMedia (id, eventId, fileName, originalName, filePath, mimeType, sizeBytes, createdAt) VALUES (1, 1, 'sample-logistics-summit.svg', 'sample-logistics-summit.svg', '/uploads/sample-logistics-summit.svg', 'image/svg+xml', 854, '2026-12-30T14:09:52.404Z');
INSERT INTO EventMedia (id, eventId, fileName, originalName, filePath, mimeType, sizeBytes, createdAt) VALUES (2, 1, 'sample-warehouse-tour.svg', 'sample-warehouse-tour.svg', '/uploads/sample-warehouse-tour.svg', 'image/svg+xml', 849, '2026-12-30T14:09:52.404Z');
INSERT INTO EventMedia (id, eventId, fileName, originalName, filePath, mimeType, sizeBytes, createdAt) VALUES (3, 2, 'sample-tech-meetup.svg', 'sample-tech-meetup.svg', '/uploads/sample-tech-meetup.svg', 'image/svg+xml', 853, '2026-12-30T14:09:52.411Z');
INSERT INTO EventMedia (id, eventId, fileName, originalName, filePath, mimeType, sizeBytes, createdAt) VALUES (4, 2, 'sample-workshop.svg', 'sample-workshop.svg', '/uploads/sample-workshop.svg', 'image/svg+xml', 847, '2026-12-30T14:09:52.411Z');
INSERT INTO EventMedia (id, eventId, fileName, originalName, filePath, mimeType, sizeBytes, createdAt) VALUES (5, 3, 'sample-upcoming-expo.svg', 'sample-upcoming-expo.svg', '/uploads/sample-upcoming-expo.svg', 'image/svg+xml', 857, '2026-12-30T14:09:52.419Z');
INSERT INTO EventMedia (id, eventId, fileName, originalName, filePath, mimeType, sizeBytes, createdAt) VALUES (6, 4, 'sample-workshop.svg', 'sample-workshop.svg', '/uploads/sample-workshop.svg', 'image/svg+xml', 847, '2026-12-30T14:09:52.424Z');

const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');

const prisma = new PrismaClient();

// Minimal valid SVG placeholder images stored in uploads/ so seeded events have real media
function ensureSampleImages() {
  const uploadsDir = path.join(__dirname, '..', 'uploads');
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }

  const samples = [
    {
      fileName: 'sample-logistics-summit.svg',
      title: 'Global Logistics Summit 2026',
      accent: '#2563eb',
      bg: '#eff6ff',
    },
    {
      fileName: 'sample-warehouse-tour.svg',
      title: 'Smart Warehouse Keynote',
      accent: '#0d9488',
      bg: '#f0fdfa',
    },
    {
      fileName: 'sample-tech-meetup.svg',
      title: 'Node.js Architecture Meetup',
      accent: '#7c3aed',
      bg: '#f5f3ff',
    },
    {
      fileName: 'sample-upcoming-expo.svg',
      title: 'Maritime Trade Expo (Scheduled)',
      accent: '#d97706',
      bg: '#fffbeb',
    },
    {
      fileName: 'sample-workshop.svg',
      title: 'API Security Workshop',
      accent: '#059669',
      bg: '#ecfdf5',
    },
  ];

  const meta = [];
  for (const s of samples) {
    const fullPath = path.join(uploadsDir, s.fileName);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450" viewBox="0 0 800 450">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${s.bg}"/>
      <stop offset="100%" stop-color="#ffffff"/>
    </linearGradient>
  </defs>
  <rect width="800" height="450" fill="url(#g)"/>
  <circle cx="700" cy="80" r="110" fill="${s.accent}" opacity="0.12"/>
  <circle cx="100" cy="390" r="140" fill="${s.accent}" opacity="0.08"/>
  <rect x="64" y="130" width="72" height="8" rx="4" fill="${s.accent}"/>
  <text x="64" y="210" font-family="system-ui, -apple-system, sans-serif" font-size="38" font-weight="700" fill="#0f172a">${s.title}</text>
  <text x="64" y="255" font-family="system-ui, -apple-system, sans-serif" font-size="20" fill="#475569">Event Management Portal · Demo Media Asset</text>
</svg>`;
    fs.writeFileSync(fullPath, svg, 'utf8');
    meta.push({
      fileName: s.fileName,
      originalName: s.fileName,
      filePath: `/uploads/${s.fileName}`,
      mimeType: 'image/svg+xml',
      sizeBytes: Buffer.byteLength(svg, 'utf8'),
    });
  }
  return meta;
}

async function main() {
  console.log('Seeding database...');
  const sampleMedia = ensureSampleImages();

  // Users
  const adminPasswordHash = await bcrypt.hash('Admin@123', 10);
  const userPasswordHash = await bcrypt.hash('User@123', 10);

  const admin = await prisma.user.upsert({
    where: { username: 'admin' },
    update: {},
    create: {
      username: 'admin',
      email: 'admin@babajishivram.com',
      fullName: 'Portal Administrator',
      passwordHash: adminPasswordHash,
      role: 'ADMIN',
      timezone: 'Asia/Kolkata',
    },
  });

  const userA = await prisma.user.upsert({
    where: { username: 'usera' },
    update: {},
    create: {
      username: 'usera',
      email: 'usera@example.com',
      fullName: 'Aarav Sharma',
      passwordHash: userPasswordHash,
      role: 'USER',
      timezone: 'Asia/Kolkata',
    },
  });

  const userB = await prisma.user.upsert({
    where: { username: 'userb' },
    update: {},
    create: {
      username: 'userb',
      email: 'userb@example.com',
      fullName: 'Sophia Miller',
      passwordHash: userPasswordHash,
      role: 'USER',
      timezone: 'America/New_York',
    },
  });

  // Nested Categories
  const tech = await prisma.category.upsert({
    where: { slug: 'technology' },
    update: {},
    create: {
      name: 'Technology',
      slug: 'technology',
      description: 'Tech conferences, meetups, and workshops',
    },
  });

  const software = await prisma.category.upsert({
    where: { slug: 'software-engineering' },
    update: {},
    create: {
      name: 'Software Engineering',
      slug: 'software-engineering',
      description: 'Backend, frontend, and architecture sessions',
      parentId: tech.id,
    },
  });

  const nodejs = await prisma.category.upsert({
    where: { slug: 'nodejs-apis' },
    update: {},
    create: {
      name: 'Node.js & APIs',
      slug: 'nodejs-apis',
      description: 'REST, GraphQL, real-time sockets, and performance',
      parentId: software.id,
    },
  });

  const logistics = await prisma.category.upsert({
    where: { slug: 'logistics-supply-chain' },
    update: {},
    create: {
      name: 'Logistics & Supply Chain',
      slug: 'logistics-supply-chain',
      description: 'Freight forwarding, customs, and warehousing events',
    },
  });

  const maritime = await prisma.category.upsert({
    where: { slug: 'maritime-freight' },
    update: {},
    create: {
      name: 'Maritime & Freight',
      slug: 'maritime-freight',
      description: 'Port operations, shipping corridors, and trade expos',
      parentId: logistics.id,
    },
  });

  await prisma.category.upsert({
    where: { slug: 'customs-compliance' },
    update: {},
    create: {
      name: 'Customs & Compliance',
      slug: 'customs-compliance',
      description: 'Regulatory updates and international trade compliance',
      parentId: logistics.id,
    },
  });

  // Only seed sample events if none exist yet
  const existingEventsCount = await prisma.event.count();
  if (existingEventsCount === 0) {
    const now = Date.now();
    const hour = 3600 * 1000;
    const day = 24 * hour;

    await prisma.event.create({
      data: {
        title: 'Global Logistics Summit 2026',
        description:
          'Annual flagship summit bringing together freight forwarders, port authorities, and digital supply chain leaders to discuss automation, customs digitization, and sustainable corridors.',
        publishAt: new Date(now - 2 * day), // Published
        categoryId: logistics.id,
        createdById: admin.id,
        media: {
          create: [sampleMedia[0], sampleMedia[1]],
        },
      },
    });

    await prisma.event.create({
      data: {
        title: 'Node.js & Real-Time Architecture Meetup',
        description:
          'Deep dive into building single-session authentication with Socket.IO, Prisma ORM optimization, rate limiting, and multi-timezone event scheduling in production Node.js apps.',
        publishAt: new Date(now - 6 * hour), // Published
        categoryId: nodejs.id,
        createdById: userA.id,
        media: {
          create: [sampleMedia[2], sampleMedia[4]],
        },
      },
    });

    await prisma.event.create({
      data: {
        title: 'Maritime Trade & Smart Port Expo 2027',
        description:
          'Upcoming international expo showcasing IoT container tracking, AI vessel routing, and automated customs clearance. Scheduled to publish automatically in the future.',
        publishAt: new Date(now + 3 * day), // NOT Published (future)
        categoryId: maritime.id,
        createdById: userB.id,
        media: {
          create: [sampleMedia[3]],
        },
      },
    });

    await prisma.event.create({
      data: {
        title: 'API Security & Rate Limiting Workshop',
        description:
          'Hands-on workshop covering JWT rotation, session revocation, Zod schema validation, and protecting authentication endpoints against brute-force attacks.',
        publishAt: new Date(now + 12 * hour), // NOT Published (future)
        categoryId: software.id,
        createdById: userA.id,
        media: {
          create: [sampleMedia[4]],
        },
      },
    });
  }

  console.log('Seed complete!');
  console.log('Demo Accounts:');
  console.log('  Admin:  username="admin"  password="Admin@123"');
  console.log('  User A: username="usera"  password="User@123"');
  console.log('  User B: username="userb"  password="User@123"');
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

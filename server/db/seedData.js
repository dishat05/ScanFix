import crypto from 'crypto';
import {
  ADMIN_LOGIN_ID,
  ADMIN_LOGIN_PASSWORD,
  FLOOR_LABELS,
  SLA_HOURS_BY_SEVERITY,
  TEAM_LABELS,
} from '../config.js';

function hashPassword(password) {
  const salt = crypto.randomBytes(12).toString('hex');
  const derived = crypto.scryptSync(password, salt, 32).toString('hex');
  return `${salt}:${derived}`;
}

function hoursAgo(h) {
  return new Date(Date.now() - h * 3600 * 1000).toISOString();
}

function hoursFromNow(h) {
  return new Date(Date.now() + h * 3600 * 1000).toISOString();
}

function fixedDate(iso) {
  return new Date(iso).toISOString();
}

/**
 * Exact 9-floor Dr. Bmn College Of Home Science layout:
 * - 4 Lifts (2 Front, 2 Back)
 * - 3 Washrooms on EACH floor (27 total)
 * - 1st Floor: Junior College HMN
 * - 2nd Floor: B.Sc Home Science + Common Room + Sports Room
 * - 3rd Floor: Nutrition
 * - 4th Floor: Textile
 * - 5th Floor: BCA / BSc-IT (+ 4 Labs)
 * - 6th Floor: Law, Polytechnic (+ 1 Seminar Room)
 * - 7th Floor: Nursing
 * - 8th Floor: Library
 * - 9th Floor: Human Development
 */
function buildBmnBuildingRooms() {
  const rooms = [];

  // 4 Lifts (2 Front + 2 Back)
  const lifts = [
    { id: 'lift-front-1', qr: 'BMN-LFT-F1', num: 'L-F1', name: 'Front Lift 1 (All Floors)' },
    { id: 'lift-front-2', qr: 'BMN-LFT-F2', num: 'L-F2', name: 'Front Lift 2 (All Floors)' },
    { id: 'lift-back-1', qr: 'BMN-LFT-B1', num: 'L-B1', name: 'Back Lift 1 (All Floors)' },
    { id: 'lift-back-2', qr: 'BMN-LFT-B2', num: 'L-B2', name: 'Back Lift 2 (All Floors)' },
  ];
  for (const l of lifts) {
    rooms.push({
      id: l.id,
      qrCodeId: l.qr,
      block: 'Main Building',
      floor: 'All Floors (Lifts)',
      floorNumber: 0,
      department: 'Shared',
      roomNumber: l.num,
      roomName: l.name,
      roomType: 'Lift',
      assets: ['Lift Motor', 'Door Sensor', 'Floor Buttons', 'Emergency Intercom', 'Cabin Light'],
    });
  }

  const floorConfigs = {
    1: { dept: 'Junior College HMN', classrooms: 7 },
    2: { dept: 'B.Sc Home Science', classrooms: 7 },
    3: { dept: 'Nutrition', classrooms: 7 },
    4: { dept: 'Textile', classrooms: 7 },
    5: { dept: 'BCA / BSc-IT', classrooms: 7 },
    6: { depts: ['Law', 'Polytechnic'], classrooms: 8 },
    7: { dept: 'Nursing', classrooms: 7 },
    8: { dept: 'Library', classrooms: 0 },
    9: { dept: 'Human Development', classrooms: 7 },
  };

  for (let f = 1; f <= 9; f++) {
    const floorLabel = FLOOR_LABELS[f];
    const cfg = floorConfigs[f];

    // 3 Washrooms on EACH floor
    for (let w = 1; w <= 3; w++) {
      rooms.push({
        id: `room-${f}f-wr${w}`,
        qrCodeId: `BMN-${f}F-WR${w}`,
        block: 'Main Building',
        floor: floorLabel,
        floorNumber: f,
        department: 'Shared',
        roomNumber: `${f}W${w}`,
        roomName: `Floor ${f} Washroom ${w}`,
        roomType: 'Washroom',
        assets: ['Wash Basin Pipe', 'Flush Cistern', 'Tap Faucet', 'Soap Dispenser', 'Exhaust Fan'],
      });
    }

    // Classrooms on each floor
    for (let c = 1; c <= cfg.classrooms; c++) {
      const dept = cfg.depts ? cfg.depts[(c - 1) % cfg.depts.length] : cfg.dept;
      const roomNum = `${f}0${c}`;
      rooms.push({
        id: `room-${roomNum}`,
        qrCodeId: `BMN-${f}F-${roomNum}`,
        block: 'Main Building',
        floor: floorLabel,
        floorNumber: f,
        department: dept,
        roomNumber: roomNum,
        roomName: `${dept} Classroom ${roomNum}`,
        roomType: 'Classroom',
        assets: ['Projector', 'Ceiling Fans', 'Tube Lights', 'Lecture Desks', 'Wi-Fi AP'],
      });
    }

    // Floor 2 special rooms: Common Room & Sports Room
    if (f === 2) {
      rooms.push(
        {
          id: 'room-2f-common',
          qrCodeId: 'BMN-2F-COM',
          block: 'Main Building',
          floor: floorLabel,
          floorNumber: 2,
          department: 'B.Sc Home Science',
          roomNumber: '2CR',
          roomName: 'Common Room (2nd Floor)',
          roomType: 'Common Room',
          assets: ['Seating Sofas', 'Ceiling Fans', 'Charging Sockets', 'LED Lights', 'Drinking Water'],
        },
        {
          id: 'room-2f-sports',
          qrCodeId: 'BMN-2F-SPT',
          block: 'Main Building',
          floor: floorLabel,
          floorNumber: 2,
          department: 'B.Sc Home Science',
          roomNumber: '2SR',
          roomName: 'Sports Room (2nd Floor)',
          roomType: 'Sports Room',
          assets: ['Equipment Lockers', 'Table Tennis Board', 'Ventilation Fans', 'Flooring Mat', 'Lighting'],
        }
      );
    }

    // Floor 5: 4 Labs (BCA / BSc-IT)
    if (f === 5) {
      const labs = [
        { id: 'room-5f-lab1', qr: 'BMN-5F-LAB1', num: '5L1', name: 'Computer Lab 1 (BCA / BSc-IT)' },
        { id: 'room-5f-lab2', qr: 'BMN-5F-LAB2', num: '5L2', name: 'Computer Lab 2 (BCA / BSc-IT)' },
        { id: 'room-5f-lab3', qr: 'BMN-5F-LAB3', num: '5L3', name: 'Programming Lab 3 (BCA / BSc-IT)' },
        { id: 'room-5f-lab4', qr: 'BMN-5F-LAB4', num: '5L4', name: 'Networking & IT Lab 4 (BCA / BSc-IT)' },
      ];
      for (const lab of labs) {
        rooms.push({
          id: lab.id,
          qrCodeId: lab.qr,
          block: 'Main Building',
          floor: floorLabel,
          floorNumber: 5,
          department: 'BCA / BSc-IT',
          roomNumber: lab.num,
          roomName: lab.name,
          roomType: 'Lab',
          assets: ['Workstations', 'Wi-Fi Router', 'UPS Rack', 'Split AC', 'Projector'],
        });
      }
    }

    // Floor 6: 1 Seminar Room (Law & Polytechnic)
    if (f === 6) {
      rooms.push({
        id: 'room-6f-sem1',
        qrCodeId: 'BMN-6F-SEM1',
        block: 'Main Building',
        floor: floorLabel,
        floorNumber: 6,
        department: 'Shared',
        roomNumber: '6SR',
        roomName: 'Seminar Room (6th Floor)',
        roomType: 'Seminar Room',
        assets: ['Dual Split AC', 'Stage Projector', 'PA Audio System', 'Seating Rows', 'Stage Lights'],
      });
    }

    // Floor 8: Library
    if (f === 8) {
      rooms.push(
        {
          id: 'room-8f-lib1',
          qrCodeId: 'BMN-8F-LIB1',
          block: 'Main Building',
          floor: floorLabel,
          floorNumber: 8,
          department: 'Library',
          roomNumber: '8LIB',
          roomName: 'Central Library (8th Floor)',
          roomType: 'Library',
          assets: ['Reading Chairs', 'Wi-Fi AP', 'Central AC', 'Power Strips', 'LED Lights'],
        },
        {
          id: 'room-8f-lib2',
          qrCodeId: 'BMN-8F-LIB2',
          block: 'Main Building',
          floor: floorLabel,
          floorNumber: 8,
          department: 'Library',
          roomNumber: '8RD',
          roomName: 'Library Reading Hall (8th Floor)',
          roomType: 'Library',
          assets: ['Study Desks', 'Book Racks', 'Ceiling Fans', 'Lighting', 'Charging Ports'],
        }
      );
    }
  }

  return rooms;
}

export function buildSeedDatabase() {
  const adminHash = hashPassword(ADMIN_LOGIN_PASSWORD);
  const demoUserHash = hashPassword('unused-passwordless-email-account');

  const users = [
    {
      id: 'usr-admin-bmn',
      name: 'BMN College Admin',
      email: ADMIN_LOGIN_ID,
      passwordHash: adminHash,
      role: 'admin',
      subRole: 'admin',
      department: 'All',
      isSuperAdmin: true,
      active: true,
      createdAt: fixedDate('2026-09-01T09:00:00+05:30'),
    },
    {
      id: 'usr-student-1',
      name: 'Disha More',
      email: 'disha.more@gmail.com',
      passwordHash: demoUserHash,
      role: 'user',
      subRole: 'student',
      active: true,
      createdAt: fixedDate('2026-10-02T10:00:00+05:30'),
    },
    {
      id: 'usr-student-2',
      name: 'Ashwini Pardhi',
      email: 'ashwini.pardhi@gmail.com',
      passwordHash: demoUserHash,
      role: 'user',
      subRole: 'student',
      active: true,
      createdAt: fixedDate('2026-10-05T10:00:00+05:30'),
    },
  ];

  const rooms = buildBmnBuildingRooms();

  const tickets = [
    // DECEMBER 2026
    {
      id: 'tkt-dec-1',
      ticketCode: 'SFX-3041',
      roomId: 'room-5f-lab1',
      qrCodeId: 'BMN-5F-LAB1',
      block: 'Main Building',
      floor: FLOOR_LABELS[5],
      department: 'BCA / BSc-IT',
      roomName: 'Computer Lab 1 (BCA / BSc-IT)',
      reporterId: 'usr-student-1',
      reporterName: 'Disha More',
      reporterEmail: 'disha.more@gmail.com',
      submittedVia: 'qr_public',
      note: 'Main Wi-Fi router showing red LOS light in 5th floor Computer Lab 1. Practical systems disconnected.',
      category: 'IT',
      severity: 'Critical',
      status: 'Assigned',
      assignedTeam: TEAM_LABELS.IT,
      assignedStaffName: 'IT Support Team',
      beforePhotoUrl: '/uploads/demo-wifi-before.svg',
      afterPhotoUrl: null,
      closureNote: null,
      aiTriage: {
        provider: 'Gemini 1.5 Flash Multimodal API',
        isSpam: false,
        category: 'IT',
        severity: 'Critical',
        confidence: 0.96,
        summary: 'Critical Wi-Fi outage in 5th floor Computer Lab 1.',
        detectedAssets: ['Wi-Fi Router'],
        recommendedAction: 'Replace optical patch cord and restore connectivity.',
        visionAnalyzed: true,
      },
      slaHours: SLA_HOURS_BY_SEVERITY.Critical,
      slaDueAt: hoursAgo(0.8),
      escalated: true,
      escalatedAt: hoursAgo(0.6),
      upvotes: 6,
      upvotedBy: ['usr-student-1'],
      duplicateCount: 3,
      duplicates: [
        { reporterName: 'Anonymous QR Scan', note: 'No Wi-Fi in 5F Lab 1.', mergedAt: hoursAgo(2.2), similarity: 0.91 },
        { reporterName: 'Sneha Sawant', note: 'Router blinking red in Computer Lab 1.', mergedAt: hoursAgo(1.7), similarity: 0.93 },
      ],
      createdAt: hoursAgo(2.8),
      assignedAt: hoursAgo(2.4),
      resolvedAt: null,
      updatedAt: hoursAgo(0.6),
    },
    {
      id: 'tkt-dec-2',
      ticketCode: 'SFX-3042',
      roomId: 'lift-front-1',
      qrCodeId: 'BMN-LFT-F1',
      block: 'Main Building',
      floor: 'All Floors (Lifts)',
      department: 'Shared',
      roomName: 'Front Lift 1 (All Floors)',
      reporterId: 'usr-student-2',
      reporterName: 'Ashwini Pardhi',
      reporterEmail: 'ashwini.pardhi@gmail.com',
      submittedVia: 'qr_public',
      note: 'Front Lift 1 door sensor stuck on Floor 4 and floor display flickering.',
      category: 'Electrical',
      severity: 'Critical',
      status: 'Reported',
      assignedTeam: TEAM_LABELS.Electrical,
      assignedStaffName: 'Lift AMC Team',
      beforePhotoUrl: '/uploads/demo-light-before.svg',
      afterPhotoUrl: null,
      closureNote: null,
      aiTriage: {
        provider: 'Gemini 1.5 Flash Multimodal API',
        isSpam: false,
        category: 'Electrical',
        severity: 'Critical',
        confidence: 0.95,
        summary: 'Front Lift 1 door sensor fault — safety priority.',
        detectedAssets: ['Door Sensor'],
        recommendedAction: 'Call Lift AMC technician immediately.',
        visionAnalyzed: true,
      },
      slaHours: SLA_HOURS_BY_SEVERITY.Critical,
      slaDueAt: hoursFromNow(1.1),
      escalated: false,
      escalatedAt: null,
      upvotes: 9,
      upvotedBy: ['usr-student-2'],
      duplicateCount: 2,
      duplicates: [],
      createdAt: hoursAgo(0.9),
      assignedAt: null,
      resolvedAt: null,
      updatedAt: hoursAgo(0.9),
    },
    {
      id: 'tkt-dec-3',
      ticketCode: 'SFX-3043',
      roomId: 'room-2f-common',
      qrCodeId: 'BMN-2F-COM',
      block: 'Main Building',
      floor: FLOOR_LABELS[2],
      department: 'B.Sc Home Science',
      roomName: 'Common Room (2nd Floor)',
      reporterId: 'usr-student-1',
      reporterName: 'Disha More',
      reporterEmail: 'disha.more@gmail.com',
      submittedVia: 'qr_public',
      note: 'Two ceiling fans not working in 2nd Floor Common Room.',
      category: 'Electrical',
      severity: 'Medium',
      status: 'Resolved',
      assignedTeam: TEAM_LABELS.Electrical,
      assignedStaffName: 'Electrical Maintenance',
      beforePhotoUrl: '/uploads/demo-light-before.svg',
      afterPhotoUrl: '/uploads/demo-clean-after.svg',
      closureNote: 'Replaced faulty fan regulators and verified speed control.',
      aiTriage: { provider: 'ScanFix AI Heuristic Engine', isSpam: false, category: 'Electrical', severity: 'Medium', confidence: 0.92, summary: 'Ceiling fan fault in 2F Common Room.', detectedAssets: ['Ceiling Fans'], recommendedAction: 'Check regulators.', visionAnalyzed: true },
      slaHours: 24,
      slaDueAt: fixedDate('2026-12-08T18:00:00+05:30'),
      escalated: false,
      upvotes: 5,
      upvotedBy: ['usr-student-1'],
      duplicateCount: 1,
      duplicates: [],
      createdAt: fixedDate('2026-12-08T11:30:00+05:30'),
      assignedAt: fixedDate('2026-12-08T12:15:00+05:30'),
      resolvedAt: fixedDate('2026-12-08T16:40:00+05:30'),
      updatedAt: fixedDate('2026-12-08T16:40:00+05:30'),
    },
    {
      id: 'tkt-dec-4',
      ticketCode: 'SFX-3044',
      roomId: 'room-8f-lib1',
      qrCodeId: 'BMN-8F-LIB1',
      block: 'Main Building',
      floor: FLOOR_LABELS[8],
      department: 'Library',
      roomName: 'Central Library (8th Floor)',
      reporterId: 'usr-student-2',
      reporterName: 'Ashwini Pardhi',
      reporterEmail: 'ashwini.pardhi@gmail.com',
      submittedVia: 'qr_public',
      note: '3 reading chairs wobbly in 8th Floor Central Library.',
      category: 'Furniture',
      severity: 'Medium',
      status: 'Resolved',
      assignedTeam: TEAM_LABELS.Furniture,
      assignedStaffName: 'Carpentry Team',
      beforePhotoUrl: '/uploads/demo-chair-before.svg',
      afterPhotoUrl: '/uploads/demo-clean-after.svg',
      closureNote: 'Tightened chair joints and replaced damaged armrests.',
      aiTriage: { provider: 'ScanFix AI Heuristic Engine', isSpam: false, category: 'Furniture', severity: 'Medium', confidence: 0.89, summary: 'Reading chair repairs in 8th Floor Library.', detectedAssets: ['Reading Chairs'], recommendedAction: 'Tighten fasteners.', visionAnalyzed: true },
      slaHours: 24,
      slaDueAt: fixedDate('2026-12-12T17:00:00+05:30'),
      escalated: false,
      upvotes: 4,
      upvotedBy: ['usr-student-2'],
      duplicateCount: 0,
      duplicates: [],
      createdAt: fixedDate('2026-12-11T11:00:00+05:30'),
      assignedAt: fixedDate('2026-12-11T13:00:00+05:30'),
      resolvedAt: fixedDate('2026-12-12T11:20:00+05:30'),
      updatedAt: fixedDate('2026-12-12T11:20:00+05:30'),
    },
    {
      id: 'tkt-dec-5',
      ticketCode: 'SFX-3045',
      roomId: 'room-6f-sem1',
      qrCodeId: 'BMN-6F-SEM1',
      block: 'Main Building',
      floor: FLOOR_LABELS[6],
      department: 'Shared',
      roomName: 'Seminar Room (6th Floor)',
      reporterId: 'usr-student-1',
      reporterName: 'Disha More',
      reporterEmail: 'disha.more@gmail.com',
      submittedVia: 'qr_public',
      note: '6th Floor Seminar Room AC showing E4 error and dripping water.',
      category: 'Electrical',
      severity: 'High',
      status: 'Resolved',
      assignedTeam: TEAM_LABELS.Electrical,
      assignedStaffName: 'AC Maintenance Team',
      beforePhotoUrl: '/uploads/demo-ac-before.svg',
      afterPhotoUrl: '/uploads/demo-ac-after.svg',
      closureNote: 'Cleared condensate drain pipe and replaced coil sensor.',
      aiTriage: { provider: 'Gemini 1.5 Flash Multimodal API', isSpam: false, category: 'Electrical', severity: 'High', confidence: 0.94, summary: 'AC fault in 6th Floor Seminar Room.', detectedAssets: ['Dual Split AC'], recommendedAction: 'Service AC sensor.', visionAnalyzed: true },
      slaHours: 6,
      slaDueAt: fixedDate('2026-12-14T18:00:00+05:30'),
      escalated: false,
      upvotes: 5,
      upvotedBy: ['usr-student-1'],
      duplicateCount: 1,
      duplicates: [],
      createdAt: fixedDate('2026-12-14T11:00:00+05:30'),
      assignedAt: fixedDate('2026-12-14T11:45:00+05:30'),
      resolvedAt: fixedDate('2026-12-14T15:30:00+05:30'),
      updatedAt: fixedDate('2026-12-14T15:30:00+05:30'),
    },
    {
      id: 'tkt-dec-6',
      ticketCode: 'SFX-3046',
      roomId: 'room-2f-sports',
      qrCodeId: 'BMN-2F-SPT',
      block: 'Main Building',
      floor: FLOOR_LABELS[2],
      department: 'B.Sc Home Science',
      roomName: 'Sports Room (2nd Floor)',
      reporterId: null,
      reporterName: 'Anonymous QR Scan',
      reporterEmail: '',
      submittedVia: 'qr_public',
      note: 'Equipment locker hinge broken in 2nd Floor Sports Room.',
      category: 'Furniture',
      severity: 'Low',
      status: 'Reported',
      assignedTeam: TEAM_LABELS.Furniture,
      assignedStaffName: 'Carpentry Team',
      beforePhotoUrl: '/uploads/demo-chair-before.svg',
      afterPhotoUrl: null,
      closureNote: null,
      aiTriage: { provider: 'ScanFix AI Heuristic Engine', isSpam: false, category: 'Furniture', severity: 'Low', confidence: 0.88, summary: 'Broken locker hinge in 2F Sports Room.', detectedAssets: ['Equipment Lockers'], recommendedAction: 'Replace hinge bracket.', visionAnalyzed: true },
      slaHours: 48,
      slaDueAt: hoursFromNow(36),
      escalated: false,
      upvotes: 2,
      upvotedBy: [],
      duplicateCount: 0,
      duplicates: [],
      createdAt: hoursAgo(2.0),
      assignedAt: null,
      resolvedAt: null,
      updatedAt: hoursAgo(2.0),
    },
    {
      id: 'tkt-dec-7',
      ticketCode: 'SFX-3047',
      roomId: 'room-7f-wr2',
      qrCodeId: 'BMN-7F-WR2',
      block: 'Main Building',
      floor: FLOOR_LABELS[7],
      department: 'Shared',
      roomName: 'Floor 7 Washroom 2',
      reporterId: null,
      reporterName: 'Anonymous QR Scan',
      reporterEmail: '',
      submittedVia: 'qr_public',
      note: 'Wash basin tap leaking continuously in Floor 7 (Nursing) Washroom 2.',
      category: 'Plumbing',
      severity: 'High',
      status: 'Reported',
      assignedTeam: TEAM_LABELS.Plumbing,
      assignedStaffName: 'Plumbing Team',
      beforePhotoUrl: '/uploads/demo-pipe-before.svg',
      afterPhotoUrl: null,
      closureNote: null,
      aiTriage: { provider: 'ScanFix AI Heuristic Engine', isSpam: false, category: 'Plumbing', severity: 'High', confidence: 0.93, summary: 'Leaking tap in 7F Washroom 2.', detectedAssets: ['Tap Faucet'], recommendedAction: 'Replace tap washer.', visionAnalyzed: true },
      slaHours: 6,
      slaDueAt: hoursAgo(1.1),
      escalated: true,
      escalatedAt: hoursAgo(0.9),
      upvotes: 4,
      upvotedBy: [],
      duplicateCount: 1,
      duplicates: [],
      createdAt: hoursAgo(7.1),
      assignedAt: null,
      resolvedAt: null,
      updatedAt: hoursAgo(0.9),
    },

    // NOVEMBER 2026
    {
      id: 'tkt-nov-1',
      ticketCode: 'SFX-3021',
      roomId: 'room-301',
      qrCodeId: 'BMN-3F-301',
      block: 'Main Building',
      floor: FLOOR_LABELS[3],
      department: 'Nutrition',
      roomName: 'Nutrition Classroom 301',
      reporterId: 'usr-student-2',
      reporterName: 'Ashwini Pardhi',
      reporterEmail: 'ashwini.pardhi@gmail.com',
      submittedVia: 'qr_public',
      note: 'Projector blank screen in 3rd Floor Nutrition Classroom 301.',
      category: 'IT',
      severity: 'High',
      status: 'Resolved',
      assignedTeam: TEAM_LABELS.IT,
      assignedStaffName: 'IT Support Team',
      beforePhotoUrl: '/uploads/demo-projector-before.svg',
      afterPhotoUrl: '/uploads/demo-projector-after.svg',
      closureNote: 'Replaced HDMI cable and tested projection.',
      aiTriage: { provider: 'ScanFix AI Heuristic Engine', isSpam: false, category: 'IT', severity: 'High', confidence: 0.93, summary: 'Projector display fault.', detectedAssets: ['Projector'], recommendedAction: 'Check HDMI port.', visionAnalyzed: true },
      slaHours: 6,
      slaDueAt: fixedDate('2026-11-18T17:00:00+05:30'),
      escalated: false,
      upvotes: 4,
      upvotedBy: [],
      duplicateCount: 0,
      duplicates: [],
      createdAt: fixedDate('2026-11-18T10:00:00+05:30'),
      assignedAt: fixedDate('2026-11-18T11:00:00+05:30'),
      resolvedAt: fixedDate('2026-11-18T15:30:00+05:30'),
      updatedAt: fixedDate('2026-11-18T15:30:00+05:30'),
    },
    {
      id: 'tkt-nov-2',
      ticketCode: 'SFX-3022',
      roomId: 'room-402',
      qrCodeId: 'BMN-4F-402',
      block: 'Main Building',
      floor: FLOOR_LABELS[4],
      department: 'Textile',
      roomName: 'Textile Classroom 402',
      reporterId: 'usr-student-1',
      reporterName: 'Disha More',
      reporterEmail: 'disha.more@gmail.com',
      submittedVia: 'qr_public',
      note: 'Two tube lights flickering in 4th Floor Textile Classroom 402.',
      category: 'Electrical',
      severity: 'Medium',
      status: 'Resolved',
      assignedTeam: TEAM_LABELS.Electrical,
      assignedStaffName: 'Electrical Maintenance',
      beforePhotoUrl: '/uploads/demo-light-before.svg',
      afterPhotoUrl: '/uploads/demo-clean-after.svg',
      closureNote: 'Replaced LED batten lights.',
      aiTriage: { provider: 'ScanFix AI Heuristic Engine', isSpam: false, category: 'Electrical', severity: 'Medium', confidence: 0.9, summary: 'Lighting replacement in 4F Textile.', detectedAssets: ['Tube Lights'], recommendedAction: 'Replace LED tubes.', visionAnalyzed: true },
      slaHours: 24,
      slaDueAt: fixedDate('2026-11-24T17:00:00+05:30'),
      escalated: false,
      upvotes: 3,
      upvotedBy: [],
      duplicateCount: 0,
      duplicates: [],
      createdAt: fixedDate('2026-11-23T09:00:00+05:30'),
      assignedAt: fixedDate('2026-11-23T10:30:00+05:30'),
      resolvedAt: fixedDate('2026-11-24T15:00:00+05:30'),
      updatedAt: fixedDate('2026-11-24T15:00:00+05:30'),
    },

    // OCTOBER 2026
    {
      id: 'tkt-oct-1',
      ticketCode: 'SFX-3008',
      roomId: 'room-901',
      qrCodeId: 'BMN-9F-901',
      block: 'Main Building',
      floor: FLOOR_LABELS[9],
      department: 'Human Development',
      roomName: 'Human Development Classroom 901',
      reporterId: 'usr-student-1',
      reporterName: 'Disha More',
      reporterEmail: 'disha.more@gmail.com',
      submittedVia: 'qr_public',
      note: 'Wi-Fi signal weak in 9th Floor Human Development Classroom 901.',
      category: 'IT',
      severity: 'Medium',
      status: 'Resolved',
      assignedTeam: TEAM_LABELS.IT,
      assignedStaffName: 'IT Support Team',
      beforePhotoUrl: '/uploads/demo-wifi-before.svg',
      afterPhotoUrl: '/uploads/demo-projector-after.svg',
      closureNote: 'Re-positioned AP and tested 80 Mbps speed.',
      aiTriage: { provider: 'ScanFix AI Heuristic Engine', isSpam: false, category: 'IT', severity: 'Medium', confidence: 0.91, summary: 'Wi-Fi optimization on Floor 9.', detectedAssets: ['Wi-Fi AP'], recommendedAction: 'Check AP placement.', visionAnalyzed: true },
      slaHours: 24,
      slaDueAt: fixedDate('2026-10-18T18:00:00+05:30'),
      escalated: false,
      upvotes: 5,
      upvotedBy: [],
      duplicateCount: 1,
      duplicates: [],
      createdAt: fixedDate('2026-10-17T10:00:00+05:30'),
      assignedAt: fixedDate('2026-10-17T12:00:00+05:30'),
      resolvedAt: fixedDate('2026-10-18T15:30:00+05:30'),
      updatedAt: fixedDate('2026-10-18T15:30:00+05:30'),
    },
  ];

  const auditLogs = [
    {
      id: 'aud-1',
      ticketId: 'tkt-dec-1',
      action: 'TICKET_CREATED',
      actorName: 'Disha More',
      actorRole: 'public_qr',
      details: 'No-login QR scan BMN-5F-LAB1 (Floor 5 · BCA / BSc-IT Computer Lab 1).',
      createdAt: hoursAgo(2.8),
    },
    {
      id: 'aud-2',
      ticketId: 'tkt-dec-3',
      action: 'VERIFIED_CLOSURE',
      actorName: 'BMN College Admin',
      actorRole: 'admin',
      details: 'Closed with verified After proof photo.',
      createdAt: fixedDate('2026-12-08T16:40:00+05:30'),
    },
  ];

  const notifications = [
    {
      id: 'ntf-user-1',
      ticketId: 'tkt-dec-1',
      ticketCode: 'SFX-3041',
      department: 'BCA / BSc-IT',
      channel: 'Email',
      recipientEmail: 'disha.more@gmail.com',
      recipient: 'disha.more@gmail.com',
      eventType: 'STATUS_CHANGED',
      title: 'In Progress: SFX-3041 (5F Computer Lab 1)',
      message: 'Admin assigned your complaint in 5th Floor BCA/BSc-IT Lab 1 to IT Support Team.',
      status: 'Delivered',
      createdAt: hoursAgo(2.4),
    },
    {
      id: 'ntf-user-2',
      ticketId: 'tkt-dec-3',
      ticketCode: 'SFX-3043',
      department: 'B.Sc Home Science',
      channel: 'WhatsApp',
      recipientEmail: 'disha.more@gmail.com',
      recipient: 'disha.more@gmail.com',
      eventType: 'TICKET_RESOLVED',
      title: 'Resolved: SFX-3043 (2F Common Room)',
      message: 'Your fan complaint in 2nd Floor Common Room is resolved with proof photo.',
      status: 'Delivered',
      createdAt: fixedDate('2026-12-08T16:40:00+05:30'),
    },
    {
      id: 'ntf-user-3',
      ticketId: 'tkt-dec-4',
      ticketCode: 'SFX-3044',
      department: 'Library',
      channel: 'Email',
      recipientEmail: 'ashwini.pardhi@gmail.com',
      recipient: 'ashwini.pardhi@gmail.com',
      eventType: 'TICKET_RESOLVED',
      title: 'Resolved: SFX-3044 (8F Library)',
      message: 'Reading chairs repaired and verified with proof photo.',
      status: 'Delivered',
      createdAt: fixedDate('2026-12-12T11:20:00+05:30'),
    },
    {
      id: 'ntf-adm-1',
      ticketId: 'tkt-dec-1',
      ticketCode: 'SFX-3041',
      department: 'BCA / BSc-IT',
      channel: 'WhatsApp',
      recipientEmail: ADMIN_LOGIN_ID,
      recipient: 'BMN College Admin',
      eventType: 'SLA_OVERDUE_ESCALATION',
      title: 'SLA Breached: SFX-3041 (Floor 5 Lab 1)',
      message: 'Critical Wi-Fi router issue exceeded 2h SLA (3 duplicate reports merged).',
      status: 'Delivered',
      createdAt: hoursAgo(0.6),
    },
  ];

  return {
    users,
    rooms,
    tickets,
    auditLogs,
    notifications,
    meta: {
      college: 'Dr. Bmn College Of Home Science',
      floors: 9,
      washroomsPerFloor: 3,
      lifts: 4,
      seededAt: new Date().toISOString(),
    },
  };
}

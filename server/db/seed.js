import { initDb } from './store.js';

const db = initDb(true);
console.log(
  `[seed] ScanFix database reset with ${db.users.length} users, ${db.rooms.length} rooms, and ${db.tickets.length} tickets.`
);

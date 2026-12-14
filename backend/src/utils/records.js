const { httpError } = require('./validation');

function requireOwnedRecord(db, table, id, userId) {
  const allowedTables = new Set(['activities', 'exercises', 'water_records', 'sleep_records']);
  if (!allowedTables.has(table)) {
    throw new Error('Unsupported record table.');
  }
  const record = db.prepare(`SELECT id, user_id FROM ${table} WHERE id = ? AND user_id = ?`).get(id, userId);
  if (!record) {
    throw httpError(404, 'Record not found.');
  }
  return record;
}

module.exports = { requireOwnedRecord };

function httpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function requireBody(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw httpError(400, 'A JSON object is required.');
  }
  return body;
}

function requiredText(value, label, min, max) {
  if (typeof value !== 'string') {
    throw httpError(400, `${label} must be text.`);
  }
  const text = value.trim();
  if (text.length < min || text.length > max) {
    throw httpError(400, `${label} must be between ${min} and ${max} characters.`);
  }
  return text;
}

function passwordValue(value) {
  if (typeof value !== 'string' || value.length < 8 || Buffer.byteLength(value, 'utf8') > 72) {
    throw httpError(400, 'Password must be at least 8 characters and at most 72 UTF-8 bytes.');
  }
  return value;
}

function optionalText(value, label, max) {
  if (typeof value !== 'string') {
    throw httpError(400, `${label} must be text.`);
  }
  const text = value.trim();
  if (text.length > max) {
    throw httpError(400, `${label} must be at most ${max} characters.`);
  }
  return text;
}

function numberValue(value, label, min, max, integer) {
  if (value === '' || value === null || value === undefined || typeof value === 'boolean') {
    throw httpError(400, `${label} must be a number between ${min} and ${max}.`);
  }
  const number = Number(value);
  if (!Number.isFinite(number) || number < min || number > max || (integer && !Number.isInteger(number))) {
    throw httpError(400, `${label} must be a ${integer ? 'whole number' : 'number'} between ${min} and ${max}.`);
  }
  return number;
}

function optionalNullableNumber(value, label, min, max) {
  if (value === null || value === '') return null;
  return numberValue(value, label, min, max, false);
}

function validDate(value, label = 'Date') {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw httpError(400, `${label} must use YYYY-MM-DD format.`);
  }
  const parsed = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) {
    throw httpError(400, `${label} is not a valid calendar date.`);
  }
  return value;
}

function todayUtc() {
  return new Date().toISOString().slice(0, 10);
}

function notFutureDate(value, label = 'Date') {
  const date = validDate(value, label);
  const latestAllowed = new Date(`${todayUtc()}T00:00:00.000Z`);
  latestAllowed.setUTCDate(latestAllowed.getUTCDate() + 1);
  if (date > latestAllowed.toISOString().slice(0, 10)) {
    throw httpError(400, `${label} cannot be in the future.`);
  }
  return date;
}

function validateRange(from, to) {
  const start = from ? validDate(from, 'From date') : null;
  const end = to ? validDate(to, 'To date') : null;
  if (start && end && start > end) {
    throw httpError(400, 'From date must be on or before to date.');
  }
  return { from: start, to: end };
}

function recordId(value) {
  const id = Number(value);
  if (!Number.isSafeInteger(id) || id < 1) {
    throw httpError(400, 'Record ID must be a positive whole number.');
  }
  return id;
}

module.exports = {
  httpError,
  notFutureDate,
  numberValue,
  optionalNullableNumber,
  optionalText,
  passwordValue,
  recordId,
  requiredText,
  requireBody,
  todayUtc,
  validDate,
  validateRange,
};

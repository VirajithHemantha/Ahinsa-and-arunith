/**
 * Google Apps Script Web App — Ahinsa & Arunith Wedding (RSVP + Wishes)
 *
 * Spreadsheet:
 * https://docs.google.com/spreadsheets/d/14WjF3Q33J9TqLv9C7_EHznD_c1LOgPlYi9Or4JwBQhM/edit
 *
 * The "RSVP" and "Wishes" sheets (with headers) are created automatically
 * on the first submission, or immediately by running setupSheets() once.
 *
 * Wishes are only stored in the sheet. This script never returns them,
 * so they are not shown on the invitation website.
 */

const SPREADSHEET_ID = "14WjF3Q33J9TqLv9C7_EHznD_c1LOgPlYi9Or4JwBQhM";
const TIME_ZONE = "Asia/Colombo";

const SHEETS = {
  rsvp: {
    name: "RSVP",
    headers: ["Timestamp", "Name", "Attendance", "Invited As"],
    widths: [170, 220, 120, 240],
  },
  wish: {
    name: "Wishes",
    headers: ["Timestamp", "Name", "Message", "Invited As"],
    widths: [170, 220, 480, 240],
  },
};

const MAX_NAME_LENGTH = 100;
const MAX_MESSAGE_LENGTH = 2000;

/** Run once from the Apps Script editor to create both sheets right away. */
function setupSheets() {
  getSheet_(SHEETS.rsvp);
  getSheet_(SHEETS.wish);
}

function doPost(e) {
  return handleRequest_(e);
}

/** GET only reports status; it never writes data or returns wishes. */
function doGet() {
  return jsonResponse_({ ok: true, message: "Wedding RSVP service is running" });
}

function handleRequest_(e) {
  const lock = LockService.getScriptLock();

  try {
    lock.waitLock(10000);

    const params = parseParams_(e);
    const action = String(params.action || "").trim().toLowerCase();

    if (action === "rsvp") {
      return jsonResponse_(saveRsvp_(params));
    }

    if (action === "wish") {
      return jsonResponse_(saveWish_(params));
    }

    return jsonResponse_({ ok: false, message: action ? "Invalid action" : "Missing action" });
  } catch (error) {
    return jsonResponse_({
      ok: false,
      message: error && error.message ? error.message : "Unexpected error",
    });
  } finally {
    try {
      lock.releaseLock();
    } catch (ignored) {}
  }
}

function saveRsvp_(params) {
  const name = clean_(params.name, MAX_NAME_LENGTH);
  if (!name) {
    return { ok: false, message: "Name is required" };
  }

  // The website sends guests = "1" for attending, "0" for declining.
  const attendance = String(params.guests || "").trim() === "0" ? "Not Attending" : "Attending";
  const invitedAs = clean_(params.invitedAs, MAX_NAME_LENGTH);

  const sheet = getSheet_(SHEETS.rsvp);
  sheet.appendRow([timestamp_(), name, attendance, invitedAs]);

  return { ok: true, message: "RSVP saved" };
}

function saveWish_(params) {
  const name = clean_(params.name, MAX_NAME_LENGTH);
  const message = clean_(params.message, MAX_MESSAGE_LENGTH);

  if (!name || !message) {
    return { ok: false, message: "Name and message are required" };
  }

  const invitedAs = clean_(params.invitedAs, MAX_NAME_LENGTH);

  const sheet = getSheet_(SHEETS.wish);
  sheet.appendRow([timestamp_(), name, message, invitedAs]);

  return { ok: true, message: "Wish saved" };
}

/** Returns the sheet, creating it (with formatted headers) if it does not exist. */
function getSheet_(config) {
  const spreadsheet = SpreadsheetApp.openById(SPREADSHEET_ID);
  let sheet = spreadsheet.getSheetByName(config.name);

  if (!sheet) {
    sheet = spreadsheet.insertSheet(config.name);
  }

  ensureHeader_(sheet, config);
  return sheet;
}

function ensureHeader_(sheet, config) {
  const headers = config.headers;
  const headerRange = sheet.getRange(1, 1, 1, headers.length);
  const current = headerRange.getValues()[0];
  const matches = headers.every(function (h, i) {
    return String(current[i]) === h;
  });

  if (matches) return;

  // Sheet has data but no header row: insert one above instead of overwriting.
  const firstRowHasData = current.some(function (v) {
    return String(v).trim() !== "";
  });
  if (firstRowHasData && sheet.getLastRow() > 0) {
    sheet.insertRowBefore(1);
  }

  headerRange
    .setValues([headers])
    .setFontWeight("bold")
    .setFontColor("#FFFFFF")
    .setBackground("#996515")
    .setHorizontalAlignment("center");

  sheet.setFrozenRows(1);

  for (var i = 0; i < config.widths.length; i++) {
    sheet.setColumnWidth(i + 1, config.widths[i]);
  }

  // Wrap long wish messages.
  sheet.getRange(1, 1, sheet.getMaxRows(), headers.length).setVerticalAlignment("top");
  if (config === SHEETS.wish) {
    sheet.getRange(2, 3, Math.max(sheet.getMaxRows() - 1, 1), 1).setWrap(true);
  }
}

function timestamp_() {
  return Utilities.formatDate(new Date(), TIME_ZONE, "yyyy-MM-dd HH:mm:ss");
}

/**
 * Trim, limit length, and stop values starting with = + - @ from being
 * interpreted as spreadsheet formulas.
 */
function clean_(value, maxLength) {
  var text = String(value == null ? "" : value).trim().slice(0, maxLength);
  if (/^[=+\-@]/.test(text)) {
    text = "'" + text;
  }
  return text;
}

function parseParams_(e) {
  const params = Object.assign({}, (e && e.parameter) || {});

  if (!(e && e.postData && e.postData.contents)) {
    return params;
  }

  const contents = String(e.postData.contents || "").trim();
  if (!contents) {
    return params;
  }

  if (contents.charAt(0) === "{") {
    return Object.assign(params, JSON.parse(contents));
  }

  return Object.assign(params, parseFormEncoded_(contents));
}

function parseFormEncoded_(raw) {
  const result = {};
  const pairs = String(raw || "").split("&");

  for (var i = 0; i < pairs.length; i++) {
    if (!pairs[i]) continue;
    var parts = pairs[i].split("=");
    var key = decodeURIComponent((parts[0] || "").replace(/\+/g, " "));
    var value = decodeURIComponent((parts.slice(1).join("=") || "").replace(/\+/g, " "));
    if (key) {
      result[key] = value;
    }
  }

  return result;
}

function jsonResponse_(data) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}

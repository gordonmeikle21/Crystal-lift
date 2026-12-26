/**
 * Crystal Lift PWA <-> Google Sheets Sync Script
 * Bound to: Crystal's 2-Day Compound Workout Routine
 *
 * SETUP (60 seconds):
 * 1. Open your Google Sheet -> Extensions -> Apps Script
 * 2. Delete any placeholder code and paste this entire file -> Save
 * 3. (Optional) Set SECRET_TOKEN below to any passphrase, and enter the same token in the app's Settings
 * 4. Click Deploy -> New deployment -> Web app
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 5. Copy the Web App URL (ends in /exec) and paste it into Crystal Lift -> Settings -> Google Sheets Sync
 */

var SHEET_NAME = 'Weekly Workout Log';
var SECRET_TOKEN = ''; // Optional: e.g. 'crystal-2026'

function checkToken(incomingToken) {
  if (!SECRET_TOKEN) return true;
  return String(incomingToken || '').trim() === String(SECRET_TOKEN).trim();
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  try {
    var params = (e && e.parameter) || {};
    if (!checkToken(params.token)) {
      return jsonResponse({ ok: false, error: 'Invalid secret token.' });
    }

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var action = params.action || 'ping';

    if (action === 'ping') {
      return jsonResponse({
        ok: true,
        spreadsheetTitle: ss.getName(),
        sheetFound: Boolean(ss.getSheetByName(SHEET_NAME))
      });
    }

    if (action === 'history') {
      var sheet = ss.getSheetByName(SHEET_NAME);
      if (!sheet) return jsonResponse({ ok: false, error: 'Tab "' + SHEET_NAME + '" not found.' });

      var lastRow = sheet.getLastRow();
      if (lastRow < 8) return jsonResponse({ ok: true, rows: [] });

      // Columns B (2) through P (16) -> 15 columns
      var values = sheet.getRange(8, 2, lastRow - 7, 15).getValues();
      var rows = [];
      for (var i = 0; i < values.length; i++) {
        var r = values[i];
        var dateCell = r[2];
        var dateStr = '';
        if (dateCell instanceof Date) {
          dateStr = Utilities.formatDate(dateCell, ss.getSpreadsheetTimeZone(), 'yyyy-MM-dd');
        } else if (dateCell) {
          dateStr = String(dateCell).trim();
        }
        rows.push({
          week: String(r[0] || '').trim(),
          dayLabel: String(r[1] || '').trim(),
          date: dateStr,
          exercise: String(r[3] || '').trim(),
          sets: [
            { weightKg: r[4], reps: r[5] },
            { weightKg: r[6], reps: r[7] },
            { weightKg: r[8], reps: r[9] },
            { weightKg: r[10], reps: r[11] }
          ],
          notes: String(r[14] || '').trim()
        });
      }
      return jsonResponse({ ok: true, rows: rows });
    }

    return jsonResponse({ ok: false, error: 'Unknown action: ' + action });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
  }
}

function doPost(e) {
  try {
    var raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    var payload = JSON.parse(raw);

    if (!checkToken(payload.token)) {
      return jsonResponse({ ok: false, error: 'Invalid secret token.' });
    }

    if (payload.action !== 'logSession' || !payload.session) {
      return jsonResponse({ ok: false, error: 'Missing session payload.' });
    }

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName(SHEET_NAME);
    if (!sheet) {
      return jsonResponse({ ok: false, error: 'Tab "' + SHEET_NAME + '" not found.' });
    }

    var session = payload.session;
    var weekLabel = 'Week ' + (session.week || 1);
    var workoutKey = 'WORKOUT ' + String(session.workoutId || 'A').toUpperCase();
    var dayLabel = session.dayLabel || (workoutKey === 'WORKOUT B' ? 'Workout B (Thu)' : 'Workout A (Mon)');
    var dateVal = session.date || Utilities.formatDate(new Date(), ss.getSpreadsheetTimeZone(), 'yyyy-MM-dd');

    var lastRow = Math.max(8, sheet.getLastRow());
    var existingRange = sheet.getRange(8, 2, Math.max(1, lastRow - 7), 4).getValues(); // B, C, D, E

    var updatedRows = [];
    var appendedRows = [];

    for (var exIdx = 0; exIdx < (session.exercises || []).length; exIdx++) {
      var ex = session.exercises[exIdx];
      var aliases = (ex.sheetAliases || [ex.name]).map(function (a) {
        return String(a || '').trim().toLowerCase();
      });

      // 1. Try to find matching template row in Weeks 1-4 (or existing Week N row)
      var targetRow = -1;
      for (var rIdx = 0; rIdx < existingRange.length; rIdx++) {
        var rowWeek = String(existingRange[rIdx][0] || '').trim().toLowerCase();
        var rowDay = String(existingRange[rIdx][1] || '').trim().toUpperCase();
        var rowEx = String(existingRange[rIdx][3] || '').trim().toLowerCase();

        if (rowWeek === weekLabel.toLowerCase() && rowDay.indexOf(workoutKey) >= 0) {
          if (aliases.indexOf(rowEx) >= 0 || rowEx.indexOf(aliases[0]) >= 0) {
            targetRow = 8 + rIdx;
            break;
          }
        }
      }

      var sets = ex.sets || [];
      var sVal = function (idx, field) {
        return (sets[idx] && sets[idx][field] !== '' && sets[idx][field] !== null && sets[idx][field] !== undefined)
          ? sets[idx][field]
          : '';
      };

      if (targetRow > 0) {
        // Update Date (D) + Set 1..4 weights & reps (F..M) + Notes (P), preserving formulas in N & O!
        sheet.getRange(targetRow, 4).setValue(dateVal);
        sheet.getRange(targetRow, 6, 1, 8).setValues([[
          sVal(0, 'weightKg'), sVal(0, 'reps'),
          sVal(1, 'weightKg'), sVal(1, 'reps'),
          sVal(2, 'weightKg'), sVal(2, 'reps'),
          sVal(3, 'weightKg'), sVal(3, 'reps')
        ]]);
        sheet.getRange(targetRow, 16).setValue(ex.notes || '');
        updatedRows.push(targetRow);
      } else {
        // Append new row (Week 5+ or extra session) with matching formulas and styling
        var newRow = sheet.getLastRow() + 1;
        if (newRow < 8) newRow = 8;

        if (newRow > 8) {
          sheet.getRange(newRow - 1, 2, 1, 15).copyFormatToRange(sheet, 2, 16, newRow, newRow);
        }

        sheet.getRange(newRow, 2, 1, 12).setValues([[
          weekLabel,
          dayLabel,
          dateVal,
          ex.name,
          sVal(0, 'weightKg'), sVal(0, 'reps'),
          sVal(1, 'weightKg'), sVal(1, 'reps'),
          sVal(2, 'weightKg'), sVal(2, 'reps'),
          sVal(3, 'weightKg'), sVal(3, 'reps')
        ]]);
        sheet.getRange(newRow, 14).setFormula('=IF(COUNTA(G' + newRow + ',I' + newRow + ',K' + newRow + ',M' + newRow + ')=0,"",SUM(G' + newRow + ',I' + newRow + ',K' + newRow + ',M' + newRow + '))');
        sheet.getRange(newRow, 15).setFormula('=IF(N' + newRow + '="","",IFERROR(F' + newRow + '*G' + newRow + '+H' + newRow + '*I' + newRow + '+J' + newRow + '*K' + newRow + '+L' + newRow + '*M' + newRow + ',0))');
        sheet.getRange(newRow, 16).setValue(ex.notes || '');
        appendedRows.push(newRow);
      }
    }

    // Keep Row 5 KPI formulas covering all rows if Week 5+ rows were appended
    if (appendedRows.length > 0) {
      var finalLastRow = sheet.getLastRow();
      sheet.getRange('E5').setFormula('=COUNTA(E8:E' + finalLastRow + ')/3 & " Sessions"');
      sheet.getRange('I5').setFormula('=IFERROR(SUM(N8:N' + finalLastRow + '), 0)');
      sheet.getRange('M5').setFormula('=IFERROR(SUM(O8:O' + finalLastRow + '), 0)');
    }

    return jsonResponse({
      ok: true,
      updatedRows: updatedRows,
      appendedRows: appendedRows
    });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
  }
}

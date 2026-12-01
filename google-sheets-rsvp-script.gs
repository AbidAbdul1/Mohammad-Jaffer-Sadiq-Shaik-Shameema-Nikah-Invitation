/**
 * Google Apps Script for Mohammad Jaffer Sadiq & Shaik Shameema Nikah RSVP Sheet
 *
 * Setup steps:
 * 1. Open Google Sheets (https://sheets.new) and name it "Jaffer Sadiq & Shameema Wedding RSVPs".
 * 2. Click Extensions -> Apps Script.
 * 3. Delete any starter code, paste this entire file, and press Ctrl+S to save.
 * 4. Click Deploy -> New deployment -> Select type: Web app.
 * 5. Set "Execute as": Me
 *    Set "Who has access": Anyone
 * 6. Click Deploy -> Authorize access -> Copy the Web app URL (ends in /exec).
 * 7. Paste that URL into config.js -> rsvpEndpoint.
 */

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.tryLock(10000);

  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();

    // Auto-create header row on first RSVP
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(['Submitted At (IST)', 'Name', 'Attendance', 'Events Attending', 'Guests', 'Duas & Wishes']);
      sheet.getRange(1, 1, 1, 6).setFontWeight('bold');
    }

    var params = (e && e.parameter) ? e.parameter : {};
    if (!params.name && e && e.postData && e.postData.contents) {
      try {
        params = JSON.parse(e.postData.contents);
      } catch (err) {
        // Fallback to empty params
      }
    }

    var timestamp = params.submittedAt || Utilities.formatDate(new Date(), 'Asia/Kolkata', 'dd/MM/yyyy, hh:mm:ss a');
    var name = (params.name || '').trim();
    var attendance = (params.attendance || '').trim();
    var eventsAttending = (params.eventsAttending || '').trim();
    var guests = Number(params.guests || 0);
    var message = (params.message || '').trim();

    sheet.appendRow([timestamp, name, attendance, eventsAttending, guests, message]);

    return ContentService
      .createTextOutput(JSON.stringify({ status: 'ok' }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService
      .createTextOutput(JSON.stringify({ status: 'error', message: error.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}

function doGet() {
  return ContentService
    .createTextOutput('Mohammad Jaffer Sadiq & Shaik Shameema RSVP endpoint is active.')
    .setMimeType(ContentService.MimeType.TEXT);
}

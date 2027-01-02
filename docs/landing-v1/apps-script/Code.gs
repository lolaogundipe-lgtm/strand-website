/**
 * Strand landing page: email endpoint (Google Apps Script web app).
 * Replaces the current waitlist script. You deploy this yourself:
 *   Extensions > Apps Script in the Google Sheet, paste this file,
 *   Project Settings > Script properties: TESTFLIGHT_LINK, WEB_APP_URL, SHEET_ID (optional),
 *   Deploy > Manage deployments > edit the existing web app > New version
 *   (keeps the same /exec URL the site already uses).
 *
 * Lists (kept apart on purpose):
 *   updates   marketing updates, needs marketing_consent
 *   android   Android interest, needs marketing_consent
 *   send_link emails the install link once, no list membership unless marketing_consent
 *   research  4-week research group, needs research_consent; marketing is a separate optional flag
 */
var SHEETS = { updates: 'Updates', android: 'Android', send_link: 'Link requests', research: 'Research' };

// Open the /exec URL in a browser to see which version is live. Change this whenever the script changes.
var VERSION = '2027-01-01-formula-block';

function doGet() {
  return json_({ ok: true, version: VERSION });
}

function doPost(e) {
  var cache, mark; // mark is set once this request has claimed its hour
  try {
    var body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (body.company) return json_({ ok: true }); // honeypot field, bots fill it
    var list = String(body.list || '');
    var email = String(body.email || '').trim().toLowerCase();
    if (!SHEETS[list]) return json_({ ok: false, error: 'bad_list' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return json_({ ok: false, error: 'bad_email' });
    var marketing = body.marketing_consent === true;
    var research = body.research_consent === true;
    if ((list === 'updates' || list === 'android') && !marketing) return json_({ ok: false, error: 'consent_required' });
    if (list === 'research' && !research) return json_({ ok: false, error: 'consent_required' });

    // One email per address per list per hour, so the form can't be used to flood someone's inbox.
    cache = CacheService.getScriptCache();
    var key = list + ':' + email;
    if (cache.get(key)) return json_({ ok: true, duplicate: true });
    cache.put(key, '1', 3600);
    mark = key;

    var now = new Date().toISOString();
    var sheet = sheet_(SHEETS[list]);
    var src = String(body.source || '').slice(0, 64);
    if (list === 'research') {
      var a = body.answers || {};
      sheet.appendRow([now, text_(email), text_(body.segment), text_(a.phone), text_(a.last_wash), text_(a.routine),
        text_(a.tracking), text_(a.tries_new), text_(a.commit), research, marketing, text_(src)]);
    } else {
      sheet.appendRow([now, text_(email), marketing, text_(src)]);
    }

    var props = PropertiesService.getScriptProperties();
    var tf = props.getProperty('TESTFLIGHT_LINK');
    if (list === 'send_link' && tf) {
      MailApp.sendEmail({ to: email, subject: 'Your Strand beta link',
        body: 'Open this on your iPhone to get Strand:\n\n1. Get TestFlight from the App Store.\n2. Open the Strand invite: ' + tf +
              '\n3. Log your last wash day.\n\nYou asked for this link on strandhair.app. If that wasn\'t you, you can ignore this email.' });
    }
    if (list === 'research' && tf) {
      MailApp.sendEmail({ to: email, subject: 'Welcome to the Strand research group',
        body: 'Thanks for joining. Here is what happens next.\n\nOn your iPhone:\n1. Get TestFlight from the App Store.\n2. Open the Strand invite: ' + tf +
              '\n3. Create your Strand account with this same email address, so your answers stay with your account.\n4. Log your last wash day.\n\n' +
              'For the next 4 weeks: log your wash days as you normally would. Each week we will send a 2-minute check-in. ' +
              'We may invite you to up to two 20-minute calls, which are optional.\n\nTo leave the research group at any time, reply to this email.' });
    }
    return json_({ ok: true });
  } catch (err) {
    console.error(err);
    if (mark) cache.remove(mark); // it failed, so let them try again straight away
    return json_({ ok: false, error: 'server' });
  }
}

function sheet_(name) {
  var id = PropertiesService.getScriptProperties().getProperty('SHEET_ID');
  var ss = id ? SpreadsheetApp.openById(id) : SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.appendRow(name === 'Research'
      ? ['submitted_at', 'email', 'segment', 'phone', 'last_wash', 'routine', 'tracking', 'tries_new', 'commit', 'research_consent', 'marketing_consent', 'source']
      : ['submitted_at', 'email', 'marketing_consent', 'source']);
  }
  return sh;
}

// Anyone can post to this script. A leading apostrophe makes Sheets keep the value as text, never a formula.
function text_(value) {
  var s = String(value || '').slice(0, 254);
  return /^\s*[=+\-@]/.test(s) ? "'" + s : s;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

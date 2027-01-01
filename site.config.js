/*
 * Site settings. This is the only file to edit when a link changes.
 * A value that is still its own placeholder name (all capitals) counts as unset:
 * the site hides whatever needs it and logs one console warning.
 */
window.STRAND_CONFIG = {
  // Public TestFlight link for the Strand beta. Keep it here and nowhere else.
  TESTFLIGHT_URL: 'https://testflight.apple.com/join/E9E2QF3u',

  // TestFlight itself, on the App Store.
  TESTFLIGHT_APP_URL: 'https://apps.apple.com/app/id899247664',

  // Strand in the browser, for Android.
  WEB_APP_URL: 'https://strand-hair.vercel.app/',

  // Google Apps Script web app (docs/landing-v1/apps-script/Code.gs).
  FORMS_ENDPOINT: 'https://script.google.com/macros/s/AKfycbz6LjsFlOU5r-nqIZp4nyH0AGkJIJxXJ7BNrN7twFSLEnbP-bYS_ZYnC4R1uc4Qa4r-/exec',

  // Token of the app's Mixpanel project. Analytics stay off until it is set.
  MIXPANEL_TOKEN: '490786d777785e453a4b0fd3c0864e42',

  // Public contact address, used in the footer and the privacy page.
  CONTACT_EMAIL: 'CONTACT_EMAIL'
};

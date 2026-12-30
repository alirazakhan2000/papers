/* Settings for the app. */
const CONFIG = {
  /* Folder address that paper PDFs are loaded from. Leave empty to have no source: people then choose PDFs from their own device.
     If each session has its own folder, use {year} and {session}, e.g. https://example.com/{year}-{session}/ gives .../2024-may-june/
     ({session} is feb-march, may-june or oct-nov).
     Files must use the standard names, e.g. 9709_s24_qp_11.pdf and 9709_s24_ms_11.pdf. Must start with https://.
     Papers belong to Cambridge, so only use a source that has permission to share them. */
  paperSourceBaseUrl: 'https://stellar-narwhal-ddd1af.netlify.app/'
};

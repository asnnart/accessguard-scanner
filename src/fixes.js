// Short, human-readable remediation hints for the most common axe-core rules.
// Anything not listed here falls back to axe-core's own `help` text, which is
// always a concise imperative description of the fix.
const FIX_HINTS = {
  'color-contrast':
    'Increase the contrast between text and its background to at least 4.5:1 (3:1 for large text).',
  'image-alt':
    'Add a descriptive alt attribute to the image, or alt="" if it is purely decorative.',
  'link-name':
    'Give the link discernible text (visible text, aria-label, or an alt on a child image).',
  'button-name':
    'Give the button an accessible name via visible text, aria-label, or aria-labelledby.',
  'label':
    'Associate every form control with a <label>, or add aria-label / aria-labelledby.',
  'html-has-lang':
    'Add a lang attribute to the <html> element (e.g. <html lang="en">).',
  'html-lang-valid':
    'Set the <html> lang attribute to a valid BCP 47 language code.',
  'document-title':
    'Add a non-empty, descriptive <title> element to the document <head>.',
  'landmark-one-main':
    'Wrap the primary content in a single <main> landmark.',
  'region':
    'Ensure all page content sits inside a landmark (header, nav, main, footer, etc.).',
  'heading-order':
    'Use heading levels in order (h1 → h2 → h3) without skipping levels.',
  'duplicate-id-aria':
    'Make every id referenced by ARIA attributes unique within the page.',
  'aria-required-attr':
    'Add the ARIA attributes that the element\'s role requires.',
  'aria-valid-attr-value':
    'Correct the ARIA attribute values so they reference valid ids/tokens.',
  'aria-allowed-attr':
    'Remove ARIA attributes that are not allowed for the element\'s role.',
  'list':
    'Ensure <ul>/<ol> contain only <li> (plus <script>/<template>) children.',
  'listitem':
    'Place every <li> inside a parent <ul> or <ol>.',
  'tabindex':
    'Avoid tabindex values greater than 0; keep a natural, DOM-order focus flow.',
  'target-size':
    'Make interactive targets at least 24x24 CSS pixels, or add spacing around them (WCAG 2.2).',
  'frame-title':
    'Give every <iframe> a non-empty title attribute describing its content.',
  'meta-viewport':
    'Remove user-scalable=no and maximum-scale limits so users can zoom.',
  'select-name':
    'Give the <select> element an accessible name via a <label> or aria-label.',
  'form-field-multiple-labels':
    'Ensure each form field is associated with only one label.',
};

/**
 * Produce a short "how to fix" string for an axe-core rule.
 *
 * @param {import('axe-core').Result} rule - A single axe violation entry.
 * @returns {string}
 */
export function howToFix(rule) {
  return FIX_HINTS[rule.id] || rule.help || 'Review the WCAG guidance for this rule.';
}

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const [html, script, css, mediaModule] = await Promise.all([
  readFile(new URL('../index.html', import.meta.url), 'utf8'),
  readFile(new URL('../veridex.mjs', import.meta.url), 'utf8'),
  readFile(new URL('../veridex.css', import.meta.url), 'utf8'),
  readFile(new URL('../src/veridex-media.mjs', import.meta.url), 'utf8')
]);

test('Veridex page provides skip navigation and stable section targets', () => {
  assert.match(html, /class="skip-link" href="#main-content"/);
  assert.match(html, /<main id="main-content">/);
  assert.match(html, /id="overview"/);
  for (const target of ['live-verification', 'receipts', 'method']) {
    assert.match(html, new RegExp('id="' + target + '"'));
  }
});

test('receipt import has keyboard-accessible controls and status announcements', () => {
  assert.match(html, /id="choose-receipt" type="button"/);
  assert.match(html, /id="receipt-file" type="file"/);
  assert.match(html, /id="dropzone" tabindex="0" role="button"/);
  assert.match(script, /event\.key === "Enter" \|\| event\.key === " "/);
  assert.match(html, /role="status" aria-live="polite"/);
  assert.match(html, /aria-live="polite" aria-atomic="true"/);
});

test('receipt imports are evaluated by the Veridex API, not a client-only validator', () => {
  assert.match(script, /operation: "inspect-receipt"/);
  assert.match(script, /Checking imported receipt with the Veridex engine/);
  assert.doesNotMatch(script, /function inspectReceipt\(/);
  assert.match(script, /128_000/);
});

test('interactive controls expose visible focus and reduced-motion behavior', () => {
  assert.match(css, /:focus-visible/);
  assert.match(css, /prefers-reduced-motion:reduce/);
});

test("multimodal intake exposes all five media classes and local-only file handling", () => {
  assert.match(html, /id="media-intake"/);
  assert.match(html, /id="media-files" type="file" multiple/);
  assert.match(html, /Images · Audio · Video · Documents · 3D assets/);
  assert.match(html, /files stay on this device by default/);
  assert.match(script, /crypto\.subtle\.digest\("SHA-256"/);
  assert.match(mediaModule, /Semantic content analysis is not connected/);
  assert.match(script, /operation: "inspect-receipt"/);
});

test('media intake assembles a canonical local receipt without submitting derived media metadata', () => {
  const intake = script.slice(script.indexOf('async function inspectMediaFiles('));
  assert.match(script, /import \{ createVerificationReceipt \} from "\.\/src\/veridex\.mjs"/);
  assert.match(intake, /createVerificationReceipt\(/);
  assert.doesNotMatch(intake, /apiRequest\(/);
  assert.match(intake, /window\.confirm\(/);
  assert.match(intake, /latestMediaReceipt = null/);
});

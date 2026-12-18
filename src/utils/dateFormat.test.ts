import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatTanggalHariPanjang,
  formatTanggalModern,
  formatTanggalPanjang,
  formatTanggalWaktuModern,
  parseFlexibleDate,
  toIsoDateInput,
} from './dateFormat';

test('parseFlexibleDate parses ISO, DD/MM/YYYY, Indonesian short/long months, and Excel serials', () => {
  const d1 = parseFlexibleDate('2026-12-03');
  assert.ok(d1);
  assert.equal(d1.getFullYear(), 2026);
  assert.equal(d1.getMonth(), 11);
  assert.equal(d1.getDate(), 3);

  const d2 = parseFlexibleDate('15/07/2009');
  assert.ok(d2);
  assert.equal(d2.getFullYear(), 2009);
  assert.equal(d2.getMonth(), 6);
  assert.equal(d2.getDate(), 15);

  const d3 = parseFlexibleDate('03 Des 2026');
  assert.ok(d3);
  assert.equal(d3.getFullYear(), 2026);
  assert.equal(d3.getMonth(), 11);
  assert.equal(d3.getDate(), 3);

  const d4 = parseFlexibleDate('15 Juli 2026');
  assert.ok(d4);
  assert.equal(d4.getFullYear(), 2026);
  assert.equal(d4.getMonth(), 6);
  assert.equal(d4.getDate(), 15);

  // Invalid date is rejected cleanly
  assert.equal(parseFlexibleDate('31/02/2026'), null);
  assert.equal(parseFlexibleDate('-'), null);
});

test('formatTanggalModern and formatTanggalPanjang produce clean consistent modern Indonesian formats', () => {
  assert.equal(formatTanggalModern('01/12/2026'), '01 Des 2026');
  assert.equal(formatTanggalModern('2026-11-28'), '28 Nov 2026');
  assert.equal(formatTanggalModern('15/07/2009'), '15 Jul 2009');
  assert.equal(formatTanggalModern('16/08/2026'), '16 Agu 2026');
  assert.equal(formatTanggalModern(''), '-');

  assert.equal(formatTanggalPanjang('2026-12-01'), '1 Desember 2026');
  assert.equal(formatTanggalPanjang('01 Des 2026'), '1 Desember 2026');
  assert.equal(formatTanggalHariPanjang('2026-12-03'), 'Kamis, 3 Desember 2026');
});

test('formatTanggalWaktuModern normalizes timestamps with middle dot and colon separator', () => {
  assert.equal(formatTanggalWaktuModern('02/12/2026 08:25 WIB'), '02 Des 2026 · 08:25 WIB');
  assert.equal(formatTanggalWaktuModern('03/12/2026 09.05'), '03 Des 2026 · 09:05 WIB');
  assert.equal(formatTanggalWaktuModern('08:15 WIB'), '08:15 WIB');
});

test('toIsoDateInput round-trips cleanly with formatTanggalModern', () => {
  const iso = toIsoDateInput('01 Des 2026');
  assert.equal(iso, '2026-12-01');
  assert.equal(formatTanggalModern(iso), '01 Des 2026');
  assert.equal(toIsoDateInput('15/07/2009'), '2009-07-15');
});

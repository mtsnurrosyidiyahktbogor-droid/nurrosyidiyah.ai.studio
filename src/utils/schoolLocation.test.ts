import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SCHOOL_IDENTITY,
  buildGoogleMapsDirectionsUrl,
  buildGoogleMapsSearchUrl,
  buildMailtoUrl,
  buildTelUrl,
  buildWhatsAppUrl,
  extractNameInitials,
  normalizeIndonesianPhone,
  resolveKamadPhotoUrl,
} from './schoolLocation';

test('buildGoogleMapsSearchUrl encodes school identity by default and supports custom query', () => {
  const defaultUrl = buildGoogleMapsSearchUrl();
  assert.ok(defaultUrl.startsWith('https://www.google.com/maps/search/?api=1&query='));
  assert.ok(defaultUrl.includes(encodeURIComponent(SCHOOL_IDENTITY.nama)));

  const customUrl = buildGoogleMapsSearchUrl('MTsS Nurrosyidiyah Bogor');
  assert.equal(
    customUrl,
    'https://www.google.com/maps/search/?api=1&query=MTsS%20Nurrosyidiyah%20Bogor'
  );
});

test('buildGoogleMapsDirectionsUrl creates a valid Google Maps directions link', () => {
  const url = buildGoogleMapsDirectionsUrl();
  assert.ok(url.startsWith('https://www.google.com/maps/dir/?api=1&destination='));
  assert.ok(url.includes(encodeURIComponent('Jl. Kebon Pedes')));
});

test('normalizeIndonesianPhone converts local 0-prefix and landline numbers to 62 format', () => {
  assert.equal(normalizeIndonesianPhone('0857-8286-5938'), '6285782865938');
  assert.equal(normalizeIndonesianPhone('(0251) 8368654'), '622518368654');
  assert.equal(normalizeIndonesianPhone('+62 857 8286 5938'), '6285782865938');
});

test('buildTelUrl, buildWhatsAppUrl, and buildMailtoUrl build valid clickable links', () => {
  assert.equal(buildTelUrl(), 'tel:+622518368654');

  const waUrl = buildWhatsAppUrl();
  assert.ok(waUrl.startsWith('https://wa.me/6285782865938?text='));
  assert.equal(buildWhatsAppUrl('0857-8286-5938', ''), 'https://wa.me/6285782865938');

  assert.equal(
    buildMailtoUrl(),
    'mailto:mtsnurrosyidiyahktbogor@gmail.com'
  );
  assert.equal(
    buildMailtoUrl('mtsnurrosyidiyahktbogor@gmail.com', 'Informasi PPDB'),
    'mailto:mtsnurrosyidiyahktbogor@gmail.com?subject=Informasi%20PPDB'
  );
});

test('extractNameInitials strips academic/religious honorifics cleanly', () => {
  assert.equal(extractNameInitials('Drs. H. Ahmad Nurrosyid, M.Pd.I'), 'AN');
  assert.equal(extractNameInitials('Hj. Siti Aminah, S.Pd'), 'SA');
  assert.equal(extractNameInitials(''), 'KM');
});

test('resolveKamadPhotoUrl accepts local paths, https URLs, and data URLs while falling back safely', () => {
  const defaultFoto = '/src/assets/images/foto_kepala_madrasah_1796435807070.jpg';
  assert.equal(resolveKamadPhotoUrl(undefined), defaultFoto);
  assert.equal(resolveKamadPhotoUrl('   '), defaultFoto);
  assert.equal(resolveKamadPhotoUrl('javascript:alert(1)'), defaultFoto);
  assert.equal(resolveKamadPhotoUrl('/assets/aistudio/kamad.jpg'), '/assets/aistudio/kamad.jpg');
  assert.equal(resolveKamadPhotoUrl('data:image/jpeg;base64,abc123'), 'data:image/jpeg;base64,abc123');
});

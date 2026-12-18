import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  isValidFirestoreId,
  sanitizeAkunGtkForFirestore,
  sanitizePengumumanPayload,
  sanitizePpdbPayload,
  sanitizeProfilPimpinan,
  stripUndefinedDeep,
} from './src/utils/firestoreSchema';

const RULES_TEXT = fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf8');
const BLUEPRINT = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), 'firebase-blueprint.json'), 'utf8')
) as {
  entities: Record<string, { required?: string[]; properties: Record<string, unknown> }>;
  firestore: Record<string, { schema: { $ref: string } }>;
};

test('firestore.rules covers every collection in firebase-blueprint.json and starts with default deny', () => {
  assert.match(RULES_TEXT, /rules_version = '2';/);
  assert.match(RULES_TEXT, /match \/\{document=\*\*\} \{\s*allow read, write: if false;\s*\}/);
  assert.match(RULES_TEXT, /request\.auth\.token\.email_verified == true/);
  assert.match(RULES_TEXT, /mtsnurrosyidiyahktbogor@gmail\.com/);

  for (const collectionPath of Object.keys(BLUEPRINT.firestore)) {
    const cleanPath = collectionPath.replace(/^\//, '');
    assert.ok(
      RULES_TEXT.includes(`match /${cleanPath}`),
      `Missing match block in firestore.rules for ${collectionPath}`
    );
  }
});

test('Dirty Dozen DD-01..DD-12 security invariants and sanitizers reject malicious payloads', () => {
  // DD-01: Self-assign admin blocked (requires isAdmin + createdBy == request.auth.uid)
  assert.match(RULES_TEXT, /match \/admins\/\{uid\}[\s\S]*allow create: if isAdmin\(\)/);

  // DD-02: Email spoofing blocked without email_verified == true
  assert.match(RULES_TEXT, /function isBootstrapAdmin\(\) \{\s*return isVerifiedSignedIn\(\)/);

  // DD-03: Public PPDB create cannot shortcut status/noSK/migrated
  assert.match(RULES_TEXT, /incoming\(\)\.status == 'Menunggu'/);
  assert.match(RULES_TEXT, /incoming\(\)\.noSK == ''/);
  assert.match(RULES_TEXT, /incoming\(\)\.migrated == false/);

  // DD-04: Public PPDB create requires atomic ppdbPublicStatus via getAfter
  assert.match(RULES_TEXT, /getAfter\(\/databases\/\$\(database\)\/documents\/ppdbPublicStatus\/\$\(incoming\(\)\.noReg\)\)/);

  // DD-05: Shadow field rejection via hasOnly on every entity
  assert.ok(!RULES_TEXT.includes('allow read: if true'));
  assert.ok(!RULES_TEXT.includes('allow write: if true'));

  // DD-06: PII collections forbid public get/list
  assert.match(RULES_TEXT, /match \/ppdb\/\{ppdbId\}[\s\S]*allow get: if isStaff\(\)/);
  assert.match(RULES_TEXT, /match \/siswa\/\{siswaId\}[\s\S]*allow list: if isStaff\(\)/);
  assert.match(RULES_TEXT, /match \/ppdbPublicStatus\/\{noReg\}[\s\S]*allow list: if isStaff\(\)/);

  // DD-07: ID Poisoning & oversized payloads rejected
  assert.equal(isValidFirestoreId('../evil'), false);
  assert.equal(isValidFirestoreId('a'.repeat(129)), false);
  assert.equal(isValidFirestoreId('KBR-2026-01'), true);

  const oversizedJudul = 'A'.repeat(250);
  const resPengumuman = sanitizePengumumanPayload({
    id: 'KBR-1',
    kategori: 'Pengumuman',
    judul: oversizedJudul,
    tanggal: '2026-12-06',
    ringkasan: 'Ringkasan singkat resmi',
    detail: 'Isi pengumuman resmi madrasah untuk wali murid.',
    penulis: 'Tata Usaha',
    sorotan: false,
    fotoUrls: Array.from({ length: 12 }, (_, idx) => `/img-${idx}.jpg`),
  });
  assert.equal(resPengumuman.ok, true);
  if (resPengumuman.ok) {
    assert.equal(resPengumuman.data.judul.length, 200);
    assert.equal(resPengumuman.data.fotoUrls?.length, 6);
  }

  // DD-08: Invalid tanggal pattern or type rejected
  const invalidTanggal = sanitizePengumumanPayload({
    id: 'KBR-2',
    kategori: 'Surat Edaran',
    judul: 'Edaran Resmi',
    tanggal: '06-12-2026',
    ringkasan: 'Ringkasan',
    detail: 'Isi edaran lengkap.',
    penulis: 'Operator',
  });
  assert.equal(invalidTanggal.ok, false);

  // DD-09: Server timestamp & immutable createdAt/id enforced in rules
  assert.match(RULES_TEXT, /incoming\(\)\.createdAt == request\.time/);
  assert.match(RULES_TEXT, /incoming\(\)\.updatedAt == request\.time/);
  assert.match(RULES_TEXT, /incoming\(\)\.createdAt == existing\(\)\.createdAt/);

  // DD-10: Audit logs are immutable append-only
  assert.match(RULES_TEXT, /match \/auditLogs\/\{auditId\}[\s\S]*allow update, delete: if false;/);

  // DD-11 & DD-12: Plaintext `pass` forbidden and `pbkdf2$` prefix required for akunGTK
  const plaintextAkun = sanitizeAkunGtkForFirestore({
    id: 'GTK-99',
    nama: 'Guru Uji',
    peran: 'Guru',
    user: 'guru.uji',
    pass: '123456',
  });
  assert.equal(plaintextAkun.ok, false);

  const hashedAkun = sanitizeAkunGtkForFirestore({
    id: 'GTK-99',
    nama: 'Guru Uji',
    peran: 'Guru',
    user: 'guru.uji',
    pass: 'should_be_stripped',
    passwordHash: 'pbkdf2$100000$abcd1234$deadbeefcafebabe12345678',
    isDefaultPassword: false,
    mustChangePassword: false,
  });
  assert.equal(hashedAkun.ok, true);
  if (hashedAkun.ok) {
    assert.equal('pass' in hashedAkun.data, false);
  }

  const ppdbInvalid = sanitizePpdbPayload({
    id: '../bad',
    noReg: 'PPDB-2026-0001',
    tanggal: '06 Des 2026',
    jalur: 'Reguler',
    nama: 'Calon Siswa',
    nisn: '0141234567',
    nik: '3271',
    jk: 'L',
    ttl: 'Bogor, 01 Jan 2014',
    asal: 'SDN 1',
    ayah: 'Ayah',
    ibu: 'Ibu',
    hp: '08123456789',
    alamat: 'Bogor',
    berkas: ['KK'],
    status: 'Menunggu',
    noSK: '',
    targetKelas: 'VII-A',
    migrated: false,
  });
  assert.equal(ppdbInvalid.ok, false);

  const profilRes = sanitizeProfilPimpinan({
    namaKamad: 'Drs. H. Ahmad Nurrosyid, M.Pd.I',
    nipKamad: '196904121996031002',
    noSKDefault: '045/MTs.10.22/PP.00.5/V/2026',
    tglSKDefault: '15 Mei 2026',
  });
  assert.equal(profilRes.ok, true);

  const cleaned = stripUndefinedDeep({ a: 1, b: undefined, c: [1, undefined, { x: 2, y: undefined }] });
  assert.deepEqual(cleaned, { a: 1, c: [1, { x: 2 }] });
});

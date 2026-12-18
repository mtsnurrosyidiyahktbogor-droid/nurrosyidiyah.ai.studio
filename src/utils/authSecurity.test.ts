import test from 'node:test';
import assert from 'node:assert/strict';
import {
  changeOwnAccountPassword,
  createSecureAccountRecord,
  evaluatePasswordStrength,
  hashPassword,
  migrateAccountsToHashed,
  resetAccountPasswordByOperator,
  verifyAccountPassword,
  verifyPasswordHash,
} from './authSecurity';
import { AkunGTK } from '../types/madrasah';

test('hashPassword dan verifyPasswordHash menggunakan salt acak dan memverifikasi dengan akurat', async () => {
  const hashA = await hashPassword('Madrasah#2026');
  const hashB = await hashPassword('Madrasah#2026');

  assert.ok(hashA.startsWith('pbkdf2_sha256$'));
  assert.notEqual(hashA, hashB);
  assert.equal(await verifyPasswordHash('Madrasah#2026', hashA), true);
  assert.equal(await verifyPasswordHash('Salah123!', hashA), false);
});

test('evaluatePasswordStrength menolak sandi lemah dan menyetujui sandi kuat', () => {
  const weak = evaluatePasswordStrength('123456', 'ahmad.fauzi');
  assert.equal(weak.isAcceptable, false);
  assert.ok(weak.errors.length >= 2);

  const sameAsUser = evaluatePasswordStrength('Ahmad.Fauzi1', 'ahmad.fauzi');
  assert.equal(sameAsUser.isAcceptable, false);
  assert.equal(sameAsUser.checklist.notSameAsUsername, false);

  const strong = evaluatePasswordStrength('Nurrosyid#2026', 'ahmad.fauzi');
  assert.equal(strong.isAcceptable, true);
  assert.equal(strong.score, 4);
  assert.equal(strong.label, 'Sangat Kuat');
});

test('migrateAccountsToHashed menghapus sandi plaintext dan memverifikasi kredensial awal', async () => {
  const legacy: AkunGTK[] = [
    {
      id: 'GTK-2',
      nama: 'Ahmad Fauzi, S.Pd.I',
      peran: 'Guru',
      user: 'ahmad.fauzi',
      pass: 'mts2026',
    },
  ];

  const { accounts, migrated } = await migrateAccountsToHashed(legacy, legacy);
  assert.equal(migrated, true);
  assert.equal(accounts[0].pass, undefined);
  assert.ok(accounts[0].passwordHash);
  assert.equal(accounts[0].isDefaultPassword, true);
  assert.equal(await verifyAccountPassword(accounts[0], 'mts2026'), true);
  assert.equal(await verifyAccountPassword(accounts[0], 'salah'), false);
});

test('changeOwnAccountPassword menolak sandi lama salah dan menyimpan hash baru dengan aman', async () => {
  const initialHash = await hashPassword('mts2026');
  const accounts: AkunGTK[] = [
    {
      id: 'GTK-2',
      nama: 'Ahmad Fauzi, S.Pd.I',
      peran: 'Guru',
      user: 'ahmad.fauzi',
      passwordHash: initialHash,
      isDefaultPassword: true,
    },
  ];

  const wrongOld = await changeOwnAccountPassword({
    accounts,
    accountId: 'GTK-2',
    currentPassword: 'bukan_password',
    newPassword: 'Fauzi#2027',
    confirmPassword: 'Fauzi#2027',
  });
  assert.equal(wrongOld.ok, false);

  const weakNew = await changeOwnAccountPassword({
    accounts,
    accountId: 'GTK-2',
    currentPassword: 'mts2026',
    newPassword: 'pendek',
    confirmPassword: 'pendek',
  });
  assert.equal(weakNew.ok, false);

  const success = await changeOwnAccountPassword({
    accounts,
    accountId: 'GTK-2',
    currentPassword: 'mts2026',
    newPassword: 'Fauzi#2027',
    confirmPassword: 'Fauzi#2027',
  });
  assert.equal(success.ok, true);
  if (success.ok) {
    assert.equal(success.updatedAccount.isDefaultPassword, false);
    assert.equal(success.updatedAccount.pass, undefined);
    assert.equal(await verifyAccountPassword(success.updatedAccount, 'mts2026'), false);
    assert.equal(await verifyAccountPassword(success.updatedAccount, 'Fauzi#2027'), true);
  }
});

test('createSecureAccountRecord dan resetAccountPasswordByOperator bekerja sesuai aturan keamanan', async () => {
  const created = await createSecureAccountRecord({
    id: 'GTK-99',
    nama: 'Siti Aminah, S.Pd',
    peran: 'Guru',
    user: 'siti.aminah',
    plainPassword: 'Aminah#2026',
    confirmPassword: 'Aminah#2026',
    mustChangePassword: true,
  });
  assert.equal(created.ok, true);
  if (!created.ok) return;

  assert.equal(created.account.mustChangePassword, true);
  assert.equal(created.account.pass, undefined);
  assert.equal(await verifyAccountPassword(created.account, 'Aminah#2026'), true);

  const reset = await resetAccountPasswordByOperator({
    accounts: [created.account],
    targetAccountId: 'GTK-99',
    newPassword: 'ResetBaru#2027',
    confirmPassword: 'ResetBaru#2027',
    mustChangeOnNextLogin: true,
  });
  assert.equal(reset.ok, true);
  if (reset.ok) {
    assert.equal(reset.updatedAccount.mustChangePassword, true);
    assert.equal(await verifyAccountPassword(reset.updatedAccount, 'Aminah#2026'), false);
    assert.equal(await verifyAccountPassword(reset.updatedAccount, 'ResetBaru#2027'), true);
  }
});

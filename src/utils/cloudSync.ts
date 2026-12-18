import { User } from 'firebase/auth';
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { BOOTSTRAP_ADMIN_EMAIL, OperationType, db, handleFirestoreError } from '../firebase';
import {
  AkunGTK,
  ArsipSurat,
  AtpItem,
  CapaianMapel,
  DataGuruLengkap,
  HasilUjianCBT,
  ItemPengumumanPortal,
  JurnalMengajar,
  LogAudit,
  ModulAjarPancaCinta,
  PaketUjianCBT,
  PendaftarPPDB,
  PeranPengguna,
  ProfilPimpinan,
  PromesItem,
  ProtaItem,
  RiwayatGuruNonaktif,
  Siswa,
  SoalCBT,
  SupervisiAkademikRecord,
} from '../types/madrasah';
import { migrateAccountsToHashed } from './authSecurity';
import {
  sanitizeAkunGtkForFirestore,
  sanitizePengumumanPayload,
  sanitizePpdbPayload,
  sanitizeProfilPimpinan,
  stripUndefinedDeep,
} from './firestoreSchema';

export interface RingkasanPublik {
  totalSiswaAktif: number;
  persenKehadiran: number;
  totalPPDB: number;
  ppdbDiterima: number;
}

export interface PpdbPublicStatus {
  noReg: string;
  ppdbId: string;
  nama: string;
  jalur: PendaftarPPDB['jalur'];
  asal: string;
  tanggal: string;
  status: PendaftarPPDB['status'];
  targetKelas: string;
}

export interface StaffUserCloud {
  uid: string;
  email: string;
  nama: string;
  peran: PeranPengguna;
  active: boolean;
}

export interface StaffCloudAuthorization {
  authorized: boolean;
  isAdmin: boolean;
  peran: PeranPengguna | null;
  staffRecord: StaffUserCloud | null;
}

export function extractDocPayload<T extends object>(raw: Record<string, unknown>): T {
  const copy = { ...raw };
  delete copy.createdAt;
  delete copy.updatedAt;
  return copy as T;
}

function unwrapTimestampMillis(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (val && typeof val === 'object' && 'toMillis' in val && typeof (val as { toMillis: () => number }).toMillis === 'function') {
    return (val as { toMillis: () => number }).toMillis();
  }
  return 0;
}

// ====================
// 1. Public Portal Listeners & Lookups (Zero PII)
// ====================

export function subscribePublicPengumuman(
  onData: (items: ItemPengumumanPortal[]) => void,
  onError?: (err: Error) => void
): () => void {
  const path = 'pengumumanPortal';
  const q = query(
    collection(db, path),
    where('kategori', 'in', ['Pengumuman', 'Surat Edaran', 'Prestasi', 'Agenda']),
    limit(60)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => extractDocPayload<ItemPengumumanPortal>(d.data()))
        .sort((a, b) => (b.tanggal ?? '').localeCompare(a.tanggal ?? ''));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        }
      }
    }
  );
}

export async function fetchPublicPortalSettings(): Promise<{
  profil: ProfilPimpinan | null;
  ringkasan: RingkasanPublik | null;
}> {
  let profil: ProfilPimpinan | null = null;
  let ringkasan: RingkasanPublik | null = null;

  try {
    const snapProfil = await getDoc(doc(db, 'portalSettings', 'profilPimpinan'));
    if (snapProfil.exists()) {
      profil = extractDocPayload<ProfilPimpinan>(snapProfil.data());
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'portalSettings/profilPimpinan');
  }

  try {
    const snapRingkasan = await getDoc(doc(db, 'portalSettings', 'ringkasanPublik'));
    if (snapRingkasan.exists()) {
      ringkasan = extractDocPayload<RingkasanPublik>(snapRingkasan.data());
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'portalSettings/ringkasanPublik');
  }

  return { profil, ringkasan };
}

export async function lookupPublicPpdbStatus(noReg: string): Promise<PpdbPublicStatus | null> {
  const cleanId = noReg.trim().toUpperCase();
  if (!cleanId) return null;
  const path = `ppdbPublicStatus/${cleanId}`;
  try {
    const snap = await getDoc(doc(db, 'ppdbPublicStatus', cleanId));
    if (!snap.exists()) return null;
    return extractDocPayload<PpdbPublicStatus>(snap.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function submitPublicPpdbCloud(p: PendaftarPPDB): Promise<void> {
  const validated = sanitizePpdbPayload({
    ...p,
    status: 'Menunggu',
    noSK: '',
    migrated: false,
    targetKelas: 'VII-A',
  });
  if (!validated.ok) {
    throw new Error(validated.error);
  }
  const cleanPpdb = validated.data;
  const publicStatusDoc: PpdbPublicStatus = {
    noReg: cleanPpdb.noReg,
    ppdbId: cleanPpdb.id,
    nama: cleanPpdb.nama,
    jalur: cleanPpdb.jalur,
    asal: cleanPpdb.asal,
    tanggal: cleanPpdb.tanggal,
    status: 'Menunggu',
    targetKelas: 'VII-A',
  };

  const batch = writeBatch(db);
  batch.set(doc(db, 'ppdb', cleanPpdb.id), {
    ...stripUndefinedDeep(cleanPpdb),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(db, 'ppdbPublicStatus', cleanPpdb.noReg), {
    ...stripUndefinedDeep(publicStatusDoc),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `ppdb/${cleanPpdb.id}`);
  }
}

// ====================
// 2. Staff Authorization Check
// ====================

export async function resolveStaffCloudRole(user: User | null): Promise<StaffCloudAuthorization> {
  if (!user || !user.emailVerified) {
    return { authorized: false, isAdmin: false, peran: null, staffRecord: null };
  }

  const normalizedEmail = (user.email ?? '').trim().toLowerCase();
  if (normalizedEmail === BOOTSTRAP_ADMIN_EMAIL.toLowerCase()) {
    return {
      authorized: true,
      isAdmin: true,
      peran: 'Operator',
      staffRecord: {
        uid: user.uid,
        email: user.email ?? BOOTSTRAP_ADMIN_EMAIL,
        nama: user.displayName || 'Operator MTsS Nurrosyidiyah',
        peran: 'Operator',
        active: true,
      },
    };
  }

  try {
    const adminSnap = await getDoc(doc(db, 'admins', user.uid));
    if (adminSnap.exists()) {
      const data = adminSnap.data();
      return {
        authorized: true,
        isAdmin: true,
        peran: 'Operator',
        staffRecord: {
          uid: user.uid,
          email: String(data.email ?? user.email ?? ''),
          nama: String(data.nama ?? user.displayName ?? 'Admin Madrasah'),
          peran: 'Operator',
          active: true,
        },
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `admins/${user.uid}`);
  }

  try {
    const staffSnap = await getDoc(doc(db, 'staffUsers', user.uid));
    if (staffSnap.exists()) {
      const data = extractDocPayload<StaffUserCloud>(staffSnap.data());
      if (data.active) {
        return {
          authorized: true,
          isAdmin: false,
          peran: data.peran,
          staffRecord: data,
        };
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `staffUsers/${user.uid}`);
  }

  return { authorized: false, isAdmin: false, peran: null, staffRecord: null };
}

// ====================
// 3. One-Time Initial Seed Migration (Admin Only, Sentinel-Guarded)
// ====================

export interface FullSeedPayload {
  profil: ProfilPimpinan;
  ringkasan: RingkasanPublik;
  accounts: AkunGTK[];
  seedAccountsFallback: AkunGTK[];
  pengumumanPortal: ItemPengumumanPortal[];
  ppdb: PendaftarPPDB[];
  siswa: Siswa[];
  dataGuru: DataGuruLengkap[];
  riwayatGuru: RiwayatGuruNonaktif[];
  jurnal: JurnalMengajar[];
  surat: ArsipSurat[];
  mapel: CapaianMapel[];
  soalCBT: SoalCBT[];
  paketCBT: PaketUjianCBT[];
  hasilCBT: HasilUjianCBT[];
  modulAjarList: ModulAjarPancaCinta[];
  atpList: AtpItem[];
  protaList: ProtaItem[];
  promesList: PromesItem[];
  supervisiList: SupervisiAkademikRecord[];
  auditLogs: LogAudit[];
}

export async function checkCloudSeeded(): Promise<boolean> {
  try {
    const snap = await getDoc(doc(db, 'portalSettings', 'seedMeta'));
    return snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'portalSettings/seedMeta');
  }
}

export async function seedAllMadrasahDataToCloud(
  uid: string,
  payload: FullSeedPayload
): Promise<{ alreadySeeded: boolean; count: number }> {
  const already = await checkCloudSeeded();
  if (already) {
    return { alreadySeeded: true, count: 0 };
  }

  const { accounts: hashedAccounts } = await migrateAccountsToHashed(
    payload.accounts,
    payload.seedAccountsFallback
  );

  type BatchOp = { pathCol: string; id: string; data: Record<string, unknown> };
  const ops: BatchOp[] = [];

  const profilClean = sanitizeProfilPimpinan(payload.profil);
  if (profilClean.ok) {
    ops.push({
      pathCol: 'portalSettings',
      id: 'profilPimpinan',
      data: {
        ...stripUndefinedDeep(profilClean.data),
        updatedAt: serverTimestamp(),
      },
    });
  }

  ops.push({
    pathCol: 'portalSettings',
    id: 'ringkasanPublik',
    data: {
      ...stripUndefinedDeep(payload.ringkasan),
      updatedAt: serverTimestamp(),
    },
  });

  for (const a of hashedAccounts) {
    const clean = sanitizeAkunGtkForFirestore(a);
    if (clean.ok) {
      ops.push({
        pathCol: 'akunGTK',
        id: clean.data.id,
        data: {
          ...stripUndefinedDeep(clean.data),
          updatedAt: serverTimestamp(),
        },
      });
    }
  }

  for (const item of payload.pengumumanPortal) {
    const clean = sanitizePengumumanPayload(item);
    if (clean.ok) {
      ops.push({
        pathCol: 'pengumumanPortal',
        id: clean.data.id,
        data: {
          ...stripUndefinedDeep(clean.data),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
      });
    }
  }

  for (const p of payload.ppdb) {
    const clean = sanitizePpdbPayload(p);
    if (clean.ok) {
      ops.push({
        pathCol: 'ppdb',
        id: clean.data.id,
        data: {
          ...stripUndefinedDeep(clean.data),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
      });
      ops.push({
        pathCol: 'ppdbPublicStatus',
        id: clean.data.noReg,
        data: {
          noReg: clean.data.noReg,
          ppdbId: clean.data.id,
          nama: clean.data.nama,
          jalur: clean.data.jalur,
          asal: clean.data.asal,
          tanggal: clean.data.tanggal,
          status: clean.data.status,
          targetKelas: clean.data.targetKelas,
          updatedAt: serverTimestamp(),
        },
      });
    }
  }

  const pushCollection = <T extends { id: string }>(
    colName: string,
    rows: T[],
    includeCreatedAt = false
  ) => {
    for (const row of rows) {
      ops.push({
        pathCol: colName,
        id: row.id,
        data: {
          ...stripUndefinedDeep(row),
          ...(includeCreatedAt ? { createdAt: serverTimestamp() } : {}),
          updatedAt: serverTimestamp(),
        },
      });
    }
  };

  pushCollection('siswa', payload.siswa);
  pushCollection('dataGuru', payload.dataGuru);
  pushCollection('riwayatGuru', payload.riwayatGuru);
  pushCollection('jurnal', payload.jurnal);
  pushCollection('surat', payload.surat);
  pushCollection('mapel', payload.mapel);
  pushCollection('soalCBT', payload.soalCBT);
  pushCollection('paketCBT', payload.paketCBT);
  pushCollection('hasilCBT', payload.hasilCBT);
  pushCollection('modulAjar', payload.modulAjarList);
  pushCollection('atp', payload.atpList);
  pushCollection('prota', payload.protaList);
  pushCollection('promes', payload.promesList);
  pushCollection('supervisi', payload.supervisiList);

  for (const log of payload.auditLogs.slice(0, 25)) {
    ops.push({
      pathCol: 'auditLogs',
      id: log.id,
      data: {
        ...stripUndefinedDeep(log),
        createdAt: serverTimestamp(),
      },
    });
  }

  const CHUNK_SIZE = 350;
  for (let i = 0; i < ops.length; i += CHUNK_SIZE) {
    const slice = ops.slice(i, i + CHUNK_SIZE);
    const batch = writeBatch(db);
    for (const op of slice) {
      batch.set(doc(db, op.pathCol, op.id), op.data);
    }
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'seedBatch');
    }
  }

  try {
    await setDoc(doc(db, 'portalSettings', 'seedMeta'), {
      seededBy: uid,
      version: 1,
      seededAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'portalSettings/seedMeta');
  }

  return { alreadySeeded: false, count: ops.length };
}

// ====================
// 4. Protected Staff Live Sync & One-Time Reads
// ====================

export interface StaffLiveCallbacks {
  onProfil: (profil: ProfilPimpinan) => void;
  onAccounts: (accounts: AkunGTK[]) => void;
  onSiswa: (siswa: Siswa[]) => void;
  onPpdb: (ppdb: PendaftarPPDB[]) => void;
  onJurnal: (jurnal: JurnalMengajar[]) => void;
  onSurat: (surat: ArsipSurat[]) => void;
  onError?: (err: Error) => void;
}

export function subscribeStaffLiveCollections(cb: StaffLiveCallbacks): () => void {
  const emitErr = (error: unknown, op: OperationType, path: string) => {
    try {
      handleFirestoreError(error, op, path);
    } catch (wrapped) {
      if (cb.onError && wrapped instanceof Error) {
        cb.onError(wrapped);
      }
    }
  };

  const unsubProfil = onSnapshot(
    doc(db, 'portalSettings', 'profilPimpinan'),
    (snap) => {
      if (snap.exists()) {
        cb.onProfil(extractDocPayload<ProfilPimpinan>(snap.data()));
      }
    },
    (error) => emitErr(error, OperationType.GET, 'portalSettings/profilPimpinan')
  );

  const unsubAccounts = onSnapshot(
    query(collection(db, 'akunGTK'), limit(100)),
    (snap) => {
      if (!snap.empty) {
        cb.onAccounts(snap.docs.map((d) => extractDocPayload<AkunGTK>(d.data())));
      }
    },
    (error) => emitErr(error, OperationType.LIST, 'akunGTK')
  );

  const unsubSiswa = onSnapshot(
    query(collection(db, 'siswa'), limit(500)),
    (snap) => {
      if (!snap.empty) {
        const rows = snap.docs
          .slice()
          .sort((a, b) => unwrapTimestampMillis(b.data().updatedAt) - unwrapTimestampMillis(a.data().updatedAt))
          .map((d) => extractDocPayload<Siswa>(d.data()));
        cb.onSiswa(rows);
      }
    },
    (error) => emitErr(error, OperationType.LIST, 'siswa')
  );

  const unsubPpdb = onSnapshot(
    query(collection(db, 'ppdb'), limit(300)),
    (snap) => {
      if (!snap.empty) {
        const rows = snap.docs
          .slice()
          .sort((a, b) => unwrapTimestampMillis(b.data().createdAt) - unwrapTimestampMillis(a.data().createdAt))
          .map((d) => extractDocPayload<PendaftarPPDB>(d.data()));
        cb.onPpdb(rows);
      }
    },
    (error) => emitErr(error, OperationType.LIST, 'ppdb')
  );

  const unsubJurnal = onSnapshot(
    query(collection(db, 'jurnal'), limit(300)),
    (snap) => {
      if (!snap.empty) {
        const rows = snap.docs
          .slice()
          .sort((a, b) => unwrapTimestampMillis(b.data().updatedAt) - unwrapTimestampMillis(a.data().updatedAt))
          .map((d) => extractDocPayload<JurnalMengajar>(d.data()));
        cb.onJurnal(rows);
      }
    },
    (error) => emitErr(error, OperationType.LIST, 'jurnal')
  );

  const unsubSurat = onSnapshot(
    query(collection(db, 'surat'), limit(300)),
    (snap) => {
      if (!snap.empty) {
        const rows = snap.docs
          .slice()
          .sort((a, b) => unwrapTimestampMillis(b.data().updatedAt) - unwrapTimestampMillis(a.data().updatedAt))
          .map((d) => extractDocPayload<ArsipSurat>(d.data()));
        cb.onSurat(rows);
      }
    },
    (error) => emitErr(error, OperationType.LIST, 'surat')
  );

  return () => {
    unsubProfil();
    unsubAccounts();
    unsubSiswa();
    unsubPpdb();
    unsubJurnal();
    unsubSurat();
  };
}

async function fetchBoundedCollection<T extends object>(colName: string, maxItems = 200): Promise<T[] | null> {
  try {
    const snap = await getDocs(query(collection(db, colName), limit(maxItems)));
    if (snap.empty) return null;
    return snap.docs.map((d) => extractDocPayload<T>(d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colName);
  }
}

export async function loadStaffReferenceCollections(isAdmin: boolean) {
  const [
    dataGuru,
    riwayatGuru,
    mapel,
    soalCBT,
    paketCBT,
    hasilCBT,
    modulAjarList,
    atpList,
    protaList,
    promesList,
    supervisiList,
    auditLogs,
    staffUsers,
  ] = await Promise.all([
    fetchBoundedCollection<DataGuruLengkap>('dataGuru', 200),
    fetchBoundedCollection<RiwayatGuruNonaktif>('riwayatGuru', 200),
    fetchBoundedCollection<CapaianMapel>('mapel', 100),
    fetchBoundedCollection<SoalCBT>('soalCBT', 300),
    fetchBoundedCollection<PaketUjianCBT>('paketCBT', 100),
    fetchBoundedCollection<HasilUjianCBT>('hasilCBT', 300),
    fetchBoundedCollection<ModulAjarPancaCinta>('modulAjar', 200),
    fetchBoundedCollection<AtpItem>('atp', 200),
    fetchBoundedCollection<ProtaItem>('prota', 200),
    fetchBoundedCollection<PromesItem>('promes', 200),
    fetchBoundedCollection<SupervisiAkademikRecord>('supervisi', 200),
    fetchBoundedCollection<LogAudit>('auditLogs', 50),
    isAdmin ? fetchBoundedCollection<StaffUserCloud>('staffUsers', 100) : Promise.resolve(null),
  ]);

  return {
    dataGuru,
    riwayatGuru,
    mapel,
    soalCBT,
    paketCBT,
    hasilCBT,
    modulAjarList,
    atpList,
    protaList,
    promesList,
    supervisiList,
    auditLogs,
    staffUsers,
  };
}

// ====================
// 5. Cloud Mutation Helpers (Staff / Admin)
// ====================

export async function saveCloudPengumuman(
  item: ItemPengumumanPortal,
  isEdit: boolean
): Promise<void> {
  const clean = sanitizePengumumanPayload(item);
  if (!clean.ok) throw new Error(clean.error);
  const data = stripUndefinedDeep(clean.data);
  const path = `pengumumanPortal/${data.id}`;

  try {
    if (isEdit) {
      const existingSnap = await getDoc(doc(db, 'pengumumanPortal', data.id));
      if (existingSnap.exists()) {
        await updateDoc(doc(db, 'pengumumanPortal', data.id), {
          kategori: data.kategori,
          judul: data.judul,
          nomorSurat: data.nomorSurat ?? '',
          tanggal: data.tanggal,
          ringkasan: data.ringkasan,
          detail: data.detail,
          penulis: data.penulis,
          sorotan: Boolean(data.sorotan),
          fotoUrls: data.fotoUrls ?? [],
          updatedAt: serverTimestamp(),
        });
        return;
      }
    }
    await setDoc(doc(db, 'pengumumanPortal', data.id), {
      ...data,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, isEdit ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteCloudPengumuman(id: string): Promise<void> {
  const path = `pengumumanPortal/${id}`;
  try {
    await deleteDoc(doc(db, 'pengumumanPortal', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveCloudProfilPimpinan(profil: ProfilPimpinan): Promise<void> {
  const clean = sanitizeProfilPimpinan(profil);
  if (!clean.ok) throw new Error(clean.error);
  const path = 'portalSettings/profilPimpinan';
  try {
    await setDoc(doc(db, 'portalSettings', 'profilPimpinan'), {
      ...stripUndefinedDeep(clean.data),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncCloudRingkasanPublik(ringkasan: RingkasanPublik): Promise<void> {
  const path = 'portalSettings/ringkasanPublik';
  try {
    await setDoc(doc(db, 'portalSettings', 'ringkasanPublik'), {
      ...stripUndefinedDeep(ringkasan),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveCloudAkunGtk(akun: AkunGTK, isUpdate = false): Promise<void> {
  const clean = sanitizeAkunGtkForFirestore(akun);
  if (!clean.ok) throw new Error(clean.error);
  const path = `akunGTK/${clean.data.id}`;
  try {
    if (isUpdate) {
      await setDoc(
        doc(db, 'akunGTK', clean.data.id),
        {
          ...stripUndefinedDeep(clean.data),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    } else {
      await setDoc(doc(db, 'akunGTK', clean.data.id), {
        ...stripUndefinedDeep(clean.data),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isUpdate ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteCloudAkunGtk(id: string): Promise<void> {
  const path = `akunGTK/${id}`;
  try {
    await deleteDoc(doc(db, 'akunGTK', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function updateCloudPpdbRecord(p: PendaftarPPDB): Promise<void> {
  const clean = sanitizePpdbPayload(p);
  if (!clean.ok) throw new Error(clean.error);
  const batch = writeBatch(db);
  batch.update(doc(db, 'ppdb', clean.data.id), {
    status: clean.data.status,
    noSK: clean.data.noSK,
    targetKelas: clean.data.targetKelas,
    migrated: clean.data.migrated,
    updatedAt: serverTimestamp(),
  });
  batch.set(
    doc(db, 'ppdbPublicStatus', clean.data.noReg),
    {
      noReg: clean.data.noReg,
      ppdbId: clean.data.id,
      nama: clean.data.nama,
      jalur: clean.data.jalur,
      asal: clean.data.asal,
      tanggal: clean.data.tanggal,
      status: clean.data.status,
      targetKelas: clean.data.targetKelas,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `ppdb/${clean.data.id}`);
  }
}

export async function migrateCloudPpdbToSiswa(
  student: Siswa,
  updatedPpdb: PendaftarPPDB
): Promise<void> {
  const cleanPpdb = sanitizePpdbPayload(updatedPpdb);
  if (!cleanPpdb.ok) throw new Error(cleanPpdb.error);
  const batch = writeBatch(db);
  batch.set(doc(db, 'siswa', student.id), {
    ...stripUndefinedDeep(student),
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(db, 'ppdb', cleanPpdb.data.id), {
    migrated: true,
    updatedAt: serverTimestamp(),
  });
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `siswa/${student.id}`);
  }
}

export async function saveCloudEntity<T extends { id: string }>(
  colName: string,
  record: T,
  isUpdate = false
): Promise<void> {
  const path = `${colName}/${record.id}`;
  try {
    await setDoc(doc(db, colName, record.id), {
      ...stripUndefinedDeep(record),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, isUpdate ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function batchSaveCloudEntities<T extends { id: string }>(
  colName: string,
  records: T[]
): Promise<void> {
  const CHUNK_SIZE = 350;
  for (let i = 0; i < records.length; i += CHUNK_SIZE) {
    const batch = writeBatch(db);
    for (const r of records.slice(i, i + CHUNK_SIZE)) {
      batch.set(doc(db, colName, r.id), {
        ...stripUndefinedDeep(r),
        updatedAt: serverTimestamp(),
      });
    }
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, colName);
    }
  }
}

export async function deleteCloudEntity(colName: string, id: string): Promise<void> {
  const path = `${colName}/${id}`;
  try {
    await deleteDoc(doc(db, colName, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function appendCloudAuditLog(log: LogAudit): Promise<void> {
  const path = `auditLogs/${log.id}`;
  try {
    await setDoc(doc(db, 'auditLogs', log.id), {
      ...stripUndefinedDeep(log),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function saveCloudStaffUser(
  staff: StaffUserCloud,
  isUpdate = false
): Promise<void> {
  const path = `staffUsers/${staff.uid}`;
  try {
    if (isUpdate) {
      await updateDoc(doc(db, 'staffUsers', staff.uid), {
        email: staff.email.trim(),
        nama: staff.nama.trim(),
        peran: staff.peran,
        active: Boolean(staff.active),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'staffUsers', staff.uid), {
        uid: staff.uid.trim(),
        email: staff.email.trim(),
        nama: staff.nama.trim(),
        peran: staff.peran,
        active: Boolean(staff.active),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isUpdate ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteCloudStaffUser(uid: string): Promise<void> {
  const path = `staffUsers/${uid}`;
  try {
    await deleteDoc(doc(db, 'staffUsers', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  User as FirebaseUser,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import { InternalDashboard } from './components/InternalDashboard';
import { LoginModal } from './components/LoginModal';
import { OriginalPublicPortal } from './components/OriginalPublicPortal';
import { BOOTSTRAP_ADMIN_EMAIL, auth, googleProvider } from './firebase';
import {
  SEED_AKUN_GTK,
  SEED_AUDIT_LOG,
  SEED_CAPAIAN_MAPEL,
  SEED_DATA_GURU,
  SEED_JURNAL,
  SEED_PENGUMUMAN_PORTAL,
  SEED_PPDB,
  SEED_PROFIL_PIMPINAN,
  SEED_RIWAYAT_GURU_NONAKTIF,
  SEED_SISWA,
  SEED_SUMBER_DATA,
  SEED_SURAT,
  SEED_TREN_BULANAN,
} from './data/seedData';
import {
  SEED_HASIL_CBT,
  SEED_PAKET_CBT,
  SEED_SOAL_CBT,
} from './data/cbtSeedData';
import {
  SEED_ATP_FASE_D,
  SEED_MODUL_AJAR,
  SEED_PROMES,
  SEED_PROTA,
  SEED_SUPERVISI_RECORDS,
} from './data/perangkatAjarSeedData';
import {
  AkunGTK,
  ArsipSurat,
  AtpItem,
  CapaianMapel,
  DataGuruLengkap,
  DokumenKelengkapanGTK,
  FilterAnalitik,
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
  StatusPPDB,
  StatusSupervisi,
  SumberDataIntegrasi,
  SupervisiAkademikRecord,
} from './types/madrasah';
import {
  computeDashboardMetrics,
  generateCsvContent,
  parseStudentCsv,
} from './utils/analytics';
import {
  GuruTuImportResult,
  deactivateGuruRecord,
  deleteHistoryEntry,
  removeInactiveGuruWithHistory,
  restoreGuruFromHistory,
  updateHistoryEntry,
} from './utils/rekapanEngine';
import {
  nowModernTimestamp,
  todayIsoDate,
  todayModernDate,
} from './utils/dateFormat';
import {
  changeOwnAccountPassword,
  createSecureAccountRecord,
  migrateAccountsToHashed,
  resetAccountPasswordByOperator,
} from './utils/authSecurity';
import { mergePengumumanSeed } from './utils/portalKabar';
import {
  RingkasanPublik,
  StaffCloudAuthorization,
  StaffUserCloud,
  appendCloudAuditLog,
  batchSaveCloudEntities,
  checkCloudSeeded,
  deleteCloudAkunGtk,
  deleteCloudEntity,
  deleteCloudPengumuman,
  deleteCloudStaffUser,
  fetchPublicPortalSettings,
  loadStaffReferenceCollections,
  lookupPublicPpdbStatus,
  migrateCloudPpdbToSiswa,
  resolveStaffCloudRole,
  saveCloudAkunGtk,
  saveCloudEntity,
  saveCloudPengumuman,
  saveCloudProfilPimpinan,
  saveCloudStaffUser,
  seedAllMadrasahDataToCloud,
  submitPublicPpdbCloud,
  subscribePublicPengumuman,
  subscribeStaffLiveCollections,
  syncCloudRingkasanPublik,
  updateCloudPpdbRecord,
} from './utils/cloudSync';

const STORAGE_KEYS = {
  siswa: 'mtss_nurrosyidiyah_buku_induk_v2',
  ppdb: 'mtss_nurrosyidiyah_ppdb_v2',
  jurnal: 'jurnal_mts_nurrosyidiyah',
  surat: 'arsip_surat_mts',
  profil: 'profil_pimpinan_mts',
  accounts: 'akun_gtk_mts',
  mapel: 'mtss_nurrosyidiyah_mapel_rdm_v1',
  audit: 'mtss_nurrosyidiyah_audit_v1',
  soalCbt: 'mtss_nurrosyidiyah_cbt_soal_v1',
  paketCbt: 'mtss_nurrosyidiyah_cbt_paket_v1',
  hasilCbt: 'mtss_nurrosyidiyah_cbt_hasil_v1',
  modulAjar: 'mtss_nurrosyidiyah_modul_ajar_v1',
  atp: 'mtss_nurrosyidiyah_atp_v1',
  prota: 'mtss_nurrosyidiyah_prota_v1',
  promes: 'mtss_nurrosyidiyah_promes_v1',
  supervisi: 'mtss_nurrosyidiyah_supervisi_v1',
  dataGuru: 'mtss_nurrosyidiyah_data_guru_v1',
  riwayatGuru: 'mtss_nurrosyidiyah_riwayat_guru_v1',
  pengumumanPortal: 'mtss_nurrosyidiyah_pengumuman_portal_v1',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [loggedInUser, setLoggedInUser] = useState<AkunGTK | null>(null);
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [preferredLoginRole, setPreferredLoginRole] = useState<PeranPengguna>('Guru');
  const [pendingLoginScreen, setPendingLoginScreen] = useState<'kabar-portal' | null>(null);
  const [initialScreen, setInitialScreen] = useState<
    | 'launcher'
    | 'analitik'
    | 'jurnal-guru'
    | 'e-surat'
    | 'buku-induk'
    | 'ppdb'
    | 'keamanan-akun'
    | 'operator-panel'
    | 'kabar-portal'
  >('launcher');
  const [initialCategory, setInitialCategory] = useState<'semua' | 'guru' | 'tu' | 'kemenag'>('semua');

  const [maskPII, setMaskPII] = useState(false);

  const [accounts, setAccounts] = useState<AkunGTK[]>(() =>
    readStorage(STORAGE_KEYS.accounts, SEED_AKUN_GTK)
  );
  const [dataGuru, setDataGuru] = useState<DataGuruLengkap[]>(() =>
    readStorage(STORAGE_KEYS.dataGuru, SEED_DATA_GURU)
  );
  const [riwayatGuru, setRiwayatGuru] = useState<RiwayatGuruNonaktif[]>(() =>
    readStorage(STORAGE_KEYS.riwayatGuru, SEED_RIWAYAT_GURU_NONAKTIF)
  );
  const [siswa, setSiswa] = useState<Siswa[]>(() => readStorage(STORAGE_KEYS.siswa, SEED_SISWA));
  const [ppdb, setPpdb] = useState<PendaftarPPDB[]>(() => readStorage(STORAGE_KEYS.ppdb, SEED_PPDB));
  const [jurnal, setJurnal] = useState<JurnalMengajar[]>(() =>
    readStorage(STORAGE_KEYS.jurnal, SEED_JURNAL)
  );
  const [surat, setSurat] = useState<ArsipSurat[]>(() => readStorage(STORAGE_KEYS.surat, SEED_SURAT));
  const [profil, setProfil] = useState<ProfilPimpinan>(() => ({
    ...SEED_PROFIL_PIMPINAN,
    ...readStorage(STORAGE_KEYS.profil, SEED_PROFIL_PIMPINAN),
  }));
  const [mapel, setMapel] = useState<CapaianMapel[]>(() =>
    readStorage(STORAGE_KEYS.mapel, SEED_CAPAIAN_MAPEL)
  );
  const [auditLogs, setAuditLogs] = useState<LogAudit[]>(() =>
    readStorage(STORAGE_KEYS.audit, SEED_AUDIT_LOG)
  );
  const [soalCBT, setSoalCBT] = useState<SoalCBT[]>(() =>
    readStorage(STORAGE_KEYS.soalCbt, SEED_SOAL_CBT)
  );
  const [paketCBT, setPaketCBT] = useState<PaketUjianCBT[]>(() =>
    readStorage(STORAGE_KEYS.paketCbt, SEED_PAKET_CBT)
  );
  const [hasilCBT, setHasilCBT] = useState<HasilUjianCBT[]>(() =>
    readStorage(STORAGE_KEYS.hasilCbt, SEED_HASIL_CBT)
  );
  const [modulAjarList, setModulAjarList] = useState<ModulAjarPancaCinta[]>(() =>
    readStorage(STORAGE_KEYS.modulAjar, SEED_MODUL_AJAR)
  );
  const [atpList, setAtpList] = useState<AtpItem[]>(() =>
    readStorage(STORAGE_KEYS.atp, SEED_ATP_FASE_D)
  );
  const [protaList, setProtaList] = useState<ProtaItem[]>(() =>
    readStorage(STORAGE_KEYS.prota, SEED_PROTA)
  );
  const [promesList, setPromesList] = useState<PromesItem[]>(() =>
    readStorage(STORAGE_KEYS.promes, SEED_PROMES)
  );
  const [supervisiList, setSupervisiList] = useState<SupervisiAkademikRecord[]>(() =>
    readStorage(STORAGE_KEYS.supervisi, SEED_SUPERVISI_RECORDS)
  );
  const [pengumumanPortal, setPengumumanPortal] = useState<ItemPengumumanPortal[]>(() =>
    mergePengumumanSeed(
      readStorage(STORAGE_KEYS.pengumumanPortal, SEED_PENGUMUMAN_PORTAL),
      SEED_PENGUMUMAN_PORTAL
    )
  );
  const [sources, setSources] = useState<SumberDataIntegrasi[]>(SEED_SUMBER_DATA);

  const [filter, setFilter] = useState<FilterAnalitik>({
    tingkat: 'Semua',
    rombel: '',
    jalurPPDB: 'Semua',
    pencarian: '',
  });

  // Cloud & Firebase Auth State
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [cloudAuthState, setCloudAuthState] = useState<StaffCloudAuthorization>({
    authorized: false,
    isAdmin: false,
    peran: null,
    staffRecord: null,
  });
  const [cloudSeeded, setCloudSeeded] = useState(false);
  const [publicSummary, setPublicSummary] = useState<RingkasanPublik | null>(null);
  const [staffUsers, setStaffUsers] = useState<StaffUserCloud[]>([]);

  const autoSeedAttemptedRef = useRef(false);
  const cloudAuthRef = useRef(cloudAuthState);
  cloudAuthRef.current = cloudAuthState;
  const cloudSeededRef = useRef(cloudSeeded);
  cloudSeededRef.current = cloudSeeded;
  const pendingCloudDataRef = useRef({
    profil,
    accounts,
    pengumumanPortal,
    ppdb,
    siswa,
    dataGuru,
    riwayatGuru,
    jurnal,
    surat,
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
  });
  pendingCloudDataRef.current = {
    profil,
    accounts,
    pengumumanPortal,
    ppdb,
    siswa,
    dataGuru,
    riwayatGuru,
    jurnal,
    surat,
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
  };

  useEffect(() => {
    let cancelled = false;
    const needsMigration = accounts.some((a) => !a.passwordHash || Boolean(a.pass));
    if (!needsMigration) return;
    migrateAccountsToHashed(accounts, SEED_AKUN_GTK).then(({ accounts: next, migrated }) => {
      if (!cancelled && migrated) {
        setAccounts(next);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [accounts]);

  // 1. Firebase Auth state listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setCloudAuthState({
          authorized: false,
          isAdmin: false,
          peran: null,
          staffRecord: null,
        });
        setCloudSeeded(false);
        setStaffUsers([]);
        autoSeedAttemptedRef.current = false;
        setAuthReady(true);
        return;
      }
      try {
        const resolved = await resolveStaffCloudRole(user);
        setCloudAuthState(resolved);
      } catch (err) {
        console.error('Gagal memverifikasi otorisasi cloud:', err);
        setCloudAuthState({
          authorized: false,
          isAdmin: false,
          peran: null,
          staffRecord: null,
        });
      } finally {
        setAuthReady(true);
      }
    });
    return () => unsub();
  }, []);

  // 2. Public portal live sync (pengumumanPortal + profilPimpinan + ringkasanPublik)
  useEffect(() => {
    let active = true;
    const unsubPublic = subscribePublicPengumuman(
      (cloudItems) => {
        if (!active) return;
        if (cloudItems.length > 0 || (cloudAuthRef.current.authorized && cloudSeededRef.current)) {
          setPengumumanPortal(cloudItems);
        }
      },
      (err) => {
        console.warn('Sinkronisasi pengumuman publik:', err.message);
      }
    );

    fetchPublicPortalSettings()
      .then(({ profil: cloudProfil, ringkasan: cloudRingkasan }) => {
        if (!active) return;
        if (cloudProfil) {
          setProfil((prev) => ({ ...prev, ...cloudProfil }));
        }
        if (cloudRingkasan) {
          setPublicSummary(cloudRingkasan);
        }
      })
      .catch((err) => {
        console.warn('Gagal mengambil pengaturan publik:', err);
      });

    return () => {
      active = false;
      unsubPublic();
    };
  }, []);

  // 3. Protected staff live sync & one-time sentinel-guarded initial seed (Admin only)
  useEffect(() => {
    if (!authReady || !firebaseUser || !cloudAuthState.authorized) return;

    let cancelled = false;
    let unsubStaff: (() => void) | null = null;

    const bootstrapAndListen = async () => {
      try {
        let seeded = await checkCloudSeeded();
        if (cancelled) return;

        if (!seeded && cloudAuthState.isAdmin && !autoSeedAttemptedRef.current) {
          autoSeedAttemptedRef.current = true;
          const snap = pendingCloudDataRef.current;
          const baseMetrics = computeDashboardMetrics({
            siswa: snap.siswa,
            ppdb: snap.ppdb,
            jurnal: snap.jurnal,
            surat: snap.surat,
            mapel: snap.mapel,
            filter: { tingkat: 'Semua', rombel: '', jalurPPDB: 'Semua', pencarian: '' },
          });
          await seedAllMadrasahDataToCloud(firebaseUser.uid, {
            profil: snap.profil,
            ringkasan: {
              totalSiswaAktif: baseMetrics.totalSiswaAktif,
              persenKehadiran: baseMetrics.persenKehadiran,
              totalPPDB: baseMetrics.totalPPDB,
              ppdbDiterima: baseMetrics.ppdbDiterima,
            },
            accounts: snap.accounts,
            seedAccountsFallback: SEED_AKUN_GTK,
            pengumumanPortal: snap.pengumumanPortal,
            ppdb: snap.ppdb,
            siswa: snap.siswa,
            dataGuru: snap.dataGuru,
            riwayatGuru: snap.riwayatGuru,
            jurnal: snap.jurnal,
            surat: snap.surat,
            mapel: snap.mapel,
            soalCBT: snap.soalCBT,
            paketCBT: snap.paketCBT,
            hasilCBT: snap.hasilCBT,
            modulAjarList: snap.modulAjarList,
            atpList: snap.atpList,
            protaList: snap.protaList,
            promesList: snap.promesList,
            supervisiList: snap.supervisiList,
            auditLogs: snap.auditLogs,
          });
          if (cancelled) return;
          seeded = true;
        }

        setCloudSeeded(seeded);
        if (!seeded) return;

        unsubStaff = subscribeStaffLiveCollections({
          onProfil: (cloudProfil) => setProfil((prev) => ({ ...prev, ...cloudProfil })),
          onAccounts: (cloudAccounts) => setAccounts(cloudAccounts),
          onSiswa: (cloudSiswa) => setSiswa(cloudSiswa),
          onPpdb: (cloudPpdb) => setPpdb(cloudPpdb),
          onJurnal: (cloudJurnal) => setJurnal(cloudJurnal),
          onSurat: (cloudSurat) => setSurat(cloudSurat),
          onError: (err) => console.warn('Listener staf cloud:', err.message),
        });

        const refs = await loadStaffReferenceCollections(cloudAuthState.isAdmin);
        if (cancelled) return;
        if (refs.dataGuru) setDataGuru(refs.dataGuru);
        if (refs.riwayatGuru) setRiwayatGuru(refs.riwayatGuru);
        if (refs.mapel) setMapel(refs.mapel);
        if (refs.soalCBT) setSoalCBT(refs.soalCBT);
        if (refs.paketCBT) setPaketCBT(refs.paketCBT);
        if (refs.hasilCBT) setHasilCBT(refs.hasilCBT);
        if (refs.modulAjarList) setModulAjarList(refs.modulAjarList);
        if (refs.atpList) setAtpList(refs.atpList);
        if (refs.protaList) setProtaList(refs.protaList);
        if (refs.promesList) setPromesList(refs.promesList);
        if (refs.supervisiList) setSupervisiList(refs.supervisiList);
        if (refs.auditLogs) setAuditLogs(refs.auditLogs);
        if (refs.staffUsers) setStaffUsers(refs.staffUsers);
      } catch (err) {
        console.error('Gagal mengaktifkan sinkronisasi cloud staf:', err);
      }
    };

    void bootstrapAndListen();

    return () => {
      cancelled = true;
      if (unsubStaff) unsubStaff();
    };
  }, [authReady, firebaseUser, cloudAuthState.authorized, cloudAuthState.isAdmin]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.accounts, JSON.stringify(accounts));
  }, [accounts]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.dataGuru, JSON.stringify(dataGuru));
  }, [dataGuru]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.riwayatGuru, JSON.stringify(riwayatGuru));
  }, [riwayatGuru]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.siswa, JSON.stringify(siswa));
  }, [siswa]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.ppdb, JSON.stringify(ppdb));
  }, [ppdb]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.jurnal, JSON.stringify(jurnal));
  }, [jurnal]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.surat, JSON.stringify(surat));
  }, [surat]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.profil, JSON.stringify(profil));
  }, [profil]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.mapel, JSON.stringify(mapel));
  }, [mapel]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.audit, JSON.stringify(auditLogs));
  }, [auditLogs]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.soalCbt, JSON.stringify(soalCBT));
  }, [soalCBT]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.paketCbt, JSON.stringify(paketCBT));
  }, [paketCBT]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.hasilCbt, JSON.stringify(hasilCBT));
  }, [hasilCBT]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.modulAjar, JSON.stringify(modulAjarList));
  }, [modulAjarList]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.atp, JSON.stringify(atpList));
  }, [atpList]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.prota, JSON.stringify(protaList));
  }, [protaList]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.promes, JSON.stringify(promesList));
  }, [promesList]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.supervisi, JSON.stringify(supervisiList));
  }, [supervisiList]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.pengumumanPortal, JSON.stringify(pengumumanPortal));
    } catch {
      // Abaikan jika kuota localStorage penuh; state tetap aktif di memori sesi
    }
  }, [pengumumanPortal]);

  useEffect(() => {
    setSources((prev) =>
      prev.map((src) => {
        if (src.id === 'src-induk') return { ...src, jumlahRekord: siswa.length };
        if (src.id === 'src-ppdb') return { ...src, jumlahRekord: ppdb.length };
        if (src.id === 'src-jurnal') return { ...src, jumlahRekord: jurnal.length };
        if (src.id === 'src-rdm') return { ...src, jumlahRekord: mapel.length };
        if (src.id === 'src-cbt') return { ...src, jumlahRekord: soalCBT.length + hasilCBT.length };
        if (src.id === 'src-perangkat') {
          return {
            ...src,
            jumlahRekord: modulAjarList.length + atpList.length + protaList.length + promesList.length,
          };
        }
        return src;
      })
    );
  }, [
    siswa.length,
    ppdb.length,
    jurnal.length,
    mapel.length,
    soalCBT.length,
    hasilCBT.length,
    modulAjarList.length,
    atpList.length,
    protaList.length,
    promesList.length,
  ]);

  const analytics = useMemo(
    () =>
      computeDashboardMetrics({
        siswa,
        ppdb,
        jurnal,
        surat,
        mapel,
        filter,
      }),
    [siswa, ppdb, jurnal, surat, mapel, filter]
  );

  const syncRingkasanSnapshot = useCallback(
    (nextSiswa: Siswa[], nextPpdb: PendaftarPPDB[], nextJurnal: JurnalMengajar[]) => {
      const metrics = computeDashboardMetrics({
        siswa: nextSiswa,
        ppdb: nextPpdb,
        jurnal: nextJurnal,
        surat,
        mapel,
        filter: { tingkat: 'Semua', rombel: '', jalurPPDB: 'Semua', pencarian: '' },
      });
      const summary: RingkasanPublik = {
        totalSiswaAktif: metrics.totalSiswaAktif,
        persenKehadiran: metrics.persenKehadiran,
        totalPPDB: metrics.totalPPDB,
        ppdbDiterima: metrics.ppdbDiterima,
      };
      setPublicSummary(summary);
      if (cloudAuthRef.current.authorized) {
        void syncCloudRingkasanPublik(summary).catch(console.error);
      }
    },
    [surat, mapel]
  );

  const appendAudit = (
    aksi: string,
    sumber: string,
    status: 'Berhasil' | 'Peringatan' = 'Berhasil'
  ) => {
    const waktu = nowModernTimestamp();
    const entry: LogAudit = {
      id: `L-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      waktu,
      aktor: (loggedInUser?.nama ?? 'Pengguna Publik').slice(0, 115),
      peran: loggedInUser?.peran ?? 'Tata Usaha',
      aksi: aksi.slice(0, 290),
      sumber: sumber.slice(0, 95),
      status,
    };
    setAuditLogs((prev) => [entry, ...prev.slice(0, 24)]);
    if (cloudAuthRef.current.authorized) {
      void appendCloudAuditLog(entry).catch(console.error);
    }
  };

  const handleOpenLogin = (
    role: PeranPengguna = 'Guru',
    targetScreen?: 'kabar-portal'
  ) => {
    setPreferredLoginRole(role);
    setPendingLoginScreen(targetScreen ?? null);
    setLoginModalOpen(true);
  };

  const handleLoginSuccess = (account: AkunGTK) => {
    setLoggedInUser(account);
    setLoginModalOpen(false);
    if (account.mustChangePassword) {
      setInitialCategory('semua');
      setInitialScreen('keamanan-akun');
      setPendingLoginScreen(null);
      window.scrollTo(0, 0);
      return;
    }
    if (pendingLoginScreen === 'kabar-portal') {
      setInitialCategory('semua');
      setInitialScreen('kabar-portal');
      setPendingLoginScreen(null);
      window.scrollTo(0, 0);
      return;
    }
    if (account.peran === 'Guru') {
      setInitialCategory('guru');
      setInitialScreen('launcher');
    } else if (account.peran === 'Tata Usaha') {
      setInitialCategory('tu');
      setInitialScreen('launcher');
    } else if (account.peran === 'Operator') {
      setInitialCategory('semua');
      setInitialScreen('operator-panel');
    } else {
      setInitialCategory('semua');
      setInitialScreen('analitik');
    }
    window.scrollTo(0, 0);
  };

  const handleGoogleLogin = async (
    preferredRole: PeranPengguna
  ): Promise<{ ok: true } | { ok: false; error: string }> => {
    try {
      let currentUser = auth.currentUser;
      if (!currentUser) {
        const cred = await signInWithPopup(auth, googleProvider);
        currentUser = cred.user;
      }
      const resolved = await resolveStaffCloudRole(currentUser);
      setFirebaseUser(currentUser);
      setCloudAuthState(resolved);

      if (!resolved.authorized) {
        return {
          ok: false,
          error: `Akun Google ${currentUser.email ?? ''} belum terdaftar sebagai pengelola cloud. Gunakan akun Admin (${BOOTSTRAP_ADMIN_EMAIL}) atau minta Admin menambahkan UID Google Anda (${currentUser.uid}) di Panel Admin Operator.`,
        };
      }

      const effectiveRole: PeranPengguna = resolved.isAdmin
        ? preferredRole
        : (resolved.peran ?? preferredRole);
      const emailLocal = (currentUser.email ?? '').split('@')[0].toLowerCase();
      const matchedAccount = accounts.find(
        (a) =>
          a.user.toLowerCase() === emailLocal ||
          (resolved.staffRecord?.nama &&
            a.nama.toLowerCase() === resolved.staffRecord.nama.toLowerCase())
      );

      const sessionAccount: AkunGTK = matchedAccount
        ? { ...matchedAccount, peran: effectiveRole }
        : {
            id: `google-${currentUser.uid}`,
            nama: resolved.staffRecord?.nama ?? currentUser.displayName ?? 'Pengelola Madrasah',
            peran: effectiveRole,
            user: currentUser.email ?? currentUser.uid,
            isDefaultPassword: false,
            mustChangePassword: false,
          };

      handleLoginSuccess(sessionAccount);
      return { ok: true };
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/popup-closed-by-user') {
        return { ok: false, error: 'Jendela login Google ditutup sebelum selesai.' };
      }
      if (code === 'auth/popup-blocked') {
        return { ok: false, error: 'Popup login Google diblokir oleh browser. Izinkan popup lalu coba lagi.' };
      }
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Gagal masuk dengan akun Google.',
      };
    }
  };

  const handleConnectGoogle = async (): Promise<{ ok: true } | { ok: false; error: string }> => {
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const resolved = await resolveStaffCloudRole(cred.user);
      setFirebaseUser(cred.user);
      setCloudAuthState(resolved);
      if (!resolved.authorized) {
        return {
          ok: false,
          error: `Akun Google ${cred.user.email ?? ''} terhubung, namun belum diotorisasi di cloud. Minta Admin menambahkan UID: ${cred.user.uid}`,
        };
      }
      return { ok: true };
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/popup-closed-by-user') {
        return { ok: false, error: 'Login Google dibatalkan sebelum selesai.' };
      }
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Gagal menghubungkan akun Google.',
      };
    }
  };

  const handleDisconnectGoogle = async (): Promise<void> => {
    await signOut(auth);
    setFirebaseUser(null);
    setCloudAuthState({
      authorized: false,
      isAdmin: false,
      peran: null,
      staffRecord: null,
    });
    setCloudSeeded(false);
    setStaffUsers([]);
  };

  const handleSeedCloudNow = async (): Promise<{ ok: boolean; message: string }> => {
    if (!firebaseUser || !cloudAuthState.isAdmin) {
      return { ok: false, message: 'Hanya Admin Google terverifikasi yang dapat mengunggah data awal.' };
    }
    try {
      const baseMetrics = computeDashboardMetrics({
        siswa,
        ppdb,
        jurnal,
        surat,
        mapel,
        filter: { tingkat: 'Semua', rombel: '', jalurPPDB: 'Semua', pencarian: '' },
      });
      const res = await seedAllMadrasahDataToCloud(firebaseUser.uid, {
        profil,
        ringkasan: {
          totalSiswaAktif: baseMetrics.totalSiswaAktif,
          persenKehadiran: baseMetrics.persenKehadiran,
          totalPPDB: baseMetrics.totalPPDB,
          ppdbDiterima: baseMetrics.ppdbDiterima,
        },
        accounts,
        seedAccountsFallback: SEED_AKUN_GTK,
        pengumumanPortal,
        ppdb,
        siswa,
        dataGuru,
        riwayatGuru,
        jurnal,
        surat,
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
      });
      setCloudSeeded(true);
      return {
        ok: true,
        message: res.alreadySeeded
          ? 'Data cloud sudah tersedia sebelumnya.'
          : `Berhasil mengunggah ${res.count} data awal madrasah ke cloud.`,
      };
    } catch (err) {
      return {
        ok: false,
        message: err instanceof Error ? err.message : 'Gagal mengunggah data awal ke cloud.',
      };
    }
  };

  const handleSaveStaffUser = async (staff: StaffUserCloud): Promise<void> => {
    const isUpdate = staffUsers.some((s) => s.uid === staff.uid);
    await saveCloudStaffUser(staff, isUpdate);
    setStaffUsers((prev) => {
      const idx = prev.findIndex((s) => s.uid === staff.uid);
      if (idx >= 0) {
        return prev.map((s) => (s.uid === staff.uid ? staff : s));
      }
      return [staff, ...prev];
    });
    appendAudit(`Mengatur izin akses cloud Google ${staff.email} (${staff.peran})`, 'Keamanan Cloud');
  };

  const handleDeleteStaffUser = async (uid: string): Promise<void> => {
    const target = staffUsers.find((s) => s.uid === uid);
    await deleteCloudStaffUser(uid);
    setStaffUsers((prev) => prev.filter((s) => s.uid !== uid));
    if (target) {
      appendAudit(`Mencabut izin cloud Google ${target.email}`, 'Keamanan Cloud', 'Peringatan');
    }
  };

  const handleSaveProfil = (nextProfil: ProfilPimpinan) => {
    setProfil(nextProfil);
    if (cloudAuthRef.current.authorized) {
      void saveCloudProfilPimpinan(nextProfil).catch(console.error);
    }
    appendAudit(`Memperbarui profil pimpinan (${nextProfil.namaKamad})`, 'Profil Madrasah');
  };

  const handleAddSiswa = (s: Omit<Siswa, 'id'>) => {
    const newItem: Siswa = { ...s, id: `S-${Date.now()}` };
    const nextSiswa = [newItem, ...siswa];
    setSiswa(nextSiswa);
    if (cloudAuthRef.current.authorized) {
      void saveCloudEntity('siswa', newItem, false).catch(console.error);
      syncRingkasanSnapshot(nextSiswa, ppdb, jurnal);
    }
    appendAudit(`Menambahkan siswa ${newItem.nama} (${newItem.kelas})`, 'Buku Induk');
  };

  const handleDeleteSiswa = (id: string) => {
    const target = siswa.find((x) => x.id === id);
    const nextSiswa = siswa.filter((x) => x.id !== id);
    setSiswa(nextSiswa);
    if (cloudAuthRef.current.authorized) {
      void deleteCloudEntity('siswa', id).catch(console.error);
      syncRingkasanSnapshot(nextSiswa, ppdb, jurnal);
    }
    if (target) appendAudit(`Menghapus siswa ${target.nama}`, 'Buku Induk', 'Peringatan');
  };

  const handleAddPPDB = (
    p: Omit<PendaftarPPDB, 'id' | 'noReg' | 'tanggal' | 'status' | 'noSK' | 'migrated'>
  ): PendaftarPPDB => {
    const tahun = new Date().getFullYear();
    const now = Date.now();
    const randCode = Math.random().toString(36).slice(2, 5).toUpperCase();
    const noReg = cloudAuthRef.current.authorized
      ? `PPDB-${tahun}-${String(ppdb.length + 1).padStart(4, '0')}-${randCode}`
      : `PPDB-${tahun}-${String(now).slice(-5)}${randCode}`;

    const created: PendaftarPPDB = {
      ...p,
      id: `P-${now}-${randCode}`,
      noReg,
      tanggal: todayModernDate(),
      status: 'Menunggu',
      noSK: '',
      migrated: false,
      targetKelas: p.targetKelas || 'VII-A',
    };
    const nextPpdb = [created, ...ppdb];
    setPpdb(nextPpdb);
    void submitPublicPpdbCloud(created).catch((err) => {
      console.warn('Pendaftaran PPDB tersimpan lokal (gagal sinkron cloud):', err);
    });
    if (cloudAuthRef.current.authorized) {
      syncRingkasanSnapshot(siswa, nextPpdb, jurnal);
      appendAudit(`Pendaftaran PPDB baru ${created.noReg} (${created.nama})`, 'Loket PPDB');
    }
    return created;
  };

  const handleUpdatePPDBStatus = (id: string, status: StatusPPDB) => {
    const target = ppdb.find((p) => p.id === id);
    if (!target) return;
    const updatedItem: PendaftarPPDB = {
      ...target,
      status,
      noSK: status === 'Diterima' && !target.noSK ? profil.noSKDefault : target.noSK,
    };
    const nextPpdb = ppdb.map((p) => (p.id === id ? updatedItem : p));
    setPpdb(nextPpdb);
    if (cloudAuthRef.current.authorized) {
      void updateCloudPpdbRecord(updatedItem).catch(console.error);
      syncRingkasanSnapshot(siswa, nextPpdb, jurnal);
    }
    appendAudit(`Mengubah status PPDB ${target.nama} -> ${status}`, 'Loket PPDB');
  };

  const handleUpdatePPDBTargetKelas = (id: string, targetKelas: string) => {
    const target = ppdb.find((p) => p.id === id);
    if (!target) return;
    const updatedItem: PendaftarPPDB = { ...target, targetKelas };
    setPpdb((prev) => prev.map((p) => (p.id === id ? updatedItem : p)));
    if (cloudAuthRef.current.authorized) {
      void updateCloudPpdbRecord(updatedItem).catch(console.error);
    }
  };

  const handleMigratePPDB = (id: string) => {
    const target = ppdb.find((p) => p.id === id);
    if (!target || target.migrated) return;
    const thn = String(new Date().getFullYear()).slice(-2);
    const nextUrut = String(siswa.length + 1).padStart(3, '0');
    const autoNIS = `${thn}${Number(thn) + 1}07${nextUrut}`;

    const newStudent: Siswa = {
      id: `S-${Date.now()}`,
      nis: autoNIS,
      nisn: target.nisn,
      nik: target.nik,
      nama: target.nama,
      jk: target.jk,
      ttl: target.ttl,
      kelas: target.targetKelas || 'VII-A',
      status: 'Aktif',
      noSK: target.noSK || profil.noSKDefault,
      asal: target.asal,
      ayah: target.ayah,
      ibu: target.ibu,
      hp: target.hp,
      alamat: target.alamat,
      rataNilai: 85,
      kehadiranPersen: 98,
    };

    const updatedPpdbRecord: PendaftarPPDB = { ...target, migrated: true };
    const nextSiswa = [newStudent, ...siswa];
    const nextPpdb = ppdb.map((p) => (p.id === id ? updatedPpdbRecord : p));

    setSiswa(nextSiswa);
    setPpdb(nextPpdb);
    if (cloudAuthRef.current.authorized) {
      void migrateCloudPpdbToSiswa(newStudent, updatedPpdbRecord).catch(console.error);
      syncRingkasanSnapshot(nextSiswa, nextPpdb, jurnal);
    }
    appendAudit(`Migrasi PPDB ${target.nama} ke Buku Induk (${newStudent.kelas})`, 'PPDB -> Buku Induk');
  };

  const handleAddJurnal = (j: Omit<JurnalMengajar, 'id'>) => {
    const newEntry: JurnalMengajar = { ...j, id: `J-${Date.now()}` };
    const nextJurnal = [newEntry, ...jurnal];
    setJurnal(nextJurnal);
    if (cloudAuthRef.current.authorized) {
      void saveCloudEntity('jurnal', newEntry, false).catch(console.error);
      syncRingkasanSnapshot(siswa, ppdb, nextJurnal);
    }
    appendAudit(`Menyimpan Jurnal ${j.mapel} (${j.kelas})`, 'Jurnal Guru');
  };

  const handleDeleteJurnal = (id: string) => {
    const nextJurnal = jurnal.filter((j) => j.id !== id);
    setJurnal(nextJurnal);
    if (cloudAuthRef.current.authorized) {
      void deleteCloudEntity('jurnal', id).catch(console.error);
      syncRingkasanSnapshot(siswa, ppdb, nextJurnal);
    }
    appendAudit('Menghapus entri jurnal mengajar', 'Jurnal Guru', 'Peringatan');
  };

  const handleAddSurat = (s: Omit<ArsipSurat, 'id' | 'tanggal'>) => {
    const newSurat: ArsipSurat = {
      ...s,
      id: `SR-${Date.now()}`,
      tanggal: todayModernDate(),
    };
    setSurat((prev) => [newSurat, ...prev]);
    if (cloudAuthRef.current.authorized) {
      void saveCloudEntity('surat', newSurat, false).catch(console.error);
    }
    appendAudit(`Mencatat surat keluar ${s.nomor}`, 'E-Surat TU');
  };

  const handleSyncMapelRDM = (mapelId: string) => {
    const target = mapel.find((m) => m.id === mapelId);
    if (!target) return;
    const updated = { ...target, sinkronRDM: true };
    setMapel((prev) => prev.map((m) => (m.id === mapelId ? updated : m)));
    if (cloudAuthRef.current.authorized) {
      void saveCloudEntity('mapel', updated, true).catch(console.error);
    }
    appendAudit('Sinkronisasi nilai RDM mata pelajaran', 'RDM Kemenag');
  };

  const handleAddSoalCBT = (s: Omit<SoalCBT, 'id'>) => {
    const newItem: SoalCBT = { ...s, id: `SOAL-${Date.now()}` };
    setSoalCBT((prev) => [newItem, ...prev]);
    if (cloudAuthRef.current.authorized) {
      void saveCloudEntity('soalCBT', newItem, false).catch(console.error);
    }
    appendAudit(`Menambah butir soal ${newItem.kode} (${newItem.mapel})`, 'Bank Soal CBT');
  };

  const handleDeleteSoalCBT = (id: string) => {
    const target = soalCBT.find((x) => x.id === id);
    setSoalCBT((prev) => prev.filter((x) => x.id !== id));
    if (cloudAuthRef.current.authorized) {
      void deleteCloudEntity('soalCBT', id).catch(console.error);
    }
    if (target) appendAudit(`Menghapus butir soal ${target.kode}`, 'Bank Soal CBT', 'Peringatan');
  };

  const handleAddPaketCBT = (p: Omit<PaketUjianCBT, 'id'>) => {
    const newItem: PaketUjianCBT = { ...p, id: `PKT-${Date.now()}` };
    setPaketCBT((prev) => [newItem, ...prev]);
    if (cloudAuthRef.current.authorized) {
      void saveCloudEntity('paketCBT', newItem, false).catch(console.error);
    }
    appendAudit(`Menerbitkan paket ${newItem.jenis} (${newItem.kodeToken})`, 'Ujian CBT');
  };

  const handleTogglePaketCBTStatus = (id: string) => {
    const target = paketCBT.find((p) => p.id === id);
    if (!target) return;
    const updated: PaketUjianCBT = {
      ...target,
      status: target.status === 'Aktif' ? 'Terjadwal' : 'Aktif',
    };
    setPaketCBT((prev) => prev.map((p) => (p.id === id ? updated : p)));
    if (cloudAuthRef.current.authorized) {
      void saveCloudEntity('paketCBT', updated, true).catch(console.error);
    }
  };

  const handleSaveHasilCBT = (h: Omit<HasilUjianCBT, 'id'>) => {
    const newItem: HasilUjianCBT = { ...h, id: `HSL-${Date.now()}` };
    setHasilCBT((prev) => [newItem, ...prev]);
    if (cloudAuthRef.current.authorized) {
      void saveCloudEntity('hasilCBT', newItem, false).catch(console.error);
    }
    appendAudit(`Menyimpan nilai ${h.jenis} ${h.namaPeserta} (${h.skorAkhir})`, 'Ujian CBT');
  };

  const handleSyncHasilCBTRDM = (hasilId: string) => {
    const target = hasilCBT.find((h) => h.id === hasilId);
    if (!target) return;
    const updated = { ...target, statusSinkronRDM: true };
    setHasilCBT((prev) => prev.map((h) => (h.id === hasilId ? updated : h)));
    if (cloudAuthRef.current.authorized) {
      void saveCloudEntity('hasilCBT', updated, true).catch(console.error);
    }
    appendAudit('Sinkronisasi nilai CBT ke RDM Kemenag', 'CBT -> RDM');
  };

  const handleSyncAllHasilCBTRDM = () => {
    const nextHasil = hasilCBT.map((h) => ({ ...h, statusSinkronRDM: true }));
    const nextMapel = mapel.map((m) => ({ ...m, sinkronRDM: true }));
    setHasilCBT(nextHasil);
    setMapel(nextMapel);
    if (cloudAuthRef.current.authorized) {
      void batchSaveCloudEntities('hasilCBT', nextHasil).catch(console.error);
      void batchSaveCloudEntities('mapel', nextMapel).catch(console.error);
    }
    appendAudit('Sinkronisasi massal seluruh hasil CBT ke RDM', 'CBT -> RDM');
  };

  const handleAddModulAjar = (m: Omit<ModulAjarPancaCinta, 'id'>) => {
    const newItem: ModulAjarPancaCinta = { ...m, id: `MA-${Date.now()}` };
    setModulAjarList((prev) => [newItem, ...prev]);
    if (cloudAuthRef.current.authorized) {
      void saveCloudEntity('modulAjar', newItem, false).catch(console.error);
    }
    appendAudit(`Menambah Modul Ajar ${newItem.kode} (${newItem.mapel})`, 'Perangkat Ajar');
  };

  const handleDeleteModulAjar = (id: string) => {
    const target = modulAjarList.find((m) => m.id === id);
    setModulAjarList((prev) => prev.filter((m) => m.id !== id));
    if (cloudAuthRef.current.authorized) {
      void deleteCloudEntity('modulAjar', id).catch(console.error);
    }
    if (target) appendAudit(`Menghapus Modul Ajar ${target.kode}`, 'Perangkat Ajar', 'Peringatan');
  };

  const handleAddATP = (a: Omit<AtpItem, 'id'>) => {
    const newItem: AtpItem = { ...a, id: `ATP-${Date.now()}` };
    setAtpList((prev) => [...prev, newItem]);
    if (cloudAuthRef.current.authorized) {
      void saveCloudEntity('atp', newItem, false).catch(console.error);
    }
    appendAudit(`Menambah Tujuan Pembelajaran ${newItem.kodeTP}`, 'ATP Fase D');
  };

  const handleDeleteATP = (id: string) => {
    const target = atpList.find((a) => a.id === id);
    setAtpList((prev) => prev.filter((a) => a.id !== id));
    if (cloudAuthRef.current.authorized) {
      void deleteCloudEntity('atp', id).catch(console.error);
    }
    if (target) appendAudit(`Menghapus TP ${target.kodeTP}`, 'ATP Fase D', 'Peringatan');
  };

  const handleAddProta = (p: Omit<ProtaItem, 'id'>) => {
    const newItem: ProtaItem = { ...p, id: `PRT-${Date.now()}` };
    setProtaList((prev) => [...prev, newItem]);
    if (cloudAuthRef.current.authorized) {
      void saveCloudEntity('prota', newItem, false).catch(console.error);
    }
    appendAudit(`Menyimpan alokasi Prota ${newItem.mapel} (${newItem.semester})`, 'Prota Kemenag');
  };

  const handleDeleteProta = (id: string) => {
    setProtaList((prev) => prev.filter((p) => p.id !== id));
    if (cloudAuthRef.current.authorized) {
      void deleteCloudEntity('prota', id).catch(console.error);
    }
    appendAudit('Menghapus entri Prota', 'Prota Kemenag', 'Peringatan');
  };

  const handleAddPromes = (p: Omit<PromesItem, 'id'>) => {
    const newItem: PromesItem = { ...p, id: `PRM-${Date.now()}` };
    setPromesList((prev) => [...prev, newItem]);
    if (cloudAuthRef.current.authorized) {
      void saveCloudEntity('promes', newItem, false).catch(console.error);
    }
    appendAudit(`Menambah distribusi pekan Promes ${newItem.mapel}`, 'Promes Kemenag');
  };

  const handleSaveSupervisi = (
    rec: Omit<SupervisiAkademikRecord, 'id'>,
    newStatus: StatusSupervisi
  ) => {
    const newRec: SupervisiAkademikRecord = { ...rec, id: `SUP-${Date.now()}` };
    setSupervisiList((prev) => [newRec, ...prev]);
    const targetModul = modulAjarList.find((m) => m.id === rec.modulId);
    const updatedModul = targetModul
      ? {
          ...targetModul,
          statusSupervisi: newStatus,
          skorSupervisi: rec.nilaiAkhirPersen,
          catatanSupervisor: rec.catatan,
        }
      : null;
    if (updatedModul) {
      setModulAjarList((prev) =>
        prev.map((m) => (m.id === rec.modulId ? updatedModul : m))
      );
    }
    if (cloudAuthRef.current.authorized) {
      void saveCloudEntity('supervisi', newRec, false).catch(console.error);
      if (updatedModul) {
        void saveCloudEntity('modulAjar', updatedModul, true).catch(console.error);
      }
    }
    appendAudit(
      `Menyimpan telaah supervisi "${rec.mapel}" (${rec.nilaiAkhirPersen}% · ${rec.predikat})`,
      'Supervisi Akademik'
    );
  };

  const handleSyncSource = (sourceId: string) => {
    setSources((prev) =>
      prev.map((src) =>
        src.id === sourceId
          ? { ...src, status: 'Terhubung', terakhirSinkron: 'Baru saja (Real-time)' }
          : src
      )
    );
    if (sourceId === 'src-rdm') {
      const nextMapel = mapel.map((m) => ({ ...m, sinkronRDM: true }));
      setMapel(nextMapel);
      if (cloudAuthRef.current.authorized) {
        void batchSaveCloudEntities('mapel', nextMapel).catch(console.error);
      }
    }
    appendAudit(`Sinkronisasi sumber data ${sourceId}`, 'Integrasi Data');
  };

  const handleSyncAllSources = () => {
    setSources((prev) =>
      prev.map((src) => ({
        ...src,
        status: 'Terhubung',
        terakhirSinkron: 'Baru saja (Real-time)',
      }))
    );
    const nextMapel = mapel.map((m) => ({ ...m, sinkronRDM: true }));
    setMapel(nextMapel);
    if (cloudAuthRef.current.authorized) {
      void batchSaveCloudEntities('mapel', nextMapel).catch(console.error);
    }
    appendAudit('Sinkronisasi menyeluruh semua sumber data', 'Integrasi Data');
  };

  const downloadFile = (filename: string, content: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportSummaryCsv = () => {
    const headers = ['Rombel', 'Tingkat', 'Laki-laki', 'Perempuan', 'Total Siswa', 'Kapasitas', 'Rata Nilai', 'Kehadiran (%)'];
    const rows = analytics.rombelBreakdown.map((r) => [
      r.rombel,
      r.tingkat,
      r.laki,
      r.perempuan,
      r.total,
      r.kapasitas,
      r.rataNilai,
      r.kehadiranPersen,
    ]);
    downloadFile(
      `Analitik_Rombel_MTsS_Nurrosyidiyah_${todayIsoDate()}.csv`,
      generateCsvContent(headers, rows),
      'text/csv;charset=utf-8;'
    );
    appendAudit('Mengunduh laporan ringkasan analitik CSV', 'Dasbor Analitik');
  };

  const handleExportSiswaCsv = () => {
    const headers = ['NIS', 'NISN', 'NIK', 'Nama Lengkap', 'JK', 'Kelas', 'Status', 'Asal Sekolah', 'No WA'];
    const rows = siswa.map((s) => [s.nis, s.nisn, s.nik, s.nama, s.jk, s.kelas, s.status, s.asal, s.hp]);
    downloadFile(
      'Buku_Induk_MTsS_Nurrosyidiyah.csv',
      generateCsvContent(headers, rows),
      'text/csv;charset=utf-8;'
    );
    appendAudit('Mengunduh export Buku Induk CSV (EMIS)', 'Buku Induk');
  };

  const handleDownloadBackupJson = () => {
    const payload = {
      madrasah: 'MTsS Nurrosyidiyah Kota Bogor',
      nsm: '121232710022',
      npsn: '20279518',
      waktuBackup: new Date().toISOString(),
      profilPimpinan: profil,
      akunGTK: accounts,
      jurnalMengajar: jurnal,
      arsipSuratKeluar: surat,
      bukuIndukSiswa: siswa,
      dataPPDB: ppdb,
      pengumumanPortal,
    };
    downloadFile(
      `Backup_Portal_MTsS_Nurrosyidiyah_${todayIsoDate()}.json`,
      JSON.stringify(payload, null, 2),
      'application/json'
    );
    appendAudit('Mengunduh backup lengkap JSON portal', 'Integrasi Data');
  };

  const handleImportBackupJson = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = JSON.parse(String(e.target?.result ?? '{}'));
        if (!Array.isArray(data.bukuIndukSiswa)) return;
        const importedSiswa = data.bukuIndukSiswa as Siswa[];
        setSiswa(importedSiswa);
        const importedPpdb = Array.isArray(data.dataPPDB) ? (data.dataPPDB as PendaftarPPDB[]) : ppdb;
        if (Array.isArray(data.dataPPDB)) setPpdb(importedPpdb);
        const importedJurnal = Array.isArray(data.jurnalMengajar)
          ? (data.jurnalMengajar as JurnalMengajar[])
          : jurnal;
        if (Array.isArray(data.jurnalMengajar)) setJurnal(importedJurnal);
        if (Array.isArray(data.arsipSuratKeluar)) setSurat(data.arsipSuratKeluar);
        if (Array.isArray(data.akunGTK)) {
          migrateAccountsToHashed(data.akunGTK, SEED_AKUN_GTK).then(({ accounts: secured }) => {
            setAccounts(secured);
          });
        }
        if (Array.isArray(data.pengumumanPortal)) {
          setPengumumanPortal(data.pengumumanPortal);
          if (cloudAuthRef.current.authorized) {
            for (const ann of data.pengumumanPortal as ItemPengumumanPortal[]) {
              void saveCloudPengumuman(ann, true).catch(console.error);
            }
          }
        }
        if (data.profilPimpinan) {
          const mergedProfil = { ...profil, ...data.profilPimpinan };
          setProfil(mergedProfil);
          if (cloudAuthRef.current.authorized) {
            void saveCloudProfilPimpinan(mergedProfil).catch(console.error);
          }
        }
        if (cloudAuthRef.current.authorized) {
          void batchSaveCloudEntities('siswa', importedSiswa).catch(console.error);
          if (Array.isArray(data.jurnalMengajar)) {
            void batchSaveCloudEntities('jurnal', importedJurnal).catch(console.error);
          }
          if (Array.isArray(data.arsipSuratKeluar)) {
            void batchSaveCloudEntities('surat', data.arsipSuratKeluar).catch(console.error);
          }
          syncRingkasanSnapshot(importedSiswa, importedPpdb, importedJurnal);
        }
        appendAudit(`Memulihkan data dari backup JSON (${file.name})`, 'Integrasi Data');
      } catch {
        // ignore invalid json
      }
    };
    reader.readAsText(file);
  };

  const handleImportCsvSiswa = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = String(e.target?.result ?? '');
      const parsed = parseStudentCsv(text);
      if (parsed.valid.length === 0) return;
      const nextSiswa = [...parsed.valid, ...siswa];
      setSiswa(nextSiswa);
      if (cloudAuthRef.current.authorized) {
        void batchSaveCloudEntities('siswa', parsed.valid).catch(console.error);
        syncRingkasanSnapshot(nextSiswa, ppdb, jurnal);
      }
      appendAudit(`Mengimpor ${parsed.valid.length} siswa dari CSV (${file.name})`, 'Buku Induk');
    };
    reader.readAsText(file);
  };

  const handleMergeDataGuru = (result: GuruTuImportResult, fileName: string) => {
    setDataGuru(result.mergedList);
    if (cloudAuthRef.current.authorized) {
      void batchSaveCloudEntities('dataGuru', result.mergedList).catch(console.error);
    }
    appendAudit(
      `Upload kelengkapan Guru & TU (${fileName}): +${result.addedCount} baru, ${result.updatedCount} diperbarui`,
      'Direktori TU'
    );
  };

  const handleUpsertDataGuru = (record: DataGuruLengkap, isNew: boolean) => {
    setDataGuru((prev) => {
      if (isNew) return [record, ...prev];
      return prev.map((g) => (g.id === record.id ? record : g));
    });
    if (cloudAuthRef.current.authorized) {
      void saveCloudEntity('dataGuru', record, !isNew).catch(console.error);
    }
    appendAudit(
      isNew
        ? `Menambah biodata ${record.kategoriGtk ?? 'GTK'}: ${record.nama}`
        : `Melengkapi biodata ${record.kategoriGtk ?? 'GTK'}: ${record.nama}`,
      'Kelengkapan Guru & TU'
    );
  };

  const handleAddDokumenGtk = (gtkId: string, docItem: DokumenKelengkapanGTK) => {
    const target = dataGuru.find((g) => g.id === gtkId);
    if (target) {
      const updated = {
        ...target,
        dokumenKelengkapan: [docItem, ...(target.dokumenKelengkapan ?? [])],
      };
      setDataGuru((prev) => prev.map((g) => (g.id === gtkId ? updated : g)));
      if (cloudAuthRef.current.authorized) {
        void saveCloudEntity('dataGuru', updated, true).catch(console.error);
      }
    }
    appendAudit(
      `Mengunggah berkas "${docItem.jenisDokumen}" untuk ${target?.nama ?? gtkId}`,
      'Kelengkapan Guru & TU'
    );
  };

  const handleDeleteDokumenGtk = (gtkId: string, docId: string) => {
    const target = dataGuru.find((g) => g.id === gtkId);
    if (target) {
      const updated = {
        ...target,
        dokumenKelengkapan: (target.dokumenKelengkapan ?? []).filter((d) => d.id !== docId),
      };
      setDataGuru((prev) => prev.map((g) => (g.id === gtkId ? updated : g)));
      if (cloudAuthRef.current.authorized) {
        void saveCloudEntity('dataGuru', updated, true).catch(console.error);
      }
    }
    appendAudit('Menghapus lampiran berkas GTK', 'Kelengkapan Guru & TU', 'Peringatan');
  };

  const handleDeactivateDataGuru = (
    gtkId: string,
    params: { tanggalNonaktif: string; alasanNonaktif: string; catatanTambahan?: string }
  ) => {
    const target = dataGuru.find((g) => g.id === gtkId);
    if (!target) return;
    const { updatedRecord, historyEntry } = deactivateGuruRecord(target, {
      ...params,
      petugas: loggedInUser?.nama ?? 'Tata Usaha',
    });
    setDataGuru((prev) => prev.map((g) => (g.id === gtkId ? updatedRecord : g)));
    setRiwayatGuru((prev) => [historyEntry, ...prev.filter((h) => h.guruIdAsal !== gtkId)]);
    if (cloudAuthRef.current.authorized) {
      void saveCloudEntity('dataGuru', updatedRecord, true).catch(console.error);
      void saveCloudEntity('riwayatGuru', historyEntry, false).catch(console.error);
    }
    appendAudit(
      `Menonaktifkan GTK ${target.nama} (${params.alasanNonaktif})`,
      'Kelengkapan Guru & TU',
      'Peringatan'
    );
  };

  const handleDeleteDataGuruWithHistory = (
    gtkId: string,
    params: { tanggalNonaktif?: string; alasanNonaktif?: string; catatanTambahan?: string }
  ) => {
    const outcome = removeInactiveGuruWithHistory(dataGuru, riwayatGuru, gtkId, {
      ...params,
      petugas: loggedInUser?.nama ?? 'Tata Usaha',
    });
    if (!outcome.removed) return;
    setDataGuru(outcome.nextGuruList);
    setRiwayatGuru(outcome.nextHistoryList);
    if (cloudAuthRef.current.authorized) {
      void deleteCloudEntity('dataGuru', gtkId).catch(console.error);
      void batchSaveCloudEntities('riwayatGuru', outcome.nextHistoryList).catch(console.error);
    }
    appendAudit(
      `Menghapus ${outcome.removed.nama} dari daftar aktif & mencatat riwayat`,
      'Riwayat Guru Nonaktif',
      'Peringatan'
    );
  };

  const handleRestoreGuruFromHistory = (historyId: string, reactivate = true) => {
    const outcome = restoreGuruFromHistory(dataGuru, riwayatGuru, historyId, reactivate);
    if (!outcome.restored) return;
    setDataGuru(outcome.nextGuruList);
    setRiwayatGuru(outcome.nextHistoryList);
    if (cloudAuthRef.current.authorized) {
      void saveCloudEntity('dataGuru', outcome.restored, false).catch(console.error);
      void deleteCloudEntity('riwayatGuru', historyId).catch(console.error);
    }
    appendAudit(
      `Memulihkan ${outcome.restored.nama} dari riwayat nonaktif`,
      'Riwayat Guru Nonaktif'
    );
  };

  const handleUpdateRiwayatGuru = (
    historyId: string,
    updates: {
      nama?: string;
      jabatanTerakhir?: string;
      mapelTerakhir?: string;
      tanggalNonaktif?: string;
      alasanNonaktif?: string;
      catatanTambahan?: string;
    }
  ) => {
    const nextList = updateHistoryEntry(riwayatGuru, historyId, updates);
    setRiwayatGuru(nextList);
    const updatedItem = nextList.find((h) => h.id === historyId);
    if (cloudAuthRef.current.authorized && updatedItem) {
      void saveCloudEntity('riwayatGuru', updatedItem, true).catch(console.error);
    }
    appendAudit('Mengedit catatan riwayat guru nonaktif', 'Riwayat Guru Nonaktif');
  };

  const handleDeleteRiwayatGuru = (historyId: string) => {
    const target = riwayatGuru.find((h) => h.id === historyId);
    setRiwayatGuru((prev) => deleteHistoryEntry(prev, historyId));
    if (cloudAuthRef.current.authorized) {
      void deleteCloudEntity('riwayatGuru', historyId).catch(console.error);
    }
    if (target) {
      appendAudit(
        `Menghapus permanen riwayat guru ${target.nama}`,
        'Riwayat Guru Nonaktif',
        'Peringatan'
      );
    }
  };

  const handleClearRiwayatGuru = () => {
    const existingIds = riwayatGuru.map((h) => h.id);
    setRiwayatGuru([]);
    if (cloudAuthRef.current.authorized) {
      for (const hid of existingIds) {
        void deleteCloudEntity('riwayatGuru', hid).catch(console.error);
      }
    }
    appendAudit(
      'Membersihkan seluruh arsip riwayat guru nonaktif',
      'Riwayat Guru Nonaktif',
      'Peringatan'
    );
  };

  const handleSavePengumumanPortal = (item: ItemPengumumanPortal, isEdit: boolean) => {
    setPengumumanPortal((prev) => {
      if (isEdit) {
        return prev.map((existing) => (existing.id === item.id ? item : existing));
      }
      return [item, ...prev];
    });
    if (cloudAuthRef.current.authorized) {
      void saveCloudPengumuman(item, isEdit).catch(console.error);
    }
    appendAudit(
      isEdit
        ? `Memperbarui ${item.kategori}: ${item.judul}`
        : `Mempublikasikan ${item.kategori} baru: ${item.judul}`,
      'Kabar & Surat Edaran'
    );
  };

  const handleDeletePengumumanPortal = (id: string) => {
    const target = pengumumanPortal.find((x) => x.id === id);
    setPengumumanPortal((prev) => prev.filter((x) => x.id !== id));
    if (cloudAuthRef.current.authorized) {
      void deleteCloudPengumuman(id).catch(console.error);
    }
    if (target) {
      appendAudit(
        `Menghapus ${target.kategori}: ${target.judul}`,
        'Kabar & Surat Edaran',
        'Peringatan'
      );
    }
  };

  const handleAddAccount = async (params: {
    nama: string;
    peran: PeranPengguna;
    user: string;
    plainPassword: string;
    confirmPassword: string;
    mustChangePassword?: boolean;
  }): Promise<{ ok: true } | { ok: false; error: string }> => {
    const duplicate = accounts.some(
      (a) => a.user.toLowerCase() === params.user.trim().toLowerCase()
    );
    if (duplicate) {
      return {
        ok: false,
        error: 'Username / NUPTK sudah terdaftar. Gunakan username lain.',
      };
    }
    const created = await createSecureAccountRecord({
      id: `GTK-${Date.now()}`,
      ...params,
    });
    if (!created.ok) return { ok: false, error: created.error };
    setAccounts((prev) => [...prev, created.account]);
    if (cloudAuthRef.current.authorized && cloudAuthRef.current.isAdmin) {
      void saveCloudAkunGtk(created.account, false).catch(console.error);
    }
    appendAudit(
      `Mendaftarkan akun ${created.account.peran}: ${created.account.nama}`,
      'Keamanan Akun'
    );
    return { ok: true };
  };

  const handleChangeOwnPassword = async (params: {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
  }): Promise<{ ok: true } | { ok: false; error: string }> => {
    if (!loggedInUser) {
      return { ok: false, error: 'Sesi login tidak aktif.' };
    }
    const res = await changeOwnAccountPassword({
      accounts,
      accountId: loggedInUser.id,
      ...params,
    });
    if (!res.ok) return { ok: false, error: res.error };
    setAccounts(res.accounts);
    setLoggedInUser(res.updatedAccount);
    if (cloudAuthRef.current.authorized) {
      void saveCloudAkunGtk(res.updatedAccount, true).catch(console.error);
    }
    appendAudit(
      `Memperbarui kata sandi akun (${res.updatedAccount.user})`,
      'Keamanan Akun'
    );
    return { ok: true };
  };

  const handleResetAccountPassword = async (params: {
    targetAccountId: string;
    newPassword: string;
    confirmPassword: string;
    mustChangeOnNextLogin?: boolean;
  }): Promise<{ ok: true } | { ok: false; error: string }> => {
    const res = await resetAccountPasswordByOperator({
      accounts,
      ...params,
    });
    if (!res.ok) return { ok: false, error: res.error };
    setAccounts(res.accounts);
    if (loggedInUser && loggedInUser.id === res.updatedAccount.id) {
      setLoggedInUser(res.updatedAccount);
    }
    if (cloudAuthRef.current.authorized) {
      void saveCloudAkunGtk(res.updatedAccount, true).catch(console.error);
    }
    appendAudit(
      `Mereset kata sandi akun ${res.updatedAccount.nama} (${res.updatedAccount.user})`,
      'Keamanan Akun',
      'Peringatan'
    );
    return { ok: true };
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 antialiased">
      {!loggedInUser ? (
        <OriginalPublicPortal
          analytics={analytics}
          publicSummary={publicSummary}
          ppdb={ppdb}
          profil={profil}
          pengumumanItems={pengumumanPortal}
          onOpenLogin={handleOpenLogin}
          onOpenWriteKabar={() => handleOpenLogin('Operator', 'kabar-portal')}
          onLookupPublicPPDB={lookupPublicPpdbStatus}
          onSubmitPublicPPDB={handleAddPPDB}
        />
      ) : (
        <InternalDashboard
          activeUser={loggedInUser}
          initialScreen={initialScreen}
          initialCategory={initialCategory}
          maskPII={maskPII}
          onToggleMaskPII={() => setMaskPII((v) => !v)}
          onSwitchRole={(nextRole) => {
            setLoggedInUser((prev) => (prev ? { ...prev, peran: nextRole } : prev));
            appendAudit(`Mengubah peran aktif ke ${nextRole}`, 'RBAC');
          }}
          onLogout={() => {
            setLoggedInUser(null);
            window.scrollTo(0, 0);
          }}
          analytics={analytics}
          trenBulanan={SEED_TREN_BULANAN}
          filter={filter}
          onFilterChange={setFilter}
          profil={profil}
          onSaveProfil={handleSaveProfil}
          accounts={accounts}
          onAddAccount={handleAddAccount}
          onDeleteAccount={(id) => {
            const target = accounts.find((a) => a.id === id);
            setAccounts((prev) => prev.filter((a) => a.id !== id));
            if (cloudAuthRef.current.authorized && cloudAuthRef.current.isAdmin) {
              void deleteCloudAkunGtk(id).catch(console.error);
            }
            if (target) {
              appendAudit(`Menghapus akun ${target.nama}`, 'Keamanan Akun', 'Peringatan');
            }
          }}
          onChangeOwnPassword={handleChangeOwnPassword}
          onResetAccountPassword={handleResetAccountPassword}
          dataGuru={dataGuru}
          riwayatGuru={riwayatGuru}
          siswa={siswa}
          ppdb={ppdb}
          jurnal={jurnal}
          surat={surat}
          mapel={mapel}
          sources={sources}
          auditLogs={auditLogs}
          soalCBT={soalCBT}
          paketCBT={paketCBT}
          hasilCBT={hasilCBT}
          modulAjarList={modulAjarList}
          atpList={atpList}
          protaList={protaList}
          promesList={promesList}
          supervisiList={supervisiList}
          pengumumanItems={pengumumanPortal}
          onAddSiswa={handleAddSiswa}
          onDeleteSiswa={handleDeleteSiswa}
          onExportSiswaCsv={handleExportSiswaCsv}
          onExportSummaryCsv={handleExportSummaryCsv}
          onUpdatePPDBStatus={handleUpdatePPDBStatus}
          onUpdatePPDBTargetKelas={handleUpdatePPDBTargetKelas}
          onMigratePPDB={handleMigratePPDB}
          onAddPPDB={handleAddPPDB}
          onAddJurnal={handleAddJurnal}
          onDeleteJurnal={handleDeleteJurnal}
          onAddSurat={handleAddSurat}
          onAddSoalCBT={handleAddSoalCBT}
          onDeleteSoalCBT={handleDeleteSoalCBT}
          onAddPaketCBT={handleAddPaketCBT}
          onTogglePaketCBTStatus={handleTogglePaketCBTStatus}
          onSaveHasilCBT={handleSaveHasilCBT}
          onSyncHasilCBTRDM={handleSyncHasilCBTRDM}
          onSyncAllHasilCBTRDM={handleSyncAllHasilCBTRDM}
          onAddModulAjar={handleAddModulAjar}
          onDeleteModulAjar={handleDeleteModulAjar}
          onAddATP={handleAddATP}
          onDeleteATP={handleDeleteATP}
          onAddProta={handleAddProta}
          onDeleteProta={handleDeleteProta}
          onAddPromes={handleAddPromes}
          onSaveSupervisi={handleSaveSupervisi}
          onSavePengumumanPortal={handleSavePengumumanPortal}
          onDeletePengumumanPortal={handleDeletePengumumanPortal}
          onSyncMapelRDM={handleSyncMapelRDM}
          onSyncSource={handleSyncSource}
          onSyncAllSources={handleSyncAllSources}
          onDownloadBackupJson={handleDownloadBackupJson}
          onImportBackupJson={handleImportBackupJson}
          onImportCsvSiswa={handleImportCsvSiswa}
          onMergeDataGuru={handleMergeDataGuru}
          onUpsertDataGuru={handleUpsertDataGuru}
          onAddDokumenGtk={handleAddDokumenGtk}
          onDeleteDokumenGtk={handleDeleteDokumenGtk}
          onDeactivateDataGuru={handleDeactivateDataGuru}
          onDeleteDataGuruWithHistory={handleDeleteDataGuruWithHistory}
          onRestoreGuruFromHistory={handleRestoreGuruFromHistory}
          onUpdateRiwayatGuru={handleUpdateRiwayatGuru}
          onDeleteRiwayatGuru={handleDeleteRiwayatGuru}
          onClearRiwayatGuru={handleClearRiwayatGuru}
          onAuditRekapan={(aksi) => appendAudit(aksi, 'Templet Rekapan')}
          onJumpToPublicSchedule={() => {
            setLoggedInUser(null);
            setTimeout(() => {
              document.getElementById('jadwal-pelajaran')?.scrollIntoView({ behavior: 'smooth' });
            }, 100);
          }}
          firebaseUser={firebaseUser}
          cloudAuthorized={cloudAuthState.authorized}
          cloudIsAdmin={cloudAuthState.isAdmin}
          cloudSeeded={cloudSeeded}
          staffUsers={staffUsers}
          onConnectGoogle={handleConnectGoogle}
          onDisconnectGoogle={handleDisconnectGoogle}
          onSeedCloudNow={handleSeedCloudNow}
          onSaveStaffUser={handleSaveStaffUser}
          onDeleteStaffUser={handleDeleteStaffUser}
        />
      )}

      <LoginModal
        open={loginModalOpen}
        initialRole={preferredLoginRole}
        accounts={accounts}
        firebaseUser={firebaseUser}
        cloudAuthorized={cloudAuthState.authorized}
        onGoogleLogin={handleGoogleLogin}
        onClose={() => {
          setLoginModalOpen(false);
          setPendingLoginScreen(null);
        }}
        onSuccess={handleLoginSuccess}
      />
    </div>
  );
}

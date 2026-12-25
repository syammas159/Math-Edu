import React, { useState } from 'react';
import {
  ArrowRight,
  Download,
  FileCode2,
  GraduationCap,
  HardDrive,
  HelpCircle,
  Lock,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import cartoonStudentImg from '../assets/images/cartoon_student_math_1797835117543.jpg';
import cartoonTeacherImg from '../assets/images/cartoon_teacher_math_1797835118028.jpg';

interface RoleSelectScreenProps {
  materialCount: number;
  quizCount: number;
  treasureCount: number;
  adventureCount: number;
  onSelectStudent: () => void;
  onSelectTeacher: () => void;
  onBackupNow: () => void;
  onOpenRestore: () => void;
  onDownloadHtmlApp: () => void | Promise<void>;
  onStartTutorial?: () => void;
}

export const RoleSelectScreen: React.FC<RoleSelectScreenProps> = ({
  materialCount,
  quizCount,
  treasureCount,
  adventureCount,
  onSelectStudent,
  onSelectTeacher,
  onBackupNow,
  onOpenRestore,
  onDownloadHtmlApp,
  onStartTutorial,
}) => {
  const [downloadingHtml, setDownloadingHtml] = useState(false);

  const handleDownloadClick = async () => {
    if (downloadingHtml) return;
    setDownloadingHtml(true);
    try {
      await onDownloadHtmlApp();
    } finally {
      setDownloadingHtml(false);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center gap-4 px-3 sm:px-5 py-4 sm:py-6">
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-xs font-extrabold uppercase tracking-wider text-sky-700">
          MATH EDU · MATEMATIKA INTERAKTIF
        </p>
        <h1 className="mt-1 font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 text-balance">
          Pilih Tampilan Sesuai Peran
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
          Masuk sebagai Siswa untuk langsung belajar &amp; bermain, atau masuk sebagai Guru untuk menyusun materi, gambar, equation, dan soal.
        </p>
        {onStartTutorial && (
          <div className="mt-3 flex justify-center">
            <button
              type="button"
              onClick={onStartTutorial}
              className="feature-pop-sm inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2 text-sm font-extrabold text-amber-900 shadow-sm transition hover:bg-amber-100"
            >
              <HelpCircle className="h-4 w-4 text-amber-600" />
              <span>Tutorial Panduan Aplikasi</span>
            </button>
          </div>
        )}
      </div>

      <div
        data-tutorial-id="tutorial-role-grid"
        className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-stretch"
      >
        {/* Kartu Saya Siswa */}
        <button
          type="button"
          data-tutorial-id="tutorial-role-student"
          onClick={onSelectStudent}
          className="feature-pop group flex flex-col justify-between overflow-hidden rounded-2xl border border-emerald-300/80 bg-gradient-to-br from-emerald-50 via-teal-50/95 to-cyan-100/85 text-left shadow-sm hover:border-emerald-400"
        >
          <div>
            <div className="relative h-32 sm:h-36 w-full overflow-hidden border-b border-emerald-100 bg-emerald-50">
              <img
                src={cartoonStudentImg}
                alt="Ilustrasi kartun siswa belajar matematika dengan buku dan bangun ruang kubus"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover object-[50%_18%] transition-transform duration-300 group-hover:scale-[1.03]"
              />
            </div>

            <div className="p-4 sm:p-5">
              <div className="flex items-center gap-3">
                <div className="feature-pop-icon flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm">
                  <GraduationCap className="h-6 w-6" />
                </div>
                <div className="min-w-0">
                  <h2 className="font-display text-lg font-extrabold text-slate-900 leading-tight truncate">
                    Saya Siswa
                  </h2>
                  <p className="text-xs font-bold text-emerald-600 truncate">
                    Langsung masuk
                  </p>
                </div>
              </div>

              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                Pelajari materi bangun ruang sisi datar, ikuti kuis, jelajahi peta petualangan, buka harta karun, spin game, dan lihat model 3D.
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-slate-500 tabular-nums">
                <span>{materialCount} Materi</span>
                <span aria-hidden="true">·</span>
                <span>{quizCount} Kuis</span>
                <span aria-hidden="true">·</span>
                <span>{adventureCount} Peta</span>
                <span aria-hidden="true">·</span>
                <span>{treasureCount} Harta</span>
              </div>
            </div>
          </div>

          <div className="px-4 pb-4 sm:px-5 sm:pb-5">
            <div className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition group-hover:bg-emerald-700">
              <span>Masuk sebagai Siswa</span>
              <ArrowRight className="feature-pop-arrow h-4 w-4 shrink-0" />
            </div>
          </div>
        </button>

        {/* Kartu Saya Guru */}
        <button
          type="button"
          data-tutorial-id="tutorial-role-teacher"
          onClick={onSelectTeacher}
          className="feature-pop group flex flex-col justify-between overflow-hidden rounded-2xl border border-amber-300/80 bg-gradient-to-br from-amber-50 via-orange-50/95 to-rose-100/80 text-left shadow-sm hover:border-amber-400"
        >
          <div>
            <div className="relative h-32 sm:h-36 w-full overflow-hidden border-b border-amber-100 bg-amber-50">
              <img
                src={cartoonTeacherImg}
                alt="Ilustrasi kartun guru menjelaskan bangun ruang sisi datar di papan tulis"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover object-[50%_20%] transition-transform duration-300 group-hover:scale-[1.03]"
              />
            </div>

            <div className="p-4 sm:p-5">
              <div className="flex items-center gap-3">
                <div className="feature-pop-icon flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-amber-500 text-white shadow-sm">
                  <ShieldCheck className="h-6 w-6" />
                </div>
                <div className="min-w-0">
                  <h2 className="font-display text-lg font-extrabold text-slate-900 leading-tight truncate">
                    Saya Guru
                  </h2>
                  <p className="inline-flex items-center gap-1 text-xs font-bold text-orange-600 truncate">
                    <Lock className="h-3 w-3 shrink-0" /> Sandi Guru
                  </p>
                </div>
              </div>

              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                Kelola wadah materi &amp; gambar, tulis equation matematika, atur soal kuis maupun peta petualangan, serta uji coba fitur.
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-slate-500">
                <span>Materi</span>
                <span aria-hidden="true">·</span>
                <span>Pengaturan</span>
                <span aria-hidden="true">·</span>
                <span>Uji Coba Lengkap</span>
              </div>
            </div>
          </div>

          <div className="px-4 pb-4 sm:px-5 sm:pb-5">
            <div className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-orange-500 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition group-hover:bg-orange-600">
              <Lock className="h-4 w-4 shrink-0" />
              <span>Masuk sebagai Guru</span>
            </div>
          </div>
        </button>
      </div>

      {/* Data & Penyimpanan Panel */}
      <section className="space-y-3 rounded-2xl border border-sky-300/80 bg-gradient-to-br from-sky-50 via-blue-50/95 to-indigo-100/80 px-4 py-4 sm:px-5 shadow-sm">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-sm">
            <HardDrive className="h-4 w-4" />
          </div>
          <h2 className="font-display text-sm sm:text-base font-extrabold text-slate-900">
            Data &amp; Penyimpanan
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* 1. Pencadangan */}
          <div className="feature-pop flex flex-col justify-between gap-2 rounded-xl border border-emerald-300/80 bg-gradient-to-br from-emerald-50 via-teal-50/95 to-emerald-100/85 p-3 hover:border-emerald-400">
            <button
              type="button"
              onClick={onBackupNow}
              className="feature-pop-sm inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-3.5 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700"
            >
              <Download className="h-4 w-4 shrink-0" />
              Pencadangan
            </button>
            <p className="text-xs leading-snug text-slate-700">
              Unduh seluruh isi aplikasi (materi, soal, &amp; pengaturan) ke 1 file <code>.json</code>.
            </p>
          </div>

          {/* 2. Pemulihan */}
          <div className="feature-pop flex flex-col justify-between gap-2 rounded-xl border border-indigo-300/80 bg-gradient-to-br from-indigo-50 via-blue-50/95 to-violet-100/85 p-3 hover:border-indigo-400">
            <button
              type="button"
              onClick={onOpenRestore}
              className="feature-pop-sm inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-3.5 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700"
            >
              <RotateCcw className="h-4 w-4 shrink-0" />
              Pemulihan
            </button>
            <p className="text-xs leading-snug text-slate-700">
              Muat file <code>.json</code> untuk memasukkan kembali materi dan soal ke aplikasi.
            </p>
          </div>
        </div>
      </section>

      {/* Terpisah Di Bawah Data & Penyimpanan: File HTML Offline */}
      <section className="feature-pop flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300/80 bg-gradient-to-r from-amber-50 via-orange-50/95 to-yellow-100/85 px-4 py-3 sm:px-5 shadow-sm hover:border-amber-400">
        <div className="flex min-w-0 items-center gap-3">
          <div className="feature-pop-icon flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-sm">
            <FileCode2 className="h-4 w-4" />
          </div>
          <p className="text-xs sm:text-sm text-slate-600">
            <span className="font-bold text-slate-900">Versi Offline (.html)</span>
            <span className="hidden sm:inline"> — Unduh versi .html tunggal untuk dibuka langsung di browser.</span>
          </p>
        </div>

        <button
          type="button"
          disabled={downloadingHtml}
          onClick={() => void handleDownloadClick()}
          className="feature-pop-sm inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-2 text-xs sm:text-sm font-extrabold text-slate-900 shadow-sm transition hover:bg-amber-500 disabled:opacity-60 whitespace-nowrap"
        >
          <FileCode2 className="h-4 w-4" />
          <span>{downloadingHtml ? 'Menyiapkan File...' : 'Unduh 1 File HTML (.html)'}</span>
        </button>
      </section>
    </div>
  );
};

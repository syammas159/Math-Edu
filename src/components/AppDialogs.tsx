import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';

interface AlertDialogProps {
  open: boolean;
  title: string;
  message: string;
  winnerHighlight?: string;
  buttonText?: string;
  onClose: () => void;
}

export const AlertDialog: React.FC<AlertDialogProps> = ({
  open,
  title,
  message,
  winnerHighlight,
  buttonText = 'OKE',
  onClose,
}) => {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-xl">
        <h2 className="text-lg font-extrabold text-slate-900">{title}</h2>
        {winnerHighlight ? (
          <div className="my-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-4 text-3xl font-extrabold text-amber-700">
            {winnerHighlight}
          </div>
        ) : null}
        {message ? <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-600">{message}</p> : null}
        <button
          type="button"
          onClick={onClose}
          className="mt-6 w-full min-h-[44px] rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-sky-700"
        >
          {buttonText}
        </button>
      </div>
    </div>
  );
};

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  title,
  message,
  confirmLabel = 'Ya, Lanjutkan',
  onConfirm,
  onCancel,
}) => {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-xl">
        <h2 className="text-lg font-extrabold text-rose-600">{title}</h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">{message}</p>
        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 min-h-[44px] rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="flex-1 min-h-[44px] rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-rose-700"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

interface NameInputDialogProps {
  open: boolean;
  title: string;
  initialValue: string;
  placeholder?: string;
  onSave: (val: string) => void;
  onCancel: () => void;
}

export const NameInputDialog: React.FC<NameInputDialogProps> = ({
  open,
  title,
  initialValue,
  placeholder = 'Ketik nama folder...',
  onSave,
  onCancel,
}) => {
  const [val, setVal] = useState(initialValue);

  useEffect(() => {
    if (open) setVal(initialValue);
  }, [open, initialValue]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4"
      role="dialog"
      aria-modal="true"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSave(val);
        }}
        className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
      >
        <div className="flex items-center justify-between pb-3 border-b border-slate-200">
          <h2 className="text-base font-extrabold text-slate-900">{title}</h2>
          <button
            type="button"
            onClick={onCancel}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            aria-label="Tutup"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-4">
          <label className="block text-sm font-bold text-slate-900 mb-1.5">
            Nama Materi / Folder
          </label>
          <input
            type="text"
            autoFocus
            value={val}
            onChange={(e) => setVal(e.target.value)}
            placeholder={placeholder}
            className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
          />
        </div>
        <div className="mt-5 flex gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 min-h-[44px] rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50"
          >
            Batal
          </button>
          <button
            type="submit"
            className="flex-1 min-h-[44px] rounded-xl bg-sky-600 px-4 py-2 text-sm font-bold text-white shadow-sm hover:bg-sky-700"
          >
            Simpan
          </button>
        </div>
      </form>
    </div>
  );
};

interface TeacherPasswordModalProps {
  open: boolean;
  expectedPassword: string;
  onSuccess: () => void;
  onCancel: () => void;
}

export const TeacherPasswordModal: React.FC<TeacherPasswordModalProps> = ({
  open,
  expectedPassword,
  onSuccess,
  onCancel,
}) => {
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setPassword('');
      setError(null);
      setShowPass(false);
    }
  }, [open]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (password === expectedPassword) {
      onSuccess();
    } else {
      setError('Sandi guru salah. Silakan periksa kembali.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4"
      role="dialog"
      aria-modal="true"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
      >
        <div className="flex items-center justify-between pb-3 border-b border-slate-200">
          <div>
            <h2 className="font-display text-lg font-extrabold text-slate-900">
              Masuk Tampilan Guru
            </h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Masukkan sandi untuk mengakses pengaturan dan bank soal.
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            aria-label="Tutup"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4">
          <label
            htmlFor="teacher-password-input"
            className="block text-sm font-bold text-slate-900 mb-1.5"
          >
            Sandi Guru
          </label>
          <div className="relative">
            <input
              id="teacher-password-input"
              type={showPass ? 'text' : 'password'}
              autoFocus
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setError(null);
              }}
              placeholder="Masukkan sandi..."
              className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2 pr-20 text-sm text-slate-900 focus:border-orange-500 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPass((v) => !v)}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[36px] rounded-lg px-2.5 py-1 text-xs font-bold text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            >
              {showPass ? 'Tutup' : 'Lihat'}
            </button>
          </div>

          {error && (
            <p className="mt-2 text-sm font-bold text-rose-600">{error}</p>
          )}
        </div>

        <div className="mt-5 flex gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 min-h-[44px] rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50"
          >
            Batal
          </button>
          <button
            type="submit"
            className="flex-1 min-h-[44px] rounded-xl bg-orange-500 px-4 py-2 text-sm font-bold text-white shadow-sm hover:bg-orange-600"
          >
            Masuk Guru
          </button>
        </div>
      </form>
    </div>
  );
};

interface ChangePasswordModalProps {
  open: boolean;
  currentPassword: string;
  onSavePassword: (newPassword: string) => void;
  onCancel: () => void;
}

export const ChangePasswordModal: React.FC<ChangePasswordModalProps> = ({
  open,
  currentPassword,
  onSavePassword,
  onCancel,
}) => {
  const [oldPass, setOldPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setOldPass('');
      setNewPass('');
      setConfirmPass('');
      setError(null);
    }
  }, [open]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (oldPass !== currentPassword) {
      setError('Sandi lama tidak cocok.');
      return;
    }
    if (newPass.trim().length < 4) {
      setError('Sandi baru minimal 4 karakter.');
      return;
    }
    if (newPass !== confirmPass) {
      setError('Konfirmasi sandi baru tidak sama.');
      return;
    }
    onSavePassword(newPass.trim());
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4"
      role="dialog"
      aria-modal="true"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
      >
        <div className="flex items-center justify-between pb-3 border-b border-slate-200">
          <h2 className="font-display text-lg font-extrabold text-slate-900">
            Ubah Sandi Guru
          </h2>
          <button
            type="button"
            onClick={onCancel}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            aria-label="Tutup"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-3">
          <div>
            <label className="block text-sm font-bold text-slate-900 mb-1">
              Sandi Saat Ini
            </label>
            <input
              type="password"
              autoFocus
              value={oldPass}
              onChange={(e) => {
                setOldPass(e.target.value);
                setError(null);
              }}
              className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-bold text-slate-900 mb-1">
              Sandi Baru
            </label>
            <input
              type="password"
              value={newPass}
              onChange={(e) => {
                setNewPass(e.target.value);
                setError(null);
              }}
              placeholder="Minimal 4 karakter"
              className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-bold text-slate-900 mb-1">
              Ulangi Sandi Baru
            </label>
            <input
              type="password"
              value={confirmPass}
              onChange={(e) => {
                setConfirmPass(e.target.value);
                setError(null);
              }}
              className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
            />
          </div>
          {error && <p className="text-sm font-bold text-rose-600">{error}</p>}
        </div>

        <div className="mt-5 flex gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 min-h-[44px] rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50"
          >
            Batal
          </button>
          <button
            type="submit"
            className="flex-1 min-h-[44px] rounded-xl bg-sky-600 px-4 py-2 text-sm font-bold text-white shadow-sm hover:bg-sky-700"
          >
            Simpan Sandi
          </button>
        </div>
      </form>
    </div>
  );
};

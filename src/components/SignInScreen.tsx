import { Archive, BookOpenCheck, CheckSquare, HardDrive, HelpCircle, LogIn } from 'lucide-react';

interface SignInScreenProps {
  onSignIn: () => Promise<void>;
  onStartLocalMode: () => void;
  isSigningIn: boolean;
  errorMessage: string | null;
}

export function SignInScreen({
  onSignIn,
  onStartLocalMode,
  isSigningIn,
  errorMessage,
}: SignInScreenProps) {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
      <header className="w-full border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <span className="text-xl font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0">
            TahtaDefteri
          </span>
          <span className="text-sm text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0 hidden sm:inline">
            Akıllı Tahta Sınıf ve Ders Yönetimi
          </span>
          <button
            type="button"
            onClick={onStartLocalMode}
            className="px-4 py-2.5 min-h-11 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Hemen Başla
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-12 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-7 space-y-8">
          <div className="space-y-4">
            <p className="text-sm font-medium text-sky-700 dark:text-sky-400">
              Günlük Sınıf Operasyonu · Akıllı Tahta İçin Tasarlandı
            </p>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-slate-900 dark:text-white leading-tight">
              Her ders yoklama alın, dosyalayın, özet ve sorularla dersi yönetin.
            </h1>
            <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
              TahtaDefteri, sınıf karşısında ayakta dokunmatik kullanım için sadeleştirilmiştir.
              Yoklama kayıtlarınız tarih ve ders saatine göre güvenle dosyalanır; ders özeti ve
              ön değerlendirme soruları tek ekranda sunulur.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4 border-t border-slate-200 dark:border-slate-800">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-slate-900 dark:text-white font-semibold">
                <CheckSquare className="w-5 h-5 text-sky-600 dark:text-sky-400 shrink-0" />
                <span>Tek Dokunuşla Yoklama</span>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Var, Yok, Geç ve İzinli durumlarını büyük dokunmatik butonlarla saniyeler içinde işaretleyin.
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-slate-900 dark:text-white font-semibold">
                <Archive className="w-5 h-5 text-sky-600 dark:text-sky-400 shrink-0" />
                <span>Tarihli Dosya Arşivi</span>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Her ders saatinin yoklama fişini arşivleyin, devamsızlık özetini izleyin, CSV veya yazdırılabilir çıktı alın.
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-slate-900 dark:text-white font-semibold">
                <BookOpenCheck className="w-5 h-5 text-sky-600 dark:text-sky-400 shrink-0" />
                <span>Adım Adım Ders Özeti</span>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Kazanım, kavram kartları, formüller ve özet maddelerini tahtada adım adım açarak sunun.
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-slate-900 dark:text-white font-semibold">
                <HelpCircle className="w-5 h-5 text-sky-600 dark:text-sky-400 shrink-0" />
                <span>Ön Değerlendirme Soruları</span>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Sınıfla birlikte çoktan seçmeli veya doğru-yanlış soruları çözün, hazır bulunuşluğu kaydedin.
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 space-y-5">
            <div className="space-y-2">
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                Çalışma Modu Seçin
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                GitHub Pages veya çevrimdışı akıllı tahtada hesap açmadan yerel tarayıcı hafızasıyla kullanabilir, ya da Google hesabınızla bulutta senkronize edebilirsiniz.
              </p>
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="p-3.5 rounded-lg bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-sm text-rose-800 dark:text-rose-200 space-y-2"
              >
                <p>{errorMessage}</p>
              </div>
            )}

            <button
              type="button"
              onClick={onStartLocalMode}
              className="w-full min-h-12 px-5 py-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-semibold text-base flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
            >
              <HardDrive className="w-5 h-5 shrink-0" />
              <span>Giriş Yapmadan Yerel Modda Başlat</span>
            </button>

            <button
              type="button"
              onClick={() => void onSignIn()}
              disabled={isSigningIn}
              className="w-full min-h-12 px-5 py-3 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-60 text-slate-900 dark:text-white font-semibold text-sm flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
            >
              <LogIn className="w-4 h-4 shrink-0" />
              <span>{isSigningIn ? 'Oturum Açılıyor...' : 'Google Hesabı ile Bulutta Sakla'}</span>
            </button>

            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Yerel Mod verilerinizi bu tarayıcıda saklar ve istediğiniz zaman tek tıkla JSON yedeği indirip başka bir tahtaya taşımanıza olanak tanır.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}

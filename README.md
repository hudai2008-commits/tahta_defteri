# TahtaDefteri — Akıllı Tahta Yoklama, Arşiv, Ders Özeti ve Ön Değerlendirme

Her gün akıllı tahtada hızlı yoklama alma, yoklamaları tarih ve ders saatine göre dosyalama, ders özetini adım adım sunma ve ön değerlendirme soruları çözme uygulaması.

## GitHub Pages ile Yayınlama (Hepsi Sorunsuz Çalışır)

1. **Doğrudan Kök Dizin (`main` / `(root)`) — Varsayılan GitHub Pages:**
   Depoyu GitHub'a yükleyip **Settings → Pages → Deploy from a branch → `main` / `/ (root)`** seçin. Kök dizindeki `index.html`, derlenmiş `./docs/app.css` ve `./docs/app.js` dosyalarını doğrudan yükler.
2. **`/docs` Klasörü (`main` / `/docs`):**
   `docs/index.html` dosyası tüm CSS ve JavaScript kodunu tek dosya içinde barındırır.
3. **GitHub Actions:**
   `.github/workflows/deploy.yml` ile **Settings → Pages → GitHub Actions** seçildiğinde her push'ta otomatik yayınlanır.

## Çalışma Modları
- **Yerel Mod (GitHub Pages / Çevrimdışı Tahta):** Hesap veya Firebase domain ayarı gerekmeden tüm verileri tarayıcı hafızasında (`localStorage`) saklar. *Sınıflarım* penceresinden `.json` yedeği alıp başka bir tahtaya aktarabilirsiniz.
- **Bulut Modu (Google Girişi + Firestore):** Firebase Console → Authentication → Settings → Authorized domains listesine `kullaniciadiniz.github.io` alan adını ekleyerek bulut senkronizasyonunu da açabilirsiniz.

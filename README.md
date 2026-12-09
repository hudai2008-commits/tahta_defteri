# TahtaDefteri — Akıllı Tahta Yoklama, Arşiv, Ders Özeti ve Ön Değerlendirme

Her gün akıllı tahtada hızlı yoklama alma, yoklamaları tarih ve ders saatine göre dosyalama, ders özetini adım adım sunma ve ön değerlendirme soruları çözme uygulaması.

## GitHub Pages ile Yayınlama

Bu depo, GitHub Pages üzerinde sorunsuz yayınlanabilmesi için iki hazır yöntemle yapılandırılmıştır:

### Yöntem 1: Hazır Tek Dosya `docs/index.html` (Derleme Gerektirmez)
1. Bu projeyi GitHub deponuza yükleyin.
2. GitHub'da **Settings → Pages** bölümüne gidin.
3. **Source** olarak **Deploy from a branch** seçin, dal olarak **`main`**, klasör olarak **`/docs`** seçip **Save** butonuna tıklayın.
4. `docs/index.html` dosyası tüm CSS ve JavaScript kodunu tek dosya içinde barındırır. Dilerseniz yalnızca `docs/index.html` dosyasını kopyalayıp kendi başına `index.html` olarak da herhangi bir statik sunucuda veya depo kökünde yayınlayabilirsiniz.

### Yöntem 2: GitHub Actions ile Otomatik Yayın
1. GitHub'da **Settings → Pages** bölümüne gidin.
2. **Source** olarak **GitHub Actions** seçin.
3. `main` dalına her push yaptığınızda `.github/workflows/deploy.yml` otomatik çalışarak uygulamayı derleyip yayınlar.

## Çalışma Modları
- **Yerel Mod (GitHub Pages / Çevrimdışı Tahta):** Hiçbir hesap veya Firebase domain ayarı gerekmeden tüm sınıf, yoklama arşivi, ders özeti ve soru verilerini tarayıcı hafızasında (`localStorage`) saklar. *Sınıflarım* penceresinden tüm veriyi `.json` yedeği olarak indirip başka bir bilgisayara/tahtaya aktarabilirsiniz.
- **Bulut Modu (Google Girişi + Firestore):** Firebase Console → Authentication → Settings → Authorized domains kısmına `kullaniciadiniz.github.io` alan adını eklerseniz Google ile giriş yapıp verilerinizi bulutta senkronize edebilirsiniz.

## Yerel Geliştirme ve Tek Dosya Derleme
```bash
npm install
npm run dev          # Geliştirme sunucusu (port 3000)
npm run build:pages  # Tek dosya docs/index.html çıktısını günceller
```

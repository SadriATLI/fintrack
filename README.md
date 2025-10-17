# Fintrack

Fintrack, finansal ve mali işlemleri çoklu tenant desteğiyle yönetmek üzere tasarlanmış bir izleme ve raporlama platformudur. Bu sürüm, kimlik doğrulama, kullanıcı yönetimi ve tenant izolasyonu için gerekli temel yapı taşlarını içerir.

## İçindekiler

- [Mimari Genel Bakış](#mimari-genel-bakış)
- [Backend Kurulumu](#backend-kurulumu)
  - [Çevresel Değişkenler](#çevresel-değişkenler)
  - [Prisma ve Veritabanı](#prisma-ve-veritabanı)
  - [Sunucuyu Çalıştırma](#sunucuyu-çalıştırma)
  - [Testler](#testler)
- [Kimlik Doğrulama API'si](#kimlik-doğrulama-apis)
- [Kasa/Banka Modülü](#kasa-banka-modülü)
- [Finans API'si](#finans-apis)
- [Çoklu Tenant Uygulaması](#çoklu-tenant-uygulaması)
- [Frontend Uygulaması](#frontend-uygulaması)
  - [Kurulum](#kurulum)
  - [Yetkili Rota Koruması](#yetkili-rota-koruması)
- [Postman/Insomnia Koleksiyonu](#postmaninsomnia-koleksiyonu)

## Mimari Genel Bakış

- **Backend**: Node.js + Express + Prisma (SQLite varsayılan), JWT tabanlı erişim ve yenileme token'ları, bcrypt tabanlı parola saklama.
- **Finans Modülü**: Prisma Decimal destekli kasa/banka hesapları, gelir/gider ve virman hareketleri, kategoriler ile otomatik bakiye güncellemesi.
- **Frontend**: Vite + React + React Router + React Query, httpOnly çerezler üzerinden token yönetimi ve otomatik refresh akışı.
- **Testler**: Jest + Supertest ile kimlik doğrulama ve finansal işlemler için çoklu tenant izolasyonunu kapsayan uçtan uca senaryolar.

## Backend Kurulumu

Depo kök dizininde aşağıdaki adımları uygulayın:

```bash
npm install
cp .env.example .env
```

### Çevresel Değişkenler

`.env` dosyasında aşağıdaki değerleri tanımlayın:

| Değişken | Açıklama | Varsayılan |
| --- | --- | --- |
| `DATABASE_URL` | Prisma veritabanı bağlantısı | `file:./prisma/dev.db` |
| `PORT` | Express sunucu portu | `4000` |
| `ACCESS_TOKEN_SECRET` | Erişim token gizli anahtarı | `fintrack-access-secret` |
| `REFRESH_TOKEN_SECRET` | Yenileme token gizli anahtarı | `fintrack-refresh-secret` |
| `ACCESS_TOKEN_TTL_SECONDS` | Erişim token geçerlilik süresi | `900` saniye |
| `REFRESH_TOKEN_TTL_SECONDS` | Yenileme token geçerlilik süresi | `604800` saniye |
| `COOKIE_SECURE` | HTTPS altında çerezleri secure işaretlemek için `true` | `false` |
| `COOKIE_DOMAIN` | Gerekirse çerez domaini tanımı | boş |

### Prisma ve Veritabanı

İlk şema `Kullanici` (tenant bazlı kullanıcı) tablosunu içerir. Migrasyonu uygulayın ve Prisma client üretin:

```bash
npm run prisma:generate
npm run prisma:migrate
```

Gerekirse lokal SQLite dosyasını `prisma/dev.db` konumunda bulabilirsiniz.

### Sunucuyu Çalıştırma

```bash
npm run dev
```

Sunucu varsayılan olarak `http://localhost:4000` adresinde ayağa kalkar ve `/health` uç noktası ile sağlığını raporlar.

### Testler

Jest ile kimlik doğrulama akışını uçtan uca test etmek için:

```bash
npm test
```

Testler, izole SQLite dosyası üzerinde çalışır ve kayıt/giriş akışlarının yanı sıra hesap oluşturma, gelir/gider hareketleri, virman ve tenant izolasyonunu doğrular.

## Kimlik Doğrulama API'si

| Metot | Uç Nokta | Açıklama |
| --- | --- | --- |
| `POST` | `/auth/register` | Yeni tenant kullanıcısı oluşturur, erişim + yenileme token üretir |
| `POST` | `/auth/login` | Tenant + e-posta + parola ile giriş yapar, token üretir |
| `POST` | `/auth/logout` | httpOnly çerezleri temizler, refresh versiyonunu yükseltir |
| `POST` | `/auth/refresh` | Yenileme token doğrular, rotasyon yaparak yeni token döner |
| `GET` | `/auth/me` | Erişim token doğrulaması sonrası kullanıcı profilini döner |
| `POST` | `/auth/forgot-password` | Tenant ve e-posta alır, şifre sıfırlama sürecini tetikler (simülasyon) |

Tüm istekler Zod şemaları ile doğrulanır, parolalar `bcryptjs` kullanarak hash'lenir. Token rotasyonu, `refreshTokenVersion` alanı ile yönetilir; her başarılı giriş/yenileme/çıkış işlemi eski yenileme token'larını geçersiz kılar.

## Kasa/Banka Modülü

- **Hesaplar**: KASA ve BANKA tipleri desteklenir, her hesap kullanıcı bazında (tenant+kullanıcı) izole edilir. Bakiye alanı Prisma Decimal ile tutulur ve her hareket sonrasında otomatik güncellenir.
- **Hareketler**: Gelir, gider ve virman giriş/çıkış tiplerinde kayıtlar oluşturulabilir; tarih, kategori ve açıklama bazlı filtreleme yapılabilir.
- **Kategoriler**: Gelir ve gider tipi kategoriler ile hareketlerin sınıflandırılması sağlanır.
- **Virman**: Hesaplar arası transferlerde çift kayıt oluşturulur ve işlem grubu kimliği ile ilişkilendirilir. Silme işlemi çift kaydı da temizler.
- **Dışa Aktarım**: Hesap ekstresi CSV veya PDF (stub) formatında indirilerek paylaşılabilir.

## Finans API'si

| Metot | Uç Nokta | Açıklama |
| --- | --- | --- |
| `GET` | `/finance/accounts` | Kullanıcının tüm hesaplarını toplam bakiye ve gelir/gider özetleriyle listeler |
| `POST` | `/finance/accounts` | Yeni hesap oluşturur (ad, hesap tipi, isteğe bağlı açıklama) |
| `GET` | `/finance/accounts/:hesapId` | Tek hesabın güncel bakiyesi, gelir/gider toplamları ve hareket sayısını döner |
| `PUT` | `/finance/accounts/:hesapId` | Hesap adı, tipi veya açıklamasını günceller |
| `DELETE` | `/finance/accounts/:hesapId` | Hareketi bulunmayan hesabı siler |
| `GET` | `/finance/accounts/:hesapId/movements` | Tarih aralığı, kategori, işlem tipi ve arama filtresiyle hareketleri sayfalı listeler |
| `POST` | `/finance/accounts/:hesapId/movements` | Gelir veya gider tipi hareket ekler, bakiye otomatik güncellenir |
| `DELETE` | `/finance/movements/:hareketId` | Hareketi siler; virman ise eşleşen hareketi de kaldırır |
| `POST` | `/finance/transfers` | İki hesap arasında virman (transfer) kaydı oluşturur |
| `GET` | `/finance/categories` | Kullanıcıya ait kategorileri listeler |
| `POST` | `/finance/categories` | Yeni kategori ekler |
| `PUT` | `/finance/categories/:kategoriId` | Kategori adını veya tipini günceller |
| `DELETE` | `/finance/categories/:kategoriId` | Kategoriyi siler (ilişkili hareketlerde kategori null olur) |
| `GET` | `/finance/accounts/:hesapId/statement/export` | `format=csv|pdf` parametresi ile hesap ekstresini dışa aktarır |

> **Notlar:**
>
> - Tüm finans uç noktaları için yetkilendirme zorunludur ve tenant/kullanıcı bağlamı middleware ile otomatik olarak uygulanır.
> - Miktarlar API yanıtlarında string olarak dönülür; istemci tarafında `Number(...)` ile formata çevirilebilir.
> - Hareket listesindeki filtre parametreleri opsiyoneldir. `page` ve `pageSize` varsayılan olarak 1 ve 20'dir; maksimum 100 kayıt talep edilebilir.

## Çoklu Tenant Uygulaması

- İstek bağlamında doğrulanan kullanıcının `tenantId` değeri middleware ile `req.context` üzerine eklenir.
- `createTenantRepository`, verilen tenant'a özel Prisma sorguları üretir ve tüm veri erişimini `tenantId` filtresiyle sınırlar.
- Yetki ihlallerinde global hata yakalayıcı üzerinden "Yetkisiz erişim" mesajı döner.

## Frontend Uygulaması

Frontend kaynakları `frontend/` klasöründe bulunur ve Vite tabanlıdır. React Query, kimlik doğrulama isteklerinin yönetiminde kullanılır ve `apiFetch` yardımcı fonksiyonu otomatik yenileme akışını destekler.

### Kurulum

```bash
cd frontend
npm install
npm run dev
```

Varsayılan olarak uygulama `http://localhost:5173` adresinde çalışır. `.env` içinde `VITE_API_BASE_URL` tanımlanarak backend URL'i özelleştirilebilir.

### Yetkili Rota Koruması

- `AuthProvider`, `/auth/me` uç noktasını kullanarak oturum durumunu başlatır.
- `ProtectedLayout`, yetkisiz kullanıcıları giriş sayfasına yönlendirir ve çıkış butonu sunar.
- React Query `useMutation` kancaları, giriş/kayıt/şifre sıfırlama formlarında kullanılır.

### Finans Modülü Arayüzü

- **Hesap Listesi**: Toplam bakiye ve gelir/gider özetleri ile hesapları gösterir, yeni hesap açma ve silme işlemlerini destekler.
- **Hesap Detayı**: Tarih, kategori ve arama filtreleriyle hareketleri listeler; gelir/gider girişleri, virman transferleri ve CSV/PDF dışa aktarma butonları içerir.
- **Kategori Yönetimi**: Gelir/gider kategorileri oluşturma, güncelleme ve silme işlemlerini sağlar.

## Postman/Insomnia Koleksiyonu

`docs/fintrack-auth.postman_collection.json` dosyası, kimlik doğrulama uç noktalarını içeren örnek istekleri barındırır. Koleksiyonu Postman veya Insomnia'ya aktarabilir, `baseUrl` değişkenini ihtiyaçlarınıza göre güncelleyebilirsiniz.

---

Geri bildirim veya katkılar için pull request açmanız yeterli.

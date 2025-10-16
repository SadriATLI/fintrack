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
- [Çoklu Tenant Uygulaması](#çoklu-tenant-uygulaması)
- [Frontend Uygulaması](#frontend-uygulaması)
  - [Kurulum](#kurulum)
  - [Yetkili Rota Koruması](#yetkili-rota-koruması)
- [Postman/Insomnia Koleksiyonu](#postmaninsomnia-koleksiyonu)

## Mimari Genel Bakış

- **Backend**: Node.js + Express + Prisma (SQLite varsayılan), JWT tabanlı erişim ve yenileme token'ları, bcrypt tabanlı parola saklama.
- **Frontend**: Vite + React + React Router + React Query, httpOnly çerezler üzerinden token yönetimi ve otomatik refresh akışı.
- **Testler**: Jest + Supertest ile uçtan uca kimlik doğrulama senaryoları.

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

Testler, izole SQLite dosyası üzerinde çalışır ve kayıt, giriş, yenileme, çıkış ve tenant izolasyonunu doğrular.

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

## Postman/Insomnia Koleksiyonu

`docs/fintrack-auth.postman_collection.json` dosyası, kimlik doğrulama uç noktalarını içeren örnek istekleri barındırır. Koleksiyonu Postman veya Insomnia'ya aktarabilir, `baseUrl` değişkenini ihtiyaçlarınıza göre güncelleyebilirsiniz.

---

Geri bildirim veya katkılar için pull request açmanız yeterli.

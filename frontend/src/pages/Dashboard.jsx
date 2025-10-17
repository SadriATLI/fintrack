import { useEffect, useState } from 'react';
import { getAccounts } from '../api/finance.js';
import { useAuth } from '../context/AuthContext.jsx';

function DashboardPage() {
  const { user } = useAuth();
  const [summary, setSummary] = useState({ toplamBakiye: '0', hesapSayisi: 0 });
  const [error, setError] = useState(null);

  useEffect(() => {
    let isMounted = true;

    (async () => {
      try {
        const data = await getAccounts();
        if (isMounted) {
          setSummary({
            toplamBakiye: data.toplamBakiye || '0',
            hesapSayisi: (data.hesaplar || []).length,
          });
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message);
        }
      }
    })();

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <section className="dashboard">
      <h2>Hoş geldiniz, {user?.ad} {user?.soyad}</h2>
      <p>Tenant: {user?.tenantId}</p>
      <p>Fintrack paneline başarılı şekilde giriş yaptınız.</p>
      {error ? (
        <p className="error">Finansal özet alınamadı: {error}</p>
      ) : (
        <div className="summary">
          <p>Toplam Hesap Sayısı: {summary.hesapSayisi}</p>
          <p>
            Toplam Bakiye: {Number(summary.toplamBakiye).toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺
          </p>
        </div>
      )}
    </section>
  );
}

export default DashboardPage;

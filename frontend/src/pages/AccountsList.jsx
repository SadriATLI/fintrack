import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  createAccount,
  deleteAccount,
  getAccounts,
} from '../api/finance.js';
import { HESAP_TIPLERI } from '../constants/finance.js';

const initialFormState = {
  ad: '',
  hesapTipi: HESAP_TIPLERI[0],
  aciklama: '',
};

function AccountsListPage() {
  const [accounts, setAccounts] = useState([]);
  const [toplamBakiye, setToplamBakiye] = useState('0');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [form, setForm] = useState(initialFormState);

  const toplamGelir = useMemo(
    () => accounts.reduce((acc, account) => acc + Number(account.toplamGelir || 0), 0),
    [accounts]
  );

  const toplamGider = useMemo(
    () => accounts.reduce((acc, account) => acc + Number(account.toplamGider || 0), 0),
    [accounts]
  );

  const loadAccounts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getAccounts();
      setAccounts(data.hesaplar || []);
      setToplamBakiye(data.toplamBakiye || '0');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAccounts();
  }, [loadAccounts]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError(null);
    try {
      const payload = {
        ad: form.ad,
        hesapTipi: form.hesapTipi,
        aciklama: form.aciklama || undefined,
      };
      await createAccount(payload);
      setForm(initialFormState);
      await loadAccounts();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (accountId) => {
    // eslint-disable-next-line no-alert
    const shouldDelete = window.confirm('Hesabı silmek istediğinize emin misiniz?');
    if (!shouldDelete) {
      return;
    }

    setError(null);
    try {
      await deleteAccount(accountId);
      await loadAccounts();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <section className="accounts">
      <header className="section-header">
        <h2>Hesaplar</h2>
        <div className="balances">
          <span>Toplam Bakiye: {Number(toplamBakiye).toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺</span>
          <span>Toplam Gelir: {toplamGelir.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺</span>
          <span>Toplam Gider: {toplamGider.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺</span>
        </div>
      </header>

      <div className="grid">
        <div className="card">
          <h3>Yeni Hesap Oluştur</h3>
          <form onSubmit={handleSubmit} className="form">
            <label htmlFor="ad">
              Hesap Adı
              <input id="ad" name="ad" value={form.ad} onChange={handleChange} required />
            </label>

            <label htmlFor="hesapTipi">
              Hesap Tipi
              <select id="hesapTipi" name="hesapTipi" value={form.hesapTipi} onChange={handleChange}>
                {HESAP_TIPLERI.map((tip) => (
                  <option key={tip} value={tip}>
                    {tip}
                  </option>
                ))}
              </select>
            </label>

            <label htmlFor="aciklama">
              Açıklama
              <textarea
                id="aciklama"
                name="aciklama"
                rows={3}
                value={form.aciklama}
                onChange={handleChange}
              />
            </label>

            <button type="submit" className="primary-button">
              Hesap Oluştur
            </button>
          </form>
        </div>

        <div className="card">
          <h3>Hesap Listesi</h3>
          {loading ? (
            <p>Yükleniyor...</p>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Ad</th>
                  <th>Tip</th>
                  <th>Bakiye</th>
                  <th>Gelir</th>
                  <th>Gider</th>
                  <th>İşlemler</th>
                </tr>
              </thead>
              <tbody>
                {accounts.length === 0 && (
                  <tr>
                    <td colSpan={6}>Henüz hesap bulunmuyor.</td>
                  </tr>
                )}
                {accounts.map((account) => (
                  <tr key={account.id}>
                    <td>{account.ad}</td>
                    <td>{account.hesapTipi}</td>
                    <td>{Number(account.bakiye).toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</td>
                    <td>{Number(account.toplamGelir || 0).toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</td>
                    <td>{Number(account.toplamGider || 0).toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</td>
                    <td className="table-actions">
                      <Link to={`/accounts/${account.id}`}>Ekstre</Link>
                      <button type="button" onClick={() => handleDelete(account.id)}>
                        Sil
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {error && <p className="error">{error}</p>}
        </div>
      </div>
    </section>
  );
}

export default AccountsListPage;

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  createMovement,
  createTransfer,
  deleteMovement,
  exportStatement,
  getAccount,
  getAccountMovements,
  getAccounts,
  getCategories,
} from '../api/finance.js';
import { ISLEM_TIPI_LABELS } from '../constants/finance.js';

const INITIAL_MOVEMENT_FILTERS = {
  page: 1,
  pageSize: 10,
  islemTipi: '',
  kategoriId: '',
  startDate: '',
  endDate: '',
  search: '',
};

const INITIAL_MOVEMENT_FORM = {
  tutar: '',
  islemTipi: 'GELIR',
  islemTarihi: new Date().toISOString().slice(0, 10),
  kategoriId: '',
  aciklama: '',
};

const INITIAL_TRANSFER_FORM = {
  yon: 'CIKIS',
  hedefHesapId: '',
  tutar: '',
  islemTarihi: new Date().toISOString().slice(0, 10),
  aciklama: '',
};

function AccountDetailPage() {
  const { accountId } = useParams();
  const navigate = useNavigate();
  const [account, setAccount] = useState(null);
  const [movements, setMovements] = useState([]);
  const [movementFilters, setMovementFilters] = useState(INITIAL_MOVEMENT_FILTERS);
  const [movementForm, setMovementForm] = useState(INITIAL_MOVEMENT_FORM);
  const [transferForm, setTransferForm] = useState(INITIAL_TRANSFER_FORM);
  const [categories, setCategories] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalCount: 0, pageSize: 10 });
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);

  const availableTransferAccounts = useMemo(
    () => accounts.filter((item) => item.id !== accountId),
    [accounts, accountId]
  );

  useEffect(() => {
    if (!transferForm.hedefHesapId && availableTransferAccounts.length > 0) {
      setTransferForm((prev) => ({ ...prev, hedefHesapId: availableTransferAccounts[0].id }));
    }
  }, [availableTransferAccounts, transferForm.hedefHesapId]);

  const getCategoryOptions = useMemo(() => categories, [categories]);

  const loadAccount = useCallback(async () => {
    try {
      const response = await getAccount(accountId);
      setAccount(response.account);
    } catch (err) {
      setError(err.message);
    }
  }, [accountId]);

  const loadCategories = useCallback(async () => {
    try {
      const response = await getCategories();
      setCategories(response.categories || []);
    } catch (err) {
      setError(err.message);
    }
  }, []);

  const loadAccounts = useCallback(async () => {
    try {
      const response = await getAccounts();
      setAccounts(response.hesaplar || []);
    } catch (err) {
      setError(err.message);
    }
  }, []);

  const loadMovements = useCallback(
    async (filters) => {
      setLoading(true);
      setError(null);
      try {
        const response = await getAccountMovements(accountId, filters);
        setMovements(response.items || []);
        setPagination({ page: response.page, totalCount: response.totalCount, pageSize: response.pageSize });
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    },
    [accountId]
  );

  useEffect(() => {
    let isMounted = true;
    (async () => {
      try {
        await Promise.all([loadAccount(), loadCategories(), loadAccounts()]);
      } catch (err) {
        if (isMounted) {
          setError(err.message);
        }
      }
    })();

    return () => {
      isMounted = false;
    };
  }, [loadAccount, loadCategories, loadAccounts]);

  useEffect(() => {
    loadMovements(movementFilters);
  }, [loadMovements, movementFilters]);

  const handleMovementFilterChange = (event) => {
    const { name, value } = event.target;
    setMovementFilters((prev) => ({ ...prev, [name]: value }));
  };

  const handleMovementFilterSubmit = (event) => {
    event.preventDefault();
    setMovementFilters((prev) => ({ ...prev, page: 1 }));
  };

  const handleMovementFormChange = (event) => {
    const { name, value } = event.target;
    setMovementForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleTransferFormChange = (event) => {
    const { name, value } = event.target;
    setTransferForm((prev) => ({ ...prev, [name]: value }));
  };

  const resetMessages = () => {
    setMessage(null);
    setError(null);
  };

  const refreshData = async () => {
    await Promise.all([loadAccount(), loadMovements(movementFilters)]);
  };

  const handleMovementSubmit = async (event) => {
    event.preventDefault();
    resetMessages();
    try {
      await createMovement(accountId, {
        tutar: movementForm.tutar,
        islemTipi: movementForm.islemTipi,
        islemTarihi: movementForm.islemTarihi,
        kategoriId: movementForm.kategoriId || undefined,
        aciklama: movementForm.aciklama || undefined,
      });
      setMovementForm({ ...INITIAL_MOVEMENT_FORM, islemTipi: movementForm.islemTipi });
      await refreshData();
      setMessage('Hareket başarıyla eklendi');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleTransferSubmit = async (event) => {
    event.preventDefault();
    resetMessages();
    if (!transferForm.hedefHesapId) {
      setError('Hedef hesap seçmelisiniz');
      return;
    }

    try {
      const payload = {
        tutar: transferForm.tutar,
        islemTarihi: transferForm.islemTarihi,
        aciklama: transferForm.aciklama || undefined,
      };

      if (transferForm.yon === 'CIKIS') {
        payload.kaynakHesapId = accountId;
        payload.hedefHesapId = transferForm.hedefHesapId;
      } else {
        payload.kaynakHesapId = transferForm.hedefHesapId;
        payload.hedefHesapId = accountId;
      }

      await createTransfer(payload);
      setTransferForm(INITIAL_TRANSFER_FORM);
      await refreshData();
      setMessage('Virman işlemi kaydedildi');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteMovement = async (movementId) => {
    // eslint-disable-next-line no-alert
    const shouldDelete = window.confirm('Bu hareketi silmek istediğinize emin misiniz?');
    if (!shouldDelete) {
      return;
    }
    resetMessages();
    try {
      await deleteMovement(movementId);
      await refreshData();
      setMessage('Hareket silindi');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleExport = async (format) => {
    resetMessages();
    try {
      const response = await exportStatement(accountId, format, movementFilters);
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `hesap-ekstresi-${accountId}.${format}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      setMessage(`${format.toUpperCase()} olarak dışa aktarıldı`);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleBack = () => {
    navigate('/accounts');
  };

  const totalPages = Math.ceil(pagination.totalCount / pagination.pageSize) || 1;

  const goToPage = (newPage) => {
    const pageNumber = Math.min(Math.max(newPage, 1), totalPages);
    setMovementFilters((prev) => ({ ...prev, page: pageNumber }));
  };

  if (!account) {
    return (
      <section className="account-detail">
        <p>Yükleniyor...</p>
      </section>
    );
  }

  return (
    <section className="account-detail">
      <header className="section-header">
        <div>
          <button type="button" className="link" onClick={handleBack}>
            ← Hesaplara Dön
          </button>
          <h2>{account.ad}</h2>
          <p>{account.hesapTipi} - Güncel Bakiye: {Number(account.bakiye).toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺</p>
          <p>
            Toplam Gelir: {Number(account.toplamGelir || 0).toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺ · Toplam Gider: {Number(account.toplamGider || 0).toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺ · Hareket Sayısı: {account.hareketSayisi}
          </p>
        </div>
        <div className="button-group">
          <button type="button" onClick={() => handleExport('csv')}>
            CSV Dışa Aktar
          </button>
          <button type="button" onClick={() => handleExport('pdf')}>
            PDF Dışa Aktar
          </button>
        </div>
      </header>

      {message && <p className="success">{message}</p>}
      {error && <p className="error">{error}</p>}

      <div className="grid">
        <div className="card">
          <h3>Hareket Filtresi</h3>
          <form onSubmit={handleMovementFilterSubmit} className="form grid grid--columns-2">
            <label htmlFor="startDate">
              Başlangıç Tarihi
              <input type="date" id="startDate" name="startDate" value={movementFilters.startDate} onChange={handleMovementFilterChange} />
            </label>
            <label htmlFor="endDate">
              Bitiş Tarihi
              <input type="date" id="endDate" name="endDate" value={movementFilters.endDate} onChange={handleMovementFilterChange} />
            </label>
            <label htmlFor="islemTipi">
              İşlem Tipi
              <select id="islemTipi" name="islemTipi" value={movementFilters.islemTipi} onChange={handleMovementFilterChange}>
                <option value="">Hepsi</option>
                {Object.entries(ISLEM_TIPI_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label htmlFor="kategoriId">
              Kategori
              <select id="kategoriId" name="kategoriId" value={movementFilters.kategoriId} onChange={handleMovementFilterChange}>
                <option value="">Hepsi</option>
                {getCategoryOptions.map((kategori) => (
                  <option key={kategori.id} value={kategori.id}>
                    {kategori.ad}
                  </option>
                ))}
              </select>
            </label>
            <label htmlFor="search" className="grid-column-span">
              Açıklamada Ara
              <input id="search" name="search" value={movementFilters.search} onChange={handleMovementFilterChange} placeholder="Anahtar kelime" />
            </label>
            <div className="grid-column-span button-group">
              <button type="submit" className="primary-button">
                Filtrele
              </button>
              <button
                type="button"
                onClick={() => {
                  setMovementFilters(INITIAL_MOVEMENT_FILTERS);
                }}
              >
                Temizle
              </button>
            </div>
          </form>
        </div>

        <div className="card">
          <h3>Yeni Hareket</h3>
          <form onSubmit={handleMovementSubmit} className="form">
            <label htmlFor="movementTutar">
              Tutar
              <input id="movementTutar" name="tutar" value={movementForm.tutar} onChange={handleMovementFormChange} required type="number" step="0.01" min="0" />
            </label>
            <label htmlFor="movementIslemTipi">
              İşlem Tipi
              <select id="movementIslemTipi" name="islemTipi" value={movementForm.islemTipi} onChange={handleMovementFormChange}>
                <option value="GELIR">Gelir</option>
                <option value="GIDER">Gider</option>
              </select>
            </label>
            <label htmlFor="movementTarih">
              Tarih
              <input type="date" id="movementTarih" name="islemTarihi" value={movementForm.islemTarihi} onChange={handleMovementFormChange} required />
            </label>
            <label htmlFor="movementKategori">
              Kategori
              <select id="movementKategori" name="kategoriId" value={movementForm.kategoriId} onChange={handleMovementFormChange}>
                <option value="">Seçiniz</option>
                {getCategoryOptions
                  .filter((kategori) => !kategori.islemTipi || kategori.islemTipi === movementForm.islemTipi)
                  .map((kategori) => (
                    <option key={kategori.id} value={kategori.id}>
                      {kategori.ad}
                    </option>
                  ))}
              </select>
            </label>
            <label htmlFor="movementAciklama">
              Açıklama
              <textarea id="movementAciklama" name="aciklama" rows={3} value={movementForm.aciklama} onChange={handleMovementFormChange} />
            </label>
            <button type="submit" className="primary-button">
              Hareket Ekle
            </button>
          </form>
        </div>

        <div className="card">
          <h3>Virman</h3>
          <form onSubmit={handleTransferSubmit} className="form">
            <label htmlFor="transferYon">
              Yön
              <select id="transferYon" name="yon" value={transferForm.yon} onChange={handleTransferFormChange}>
                <option value="CIKIS">Bu hesaptan diğerine</option>
                <option value="GIRIS">Diğer hesaptan bu hesaba</option>
              </select>
            </label>
            <label htmlFor="transferHedef">
              Karşı Hesap
              <select id="transferHedef" name="hedefHesapId" value={transferForm.hedefHesapId} onChange={handleTransferFormChange} required>
                <option value="">Seçiniz</option>
                {availableTransferAccounts.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.ad}
                  </option>
                ))}
              </select>
            </label>
            <label htmlFor="transferTutar">
              Tutar
              <input id="transferTutar" name="tutar" type="number" min="0" step="0.01" value={transferForm.tutar} onChange={handleTransferFormChange} required />
            </label>
            <label htmlFor="transferTarih">
              Tarih
              <input type="date" id="transferTarih" name="islemTarihi" value={transferForm.islemTarihi} onChange={handleTransferFormChange} required />
            </label>
            <label htmlFor="transferAciklama">
              Açıklama
              <textarea id="transferAciklama" name="aciklama" rows={3} value={transferForm.aciklama} onChange={handleTransferFormChange} />
            </label>
            <button type="submit" className="primary-button" disabled={availableTransferAccounts.length === 0}>
              Virman Oluştur
            </button>
            {availableTransferAccounts.length === 0 && <p className="muted">Virman oluşturmak için en az iki hesap gerekir.</p>}
          </form>
        </div>
      </div>

      <div className="card">
        <h3>Hesap Hareketleri</h3>
        {loading ? (
          <p>Hareketler yükleniyor...</p>
        ) : movements.length === 0 ? (
          <p>Bu kriterlere uygun hareket bulunamadı.</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Tarih</th>
                <th>İşlem Tipi</th>
                <th>Tutar</th>
                <th>Kategori</th>
                <th>Açıklama</th>
                <th>İşlemler</th>
              </tr>
            </thead>
            <tbody>
              {movements.map((movement) => (
                <tr key={movement.id}>
                  <td>{new Date(movement.islemTarihi).toLocaleDateString('tr-TR')}</td>
                  <td>{ISLEM_TIPI_LABELS[movement.islemTipi] || movement.islemTipi}</td>
                  <td>{Number(movement.tutar).toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</td>
                  <td>{movement.kategori?.ad || '-'}</td>
                  <td>{movement.aciklama || '-'}</td>
                  <td>
                    <button type="button" onClick={() => handleDeleteMovement(movement.id)}>
                      Sil
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        <div className="pagination">
          <button type="button" disabled={pagination.page <= 1} onClick={() => goToPage(pagination.page - 1)}>
            Önceki
          </button>
          <span>
            Sayfa {pagination.page} / {totalPages}
          </span>
          <button type="button" disabled={pagination.page >= totalPages} onClick={() => goToPage(pagination.page + 1)}>
            Sonraki
          </button>
        </div>
      </div>
    </section>
  );
}

export default AccountDetailPage;

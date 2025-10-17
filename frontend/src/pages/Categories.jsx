import { useCallback, useEffect, useState } from 'react';
import {
  createCategory,
  deleteCategoryRequest,
  getCategories,
  updateCategoryRequest,
} from '../api/finance.js';
import { KATEGORI_TIPLERI } from '../constants/finance.js';

const INITIAL_FORM = {
  ad: '',
  islemTipi: KATEGORI_TIPLERI[0],
};

function CategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(INITIAL_FORM);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState(null);

  const loadCategories = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await getCategories();
      setCategories(response.categories || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError(null);
    setMessage(null);
    try {
      await createCategory({
        ad: form.ad,
        islemTipi: form.islemTipi,
      });
      setForm(INITIAL_FORM);
      await loadCategories();
      setMessage('Kategori eklendi');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleUpdate = async (category) => {
    // eslint-disable-next-line no-alert
    const newName = window.prompt('Yeni kategori adını girin', category.ad);
    if (!newName) {
      return;
    }
    setError(null);
    setMessage(null);
    try {
      await updateCategoryRequest(category.id, { ad: newName });
      await loadCategories();
      setMessage('Kategori güncellendi');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (categoryId) => {
    // eslint-disable-next-line no-alert
    const confirmDelete = window.confirm('Kategori silinsin mi?');
    if (!confirmDelete) {
      return;
    }
    setError(null);
    setMessage(null);
    try {
      await deleteCategoryRequest(categoryId);
      await loadCategories();
      setMessage('Kategori silindi');
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <section className="categories">
      <header className="section-header">
        <h2>Kategori Yönetimi</h2>
      </header>

      {message && <p className="success">{message}</p>}
      {error && <p className="error">{error}</p>}

      <div className="grid">
        <div className="card">
          <h3>Yeni Kategori</h3>
          <form onSubmit={handleSubmit} className="form">
            <label htmlFor="kategoriAd">
              Kategori Adı
              <input id="kategoriAd" name="ad" value={form.ad} onChange={handleChange} required />
            </label>
            <label htmlFor="kategoriTipi">
              İşlem Tipi
              <select id="kategoriTipi" name="islemTipi" value={form.islemTipi} onChange={handleChange}>
                {KATEGORI_TIPLERI.map((tip) => (
                  <option key={tip} value={tip}>
                    {tip === 'GELIR' ? 'Gelir' : 'Gider'}
                  </option>
                ))}
              </select>
            </label>
            <button type="submit" className="primary-button">
              Kategori Ekle
            </button>
          </form>
        </div>

        <div className="card">
          <h3>Kategoriler</h3>
          {loading ? (
            <p>Yükleniyor...</p>
          ) : categories.length === 0 ? (
            <p>Henüz kategori yok.</p>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Ad</th>
                  <th>İşlem Tipi</th>
                  <th>İşlemler</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((category) => (
                  <tr key={category.id}>
                    <td>{category.ad}</td>
                    <td>{category.islemTipi === 'GELIR' ? 'Gelir' : 'Gider'}</td>
                    <td className="table-actions">
                      <button type="button" onClick={() => handleUpdate(category)}>
                        Düzenle
                      </button>
                      <button type="button" onClick={() => handleDelete(category.id)}>
                        Sil
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </section>
  );
}

export default CategoriesPage;

import { Link, Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

function ProtectedLayout() {
  const { user, loading, logout } = useAuth();
  const location = useLocation();

  if (loading) {
    return <div>Yükleniyor...</div>;
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return (
    <div className="layout">
      <header className="layout__header">
        <h1>Fintrack</h1>
        <nav className="layout__nav">
          <Link to="/">Gösterge Paneli</Link>
          <Link to="/accounts">Hesaplar</Link>
          <Link to="/categories">Kategoriler</Link>
          <button type="button" onClick={logout}>
            Çıkış Yap
          </button>
        </nav>
      </header>
      <main>
        <Outlet />
      </main>
    </div>
  );
}

export default ProtectedLayout;

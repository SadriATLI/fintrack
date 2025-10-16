import { useAuth } from '../context/AuthContext.jsx';

function DashboardPage() {
  const { user } = useAuth();

  return (
    <section className="dashboard">
      <h2>Hoş geldiniz, {user?.ad} {user?.soyad}</h2>
      <p>Tenant: {user?.tenantId}</p>
      <p>Fintrack paneline başarılı şekilde giriş yaptınız.</p>
    </section>
  );
}

export default DashboardPage;

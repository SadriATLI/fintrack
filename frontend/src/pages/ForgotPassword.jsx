import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

function ForgotPasswordPage() {
  const { forgotPassword } = useAuth();
  const [formState, setFormState] = useState({ tenantId: '', email: '' });

  const mutation = useMutation({
    mutationFn: (payload) => forgotPassword(payload),
  });

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormState((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    mutation.mutate(formState);
  };

  return (
    <div className="auth-page">
      <h2>Parolamı Unuttum</h2>
      <form onSubmit={handleSubmit}>
        <label htmlFor="tenantId">
          Kurum Kodu
          <input
            id="tenantId"
            name="tenantId"
            value={formState.tenantId}
            onChange={handleChange}
            required
          />
        </label>
        <label htmlFor="email">
          E-posta
          <input
            id="email"
            name="email"
            type="email"
            value={formState.email}
            onChange={handleChange}
            required
          />
        </label>
        <button type="submit" disabled={mutation.isLoading}>
          {mutation.isLoading ? 'Gönderiliyor...' : 'Sıfırlama Bağlantısı Gönder'}
        </button>
      </form>
      {mutation.isError && <p className="error">{mutation.error.message}</p>}
      {mutation.isSuccess && (
        <p className="success">Sıfırlama talimatları e-posta adresinize gönderildi.</p>
      )}
      <div className="auth-links">
        <Link to="/login">Giriş sayfasına dön</Link>
      </div>
    </div>
  );
}

export default ForgotPasswordPage;

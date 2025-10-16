import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [formState, setFormState] = useState({
    tenantId: '',
    ad: '',
    soyad: '',
    email: '',
    password: '',
  });

  const mutation = useMutation({
    mutationFn: (payload) => register(payload),
    onSuccess: () => {
      navigate('/', { replace: true });
    },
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
      <h2>Kayıt Ol</h2>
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
        <label htmlFor="ad">
          Ad
          <input id="ad" name="ad" value={formState.ad} onChange={handleChange} required />
        </label>
        <label htmlFor="soyad">
          Soyad
          <input
            id="soyad"
            name="soyad"
            value={formState.soyad}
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
        <label htmlFor="password">
          Parola
          <input
            id="password"
            name="password"
            type="password"
            value={formState.password}
            onChange={handleChange}
            required
          />
        </label>
        <button type="submit" disabled={mutation.isLoading}>
          {mutation.isLoading ? 'Kayıt yapılıyor...' : 'Kayıt Ol'}
        </button>
      </form>
      {mutation.isError && <p className="error">{mutation.error.message}</p>}
      <div className="auth-links">
        <Link to="/login">Zaten hesabınız var mı? Giriş yapın</Link>
      </div>
    </div>
  );
}

export default RegisterPage;

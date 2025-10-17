import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/';

  const [formState, setFormState] = useState({
    tenantId: '',
    email: '',
    password: '',
  });

  const mutation = useMutation({
    mutationFn: (payload) => login(payload),
    onSuccess: () => {
      navigate(from, { replace: true });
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
      <h2>Giriş Yap</h2>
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
          {mutation.isLoading ? 'Giriş yapılıyor...' : 'Giriş Yap'}
        </button>
      </form>
      {mutation.isError && <p className="error">{mutation.error.message}</p>}
      <div className="auth-links">
        <Link to="/register">Hesabınız yok mu? Kayıt olun</Link>
        <Link to="/forgot-password">Parolanızı mı unuttunuz?</Link>
      </div>
    </div>
  );
}

export default LoginPage;

import { Navigate, Route, Routes } from 'react-router-dom';
import LoginPage from './pages/Login.jsx';
import RegisterPage from './pages/Register.jsx';
import ForgotPasswordPage from './pages/ForgotPassword.jsx';
import DashboardPage from './pages/Dashboard.jsx';
import AccountsListPage from './pages/AccountsList.jsx';
import AccountDetailPage from './pages/AccountDetail.jsx';
import CategoriesPage from './pages/Categories.jsx';
import ProtectedLayout from './components/ProtectedLayout.jsx';

function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route element={<ProtectedLayout />}>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/accounts" element={<AccountsListPage />} />
        <Route path="/accounts/:accountId" element={<AccountDetailPage />} />
        <Route path="/categories" element={<CategoriesPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;

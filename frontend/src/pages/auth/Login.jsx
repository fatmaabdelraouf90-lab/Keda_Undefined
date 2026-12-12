import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import AuthShell from './AuthShell';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import { useAuth } from '../../context/AuthContext';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const u = await login(form);
      navigate(location.state?.from?.pathname || `/${u.role.toLowerCase()}`, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title="Welcome back" subtitle="Sign in to continue to your account.">
      <form onSubmit={submit} className="space-y-5">
        <Input
          label="Email address"
          type="email"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          placeholder="you@example.com"
          required
        />
        <div>
          <div className="mb-2 flex items-center justify-between">
            <label className="field-label mb-0">Password</label>
            <Link to="/forgot-password" className="text-xs font-semibold text-forest">Forgot password?</Link>
          </div>
          <div className="relative">
            <input
              className="input-base pr-12"
              type={show ? 'text' : 'password'}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required
            />
            <button type="button" onClick={() => setShow(!show)} className="absolute right-4 top-3.5 text-[#89938b]">
              {show ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>
        {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? 'Signing in...' : 'Sign in'}
        </Button>
      </form>

      <div className="mt-6 rounded-xl bg-[#f5f7f2] p-4">
        <p className="text-xs font-bold">Test accounts · password: 123456</p>
        <p className="mt-2 text-xs text-[#78817b]">Patient: patient1@hospital.com</p>
        <p className="text-xs text-[#78817b]">Doctor: doctor1@hospital.com</p>
        <p className="text-xs text-[#78817b]">Admin: admin@hospital.com</p>
      </div>

      <p className="mt-7 text-center text-sm text-[#78817b]">
        New to MediCare? <Link to="/register" className="font-bold text-forest">Create an account</Link>
      </p>
    </AuthShell>
  );
}
import { Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import AuthShell from './AuthShell';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import { useAuth } from '../../context/AuthContext';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (form.password !== form.confirm) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      await register({ name: form.name.trim(), email: form.email, password: form.password });
      navigate('/patient', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Create your account"
      subtitle="Join MediCare and make your healthcare journey simpler."
      sideTitle="Join MediCare for a healthier tomorrow."
    >
      <form onSubmit={submit} className="space-y-4">
        <Input label="Full name" name="name" value={form.name} onChange={update} placeholder="Your full name" required />
        <Input label="Email address" name="email" type="email" value={form.email} onChange={update} placeholder="you@example.com" required />
        <Input label="Password" name="password" type="password" value={form.password} onChange={update} placeholder="At least 6 characters" required />
        <Input label="Confirm password" name="confirm" type="password" value={form.confirm} onChange={update} placeholder="Repeat your password" required />
        {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? 'Creating account...' : 'Create account'}
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-[#78817b]">
        Already have an account? <Link to="/login" className="font-bold text-forest">Sign in</Link>
      </p>
    </AuthShell>
  );
}
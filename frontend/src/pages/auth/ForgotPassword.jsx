import { Link } from 'react-router-dom';
import { useState } from 'react';
import { Info } from 'lucide-react';
import AuthShell from './AuthShell';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);

  // لا يوجد endpoint لإعادة تعيين كلمة المرور في الباك حاليًا
  const submit = (e) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <AuthShell title="Reset your password" subtitle="Enter your email to request a password reset.">
      <div className="mb-5 flex items-start gap-2 rounded-xl bg-[#fff7e8] p-3 text-sm text-[#8a6a2f]">
        <Info size={16} className="mt-0.5 shrink-0" />
        <span>
          Password reset is not available yet. If you can’t sign in, please contact the hospital
          administration.
        </span>
      </div>

      <form className="space-y-5" onSubmit={submit}>
        <Input
          label="Email address"
          type="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setSubmitted(false);
          }}
          placeholder="you@example.com"
          required
        />
        {submitted && (
          <p className="rounded-xl bg-[#fff7e8] p-3 text-sm text-[#8a6a2f]">
            No reset email was sent, because this feature is not available yet.
          </p>
        )}
        <Button className="w-full" type="submit">
          Send reset link
        </Button>
      </form>

      <p className="mt-7 text-center text-sm">
        <Link to="/login" className="font-bold text-forest">
          Back to sign in
        </Link>
      </p>
    </AuthShell>
  );
}

import { useEffect, useState } from 'react';
import {
  UserRound,
  Phone,
  HeartPulse,
  Save,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import {
  getPatientProfile,
  updatePatientProfile,
} from '../../services/patient.service';
import Loader from '../../components/common/Loader';
import Button from '../../components/common/Button';

const emptyProfile = {
  name: '',
  phone: '',
  dateOfBirth: '',
  gender: '',
  bloodType: '',
  address: '',
  emergencyContactName: '',
  emergencyContact: '',
  allergies: '',
  chronicConditions: '',
};

function getErrorMessage(error) {
  return (
    error?.response?.data?.message ||
    error?.message ||
    'Something went wrong. Please try again.'
  );
}

function Field({ label, name, value, onChange, type = 'text', ...props }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold text-charcoal">
        {label}
      </span>

      <input
        type={type}
        name={name}
        value={value ?? ''}
        onChange={onChange}
        className="w-full rounded-xl border border-[#e3e9e1] bg-white px-4 py-3 text-sm text-charcoal outline-none transition focus:border-forest"
        {...props}
      />
    </label>
  );
}

function SelectField({ label, name, value, onChange, children }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold text-charcoal">
        {label}
      </span>

      <select
        name={name}
        value={value ?? ''}
        onChange={onChange}
        className="w-full rounded-xl border border-[#e3e9e1] bg-white px-4 py-3 text-sm text-charcoal outline-none focus:border-forest"
      >
        {children}
      </select>
    </label>
  );
}

function TextAreaField({ label, name, value, onChange }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold text-charcoal">
        {label}
      </span>

      <textarea
        name={name}
        value={value ?? ''}
        onChange={onChange}
        rows={3}
        className="w-full resize-y rounded-xl border border-[#e3e9e1] bg-white px-4 py-3 text-sm text-charcoal outline-none focus:border-forest"
      />
    </label>
  );
}

export default function Profile() {
  const [form, setForm] = useState(emptyProfile);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function loadProfile() {
    setLoading(true);
    setError('');

    try {
      const data = await getPatientProfile();

      setForm({
        ...emptyProfile,
        ...data,
        dateOfBirth: data?.dateOfBirth || '',
      });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProfile();
  }, []);

  function handleChange(e) {
    const { name, value } = e.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));

    setSuccess('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const payload = {
        name: form.name.trim(),
        phone: form.phone.trim(),
        dateOfBirth: form.dateOfBirth || null,
        gender: form.gender,
        bloodType: form.bloodType,
        address: form.address.trim(),
        emergencyContactName: form.emergencyContactName.trim(),
        emergencyContact: form.emergencyContact.trim(),
        allergies: form.allergies.trim(),
        chronicConditions: form.chronicConditions.trim(),
      };

      const updatedProfile = await updatePatientProfile(payload);

      setForm({
        ...emptyProfile,
        ...updatedProfile,
        dateOfBirth: updatedProfile?.dateOfBirth || '',
      });

      setSuccess('Your profile has been updated successfully.');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <Loader label="Loading your profile..." />;
  }

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-bold uppercase tracking-[.18em] text-terracotta">
          Patient portal
        </p>

        <h1 className="mt-1 text-2xl font-extrabold text-charcoal sm:text-3xl">
          My Profile
        </h1>

        <p className="muted mt-1">
          Keep your personal and medical information up to date.
        </p>
      </header>

      {error && (
        <div className="flex items-start gap-2 rounded-xl bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          {error}
        </div>
      )}

      {success && (
        <p className="rounded-xl bg-green-50 p-4 text-sm font-medium text-green-700">
          {success}
        </p>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <section className="soft-card p-5 sm:p-6">
          <div className="mb-5 flex items-center gap-3">
            <span className="rounded-xl bg-[#eaf1e9] p-2.5 text-forest">
              <UserRound size={20} />
            </span>

            <div>
              <h2 className="font-bold text-charcoal">Personal information</h2>
              <p className="text-xs text-[#89938b]">
                Your basic contact and personal details.
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Full name"
              name="name"
              value={form.name}
              onChange={handleChange}
              required
            />

            <Field
              label="Phone number"
              name="phone"
              value={form.phone}
              onChange={handleChange}
            />

            <Field
              label="Date of birth"
              name="dateOfBirth"
              type="date"
              value={form.dateOfBirth}
              onChange={handleChange}
            />

            <SelectField
              label="Gender"
              name="gender"
              value={form.gender}
              onChange={handleChange}
            >
              <option value="">Select gender</option>
              <option value="MALE">Male</option>
              <option value="FEMALE">Female</option>
            </SelectField>

            <SelectField
              label="Blood type"
              name="bloodType"
              value={form.bloodType}
              onChange={handleChange}
            >
              <option value="">Select blood type</option>
              {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </SelectField>

            <div className="sm:col-span-2">
              <TextAreaField
                label="Address"
                name="address"
                value={form.address}
                onChange={handleChange}
              />
            </div>
          </div>
        </section>

        <section className="soft-card p-5 sm:p-6">
          <div className="mb-5 flex items-center gap-3">
            <span className="rounded-xl bg-[#f8e9e4] p-2.5 text-[#bd7866]">
              <Phone size={20} />
            </span>

            <div>
              <h2 className="font-bold text-charcoal">
                Emergency contact
              </h2>
              <p className="text-xs text-[#89938b]">
                Someone we can contact in an emergency.
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Contact name"
              name="emergencyContactName"
              value={form.emergencyContactName}
              onChange={handleChange}
            />

            <Field
              label="Contact phone"
              name="emergencyContact"
              value={form.emergencyContact}
              onChange={handleChange}
            />
          </div>
        </section>

        <section className="soft-card p-5 sm:p-6">
          <div className="mb-5 flex items-center gap-3">
            <span className="rounded-xl bg-[#e9edf3] p-2.5 text-[#54758a]">
              <HeartPulse size={20} />
            </span>

            <div>
              <h2 className="font-bold text-charcoal">Medical information</h2>
              <p className="text-xs text-[#89938b]">
                Important information for your healthcare team.
              </p>
            </div>
          </div>

          <div className="grid gap-4">
            <TextAreaField
              label="Allergies"
              name="allergies"
              value={form.allergies}
              onChange={handleChange}
            />

            <TextAreaField
              label="Chronic conditions"
              name="chronicConditions"
              value={form.chronicConditions}
              onChange={handleChange}
            />
          </div>
        </section>

        <div className="flex flex-wrap justify-end gap-3">
          <Button
            type="button"
            variant="secondary"
            onClick={loadProfile}
            disabled={saving}
          >
            <RefreshCw size={16} />
            Reload
          </Button>

          <Button type="submit" disabled={saving}>
            <Save size={16} />
            {saving ? 'Saving...' : 'Save changes'}
          </Button>
        </div>
      </form>
    </div>
  );
}

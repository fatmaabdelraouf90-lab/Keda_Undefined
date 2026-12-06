import { useEffect, useState } from "react";
import { getProfile, updateProfile } from "../../services/doctor.service";
import Button from "../../components/common/Button";
import Input from "../../components/common/Input";
import Loader from "../../components/common/Loader";

export default function DoctorProfile() {
  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(null); // { type: "success" | "error", text }

  useEffect(() => {
    let ignore = false;
    getProfile()
      .then((res) => !ignore && setForm(res))
      .catch(() => !ignore && setMessage({ type: "error", text: "Could not load your profile." }))
      .finally(() => !ignore && setLoading(false));
    return () => {
      ignore = true;
    };
  }, []);

  function handleChange(e) {
    const { name, value } = e.target;
    setMessage(null);
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  function validate() {
    const next = {};
    if (!form.name.trim()) next.name = "Name is required.";
    if (!form.specialty.trim()) next.specialty = "Specialty is required.";
    if (form.phone.trim() && !/^[0-9+\-\s]{7,15}$/.test(form.phone.trim())) {
      next.phone = "Enter a valid phone number.";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setMessage(null);
    if (!validate()) return;
    setSaving(true);
    try {
      const saved = await updateProfile({
        name: form.name.trim(),
        specialty: form.specialty.trim(),
        phone: form.phone.trim(),
        bio: form.bio.trim(),
      });
      setForm(saved);
      setMessage({ type: "success", text: "Profile updated successfully." });
    } catch {
      setMessage({ type: "error", text: "Could not update your profile. Please try again." });
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <Loader label="Loading profile..." />;
  if (!form) {
    return <div className="rounded-xl bg-[#fae9e7] p-3 text-sm text-[#b65e54]">{message?.text}</div>;
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <h1 className="text-2xl font-bold text-charcoal">My profile</h1>

      {message && (
        <div
          className={`rounded-xl p-3 text-sm ${
            message.type === "success" ? "bg-[#e7f2e9] text-forest" : "bg-[#fae9e7] text-[#b65e54]"
          }`}
        >
          {message.text}
        </div>
      )}

      <div className="space-y-4 rounded-2xl bg-white p-6 shadow-soft ring-1 ring-[#e6ebe4]">
        <div className="grid gap-4 md:grid-cols-2">
          <Input label="Full name" name="name" value={form.name} error={errors.name} onChange={handleChange} />
          <Input label="Specialty" name="specialty" value={form.specialty} error={errors.specialty} onChange={handleChange} />
          <Input label="Email" name="email" value={form.email} disabled readOnly />
          <Input label="Phone" name="phone" value={form.phone} error={errors.phone} onChange={handleChange} />
        </div>

        <div>
          <label className="field-label" htmlFor="bio">
            Bio
          </label>
          <textarea
            id="bio"
            name="bio"
            rows={4}
            className="input-base"
            value={form.bio}
            onChange={handleChange}
          />
        </div>
      </div>

      <div className="flex justify-end">
        <Button type="submit" disabled={saving}>
          {saving ? "Saving..." : "Save changes"}
        </Button>
      </div>
    </form>
  );
}
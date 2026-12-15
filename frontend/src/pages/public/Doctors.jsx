import { Search, Wallet, CalendarDays } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../../api/axios';

function initials(name = '') {
  return name
    .replace('Dr. ', '')
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2);
}

export default function Doctors() {
  const [q, setQ] = useState('');
 const [searchParams] = useSearchParams();
const [departmentId, setDepartmentId] = useState(searchParams.get('departmentId') || '');
  const [departments, setDepartments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // الأقسام مرة واحدة
  useEffect(() => {
    api
      .get('/departments')
      .then((res) => setDepartments(res.data.data))
      .catch(() => setDepartments([]));
  }, []);

  // الدكاترة: بنستنى نص ثانية بعد آخر حرف بيتكتب في البحث
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');

    const timer = setTimeout(() => {
      api
        .get('/doctors', {
          params: { search: q.trim() || undefined, departmentId: departmentId || undefined },
        })
        .then((res) => {
          if (!cancelled) setDoctors(res.data.data);
        })
        .catch((err) => {
          if (!cancelled) {
            setError(
              err.response?.data?.message ||
                'Cannot reach the server. Make sure the backend is running.'
            );
          }
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 400);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [q, departmentId]);

  return (
    <div className="mx-auto max-w-7xl px-5 py-14 lg:px-8">
      <p className="text-xs font-bold uppercase tracking-[.2em] text-terracotta">Our specialists</p>
      <h1 className="section-title mt-3 text-4xl">Meet our doctors</h1>
      <p className="muted mt-3">Find a specialist who fits your care needs.</p>

      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <div className="flex w-full max-w-xl items-center gap-3 rounded-xl border border-[#e4e7df] bg-white px-4">
          <Search className="text-[#89938b]" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by doctor or specialty..."
            className="w-full py-3 text-sm outline-none"
          />
        </div>
        <select
          value={departmentId}
          onChange={(e) => setDepartmentId(e.target.value)}
          className="rounded-xl border border-[#e4e7df] bg-white px-4 py-3 text-sm outline-none"
        >
          <option value="">All departments</option>
          {departments.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
      </div>

      {error && <p className="mt-8 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      {loading && !error && (
        <p className="mt-10 text-center text-sm text-[#78817b]">Loading doctors...</p>
      )}

      {!loading && !error && (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {doctors.map((d) => (
            <div className="soft-card overflow-hidden" key={d.id}>
              {d.photo ? (
                <img src={d.photo} alt={d.name} className="h-56 w-full object-cover object-top" />
              ) : (
                <div className="flex h-56 w-full items-center justify-center bg-[#eaf1e9] text-5xl font-bold text-forest">
                  {initials(d.name)}
                </div>
              )}
              <div className="p-5">
                <p className="text-xs font-semibold text-terracotta">{d.departmentName}</p>
                <h2 className="mt-1 font-bold">{d.name}</h2>
                <p className="text-xs text-[#78817b]">{d.specialty}</p>
                <div className="mt-2 flex items-center justify-between text-xs text-[#78817b]">
                  <span className="flex items-center gap-1">
                    <Wallet size={14} className="text-terracotta" />
                    {d.fee} EGP
                  </span>
                  <span>{d.experienceYears} years experience</span>
                </div>
                <Link
                  to={`/doctors/${d.id}`}
                  className="mt-5 flex items-center justify-center gap-2 rounded-xl bg-forest px-4 py-3 text-sm font-semibold text-white"
                >
                  <CalendarDays size={16} /> View & book
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && !error && doctors.length === 0 && (
        <p className="mt-10 text-center text-sm text-[#78817b]">No doctors match your search.</p>
      )}
    </div>
  );
}
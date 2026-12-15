
import { useEffect, useState } from 'react';
import { Search, FileText, Pill, RefreshCw, AlertCircle } from 'lucide-react';
import {
  getMedicalRecords,
} from '../../services/patient.service';
import Loader from '../../components/common/Loader';
import EmptyState from '../../components/common/EmptyState';
import Button from '../../components/common/Button';

function formatDate(date) {
  if (!date) return '—';

  const parsed = new Date(`${date}T00:00:00`);

  if (Number.isNaN(parsed.getTime())) return date;

  return parsed.toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function getErrorMessage(error) {
  return (
    error?.response?.data?.message ||
    error?.message ||
    'Unable to load medical records.'
  );
}

export default function Records() {
  const [records, setRecords] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadRecords(searchValue = search) {
    setLoading(true);
    setError('');

    try {
      const data = await getMedicalRecords({
        search: searchValue.trim(),
      });

      setRecords(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadRecords('');
  }, []);

  function handleSubmit(e) {
    e.preventDefault();
    loadRecords(search);
  }

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-bold uppercase tracking-[.18em] text-terracotta">
          Patient portal
        </p>

        <h1 className="mt-1 text-2xl font-extrabold text-charcoal sm:text-3xl">
          Medical Records
        </h1>

        <p className="muted mt-1">
          View your diagnoses, visit notes, and prescriptions.
        </p>
      </header>

      <form
        onSubmit={handleSubmit}
        className="soft-card flex flex-col gap-3 p-4 sm:flex-row"
      >
        <div className="relative flex-1">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[#89938b]"
          />

          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search diagnosis, doctor, department, or medicine..."
            className="w-full rounded-xl border border-[#e3e9e1] bg-white py-3 pl-10 pr-4 text-sm outline-none focus:border-forest"
          />
        </div>

        <Button type="submit" disabled={loading}>
          <Search size={16} />
          Search
        </Button>
      </form>

      {loading ? (
        <Loader label="Loading medical records..." />
      ) : error ? (
        <div className="soft-card p-8 text-center">
          <AlertCircle className="mx-auto text-red-500" size={28} />

          <p className="mt-3 font-bold text-charcoal">
            Could not load medical records
          </p>

          <p className="muted mt-1">{error}</p>

          <div className="mt-4 flex justify-center">
            <Button onClick={() => loadRecords(search)}>
              <RefreshCw size={16} />
              Try again
            </Button>
          </div>
        </div>
      ) : records.length === 0 ? (
        <div className="soft-card p-6">
          <EmptyState
            title="No medical records found"
            description="Your medical records will appear here after your consultations."
          />
        </div>
      ) : (
        <div className="space-y-4">
          {records.map((record) => (
            <article key={record.id} className="soft-card p-5 sm:p-6">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                <div className="flex gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#eaf1e9] text-forest">
                    <FileText size={21} />
                  </span>

                  <div>
                    <h2 className="font-bold text-charcoal">
                      {record.diagnosis || 'Medical consultation'}
                    </h2>

                    <p className="mt-1 text-sm text-[#78817b]">
                      Dr. {record.doctorName || '—'}
                    </p>

                    <p className="text-xs text-[#89938b]">
                      {record.departmentName || '—'}
                    </p>
                  </div>
                </div>

                <span className="w-fit rounded-full bg-[#f5f7f2] px-3 py-1 text-xs font-semibold text-forest">
                  {formatDate(record.visitDate)}
                </span>
              </div>

              {record.notes && (
                <div className="mt-5 border-t border-[#edf0ea] pt-4">
                  <h3 className="text-sm font-bold text-charcoal">
                    Doctor's notes
                  </h3>

                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[#66716a]">
                    {record.notes}
                  </p>
                </div>
              )}

              <div className="mt-5 border-t border-[#edf0ea] pt-4">
                <div className="mb-3 flex items-center gap-2">
                  <Pill size={17} className="text-terracotta" />
                  <h3 className="text-sm font-bold text-charcoal">
                    Prescriptions
                  </h3>
                </div>

                {record.prescription?.length ? (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {record.prescription.map((medicine, index) => (
                      <div
                        key={`${record.id}-${index}`}
                        className="rounded-xl bg-[#f8faf7] p-3"
                      >
                        <p className="font-semibold text-charcoal">
                          {medicine.drug}
                        </p>

                        <p className="mt-1 text-xs text-[#78817b]">
                          {medicine.dose || 'Dose not specified'}
                        </p>

                        {medicine.duration && (
                          <p className="mt-1 text-xs text-[#78817b]">
                            Duration: {medicine.duration}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-[#89938b]">
                    No prescriptions for this record.
                  </p>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

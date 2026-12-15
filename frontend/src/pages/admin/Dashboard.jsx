import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import {
  AlertCircle,
  CalendarDays,
  Clock,
  RefreshCw,
  Stethoscope,
  Users,
} from 'lucide-react';
import Button from '../../components/common/Button';
import EmptyState from '../../components/common/EmptyState';
import Loader from '../../components/common/Loader';
import { getStats, getErrorMessage } from '../../services/admin-core.service';

const STATUS_CONFIG = [
  { key: 'PENDING', label: 'Pending', color: '#D4A03C', dot: 'bg-[#D4A03C]' },
  { key: 'CONFIRMED', label: 'Confirmed', color: '#315B50', dot: 'bg-[#315B50]' },
  { key: 'COMPLETED', label: 'Completed', color: '#65716A', dot: 'bg-[#65716A]' },
  { key: 'CANCELLED', label: 'Cancelled', color: '#B65E54', dot: 'bg-[#B65E54]' },
];

function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadStats = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getStats();
      setStats(data ?? null);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  if (loading) {
    return <Loader label="Loading admin dashboard..." />;
  }

  if (error) {
    return (
      <div className="soft-card flex flex-col items-start gap-4 p-6">
        <div className="flex items-center gap-3 text-[#b65e54]">
          <AlertCircle size={20} />
          <p className="text-sm font-semibold">{error}</p>
        </div>
        <Button variant="secondary" onClick={loadStats}>
          <RefreshCw size={16} /> Try again
        </Button>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="space-y-4">
        <EmptyState
          title="No dashboard statistics available"
          description="Statistics will appear once the hospital system returns data."
        />
        <div className="flex justify-center">
          <Button variant="secondary" onClick={loadStats}>
            <RefreshCw size={16} /> Refresh
          </Button>
        </div>
      </div>
    );
  }

  const cards = [
    {
      label: 'Doctors',
      value: Number(stats.doctors ?? 0),
      icon: Stethoscope,
      accent: 'bg-[#eaf1e9] text-forest',
      valueColor: 'text-charcoal',
    },
    {
      label: 'Patients',
      value: Number(stats.patients ?? 0),
      icon: Users,
      accent: 'bg-[#eef3ed] text-forest',
      valueColor: 'text-charcoal',
    },
    {
      label: 'All appointments',
      value: Number(stats.appointments ?? 0),
      icon: CalendarDays,
      accent: 'bg-[#fff5ed] text-[#a96745]',
      valueColor: 'text-charcoal',
    },
    {
      label: "Today's appointments",
      value: Number(stats.today ?? 0),
      icon: Clock,
      accent: 'bg-[#eaf1e9] text-forest',
      valueColor: 'text-forest',
    },
  ];

  const appointmentsByDay = Array.isArray(stats.appointmentsByDay)
    ? stats.appointmentsByDay.map((row) => ({
        day: row?.day ?? '',
        count: Number(row?.count ?? 0),
      }))
    : [];

  const statusMap =
    stats.appointmentsByStatus && typeof stats.appointmentsByStatus === 'object'
      ? stats.appointmentsByStatus
      : {};

  const statusRows = STATUS_CONFIG.map((item) => ({
    ...item,
    count: Number(statusMap[item.key] ?? 0),
  }));

  const totalByStatus = statusRows.reduce((sum, item) => sum + item.count, 0);
  const pieData = statusRows.filter((item) => item.count > 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.18em] text-terracotta">
            Administration
          </p>
          <h1 className="section-title mt-1">Dashboard Overview</h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="secondary" onClick={loadStats}>
            <RefreshCw size={16} /> Refresh
          </Button>
          <Link to="/admin/doctors">
            <Button>
              <Stethoscope size={16} /> Manage Doctors
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="soft-card flex items-center justify-between p-5"
            >
              <div>
                <p className="text-sm font-medium text-[#78817b]">{card.label}</p>
                <p className={`mt-1.5 text-3xl font-bold ${card.valueColor}`}>
                  {card.value}
                </p>
              </div>
              <span className={`rounded-2xl p-3 ${card.accent}`}>
                <Icon size={22} />
              </span>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section className="soft-card p-5 sm:p-6 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-charcoal">
                Appointments by day
              </h2>
              <p className="text-xs text-[#78817b]">
                Distribution across days of the week
              </p>
            </div>
          </div>

          {appointmentsByDay.length === 0 ? (
            <EmptyState
              title="No daily appointment data"
              description="Daily appointment counts will appear once appointments exist."
            />
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={appointmentsByDay}
                  margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#edf0ea"
                  />
                  <XAxis
                    dataKey="day"
                    tick={{ fill: '#78817b', fontSize: 12 }}
                    axisLine={{ stroke: '#e4e7df' }}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: '#78817b', fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: '#f4f6f1' }}
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #e4e7df',
                      boxShadow: '0 8px 24px rgba(43,67,57,0.08)',
                      fontSize: '13px',
                    }}
                  />
                  <Bar
                    dataKey="count"
                    name="Appointments"
                    fill="#315B50"
                    radius={[8, 8, 0, 0]}
                    maxBarSize={44}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="soft-card p-5 sm:p-6">
          <div className="mb-4">
            <h2 className="text-lg font-bold text-charcoal">
              Appointments by status
            </h2>
            <p className="text-xs text-[#78817b]">
              Breakdown across {totalByStatus} total bookings
            </p>
          </div>

          {totalByStatus === 0 ? (
            <EmptyState
              title="No appointments yet"
              description="Status distribution will display once appointments are created."
            />
          ) : (
            <>
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      dataKey="count"
                      nameKey="label"
                      cx="50%"
                      cy="50%"
                      innerRadius={48}
                      outerRadius={76}
                      paddingAngle={3}
                    >
                      {pieData.map((entry) => (
                        <Cell key={entry.key} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #e4e7df',
                        fontSize: '13px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="mt-2 space-y-2.5 border-t border-[#edf0ea] pt-4">
                {statusRows.map((item) => {
                  const pct = totalByStatus
                    ? Math.round((item.count / totalByStatus) * 100)
                    : 0;
                  return (
                    <div
                      key={item.key}
                      className="flex items-center justify-between text-sm"
                    >
                      <span className="flex items-center gap-2 text-[#4d5952]">
                        <span className={`h-2.5 w-2.5 rounded-full ${item.dot}`} />
                        {item.label}
                      </span>
                      <span className="font-semibold text-charcoal">
                        {item.count}{' '}
                        <span className="text-xs font-normal text-[#78817b]">
                          ({pct}%)
                        </span>
                      </span>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}

export default Dashboard;

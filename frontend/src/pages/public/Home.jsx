import {
  ArrowRight, HeartPulse, ShieldCheck, Clock3, CalendarCheck, Stethoscope,
  Brain, Baby, Bone, Microscope, Sparkles,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Button from '../../components/common/Button';
import api from '../../api/axios';

// شكل كل قسم (أيقونة + لون) حسب اسمه. أي قسم جديد ياخد الشكل الافتراضي.
const DEPT_STYLE = {
  Cardiology: [HeartPulse, 'bg-[#f8e9e4] text-[#bd7866]'],
  Neurology: [Brain, 'bg-[#e9edf3] text-[#7589a4]'],
  Pediatrics: [Baby, 'bg-[#f7eee0] text-[#b58b56]'],
  Orthopedics: [Bone, 'bg-[#e8f0e8] text-[#64866c]'],
  Dermatology: [Sparkles, 'bg-[#f3e9ee] text-[#a8758c]'],
};
const DEFAULT_STYLE = [Microscope, 'bg-[#eef0ea] text-[#6d7a70]'];

// بتظهر لو الباك واقف
const FALLBACK_DEPTS = ['Cardiology', 'Neurology', 'Pediatrics', 'Orthopedics', 'Dermatology'].map(
  (name) => ({ id: null, name })
);

export default function Home() {
  const [departments, setDepartments] = useState([]);
  const [loadingDepts, setLoadingDepts] = useState(true);

  useEffect(() => {
    let active = true;
    api
      .get('/departments')
      .then((res) => {
        if (active) setDepartments(res.data.data || []);
      })
      .catch(() => {
        if (active) setDepartments(FALLBACK_DEPTS);
      })
      .finally(() => {
        if (active) setLoadingDepts(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div>
      <section className="mx-auto grid max-w-7xl items-center gap-10 px-5 py-14 lg:grid-cols-[1.05fr_.95fr] lg:px-8 lg:py-20">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full bg-[#eaf1e9] px-4 py-2 text-xs font-bold uppercase tracking-wider text-forest">
            <span className="h-2 w-2 rounded-full bg-[#79a184]" /> Caring for your tomorrow
          </span>
          <h1 className="mt-6 max-w-xl text-5xl font-extrabold leading-[1.12] tracking-tight text-charcoal md:text-6xl">
            Your health is our <span className="text-forest">priority.</span>
          </h1>
          <p className="mt-6 max-w-lg text-base leading-8 text-[#77827a]">
            Thoughtful care, trusted specialists, and a smoother hospital experience — all in one place.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/register">
              <Button>
                Book an appointment <ArrowRight size={17} />
              </Button>
            </Link>
            <Link to="/about">
              <Button variant="secondary">Discover MediCare</Button>
            </Link>
          </div>
          <div className="mt-10 flex flex-wrap gap-7 text-sm text-[#66736a]">
            <span className="flex items-center gap-2">
              <ShieldCheck size={18} className="text-forest" /> Trusted specialists
            </span>
            <span className="flex items-center gap-2">
              <Clock3 size={18} className="text-forest" /> Easy appointments
            </span>
          </div>
        </div>

        <div className="relative">
          <div className="absolute -left-5 -top-5 h-28 w-28 rounded-full bg-[#e7eee3]" />
          <img
            className="relative h-[390px] w-full rounded-[2rem] object-cover shadow-soft"
            src="https://images.unsplash.com/photo-1586773860418-d37222d8fce3?auto=format&fit=crop&w=1200&q=85"
            alt="Modern hospital building"
          />
          <div className="absolute -bottom-5 left-5 flex items-center gap-3 rounded-2xl bg-white p-4 shadow-soft">
            <span className="rounded-xl bg-[#eaf1e9] p-3 text-forest">
              <CalendarCheck />
            </span>
            <div>
              <p className="text-sm font-bold">Care made simpler</p>
              <p className="text-xs text-[#89938b]">Book and track your visit</p>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-[#f1f4ee] py-16">
        <div className="mx-auto max-w-7xl px-5 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[.2em] text-terracotta">Explore our care</p>
              <h2 className="section-title mt-2">Medical departments</h2>
              <p className="muted mt-2">Expert care across the specialties that matter most.</p>
            </div>
            <Link to="/doctors" className="text-sm font-bold text-forest">
              Meet our doctors <ArrowRight className="ml-1 inline" size={16} />
            </Link>
          </div>

          {loadingDepts ? (
            <p className="mt-8 text-sm text-[#78817b]">Loading departments...</p>
          ) : (
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {departments.map((dept) => {
                const [Icon, color] = DEPT_STYLE[dept.name] || DEFAULT_STYLE;
                return (
                  <Link
                    key={dept.id ?? dept.name}
                    to={dept.id ? `/doctors?departmentId=${dept.id}` : '/doctors'}
                    className="rounded-2xl bg-white p-6 transition hover:-translate-y-1 hover:shadow-soft"
                  >
                    <span className={`inline-flex rounded-2xl p-3 ${color}`}>
                      <Icon size={23} />
                    </span>
                    <h3 className="mt-5 font-bold">{dept.name}</h3>
                    <p className="mt-1 text-xs text-[#89938b]">Specialist consultations</p>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-10 px-5 py-16 lg:grid-cols-2 lg:px-8">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.2em] text-terracotta">Why choose us</p>
          <h2 className="section-title mt-2 max-w-md">A more connected hospital experience.</h2>
          <p className="muted mt-4 max-w-lg">
            From finding the right specialist to keeping track of your appointment, our platform helps make
            every step feel clearer.
          </p>
          <div className="mt-7 space-y-4">
            {[
              'Simple appointment booking',
              'Clear visit information and reminders',
              'Queue updates to help plan your time',
            ].map((x) => (
              <div key={x} className="flex items-center gap-3 text-sm font-semibold">
                <span className="rounded-full bg-[#e8f0e7] p-1.5 text-forest">✓</span>
                {x}
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-[2rem] bg-[#e8eee6] p-8">
          <div className="rounded-2xl bg-white p-6 shadow-sm">
            <Stethoscope className="text-forest" size={28} />
            <h3 className="mt-4 text-xl font-bold">Care that puts people first</h3>
            <p className="muted mt-2">
              A welcoming team, thoughtful services, and an easier way to stay informed.
            </p>
            <Link to="/contact" className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-forest">
              Talk to our team <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
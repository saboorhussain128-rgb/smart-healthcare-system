import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Calendar,
  CheckCircle2,
  Clock,
  Hospital,
  Search,
  Star,
  Ticket,
  Video,
  X,
} from "lucide-react";
import PublicLayout from "../layouts/PublicLayout";
import StatusPill from "../components/StatusPill";
import { useAuth } from "../context/AuthContext";
import { bookAppointment, listDoctors } from "../services/api";
import { getLocalDoctors } from "../services/localStore";
import { FEATURED_DOCTORS } from "../data/mockData";

const TIME_SLOTS = [
  "09:30",
  "10:00",
  "10:30",
  "11:00",
  "11:30",
  "14:00",
  "16:00",
  "16:30",
  "17:00",
];

function getDefaultDate() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

function normalizeFallbackDoctors() {
  return FEATURED_DOCTORS.map((doc) => ({
    _id: doc.id,
    name: doc.name,
    specialty: doc.specialty,
    hospitalName: doc.hospital,
    city: "Hyderabad",
    experience: doc.experience,
    rating: doc.rating,
    reviewsCount: doc.reviews,
    consultationFee: Number(String(doc.fee).replace(/[^0-9]/g, "")) || 60,
    consultationModes: ["In-Clinic", "Video"],
    availabilityStatus: "Available",
    initials: doc.initials,
    accent: doc.accent,
  }));
}

function normalizeApiDoctor(doc) {
  const fullName = doc.user?.fullName || "Doctor";
  const initials = fullName
    .replace(/^Dr\.?\s+/i, "")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0].toUpperCase())
    .join("");
  return {
    _id: doc._id,
    userId: doc.user?._id,
    name: fullName,
    specialty: doc.specialty || "General Medicine",
    hospitalName: doc.hospitalName || "SmartCare Clinic",
    city: doc.city || "",
    experience: `${doc.experienceYears || 0} yrs exp`,
    rating: doc.rating || 4.8,
    reviewsCount: doc.reviewsCount || 0,
    consultationFee: doc.consultationFee ?? 50,
    consultationModes: doc.consultationModes || ["In-Clinic", "Video"],
    availabilityStatus: doc.availabilityStatus || "Available",
    initials: initials || "DR",
    accent: "from-brand-600 to-teal-600",
  };
}

export default function FindDoctorsPage() {
  const navigate = useNavigate();
  const { isAuthenticated, authMode } = useAuth();

  const [doctors, setDoctors] = useState(() => [
    ...getLocalDoctors(),
    ...normalizeFallbackDoctors(),
  ]);
  const [source, setSource] = useState("demo");
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [specialty, setSpecialty] = useState("");
  const [modeFilter, setModeFilter] = useState("");

  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [bookingForm, setBookingForm] = useState({
    appointmentDate: getDefaultDate(),
    timeSlot: "10:30",
    mode: "In-Clinic",
    reason: "",
    familyMemberName: "",
  });
  const [bookingBusy, setBookingBusy] = useState(false);
  const [bookingError, setBookingError] = useState("");
  const [bookingSuccess, setBookingSuccess] = useState(null);

  useEffect(() => {
    let active = true;
    async function loadDoctors() {
      setLoading(true);
      try {
        const res = await listDoctors();
        if (active && Array.isArray(res.doctors) && res.doctors.length > 0) {
          setDoctors(res.doctors.map(normalizeApiDoctor));
          setSource("api");
        } else if (active) {
          setDoctors([...getLocalDoctors(), ...normalizeFallbackDoctors()]);
          setSource("demo");
        }
      } catch {
        if (active) {
          setDoctors([...getLocalDoctors(), ...normalizeFallbackDoctors()]);
          setSource("demo");
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadDoctors();
    return () => {
      active = false;
    };
  }, []);

  const specialties = [...new Set(doctors.map((d) => d.specialty))];

  const filtered = doctors.filter((doc) => {
    const q = search.trim().toLowerCase();
    if (
      q &&
      !doc.name.toLowerCase().includes(q) &&
      !doc.specialty.toLowerCase().includes(q) &&
      !doc.hospitalName.toLowerCase().includes(q) &&
      !doc.city.toLowerCase().includes(q)
    ) {
      return false;
    }
    if (specialty && doc.specialty !== specialty) return false;
    if (modeFilter && !doc.consultationModes.includes(modeFilter)) return false;
    return true;
  });

  const openBooking = (doc) => {
    setSelectedDoctor(doc);
    setBookingError("");
    setBookingSuccess(null);
    setBookingForm({
      appointmentDate: getDefaultDate(),
      timeSlot: "10:30",
      mode: doc.consultationModes.includes("In-Clinic") ? "In-Clinic" : "Video",
      reason: "",
      familyMemberName: "",
    });
  };

  const handleConfirmBooking = async (e) => {
    e.preventDefault();
    if (!selectedDoctor) return;
    setBookingError("");

    if (authMode === "api" && source === "api" && isAuthenticated) {
      setBookingBusy(true);
      try {
        const res = await bookAppointment({
          doctorId: selectedDoctor._id,
          ...bookingForm,
        });
        setBookingSuccess({
          token: res.appointment.queueToken,
          date: res.appointment.appointmentDate,
          time: res.appointment.timeSlot,
          doctor: selectedDoctor.name,
        });
      } catch (err) {
        setBookingError(err.message || "Could not book appointment.");
      } finally {
        setBookingBusy(false);
      }
      return;
    }

    // Offline / demo preview confirmation
    const tokenPrefix = bookingForm.mode === "Video" ? "V" : "A";
    const demoNum = Math.floor(Math.random() * 18) + 1;
    setBookingSuccess({
      token: `${tokenPrefix}-${String(demoNum).padStart(2, "0")}`,
      date: bookingForm.appointmentDate,
      time: bookingForm.timeSlot,
      doctor: selectedDoctor.name,
      demo: true,
    });
  };

  return (
    <PublicLayout>
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-sm font-semibold text-brand-600">
              Find & Book Doctors
            </p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
              Search verified specialists
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Filter by department or consultation mode and reserve your slot with an instant queue token.
            </p>
          </div>
          <span className="inline-flex w-fit rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
            {source === "api"
              ? "Live doctors from MongoDB"
              : "Preview catalog (offline mode)"}
          </span>
        </div>

        {/* Filters */}
        <div className="mt-6 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-12">
          <div className="flex items-center gap-2 rounded-xl border border-slate-300 px-3 py-2 md:col-span-6">
            <Search className="h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by doctor name, specialty, clinic, or city..."
              className="w-full text-sm focus:outline-none"
            />
          </div>
          <select
            value={specialty}
            onChange={(e) => setSpecialty(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none md:col-span-3"
          >
            <option value="">All Specialties</option>
            {specialties.map((sp) => (
              <option key={sp} value={sp}>
                {sp}
              </option>
            ))}
          </select>
          <select
            value={modeFilter}
            onChange={(e) => setModeFilter(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none md:col-span-3"
          >
            <option value="">All Modes</option>
            <option value="In-Clinic">In-Clinic</option>
            <option value="Video">Video</option>
          </select>
        </div>

        {/* Results */}
        {loading ? (
          <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
            Loading doctors...
          </div>
        ) : filtered.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <p className="text-sm font-medium text-slate-700">
              No doctors match your filters.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setSpecialty("");
                setModeFilter("");
              }}
              className="mt-3 rounded-lg bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((doc) => (
              <div
                key={doc._id}
                className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${doc.accent} text-sm font-bold text-white`}
                    >
                      {doc.initials}
                    </div>
                    <div>
                      <h2 className="text-base font-bold text-slate-900">
                        {doc.name}
                      </h2>
                      <p className="text-xs font-semibold text-brand-600">
                        {doc.specialty}
                      </p>
                    </div>
                  </div>
                  <StatusPill status={doc.availabilityStatus} />
                </div>

                <div className="mt-4 space-y-1.5 text-xs text-slate-600">
                  <p className="flex items-center gap-1.5">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    <strong className="text-slate-900">{doc.rating}</strong>
                    {doc.reviewsCount > 0 && `(${doc.reviewsCount} reviews)`} • {doc.experience}
                  </p>
                  <p className="flex items-center gap-1.5">
                    <Hospital className="h-3.5 w-3.5 text-slate-400" />
                    {doc.hospitalName}
                    {doc.city ? `, ${doc.city}` : ""}
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {doc.consultationModes.map((m) => (
                      <span
                        key={m}
                        className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-700"
                      >
                        {m === "Video" && <Video className="h-3 w-3 text-brand-600" />}
                        {m}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                  <div>
                    <p className="text-[11px] text-slate-400">Consultation</p>
                    <p className="text-base font-bold text-slate-900">
                      ${doc.consultationFee}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openBooking(doc)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700"
                  >
                    <Calendar className="h-3.5 w-3.5" />
                    Book Slot
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Booking Modal */}
      {selectedDoctor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-brand-600">
                  Book Appointment
                </p>
                <h2 className="mt-0.5 text-lg font-bold text-slate-900">
                  {selectedDoctor.name}
                </h2>
                <p className="text-xs text-slate-500">
                  {selectedDoctor.specialty} • ${selectedDoctor.consultationFee}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDoctor(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
                aria-label="Close modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {bookingSuccess ? (
              <div className="mt-5 space-y-4 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                  <CheckCircle2 className="h-7 w-7" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Appointment Confirmed!
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    {bookingSuccess.doctor} • {bookingSuccess.date} at{" "}
                    {bookingSuccess.time}
                  </p>
                </div>
                <div className="rounded-2xl bg-brand-50 p-4">
                  <p className="flex items-center justify-center gap-1 text-xs font-semibold text-brand-700">
                    <Ticket className="h-4 w-4" />
                    Your Queue Token
                  </p>
                  <p className="mt-1 text-3xl font-bold text-brand-700">
                    {bookingSuccess.token}
                  </p>
                </div>
                {bookingSuccess.demo && (
                  <p className="text-[11px] text-amber-700">
                    Preview token generated locally. Sign in with a running
                    backend to save to MongoDB.
                  </p>
                )}
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedDoctor(null)}
                    className="flex-1 rounded-xl border border-slate-200 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Done
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate("/patient")}
                    className="flex-1 rounded-xl bg-brand-600 py-2 text-xs font-semibold text-white hover:bg-brand-700"
                  >
                    View My Visits
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleConfirmBooking} className="mt-5 space-y-3.5">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Date
                    </label>
                    <input
                      type="date"
                      required
                      value={bookingForm.appointmentDate}
                      onChange={(e) =>
                        setBookingForm((p) => ({
                          ...p,
                          appointmentDate: e.target.value,
                        }))
                      }
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-brand-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Time Slot
                    </label>
                    <select
                      value={bookingForm.timeSlot}
                      onChange={(e) =>
                        setBookingForm((p) => ({ ...p, timeSlot: e.target.value }))
                      }
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-brand-500 focus:outline-none"
                    >
                      {TIME_SLOTS.map((slot) => (
                        <option key={slot} value={slot}>
                          {slot}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Consultation Mode
                  </label>
                  <div className="mt-1.5 grid grid-cols-2 gap-2">
                    {selectedDoctor.consultationModes.map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() =>
                          setBookingForm((p) => ({ ...p, mode: m }))
                        }
                        className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-semibold ${
                          bookingForm.mode === m
                            ? "border-brand-500 bg-brand-50 text-brand-700"
                            : "border-slate-200 text-slate-600"
                        }`}
                      >
                        <Clock className="h-3.5 w-3.5" />
                        {m}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Reason for Visit
                  </label>
                  <input
                    type="text"
                    value={bookingForm.reason}
                    onChange={(e) =>
                      setBookingForm((p) => ({ ...p, reason: e.target.value }))
                    }
                    placeholder="e.g. Routine checkup, follow-up"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-brand-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Booking For (optional family member)
                  </label>
                  <input
                    type="text"
                    value={bookingForm.familyMemberName}
                    onChange={(e) =>
                      setBookingForm((p) => ({
                        ...p,
                        familyMemberName: e.target.value,
                      }))
                    }
                    placeholder="Leave blank if booking for yourself"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-brand-500 focus:outline-none"
                  />
                </div>

                {!isAuthenticated && (
                  <p className="rounded-xl bg-amber-50 px-3 py-2 text-[11px] text-amber-800">
                    You’re not signed in — booking will show a demo queue token.{" "}
                    <Link to="/login" className="font-semibold underline">
                      Sign in
                    </Link>{" "}
                    to save appointments to MongoDB.
                  </p>
                )}

                {bookingError && (
                  <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                    {bookingError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={bookingBusy}
                  className="w-full rounded-xl bg-brand-600 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
                >
                  {bookingBusy ? "Confirming..." : "Confirm Booking & Get Token"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </PublicLayout>
  );
}

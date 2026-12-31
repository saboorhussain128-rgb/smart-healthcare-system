// Local browser account store used ONLY when the backend API is unreachable
// (for example, when previewing the static frontend on GitHub Pages).
// Once the Express + MongoDB backend is running/deployed, all auth goes to the real API.

const ACCOUNTS_KEY = "smartcare_local_accounts_v1";
const SESSION_KEY = "smartcare_local_session_v1";

function readAccounts() {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeAccounts(accounts) {
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
}

async function hashPassword(password, salt) {
  const input = `${salt}:${password}`;
  if (typeof window !== "undefined" && window.crypto?.subtle) {
    const data = new TextEncoder().encode(input);
    const hashBuffer = await window.crypto.subtle.digest("SHA-256", data);
    return Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
  // Minimal fallback only for environments without Web Crypto API
  return btoa(unescape(encodeURIComponent(input)));
}

function makeCode(prefix) {
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `${prefix}-${rand}`;
}

function sanitizeUser(account) {
  const { passwordHash, passwordSalt, ...safe } = account;
  return safe;
}

export async function registerLocalAccount(payload) {
  const fullName = String(payload.fullName || "").trim();
  const email = String(payload.email || "").trim().toLowerCase();
  const phone = String(payload.phone || "").trim();
  const role = payload.role === "doctor" ? "doctor" : "patient";
  const specialty = role === "doctor" ? String(payload.specialty || "").trim() : "";
  const licenseId = role === "doctor" ? String(payload.licenseId || "").trim() : "";

  if (!fullName || !email || !payload.password) {
    throw new Error("Full name, email, and password are required.");
  }

  const accounts = readAccounts();
  if (accounts.some((acc) => acc.email === email)) {
    throw new Error("An account with this email already exists in this browser.");
  }

  const passwordSalt = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  const passwordHash = await hashPassword(payload.password, passwordSalt);

  const newAccount = {
    _id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    fullName,
    email,
    phone,
    role,
    specialty,
    licenseId,
    patientCode: role === "patient" ? makeCode("PT") : "",
    doctorCode: role === "doctor" ? makeCode("DR") : "",
    hospitalName: role === "doctor" ? "CityCare Medical Center" : "",
    consultationFee: role === "doctor" ? 60 : 0,
    consultationModes: role === "doctor" ? ["In-Clinic", "Video"] : [],
    availabilityStatus: role === "doctor" ? "Available" : "",
    passwordSalt,
    passwordHash,
    createdAt: new Date().toISOString(),
  };

  accounts.unshift(newAccount);
  writeAccounts(accounts);

  const safeUser = sanitizeUser(newAccount);
  setLocalSession(safeUser);
  return safeUser;
}

export async function loginLocalAccount({ email, password, role }) {
  const normalizedEmail = String(email || "").trim().toLowerCase();
  const accounts = readAccounts();
  const account = accounts.find((acc) => acc.email === normalizedEmail);

  if (!account) {
    throw new Error(
      "Backend server is offline and no local account matches this email. Create an account first or use Offline Demo."
    );
  }

  const expectedHash = await hashPassword(password, account.passwordSalt);
  if (expectedHash !== account.passwordHash) {
    throw new Error("Invalid email or password.");
  }

  if (role && ["patient", "doctor", "admin"].includes(role) && account.role !== role) {
    throw new Error(
      `This account is registered as "${account.role}", not "${role}". Please select the matching role.`
    );
  }

  const safeUser = sanitizeUser(account);
  setLocalSession(safeUser);
  return safeUser;
}

export function setLocalSession(user) {
  if (!user) {
    localStorage.removeItem(SESSION_KEY);
    return;
  }
  localStorage.setItem(SESSION_KEY, JSON.stringify(user));
}

export function getLocalSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearLocalSession() {
  localStorage.removeItem(SESSION_KEY);
}

export function getLocalDoctors() {
  return readAccounts()
    .filter((acc) => acc.role === "doctor")
    .map((doc) => {
      const initials = (doc.fullName || "DR")
        .replace(/^Dr\.?\s+/i, "")
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((n) => n[0].toUpperCase())
        .join("");
      return {
        _id: doc._id,
        name: doc.fullName,
        specialty: doc.specialty || "General Medicine",
        hospitalName: doc.hospitalName || "CityCare Medical Center",
        city: "Hyderabad",
        experience: "New Specialist",
        rating: "5.0",
        reviewsCount: 0,
        consultationFee: doc.consultationFee || 60,
        consultationModes: doc.consultationModes?.length
          ? doc.consultationModes
          : ["In-Clinic", "Video"],
        availabilityStatus: doc.availabilityStatus || "Available",
        initials: initials || "DR",
        accent: "from-teal-600 to-brand-600",
        isLocal: true,
      };
    });
}

export function getLocalPatients() {
  return readAccounts()
    .filter((acc) => acc.role === "patient")
    .map((pt) => ({
      id: pt.patientCode || pt._id,
      userId: pt._id,
      name: pt.fullName,
      lastVisit: new Date(pt.createdAt).toLocaleDateString(),
      condition: pt.phone ? `Phone: ${pt.phone}` : "Registered (local browser)",
      status: "Active",
    }));
}

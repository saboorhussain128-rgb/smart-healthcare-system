export const SPECIALTIES = [
  {
    id: "cardiology",
    name: "Cardiology",
    doctors: 12,
    description: "Heart health, ECG diagnostics, and preventive cardiac care.",
    icon: "HeartPulse",
    color: "bg-rose-50 text-rose-600",
  },
  {
    id: "neurology",
    name: "Neurology",
    doctors: 8,
    description: "Brain, spine, migraine, and nerve disorder consultations.",
    icon: "Brain",
    color: "bg-indigo-50 text-indigo-600",
  },
  {
    id: "pediatrics",
    name: "Pediatrics",
    doctors: 10,
    description: "Trusted healthcare, growth tracking, and vaccines for kids.",
    icon: "Baby",
    color: "bg-amber-50 text-amber-600",
  },
  {
    id: "orthopedics",
    name: "Orthopedics",
    doctors: 9,
    description: "Joint care, sports injuries, bone health, and rehab.",
    icon: "Bone",
    color: "bg-teal-50 text-teal-600",
  },
  {
    id: "general",
    name: "General Medicine",
    doctors: 16,
    description: "Routine checkups, fever care, chronic condition management.",
    icon: "Stethoscope",
    color: "bg-blue-50 text-blue-600",
  },
  {
    id: "dermatology",
    name: "Dermatology",
    doctors: 7,
    description: "Skin, hair, allergy treatments, and digital follow-ups.",
    icon: "Sparkles",
    color: "bg-purple-50 text-purple-600",
  },
];

export const FEATURED_DOCTORS = [
  {
    id: "doc-1",
    name: "Dr. Ayesha Khan",
    specialty: "Cardiology",
    experience: "12 yrs exp",
    rating: "4.9",
    reviews: 214,
    hospital: "CityCare Medical Center",
    nextSlot: "Today, 4:30 PM",
    fee: "$65",
    initials: "AK",
    accent: "from-blue-600 to-cyan-500",
  },
  {
    id: "doc-2",
    name: "Dr. Rohan Mehta",
    specialty: "Neurology",
    experience: "9 yrs exp",
    rating: "4.8",
    reviews: 168,
    hospital: "Metro Health Institute",
    nextSlot: "Tomorrow, 10:00 AM",
    fee: "$80",
    initials: "RM",
    accent: "from-indigo-600 to-violet-500",
  },
  {
    id: "doc-3",
    name: "Dr. Priya Nair",
    specialty: "Pediatrics",
    experience: "11 yrs exp",
    rating: "4.9",
    reviews: 302,
    hospital: "Sunrise Family Clinic",
    nextSlot: "Today, 6:00 PM",
    fee: "$55",
    initials: "PN",
    accent: "from-teal-600 to-emerald-500",
  },
  {
    id: "doc-4",
    name: "Dr. Daniel Brooks",
    specialty: "Orthopedics",
    experience: "14 yrs exp",
    rating: "4.8",
    reviews: 189,
    hospital: "CityCare Medical Center",
    nextSlot: "Thu, 11:15 AM",
    fee: "$75",
    initials: "DB",
    accent: "from-slate-700 to-blue-600",
  },
];

export const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Find the Right Doctor",
    description:
      "Search verified specialists by department, availability, ratings, or consultation mode.",
  },
  {
    step: "02",
    title: "Book Slot & Queue Token",
    description:
      "Reserve an in-clinic or video appointment in seconds and receive a live queue token.",
  },
  {
    step: "03",
    title: "Access Digital Records",
    description:
      "Keep prescriptions, lab reports, and your family's medical history in one secure place.",
  },
];

export const PATIENT_PROFILE = {
  fullName: "Sarah Ahmed",
  name: "Sarah Ahmed",
  patientCode: "PT-2048",
  id: "PT-2048",
  email: "sarah.ahmed@example.com",
  phone: "+91 98765 43210",
  dateOfBirth: "1997-04-12",
  gender: "Female",
  bloodGroup: "O+",
  age: 29,
  heightCm: 164,
  weightKg: 60,
  address: {
    street: "14 Green Park Avenue",
    city: "Hyderabad",
    state: "Telangana",
    postalCode: "500081",
  },
  city: "Hyderabad",
  allergies: ["Penicillin"],
  chronicConditions: ["Mild Asthma"],
  emergencyContact: {
    name: "Imran Ahmed",
    relation: "Spouse",
    phone: "+91 98765 00112",
  },
};

export const INITIAL_MEDICAL_HISTORY = [
  {
    _id: "MH-1",
    condition: "Mild Seasonal Asthma",
    type: "Diagnosis",
    diagnosedDate: "2022-03-14",
    status: "Managed",
    doctorName: "Dr. Ayesha Khan",
    notes: "Occasional inhaler use during high pollen months.",
  },
  {
    _id: "MH-2",
    condition: "Penicillin Allergy",
    type: "Allergy",
    diagnosedDate: "2018-09-02",
    status: "Active",
    doctorName: "Dr. Rohan Mehta",
    notes: "Mild skin rash reaction. Avoid penicillin antibiotics.",
  },
  {
    _id: "MH-3",
    condition: "Annual Flu Vaccination",
    type: "Vaccination",
    diagnosedDate: "2026-10-18",
    status: "Resolved",
    doctorName: "Sunrise Family Clinic",
    notes: "Completed yearly immunization with no side effects.",
  },
];

export const PATIENT_APPOINTMENTS = [
  {
    id: "APT-101",
    doctor: "Dr. Ayesha Khan",
    specialty: "Cardiology",
    date: "Dec 31, 2026",
    time: "4:30 PM",
    mode: "In-Clinic",
    token: "A-14",
    status: "Confirmed",
  },
  {
    id: "APT-102",
    doctor: "Dr. Priya Nair",
    specialty: "Pediatrics (Family)",
    date: "Jan 4, 2027",
    time: "11:00 AM",
    mode: "Video",
    token: "V-05",
    status: "Upcoming",
  },
  {
    id: "APT-098",
    doctor: "Dr. Rohan Mehta",
    specialty: "Neurology",
    date: "Dec 18, 2026",
    time: "9:45 AM",
    mode: "In-Clinic",
    token: "B-09",
    status: "Completed",
  },
  {
    id: "APT-094",
    doctor: "Dr. Daniel Brooks",
    specialty: "Orthopedics",
    date: "Dec 02, 2026",
    time: "2:15 PM",
    mode: "In-Clinic",
    token: "C-12",
    status: "Cancelled",
  },
];

export const PATIENT_PRESCRIPTIONS = [
  {
    id: "RX-442",
    medicine: "Atorvastatin 10mg",
    dosage: "1 tablet after dinner",
    duration: "30 days",
    doctor: "Dr. Ayesha Khan",
    issued: "Dec 20, 2026",
    status: "Active",
  },
  {
    id: "RX-438",
    medicine: "Vitamin D3 60,000 IU",
    dosage: "1 capsule weekly",
    duration: "8 weeks",
    doctor: "Dr. Rohan Mehta",
    issued: "Dec 18, 2026",
    status: "Active",
  },
  {
    id: "RX-411",
    medicine: "Cetirizine 10mg",
    dosage: "1 tablet at night (if needed)",
    duration: "10 days",
    doctor: "Dr. Priya Nair",
    issued: "Nov 28, 2026",
    status: "Completed",
  },
];

export const PATIENT_LAB_REPORTS = [
  {
    id: "LAB-801",
    name: "Complete Blood Count (CBC)",
    lab: "SmartCare Diagnostics",
    date: "Dec 22, 2026",
    status: "Ready",
  },
  {
    id: "LAB-794",
    name: "Lipid Profile Panel",
    lab: "CityCare Pathology",
    date: "Dec 20, 2026",
    status: "Ready",
  },
  {
    id: "LAB-789",
    name: "Thyroid Function Test (TSH)",
    lab: "SmartCare Diagnostics",
    date: "Dec 29, 2026",
    status: "Pending",
  },
];

export const FAMILY_PROFILES = [
  {
    _id: "FAM-1",
    fullName: "Imran Ahmed",
    relation: "Spouse",
    dateOfBirth: "1994-07-21",
    gender: "Male",
    bloodGroup: "A+",
    phone: "+91 98765 00112",
    allergies: "None",
  },
  {
    _id: "FAM-2",
    fullName: "Amina Ahmed",
    relation: "Child",
    dateOfBirth: "2021-11-05",
    gender: "Female",
    bloodGroup: "O+",
    phone: "",
    allergies: "Dust",
  },
];

export const DOCTOR_PROFILE = {
  name: "Dr. Ayesha Khan",
  id: "DR-1024",
  specialty: "Senior Cardiologist",
  hospital: "CityCare Medical Center",
  email: "ayesha.khan@smartcare.example.com",
  experience: "12 Years",
  fee: "$65",
  license: "MCI-458921",
  consultationModes: "In-Clinic & Video",
};

export const INITIAL_DOCTOR_QUEUE = [
  {
    id: "Q-1",
    token: "A-11",
    patient: "Vikram Rao",
    reason: "ECG Follow-up",
    time: "4:00 PM",
    mode: "In-Clinic",
    status: "Completed",
  },
  {
    id: "Q-2",
    token: "A-12",
    patient: "Meera Joshi",
    reason: "Blood Pressure Review",
    time: "4:15 PM",
    mode: "In-Clinic",
    status: "In Consult",
  },
  {
    id: "Q-3",
    token: "A-13",
    patient: "Arjun Patel",
    reason: "Chest Discomfort Check",
    time: "4:25 PM",
    mode: "Video",
    status: "Waiting",
  },
  {
    id: "Q-4",
    token: "A-14",
    patient: "Sarah Ahmed",
    reason: "Routine Cardiac Screening",
    time: "4:30 PM",
    mode: "In-Clinic",
    status: "Waiting",
  },
  {
    id: "Q-5",
    token: "A-15",
    patient: "Kabir Verma",
    reason: "Prescription Renewal",
    time: "4:45 PM",
    mode: "Video",
    status: "Waiting",
  },
];

export const DOCTOR_SCHEDULE = [
  { day: "Monday", slots: "9:30 AM – 1:00 PM, 4:00 PM – 7:00 PM", booked: 14, capacity: 16 },
  { day: "Tuesday", slots: "9:30 AM – 1:00 PM, 4:00 PM – 7:00 PM", booked: 11, capacity: 16 },
  { day: "Wednesday", slots: "10:00 AM – 2:00 PM", booked: 8, capacity: 10 },
  { day: "Thursday", slots: "9:30 AM – 1:00 PM, 4:00 PM – 7:00 PM", booked: 12, capacity: 16 },
  { day: "Friday", slots: "9:30 AM – 1:00 PM", booked: 9, capacity: 10 },
  { day: "Saturday", slots: "10:00 AM – 1:00 PM (Video Only)", booked: 5, capacity: 8 },
];

export const DOCTOR_PATIENTS = [
  { id: "PT-2048", name: "Sarah Ahmed", lastVisit: "Dec 20, 2026", condition: "Preventive Screening", status: "Active" },
  { id: "PT-1982", name: "Vikram Rao", lastVisit: "Dec 30, 2026", condition: "Hypertension", status: "Active" },
  { id: "PT-1910", name: "Meera Joshi", lastVisit: "Dec 30, 2026", condition: "BP Management", status: "Active" },
  { id: "PT-1874", name: "Arjun Patel", lastVisit: "Nov 15, 2026", condition: "Arrhythmia Check", status: "Follow-up" },
  { id: "PT-1805", name: "Kabir Verma", lastVisit: "Oct 28, 2026", condition: "Lipid Monitoring", status: "Completed" },
];

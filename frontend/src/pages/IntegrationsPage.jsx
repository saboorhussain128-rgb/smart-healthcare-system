import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Ambulance,
  Building2,
  CheckCircle2,
  Code2,
  CreditCard,
  FlaskConical,
  Pill,
  ShieldCheck,
} from "lucide-react";
import PublicLayout from "../layouts/PublicLayout";
import StatusPill from "../components/StatusPill";
import { useAuth } from "../context/AuthContext";
import {
  exportFhirBundle,
  getIntegrationOrders,
  submitIntegrationOrder,
} from "../services/api";

const TABS = [
  { id: "pharmacy", label: "Pharmacy", icon: Pill },
  { id: "laboratory", label: "Laboratory", icon: FlaskConical },
  { id: "ambulance", label: "Ambulance", icon: Ambulance },
  { id: "insurance", label: "Insurance", icon: ShieldCheck },
  { id: "payment_gateway", label: "Payment Gateway", icon: CreditCard },
  { id: "hms_sync", label: "HMS / FHIR", icon: Building2 },
];

export default function IntegrationsPage() {
  const { user, authMode } = useAuth();
  const isLiveApi = authMode === "api";

  const [activeTab, setActiveTab] = useState("pharmacy");
  const [notice, setNotice] = useState({ type: "success", text: "" });
  const [orders, setOrders] = useState([]);
  const [fhirJson, setFhirJson] = useState("");

  const [pharmacyForm, setPharmacyForm] = useState({ items: "", deliveryAddress: "", providerName: "MedPlus Sandbox" });
  const [labForm, setLabForm] = useState({ testName: "", preferredDate: "", homeCollection: true });
  const [ambForm, setAmbForm] = useState({ pickupAddress: "", urgency: "Urgent", contactPhone: "" });
  const [insForm, setInsForm] = useState({ providerName: "CareShield Insurance (Sandbox)", policyNumber: "", claimAmount: 250, reason: "" });
  const [payForm, setPayForm] = useState({ gateway: "Stripe Sandbox", amount: 65, currency: "USD" });

  const flash = (text, type = "success") => {
    setNotice({ text, type });
    setTimeout(() => setNotice({ text: "", type: "success" }), 4000);
  };

  useEffect(() => {
    if (!isLiveApi) return;
    getIntegrationOrders()
      .then((res) => setOrders(res.orders || []))
      .catch(() => {});
  }, [isLiveApi]);

  const handleSubmit = async (e, type, payload, providerFallback) => {
    e.preventDefault();
    if (!isLiveApi) {
      const demoOrder = {
        _id: `INT-${Date.now()}`,
        orderCode: `INT-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
        type,
        providerName: payload.providerName || payload.gateway || providerFallback,
        externalRef: `SBX-${Math.random().toString(36).slice(2, 10).toUpperCase()}`,
        status: type === "ambulance" ? "Dispatched" : type === "insurance" ? "Pending" : type === "payment_gateway" ? "Approved" : "Confirmed",
        estimatedCost: Number(payload.amount || payload.claimAmount || (type === "pharmacy" ? 28 : type === "laboratory" ? 45 : 0)),
        createdAt: new Date().toISOString(),
      };
      setOrders((prev) => [demoOrder, ...prev]);
      flash(`Sandbox request created (${demoOrder.orderCode}).`);
      return;
    }

    try {
      const res = await submitIntegrationOrder(type, payload);
      setOrders((prev) => [res.order, ...prev]);
      flash(res.message);
    } catch (err) {
      flash(err.message || "Integration request failed.", "error");
    }
  };

  const handleExportFhir = async () => {
    if (!isLiveApi) {
      const sample = {
        resourceType: "Bundle",
        id: `smartcare-${Math.random().toString(36).slice(2, 10)}`,
        type: "collection",
        timestamp: new Date().toISOString(),
        entry: [
          {
            resource: {
              resourceType: "Patient",
              id: user?._id || "demo-patient",
              name: [{ text: user?.fullName || "Sarah Ahmed" }],
              telecom: [{ system: "email", value: user?.email || "patient@example.com" }],
            },
          },
        ],
      };
      setFhirJson(JSON.stringify(sample, null, 2));
      flash("Generated HL7 FHIR R4 preview bundle.");
      return;
    }
    try {
      const res = await exportFhirBundle();
      setFhirJson(JSON.stringify(res.bundle, null, 2));
      flash("HL7 FHIR R4 bundle exported from MongoDB user profile.");
    } catch (err) {
      flash(err.message, "error");
    }
  };

  return (
    <PublicLayout>
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="text-sm font-semibold text-brand-600">
              Phase 12 — Healthcare Ecosystem Integrations
            </p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
              Connected Services Hub
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Sandbox-ready adapters for pharmacies, labs, ambulance fleets, insurance, payment gateways, and HL7 FHIR R4.
            </p>
          </div>
          <span className="inline-flex w-fit rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
            Sandbox Adapter Mode
          </span>
        </div>

        <div className="mt-6 flex flex-wrap gap-2">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
                  active
                    ? "bg-brand-600 text-white shadow-sm"
                    : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {notice.text && (
          <div
            className={`mt-4 flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-medium ${
              notice.type === "error"
                ? "border-rose-200 bg-rose-50 text-rose-700"
                : "border-emerald-200 bg-emerald-50 text-emerald-700"
            }`}
          >
            {notice.type === "success" && <CheckCircle2 className="h-4 w-4" />}
            {notice.text}
          </div>
        )}

        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7">
            {activeTab === "pharmacy" && (
              <form
                onSubmit={(e) => handleSubmit(e, "pharmacy", pharmacyForm, "MedPlus Sandbox")}
                className="space-y-4"
              >
                <h2 className="text-lg font-bold text-slate-900">Pharmacy Delivery Order</h2>
                <select
                  value={pharmacyForm.providerName}
                  onChange={(e) => setPharmacyForm((p) => ({ ...p, providerName: e.target.value }))}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                >
                  <option>MedPlus Sandbox</option>
                  <option>Apollo Pharmacy Adapter</option>
                  <option>1mg Adapter</option>
                </select>
                <input
                  type="text"
                  required
                  value={pharmacyForm.items}
                  onChange={(e) => setPharmacyForm((p) => ({ ...p, items: e.target.value }))}
                  placeholder="Medicines (e.g. Atorvastatin 10mg, Vitamin D3)"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  value={pharmacyForm.deliveryAddress}
                  onChange={(e) => setPharmacyForm((p) => ({ ...p, deliveryAddress: e.target.value }))}
                  placeholder="Delivery Address"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <button type="submit" className="rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700">
                  Order Medicines (Sandbox)
                </button>
              </form>
            )}

            {activeTab === "laboratory" && (
              <form
                onSubmit={(e) => handleSubmit(e, "laboratory", labForm, "SmartCare Diagnostics")}
                className="space-y-4"
              >
                <h2 className="text-lg font-bold text-slate-900">Laboratory Test Booking</h2>
                <input
                  type="text"
                  required
                  value={labForm.testName}
                  onChange={(e) => setLabForm((p) => ({ ...p, testName: e.target.value }))}
                  placeholder="Test Panel (e.g. CBC, Lipid Profile, HbA1c)"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  type="date"
                  value={labForm.preferredDate}
                  onChange={(e) => setLabForm((p) => ({ ...p, preferredDate: e.target.value }))}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={labForm.homeCollection}
                    onChange={(e) => setLabForm((p) => ({ ...p, homeCollection: e.target.checked }))}
                    className="h-4 w-4 rounded border-slate-300 text-brand-600"
                  />
                  Request home sample collection
                </label>
                <button type="submit" className="rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700">
                  Book Lab Test (Sandbox)
                </button>
              </form>
            )}

            {activeTab === "ambulance" && (
              <form
                onSubmit={(e) => handleSubmit(e, "ambulance", ambForm, "City Emergency Fleet (Sandbox)")}
                className="space-y-4"
              >
                <h2 className="text-lg font-bold text-slate-900">Ambulance Dispatch Request</h2>
                <div className="flex items-start gap-2 rounded-xl bg-rose-50 p-3 text-xs text-rose-800">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                  <span>
                    Sandbox simulator only. For real life-threatening emergencies, always dial your local emergency number immediately (e.g. <strong>108 / 112 / 911</strong>).
                  </span>
                </div>
                <input
                  type="text"
                  required
                  value={ambForm.pickupAddress}
                  onChange={(e) => setAmbForm((p) => ({ ...p, pickupAddress: e.target.value }))}
                  placeholder="Pickup Location / Landmark"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <div className="grid gap-3 sm:grid-cols-2">
                  <select
                    value={ambForm.urgency}
                    onChange={(e) => setAmbForm((p) => ({ ...p, urgency: e.target.value }))}
                    className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="Urgent">Urgent</option>
                    <option value="Critical">Critical</option>
                    <option value="Scheduled Transfer">Scheduled Transfer</option>
                  </select>
                  <input
                    type="tel"
                    value={ambForm.contactPhone}
                    onChange={(e) => setAmbForm((p) => ({ ...p, contactPhone: e.target.value }))}
                    placeholder="Contact Phone"
                    className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <button type="submit" className="rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-rose-700">
                  Simulate Ambulance Dispatch
                </button>
              </form>
            )}

            {activeTab === "insurance" && (
              <form
                onSubmit={(e) => handleSubmit(e, "insurance", insForm, "CareShield Insurance (Sandbox)")}
                className="space-y-4"
              >
                <h2 className="text-lg font-bold text-slate-900">Insurance Verification & Claim</h2>
                <input
                  type="text"
                  required
                  value={insForm.policyNumber}
                  onChange={(e) => setInsForm((p) => ({ ...p, policyNumber: e.target.value }))}
                  placeholder="Policy Number (e.g. POL-994821)"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    type="number"
                    min="0"
                    value={insForm.claimAmount}
                    onChange={(e) => setInsForm((p) => ({ ...p, claimAmount: e.target.value }))}
                    placeholder="Claim Amount"
                    className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    value={insForm.reason}
                    onChange={(e) => setInsForm((p) => ({ ...p, reason: e.target.value }))}
                    placeholder="Treatment / Reason"
                    className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <button type="submit" className="rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700">
                  Submit Claim Pre-Auth (Sandbox)
                </button>
              </form>
            )}

            {activeTab === "payment_gateway" && (
              <form
                onSubmit={(e) => handleSubmit(e, "payment_gateway", payForm, payForm.gateway)}
                className="space-y-4"
              >
                <h2 className="text-lg font-bold text-slate-900">Payment Gateway Intent</h2>
                <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800">
                  Creates a webhook-ready sandbox intent ID (no card numbers collected). Plug in <code>STRIPE_SECRET_KEY</code> or Razorpay credentials in production.
                </p>
                <div className="grid gap-3 sm:grid-cols-3">
                  <select
                    value={payForm.gateway}
                    onChange={(e) => setPayForm((p) => ({ ...p, gateway: e.target.value }))}
                    className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option>Stripe Sandbox</option>
                    <option>Razorpay Sandbox</option>
                  </select>
                  <input
                    type="number"
                    min="1"
                    value={payForm.amount}
                    onChange={(e) => setPayForm((p) => ({ ...p, amount: e.target.value }))}
                    className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                  <select
                    value={payForm.currency}
                    onChange={(e) => setPayForm((p) => ({ ...p, currency: e.target.value }))}
                    className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option>USD</option>
                    <option>INR</option>
                    <option>EUR</option>
                  </select>
                </div>
                <button type="submit" className="rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700">
                  Create Payment Intent (Sandbox)
                </button>
              </form>
            )}

            {activeTab === "hms_sync" && (
              <div className="space-y-4">
                <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
                  <Code2 className="h-5 w-5 text-brand-600" />
                  Hospital HMS / HL7 FHIR R4 Export
                </h2>
                <p className="text-xs text-slate-500">
                  Generates a standards-compliant HL7 FHIR R4 Patient Bundle JSON for interoperability with external hospital management systems (OpenMRS, Epic/Cerner FHIR endpoints).
                </p>
                <button
                  type="button"
                  onClick={handleExportFhir}
                  className="rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
                >
                  Generate FHIR R4 Bundle
                </button>
                {fhirJson && (
                  <pre className="max-h-72 overflow-auto rounded-xl bg-slate-900 p-4 text-[11px] text-emerald-300">
                    {fhirJson}
                  </pre>
                )}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5">
            <h2 className="text-base font-bold text-slate-900">Recent Integration Orders</h2>
            <p className="text-xs text-slate-500">Tracked across all 6 adapters.</p>
            <div className="mt-4 space-y-3">
              {orders.length === 0 ? (
                <p className="py-8 text-center text-xs text-slate-400">
                  Submit any request on the left to see tracking details here.
                </p>
              ) : (
                orders.map((o) => (
                  <div
                    key={o._id}
                    className="rounded-xl border border-slate-100 bg-slate-50 p-3.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900">{o.orderCode}</span>
                      <StatusPill status={o.status} />
                    </div>
                    <p className="mt-1 font-medium text-slate-700">{o.providerName}</p>
                    <p className="text-slate-500">
                      Ref: {o.externalRef}
                      {o.estimatedCost > 0 ? ` • $${o.estimatedCost}` : ""}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}

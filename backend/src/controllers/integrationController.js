const crypto = require("crypto");
const IntegrationOrder = require("../models/IntegrationOrder");
const { logAuditEvent } = require("../utils/auditLogger");

const INTEGRATION_CATALOG = [
  {
    id: "pharmacy",
    name: "Pharmacy Integration",
    providers: ["MedPlus Sandbox", "Apollo Pharmacy Adapter", "1mg Adapter"],
    mode: "sandbox",
    envKey: "PHARMACY_API_KEY",
  },
  {
    id: "laboratory",
    name: "Laboratory Integration",
    providers: ["SmartCare Diagnostics", "Dr Lal PathLabs Adapter", "Thyrocare Adapter"],
    mode: "sandbox",
    envKey: "LAB_PARTNER_API_KEY",
  },
  {
    id: "ambulance",
    name: "Ambulance Dispatch",
    providers: ["City Emergency Fleet (Sandbox)", "108 Dispatch Adapter"],
    mode: "sandbox",
    envKey: "AMBULANCE_DISPATCH_URL",
  },
  {
    id: "insurance",
    name: "Insurance & Pre-Auth",
    providers: ["CareShield Insurance (Sandbox)", "FHIR Claim Adapter"],
    mode: "sandbox",
    envKey: "INSURANCE_API_KEY",
  },
  {
    id: "payment_gateway",
    name: "Payment Gateway",
    providers: ["Stripe Sandbox", "Razorpay Sandbox"],
    mode: "sandbox",
    envKey: "STRIPE_SECRET_KEY",
  },
  {
    id: "hms_sync",
    name: "Hospital HMS / HL7 FHIR R4",
    providers: ["HL7 FHIR R4 Bundle Export", "OpenMRS Adapter"],
    mode: "ready",
    envKey: "HMS_FHIR_BASE_URL",
  },
];

// GET /api/integrations/catalog (Public)
function getCatalog(_req, res) {
  const catalog = INTEGRATION_CATALOG.map((item) => ({
    ...item,
    configured: Boolean(process.env[item.envKey]),
  }));
  return res.status(200).json({ success: true, catalog });
}

// GET /api/integrations/orders
async function getOrders(req, res, next) {
  try {
    const filter = req.user.role === "admin" ? {} : { user: req.user._id };
    if (req.query.type) filter.type = String(req.query.type).trim();

    const orders = await IntegrationOrder.find(filter)
      .populate("user", "fullName email role")
      .sort({ createdAt: -1 })
      .limit(50);

    return res.status(200).json({
      success: true,
      count: orders.length,
      orders,
    });
  } catch (error) {
    return next(error);
  }
}

// Helper for creating integration orders
async function createOrder(req, res, next, config) {
  try {
    const order = await IntegrationOrder.create({
      user: req.user._id,
      ...config,
    });

    logAuditEvent({
      req,
      action: `INTEGRATION_${config.type.toUpperCase()}`,
      resourceType: "IntegrationOrder",
      resourceId: order._id,
      status: "success",
      details: `${config.providerName} (${order.orderCode})`,
    });

    return res.status(201).json({
      success: true,
      message: `${config.providerName} request created (${order.orderCode}).`,
      order,
    });
  } catch (error) {
    return next(error);
  }
}

// POST /api/integrations/pharmacy
function createPharmacyOrder(req, res, next) {
  const { items = "", deliveryAddress = "", providerName = "MedPlus Sandbox" } = req.body;
  if (!String(items).trim()) {
    return res.status(400).json({ success: false, message: "Medicine items are required." });
  }
  return createOrder(req, res, next, {
    type: "pharmacy",
    providerName,
    externalRef: `PHARM-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
    status: "Confirmed",
    estimatedCost: 28,
    payload: { items: String(items).trim(), deliveryAddress: String(deliveryAddress).trim() },
  });
}

// POST /api/integrations/laboratory
function createLabOrder(req, res, next) {
  const { testName = "", preferredDate = "", homeCollection = true, providerName = "SmartCare Diagnostics" } = req.body;
  if (!String(testName).trim()) {
    return res.status(400).json({ success: false, message: "Lab test name is required." });
  }
  return createOrder(req, res, next, {
    type: "laboratory",
    providerName,
    externalRef: `LAB-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
    status: "Confirmed",
    estimatedCost: 45,
    payload: {
      testName: String(testName).trim(),
      preferredDate: String(preferredDate).trim(),
      homeCollection: Boolean(homeCollection),
    },
  });
}

// POST /api/integrations/ambulance
function requestAmbulance(req, res, next) {
  const { pickupAddress = "", urgency = "Urgent", contactPhone = "" } = req.body;
  if (!String(pickupAddress).trim()) {
    return res.status(400).json({ success: false, message: "Pickup address is required." });
  }
  return createOrder(req, res, next, {
    type: "ambulance",
    providerName: "City Emergency Fleet (Sandbox)",
    externalRef: `AMB-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
    status: "Dispatched",
    estimatedCost: 0,
    payload: {
      pickupAddress: String(pickupAddress).trim(),
      urgency,
      contactPhone: String(contactPhone).trim(),
      etaMinutes: urgency === "Critical" ? 8 : 15,
    },
  });
}

// POST /api/integrations/insurance
function submitInsuranceClaim(req, res, next) {
  const { providerName = "CareShield Insurance (Sandbox)", policyNumber = "", claimAmount = 0, reason = "" } = req.body;
  if (!String(policyNumber).trim()) {
    return res.status(400).json({ success: false, message: "Policy number is required." });
  }
  return createOrder(req, res, next, {
    type: "insurance",
    providerName,
    externalRef: `CLM-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
    status: "Pending",
    estimatedCost: Math.max(0, Number(claimAmount) || 0),
    payload: {
      policyNumber: String(policyNumber).trim(),
      reason: String(reason).trim(),
    },
  });
}

// POST /api/integrations/payment-gateway/intent
function createPaymentIntent(req, res, next) {
  const { gateway = "Stripe Sandbox", amount = 50, currency = "USD" } = req.body;
  const numAmount = Number(amount);
  if (!numAmount || numAmount <= 0) {
    return res.status(400).json({ success: false, message: "Amount must be greater than zero." });
  }
  const intentId = `pi_sandbox_${crypto.randomBytes(6).toString("hex")}`;
  return createOrder(req, res, next, {
    type: "payment_gateway",
    providerName: gateway,
    externalRef: intentId,
    status: "Approved",
    estimatedCost: numAmount,
    payload: {
      intentId,
      currency: String(currency).toUpperCase(),
      mode: "sandbox",
    },
  });
}

// POST /api/integrations/hms/fhir-export
function exportFhirBundle(req, res) {
  const bundle = {
    resourceType: "Bundle",
    id: `smartcare-${crypto.randomUUID().slice(0, 8)}`,
    type: "collection",
    timestamp: new Date().toISOString(),
    entry: [
      {
        resource: {
          resourceType: "Patient",
          id: req.user._id.toString(),
          name: [{ text: req.user.fullName }],
          telecom: [{ system: "email", value: req.user.email }],
        },
      },
    ],
  };

  return res.status(200).json({
    success: true,
    standard: "HL7 FHIR R4",
    bundle,
  });
}

// PUT /api/integrations/orders/:id/status (Doctor/Admin)
async function updateOrderStatus(req, res, next) {
  try {
    const allowed = [
      "Pending",
      "Confirmed",
      "Dispatched",
      "In Progress",
      "Approved",
      "Completed",
      "Cancelled",
    ];
    if (!allowed.includes(req.body.status)) {
      return res.status(400).json({ success: false, message: "Invalid order status." });
    }
    const order = await IntegrationOrder.findByIdAndUpdate(
      req.params.id,
      { status: req.body.status },
      { new: true }
    );
    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found." });
    }
    return res.status(200).json({ success: true, order });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getCatalog,
  getOrders,
  createPharmacyOrder,
  createLabOrder,
  requestAmbulance,
  submitInsuranceClaim,
  createPaymentIntent,
  exportFhirBundle,
  updateOrderStatus,
};

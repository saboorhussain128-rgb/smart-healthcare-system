const express = require("express");
const {
  getCatalog,
  getOrders,
  createPharmacyOrder,
  createLabOrder,
  requestAmbulance,
  submitInsuranceClaim,
  createPaymentIntent,
  exportFhirBundle,
  updateOrderStatus,
} = require("../controllers/integrationController");
const {
  requireDatabase,
  protect,
  authorizeRoles,
} = require("../middleware/authMiddleware");

const router = express.Router();

// Public integration adapter catalog
router.get("/catalog", getCatalog);

// Authenticated + DB-backed integration operations
router.use(requireDatabase, protect);

router.get("/orders", getOrders);
router.post("/pharmacy", createPharmacyOrder);
router.post("/laboratory", createLabOrder);
router.post("/ambulance", requestAmbulance);
router.post("/insurance", submitInsuranceClaim);
router.post("/payment-gateway/intent", createPaymentIntent);
router.post("/hms/fhir-export", exportFhirBundle);
router.put("/orders/:id/status", authorizeRoles("doctor", "admin"), updateOrderStatus);

module.exports = router;

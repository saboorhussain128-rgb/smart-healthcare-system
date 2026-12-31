const express = require("express");
const {
  getMyRecords,
  getRecordsByPatient,
  createRecord,
  downloadRecordFile,
  deleteRecord,
} = require("../controllers/recordController");
const { requireDatabase, protect } = require("../middleware/authMiddleware");
const { uploadRecordFile } = require("../middleware/uploadMiddleware");

const router = express.Router();

router.use(requireDatabase, protect);

router.get("/my", getMyRecords);
router.get("/patient/:patientId", getRecordsByPatient);
router.post("/", uploadRecordFile.single("file"), createRecord);
router.get("/:id/download", downloadRecordFile);
router.delete("/:id", deleteRecord);

module.exports = router;

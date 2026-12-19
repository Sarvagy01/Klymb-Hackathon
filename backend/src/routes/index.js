import { Router } from "express";
import { testDatabaseConnection } from "../config/db.js";
import { env } from "../config/env.js";
import authRoutes from "./authRoutes.js";
import departmentRoutes from "./departmentRoutes.js";
import appointmentRoutes from "./appointmentRoutes.js";
import queueRoutes from "./queueRoutes.js";
import doctorRoutes from "./doctorRoutes.js";
import receptionRoutes from "./receptionRoutes.js";
import notificationRoutes from "./notificationRoutes.js";
import emergencyRoutes from "./emergencyRoutes.js";
import adminRoutes from "./adminRoutes.js";

const router = Router();

router.get("/health", async (_req, res) => {
  const dbStatus = await testDatabaseConnection();
  res.status(200).json({
    success: true,
    data: {
      service: "MediQueue API",
      status: "running",
      environment: env.nodeEnv,
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
      database: dbStatus,
    },
  });
});

router.use("/auth", authRoutes);
router.use("/departments", departmentRoutes);
router.use("/appointments", appointmentRoutes);
router.use("/queue", queueRoutes);
router.use("/doctors", doctorRoutes);
router.use("/reception", receptionRoutes);
router.use("/notifications", notificationRoutes);
router.use("/emergency", emergencyRoutes);
router.use("/admin", adminRoutes);

export default router;

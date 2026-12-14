import express from "express";
import { getActiveAds, trackAdClick } from "../controllers/adBanner.controller.js";

const router = express.Router();

// Public Home Screen Ads & Click Tracking
router.get("/", getActiveAds);
router.post("/:id/click", trackAdClick);

export default router;

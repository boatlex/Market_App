import express from "express";
import { protectRoute } from "../controllers/auth.controller.js";
import { upload } from "../middleware/multer.middleware.js";
import { 
    getFilteredProducts, 
    getProducts, 
    getTrendingProducts,
    getProduct,
    getUserProducts,
    createProduct,
    updateProduct,
    deleteProduct,
    toggleAvailability,
    incrementContactClick
} from "../controllers/product.controller.js";

const router = express.Router();

// 1. SPECIFIC STATIC PATHS FIRST
router.get("/trending", getTrendingProducts);
router.get("/query", protectRoute, getFilteredProducts);
router.get("/user", protectRoute, getUserProducts); 

// 2. GENERAL ROOT PATH SECOND
router.get("/", getProducts);

// 3. DATA MUTATION PATHS
router.post("/", protectRoute, upload.array("images", 3), createProduct);
router.put("/:id", protectRoute, upload.array("images", 3), updateProduct);
router.delete("/:id", protectRoute, deleteProduct);

// 4. PARAMETERIZED PRODUCT PATHS
router.get("/:productId", protectRoute, getProduct);
router.patch("/:productId/toggle-availability", protectRoute, toggleAvailability);
router.post("/:productId/contact-click", protectRoute, incrementContactClick);

export default router;

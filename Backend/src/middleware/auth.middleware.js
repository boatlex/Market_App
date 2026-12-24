import { getAuth } from "@clerk/express";
import { ENV } from "../config/env.js";

export const adminOnly = async (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized - user not found",
    });
  }

  if (req.user.isSuspended) {
    return res.status(403).json({
      success: false,
      code: "ACCOUNT_SUSPENDED",
      message: "Your account has been suspended. Please contact support.",
    });
  }

  const isDbAdmin = req.user.role === "admin";

  const adminEmail = ENV.ADMIN_EMAIL?.trim().toLowerCase();
  const userEmail = req.user.email?.trim().toLowerCase();
  const isEmailAdmin = Boolean(adminEmail && userEmail && userEmail === adminEmail);

  const clerkAuth = typeof getAuth === "function" ? getAuth(req) : {};
  const isClerkAdmin = clerkAuth?.sessionClaims?.metadata?.role === "admin";

  if (isDbAdmin || isEmailAdmin || isClerkAdmin) {
    return next();
  }

  return res.status(403).json({
    success: false,
    message: "Forbidden - Restricted Admin Access",
  });
};




// import { ENV } from "../config/env.js";

// export const adminOnly = async (req, res, next) => {
//     if (!req.user) {
//         return res.status(401).json({ message: "Unauthorized - user not found" });
//     }

//     const isDbAdmin = req.user.role === "admin";

//     const isEmailAdmin = req.user.email === ENV.ADMIN_EMAIL;

//     const clerkAuth = typeof getAuth === 'function' ? getAuth(req) : {};
//     const isClerkAdmin = clerkAuth?.sessionClaims?.metadata?.role === "admin";

//     if (isDbAdmin || isEmailAdmin || isClerkAdmin) {
//         return next();
//     }

//     return res.status(403).json({ message: "Forbidden - Restricted Admin Access" });
// };

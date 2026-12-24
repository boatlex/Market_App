import bcrypt from 'bcrypt';
import jwt from "jsonwebtoken";
import crypto from "crypto";
import { User } from '../models/user.model.js';
import { clerkClient, getAuth } from "@clerk/express";
import { ENV } from '../config/env.js';
import nodemailer from "nodemailer";

const signToken = (userId, role, tokenVersion = 0) =>
  jwt.sign(
    { userId, role, tokenVersion },
    ENV.JWT_SECRET,
    { expiresIn: role === 'admin' ? '12h' : '7d' }
  );

const isAdminEmailMatch = (email) => {
  const adminEmail = ENV.ADMIN_EMAIL?.trim().toLowerCase();
  const userEmail = email?.trim().toLowerCase();
  return Boolean(adminEmail && userEmail && adminEmail === userEmail);
};

const generateAndEmailOTP = async (user) => {
  const new_otp = crypto.randomInt(100000, 1000000).toString();

  user.otp = new_otp;
  user.otp_expiry_time = Date.now() + 10 * 60 * 1000;
  await user.save({ validateModifiedOnly: true });

  const transporter = nodemailer.createTransport({
    service: "Gmail",
    auth: {
      user: ENV.EMAIL_USER,
      pass: ENV.EMAIL_PASS,
    },
  });

  await transporter.sendMail({
    to: user.email,
    from: ENV.EMAIL_USER,
    subject: "Didwa - Your Verification OTP",
    html: `
      <div style="font-family: Arial, sans-serif; padding: 20px; max-width: 600px; border: 1px solid #eee;">
        <h2 style="color: #333;">Didwa Verification</h2>
        <p>Hello ${user.firstName || "User"},</p>
        <p>Your one-time password (OTP) verification code is:</p>
        <div style="background-color: #f4f4f4; padding: 15px; font-size: 24px; font-weight: bold; letter-spacing: 4px; text-align: center; color: #007bff; border-radius: 4px; margin: 20px 0;">
          ${new_otp}
        </div>
        <p style="color: #666; font-size: 12px;">This code expires in 10 minutes.</p>
      </div>
    `,
  });
};

export const registerUser = async (req, res, next) => {
  try {
    const { firstName, lastName, email, password, confirmPassword } = req.body;

    if (!firstName || !lastName || !email || !password || !confirmPassword) {
      return res.status(400).json({ success: false, message: "All fields are required." });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({ success: false, message: "Passwords do not match." });
    }

    if (password.length < 8) {
      return res.status(400).json({ success: false, message: "Password must be at least 8 characters long." });
    }

    const strictPasswordRegex = /^(?=.*[A-Za-z])(?=.*\d)(?=.*[\W_]).{8,}$/;
    if (!strictPasswordRegex.test(password)) {
      return res.status(400).json({
        success: false,
        message: "Password must contain letters, numbers, and at least one special character.",
      });
    }

    const cleanEmail = email.trim().toLowerCase();
    const existingUser = await User.findOne({ email: cleanEmail });

    if (existingUser && existingUser.verified) {
      return res.status(400).json({ success: false, message: "Email is already registered." });
    }

    if (existingUser && !existingUser.verified) {
      existingUser.firstName = firstName.trim();
      existingUser.lastName = lastName.trim();
      existingUser.password = password;
      await existingUser.save();

      req.userId = existingUser._id;
      return next();
    }

    const newUser = new User({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: cleanEmail,
      password,
    });

    await newUser.save();
    req.userId = newUser._id;
    return next();
  } catch (error) {
    next(error);
  }
};

export const loginUserClerk = async (req, res, next) => {
  try {
    const { userId } = getAuth(req);

    if (!userId) {
      return res.status(401).json({ success: false, message: "Unauthorized. Missing token." });
    }

    const formatUser = (u) => ({
      id: u._id,
      firstName: u.firstName,
      lastName: u.lastName,
      email: u.email,
      role: u.role,
      profilePicture: u.profilePicture || "",
    });

    // 1. Check if Clerk user already exists
    let user = await User.findOne({ clerkId: userId });
    if (user) {
      if (user.isSuspended) {
        return res.status(403).json({
          success: false,
          code: "ACCOUNT_SUSPENDED",
          message: "Your account has been suspended. Please contact support.",
        });
      }

      if (isAdminEmailMatch(user.email) && user.role !== "admin") {
        user.role = "admin";
        await user.save({ validateModifiedOnly: true });
      }

      const token = signToken(user._id, user.role, user.tokenVersion || 0);

      return res.status(200).json({
        success: true,
        token,
        user: formatUser(user),
        message: "User Already Exists!",
      });
    }

    const clerkUser = await clerkClient.users.getUser(userId);
    const cleanEmail = (clerkUser.emailAddresses[0]?.emailAddress || "").trim().toLowerCase();

    if (!cleanEmail) {
      return res.status(400).json({ success: false, message: "Clerk account has no email address." });
    }

    const isAdmin = isAdminEmailMatch(cleanEmail);

    // 2. Link Clerk ID if a manual account with this email already exists
    user = await User.findOne({ email: cleanEmail });
    if (user) {
      if (user.isSuspended) {
        return res.status(403).json({
          success: false,
          code: "ACCOUNT_SUSPENDED",
          message: "Your account has been suspended. Please contact support.",
        });
      }

      user.clerkId = userId;
      user.verified = true;
      user.otp = undefined;
      user.otp_expiry_time = undefined;
      if (!user.profilePicture && clerkUser.imageUrl) {
        user.profilePicture = clerkUser.imageUrl;
      }
      if (isAdmin && user.role !== "admin") {
        user.role = "admin";
      }

      await user.save({ validateModifiedOnly: true });
      const token = signToken(user._id, user.role, user.tokenVersion || 0);

      return res.status(200).json({
        success: true,
        token,
        user: formatUser(user),
        message: "Account linked with Clerk successfully!",
      });
    }

    // 3. Otherwise create a brand-new user
    user = await User.create({
      clerkId: userId,
      email: cleanEmail,
      firstName: clerkUser.firstName || "Anonymous",
      lastName: clerkUser.lastName || "User",
      profilePicture: clerkUser.imageUrl || "",
      role: isAdmin ? "admin" : "user",
      verified: true,
    });

    const token = signToken(user._id, user.role, user.tokenVersion || 0);

    return res.status(201).json({
      success: true,
      token,
      user: formatUser(user),
      message: "User Created Successfully",
    });
  } catch (error) {
    console.error("Error in loginUserClerk controller:", error);
    next(error);
  }
};

export const loginUserManual = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: "Email and password are required." });
    }

    const cleanEmail = email.trim().toLowerCase();

    const user = await User.findOne({ email: cleanEmail });
    if (!user) {
      return res.status(400).json({ success: false, message: "Invalid email or password." });
    }

    if (!user.password) {
      return res.status(400).json({
        success: false,
        message: "This account uses Google/Social login. Please sign in via Google or Apple.",
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: "Invalid email or password." });
    }

    if (user.isSuspended) {
      return res.status(403).json({
        success: false,
        code: "ACCOUNT_SUSPENDED",
        message: "Your account has been suspended. Please contact support.",
      });
    }

    if (!user.verified) {
      await generateAndEmailOTP(user);

      return res.status(403).json({
        success: false,
        requiresVerification: true,
        email: user.email,
        message: "Email not verified. A new OTP has been sent to your email.",
      });
    }

    let currentRole = user.role;

    if (isAdminEmailMatch(cleanEmail) && user.role !== "admin") {
      currentRole = "admin";
      await User.updateOne({ _id: user._id }, { $set: { role: "admin" } });
    }

    const token = signToken(user._id, currentRole, user.tokenVersion || 0);

    return res.status(200).json({
      success: true,
      message: "Logged in successfully!",
      token,
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: currentRole,
        profilePicture: user.profilePicture || "",
      },
    });
  } catch (error) {
    next(error);
  }
};



export const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ success: false, message: "Email field is required." });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      return res.status(200).json({
        success: true,
        message: "If an account exists with that email, a password reset link has been sent.",
      });
    }

    if (user.clerkId && !user.password) {
      return res.status(400).json({
        success: false,
        message: "This account uses Google/Social login via Clerk. Please manage your account through Clerk.",
      });
    }

    const resetToken = crypto.randomBytes(20).toString("hex");

    user.resetPasswordToken = crypto.createHash("sha256").update(resetToken).digest("hex");
    user.resetPasswordExpires = Date.now() + 3600000; // 1 hour from now

    await user.save({ validateModifiedOnly: true });

    const transporter = nodemailer.createTransport({
      service: "Gmail",
      auth: {
        user: ENV.EMAIL_USER,
        pass: ENV.EMAIL_PASS,
      },
    });

    const deepLinkBase = ENV.APP_DEEP_LINK_BASE;
    const resetUrl = `${deepLinkBase}/reset-password/${resetToken}`;

    const mailOptions = {
      to: user.email,
      from: ENV.EMAIL_USER,
      subject: "Didwa - Password Reset Request",
      html: `
        <h3>Didwa Password Reset</h3>
        <p>You requested a password reset. Tap the link below on your device to reset your password:</p>
        <p><a href="${resetUrl}" style="background-color: #4CAF50; color: white; padding: 10px 15px; text-decoration: none; border-radius: 5px; display: inline-block;">Reset Password</a></p>
        <p>If the button doesn't work, copy and paste this into your browser: <br/> <code>${resetUrl}</code></p>
        <p>This link expires in 1 hour. If you did not request this, please ignore this email.</p>
      `,
    };

    await transporter.sendMail(mailOptions);

    return res.status(200).json({
      success: true,
      message: "If an account exists with that email, a password reset link has been sent.",
    });
  } catch (error) {
    console.error("Forgot Password Error:", error);
    next(error);
  }
};

export const resetPassword = async (req, res, next) => {
  try {
    const { token, newPassword, confirmNewPassword } = req.body;

    if (!token || !newPassword || !confirmNewPassword) {
      return res.status(400).json({ success: false, message: "All fields are required." });
    }

    if (newPassword !== confirmNewPassword) {
      return res.status(400).json({ success: false, message: "Passwords do not match." });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({ success: false, message: "Password must be at least 8 characters long." });
    }

    const strictPasswordRegex = /^(?=.*[A-Za-z])(?=.*\d)(?=.*[\W_]).{8,}$/;
    if (!strictPasswordRegex.test(newPassword)) {
      return res.status(400).json({
        success: false,
        message: "Password must contain letters, numbers, and at least one special character.",
      });
    }

    const hashedToken = crypto.createHash("sha256").update(token).digest("hex");

    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpires: { $gt: Date.now() },
    });

    if (!user) {
      return res.status(400).json({
        success: false,
        message: "Password reset token is invalid or has expired.",
      });
    }

    // Update password, mark verified, and bump tokenVersion to invalidate old 7-day sessions
    user.password = newPassword;
    user.verified = true;
    user.tokenVersion = (user.tokenVersion || 0) + 1;

    // Clear reset token fields so they cannot be reused
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;

    await user.save();

    return res.status(200).json({
      success: true,
      message: "Password has been reset successfully! You can now log in.",
    });
  } catch (error) {
    console.error("Reset Password Error:", error);
    next(error);
  }
};


// export const protectRoute = async (req, res, next) => {
//   try {
//     const authHeader = req.headers.authorization;

//     if (authHeader && authHeader.startsWith("Bearer ")) {
//       const token = authHeader.split(" ")[1];

//       try {
//         const decoded = jwt.verify(token, ENV.JWT_SECRET, {
//           algorithms: ["HS256"],
//         });
//         const userId = decoded?.userId || decoded?.id;

//         if (userId) {
//           const user = await User.findById(userId).select(
//             "-password -otp -resetPasswordToken -resetPasswordExpires"
//           );

//           if (!user) {
//             return res.status(401).json({
//               success: false,
//               message: "Session invalid. User no longer exists.",
//             });
//           }

//           if (user.isSuspended) {
//             return res.status(403).json({
//               success: false,
//               code: "ACCOUNT_SUSPENDED",
//               message: "Your account has been suspended. Please contact support.",
//             });
//           }

//           if (!user.verified) {
//             return res.status(403).json({
//               success: false,
//               message: "Please verify your email to continue.",
//             });
//           }

//           req.user = user;
//           return next();
//         }
//       } catch (_jwtError) {
//         // Expected when the Bearer token is a Clerk session token; fall through to Clerk check
//       }
//     }

//     const clerkAuth = typeof getAuth === "function" ? getAuth(req) : {};
//     const verifiedClerkId = clerkAuth?.userId || req.auth?.userId;

//     if (verifiedClerkId) {
//       const clerkUser = await User.findOne({ clerkId: verifiedClerkId }).select(
//         "-password -otp -resetPasswordToken -resetPasswordExpires"
//       );

//       if (clerkUser) {
//         if (clerkUser.isSuspended) {
//           return res.status(403).json({
//             success: false,
//             code: "ACCOUNT_SUSPENDED",
//             message: "Your account has been suspended. Please contact support.",
//           });
//         }

//         req.user = clerkUser;
//         return next();
//       }
//     }

//     return res.status(401).json({
//       success: false,
//       message: "Authentication denied. Invalid or expired session.",
//     });
//   } catch (error) {
//     console.error("Auth Middleware Error:", error);
//     return res.status(500).json({
//       success: false,
//       message: "Server auth processing failure.",
//     });
//   }
// };
export const protectRoute = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    let isExpiredManualJwt = false;

    if (authHeader && authHeader.startsWith("Bearer ")) {
      const token = authHeader.split(" ")[1];

      try {
        const decoded = jwt.verify(token, ENV.JWT_SECRET, {
          algorithms: ["HS256"],
        });
        const userId = decoded?.userId || decoded?.id;

        if (userId) {
          const user = await User.findById(userId).select(
            "-password -otp -resetPasswordToken -resetPasswordExpires"
          );

          if (!user) {
            return res.status(401).json({
              success: false,
              message: "Session invalid. User no longer exists.",
            });
          }

          // Optional: invalidate 7-day tokens immediately if tokenVersion was incremented
          if (
            decoded.tokenVersion !== undefined &&
            user.tokenVersion !== undefined &&
            decoded.tokenVersion !== user.tokenVersion
          ) {
            return res.status(401).json({
              success: false,
              code: "TOKEN_REVOKED",
              message: "Session expired due to security changes. Please log in again.",
            });
          }

          if (user.isSuspended) {
            return res.status(403).json({
              success: false,
              code: "ACCOUNT_SUSPENDED",
              message: "Your account has been suspended. Please contact support.",
            });
          }

          if (!user.verified) {
            return res.status(403).json({
              success: false,
              message: "Please verify your email to continue.",
            });
          }

          req.user = user;
          return next();
        }
      } catch (jwtError) {
        if (jwtError?.name === "TokenExpiredError") {
          isExpiredManualJwt = true;
        }
        // Otherwise fall through to Clerk check (for Clerk session tokens)
      }
    }

    const clerkAuth = typeof getAuth === "function" ? getAuth(req) : {};
    const verifiedClerkId = clerkAuth?.userId || req.auth?.userId;

    if (verifiedClerkId) {
      const clerkUser = await User.findOne({ clerkId: verifiedClerkId }).select(
        "-password -otp -resetPasswordToken -resetPasswordExpires"
      );

      if (clerkUser) {
        if (clerkUser.isSuspended) {
          return res.status(403).json({
            success: false,
            code: "ACCOUNT_SUSPENDED",
            message: "Your account has been suspended. Please contact support.",
          });
        }

        req.user = clerkUser;
        return next();
      }
    }

    return res.status(401).json({
      success: false,
      ...(isExpiredManualJwt && { code: "TOKEN_EXPIRED" }),
      message: isExpiredManualJwt
        ? "Your session has expired. Please log in again."
        : "Authentication denied. Invalid or expired session.",
    });
  } catch (error) {
    console.error("Auth Middleware Error:", error);
    return res.status(500).json({
      success: false,
      message: "Server auth processing failure.",
    });
  }
};


export const sendOTP = async (req, res, next) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ success: false, message: "Email field is required." });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      return res.status(404).json({ success: false, message: "User account profile not found." });
    }

    await generateAndEmailOTP(user);

    return res.status(200).json({ success: true, message: "OTP sent successfully!" });
  } catch (error) {
    next(error);
  }
};



export const verifyOTP = async (req, res, next) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res
        .status(400)
        .json({ success: false, message: "Email and OTP are both required fields." });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });

    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "Account with this email does not exist." });
    }

    if (user.verified) {
      return res
        .status(400)
        .json({ success: false, message: "Email is already verified." });
    }

    if (!user.otp || !user.otp_expiry_time || Date.now() > user.otp_expiry_time) {
      return res
        .status(400)
        .json({ success: false, message: "OTP has expired. Please request a new one." });
    }

    if (String(otp).trim() !== String(user.otp)) {
      return res.status(400).json({ success: false, message: "OTP is incorrect." });
    }

    user.verified = true;
    user.otp = undefined;
    user.otp_expiry_time = undefined;

    if (isAdminEmailMatch(user.email) && user.role !== "admin") {
      user.role = "admin";
    }

    await user.save({ validateModifiedOnly: true });

    const token = signToken(user._id, user.role, user.tokenVersion || 0);

    return res.status(200).json({
      success: true,
      message: "OTP verified successfully!",
      token,
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role,
        profilePicture: user.profilePicture || "",
      },
    });
  } catch (error) {
    next(error);
  }
};

export const changePassword = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { currentPassword, newPassword, confirmNewPassword } = req.body;

    if (!currentPassword || !newPassword || !confirmNewPassword) {
      return res.status(400).json({
        success: false,
        message: "All fields are required.",
      });
    }

    if (newPassword !== confirmNewPassword) {
      return res.status(400).json({
        success: false,
        message: "New passwords do not match.",
      });
    }

    if (currentPassword === newPassword) {
      return res.status(400).json({
        success: false,
        message: "New password must be different from your current password.",
      });
    }

    const strictPasswordRegex = /^(?=.*[A-Za-z])(?=.*\d)(?=.*[\W_]).{8,}$/;
    if (!strictPasswordRegex.test(newPassword)) {
      return res.status(400).json({
        success: false,
        message:
          "Password must be at least 8 characters and contain letters, numbers, and a special character.",
      });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    if (!user.password) {
      return res.status(400).json({
        success: false,
        message:
          "Your account uses Google/Social login and does not have a local password to change.",
      });
    }

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: "Current password is incorrect.",
      });
    }

    // Update password and increment tokenVersion to log out all other devices
    user.password = newPassword;
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    await user.save();

    // Issue a fresh token for the current device so this session remains active
    const token = signToken(user._id, user.role, user.tokenVersion);

    return res.status(200).json({
      success: true,
      message: "Password changed successfully!",
      token,
    });
  } catch (error) {
    console.error("Change Password Error:", error);
    next(error);
  }
};





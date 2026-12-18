import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import { ENV } from "../config/env.js";
import { Notification } from "../models/notification.model.js";
import { User } from "../models/user.model.js";

const userSocketMap = {};
const hiddenStatusUserIds = new Set(); // Tracks connected users with showOnlineStatus: false
let io = null;

export const getReceiverSocketIds = (receiverId) => {
  return userSocketMap[receiverId] ? Array.from(userSocketMap[receiverId]) : [];
};

export const getIO = () => {
  return io;
};

export const getVisibleOnlineUserIds = () => {
  return Object.keys(userSocketMap).filter((id) => !hiddenStatusUserIds.has(id));
};

// Exported so updatePrivacySettings controller can broadcast presence changes immediately
export const syncUserOnlineVisibility = (userId, showOnlineStatus) => {
  const key = String(userId);
  if (showOnlineStatus === false) {
    hiddenStatusUserIds.add(key);
  } else {
    hiddenStatusUserIds.delete(key);
  }

  if (io) {
    io.emit("getOnlineUsers", getVisibleOnlineUserIds());
  }
};

export const initializeSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"],
    },
    transports: ["polling", "websocket"],
  });

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token || socket.handshake.query?.token;
    if (!token) return next(new Error("Authentication error: No token provided"));

    try {
      const decoded = jwt.verify(token, ENV.JWT_SECRET);
      socket.userId = decoded.userId;
      next();
    } catch (err) {
      return next(new Error("Authentication error: Invalid token"));
    }
  });

  io.on("connection", async (socket) => {
    const userId = socket.userId ? String(socket.userId) : null;

    if (userId) {
      if (!userSocketMap[userId]) {
        userSocketMap[userId] = new Set();
      }
      userSocketMap[userId].add(socket.id);

      try {
        const dbUser = await User.findById(userId)
          .select("privacySettings.showOnlineStatus")
          .lean();
        if (dbUser?.privacySettings?.showOnlineStatus === false) {
          hiddenStatusUserIds.add(userId);
        } else {
          hiddenStatusUserIds.delete(userId);
        }
      } catch (err) {
        console.error("Failed to check user online visibility:", err.message);
      }
    }

    // Broadcast only users whose showOnlineStatus is true
    io.emit("getOnlineUsers", getVisibleOnlineUserIds());

    // Respond immediately when a newly mounted screen requests the current list
    socket.on("requestOnlineUsers", () => {
      socket.emit("getOnlineUsers", getVisibleOnlineUserIds());
    });

    // --- Typing Events ---
    socket.on("typing", ({ receiverId }) => {
      if (userId && hiddenStatusUserIds.has(userId)) return; // Also hide typing indicator if stealth mode is on
      const targetSockets = getReceiverSocketIds(receiverId);
      targetSockets.forEach((socketId) => {
        io.to(socketId).emit("displayTyping", { senderId: userId });
      });
    });

    socket.on("stopTyping", ({ receiverId }) => {
      const targetSockets = getReceiverSocketIds(receiverId);
      targetSockets.forEach((socketId) => {
        io.to(socketId).emit("hideTyping", { senderId: userId });
      });
    });

    // --- Call Me Back Event ---
    socket.on("requestCallMeBack", async ({ sellerId, productId, itemDetails }) => {
      try {
        const newNotification = await Notification.create({
          recipientId: sellerId,
          senderId: userId,
          type: "call_me_back",
          productId: productId,
          itemDetails: itemDetails,
        });

        const populatedNotification = await newNotification.populate(
          "senderId",
          "firstName lastName profilePicture"
        );

        const targetSockets = getReceiverSocketIds(sellerId);
        targetSockets.forEach((socketId) => {
          io.to(socketId).emit("newNotification", populatedNotification);
        });
      } catch (error) {
        console.error("Error saving notification:", error);
      }
    });

    // --- Buyer Offer Notification Event ---
    socket.on("sendOffer", async ({ sellerId, productId, itemDetails, offerPrice }) => {
      try {
        const newNotification = await Notification.create({
          recipientId: sellerId,
          senderId: userId,
          type: "make_an_offer",
          productId: productId,
          itemDetails: `${itemDetails} for GHS ${offerPrice}`,
        });

        const populatedNotification = await newNotification.populate(
          "senderId",
          "firstName lastName profilePicture"
        );

        const targetSockets = getReceiverSocketIds(sellerId);
        targetSockets.forEach((socketId) => {
          io.to(socketId).emit("newNotification", populatedNotification);
        });
      } catch (error) {
        console.error("Error saving offer notification:", error);
      }
    });

    socket.on("disconnect", () => {
      if (userId && userSocketMap[userId]) {
        userSocketMap[userId].delete(socket.id);
        if (userSocketMap[userId].size === 0) {
          delete userSocketMap[userId];
          hiddenStatusUserIds.delete(userId);
        }
      }
      io.emit("getOnlineUsers", getVisibleOnlineUserIds());
    });
  });

  return io;
};



// import { Server } from "socket.io";
// import jwt from "jsonwebtoken";
// import { ENV } from "../config/env.js";
// import { Notification } from "../models/notification.model.js";

// const userSocketMap = {}; 
// let io = null; 

// export const getReceiverSocketIds = (receiverId) => {
//   return userSocketMap[receiverId] ? Array.from(userSocketMap[receiverId]) : [];
// };


// export const getIO = () => {
//   return io;
// };


// export const initializeSocket = (httpServer) => {
//   io = new Server(httpServer, {
//     cors: {
//       origin: "*",
//       methods: ["GET", "POST"],
//     },
//     transports: ["polling", "websocket"],
//   });

//   io.use((socket, next) => {
//     const token = socket.handshake.auth?.token || socket.handshake.query?.token;
//     if (!token) return next(new Error("Authentication error: No token provided"));

//     try {
//       const decoded = jwt.verify(token, ENV.JWT_SECRET);
//       socket.userId = decoded.userId; 
//       next();
//     } catch (err) {
//       return next(new Error("Authentication error: Invalid token"));
//     }
//   });

//   io.on("connection", (socket) => {
//     const userId = socket.userId;
  
//     if (userId) {
//       if (!userSocketMap[userId]) {
//         userSocketMap[userId] = new Set();
//       }
//       userSocketMap[userId].add(socket.id);
//     }
     
//     // Broadcast updated list to all connected clients
//     io.emit("getOnlineUsers", Object.keys(userSocketMap));

//       // Respond immediately when a newly mounted screen requests the current list
//     socket.on("requestOnlineUsers", () => {
//       socket.emit("getOnlineUsers", Object.keys(userSocketMap));
//     });

//     // --- Typing Events ---
//     socket.on("typing", ({ receiverId }) => {
//       const targetSockets = getReceiverSocketIds(receiverId);
//       targetSockets.forEach(socketId => {
//         io.to(socketId).emit("displayTyping", { senderId: userId });
//       });
//     });

//     socket.on("stopTyping", ({ receiverId }) => {
//       const targetSockets = getReceiverSocketIds(receiverId);
//       targetSockets.forEach(socketId => {
//         io.to(socketId).emit("hideTyping", { senderId: userId });
//       });
//     });

//     // --- Call Me Back Event ---
//       // --- Call Me Back Event ---
//     socket.on("requestCallMeBack", async ({ sellerId, productId, itemDetails }) => { 
//       try {
//         const newNotification = await Notification.create({
//           recipientId: sellerId,
//           senderId: userId,
//           type: "call_me_back",
//           productId: productId,
//           itemDetails: itemDetails
//         });

//         // Populate user data before broadcasting
//         const populatedNotification = await newNotification.populate(
//           "senderId",
//           "firstName lastName profilePicture"
//         );

      
//         const targetSockets = getReceiverSocketIds(sellerId);
//         targetSockets.forEach(socketId => {
//           io.to(socketId).emit("newNotification", populatedNotification);
//         });
//       } catch (error) {
//         console.error("Error saving notification:", error);
//       }
//     });

//     // --- Buyer Offer Notification Event ---
//     socket.on("sendOffer", async ({ sellerId, productId, itemDetails, offerPrice }) => { // 💡 Added productId parameter
//       try {
//         const newNotification = await Notification.create({
//           recipientId: sellerId,
//           senderId: userId,
//           type: "make_an_offer",
//           productId: productId, 
//           itemDetails: `${itemDetails} for $${offerPrice}`
//         });

//         // Populate user data before broadcasting
//         const populatedNotification = await newNotification.populate(
//           "senderId",
//           "firstName lastName profilePicture"
//         );

//         const targetSockets = getReceiverSocketIds(sellerId);
//         targetSockets.forEach(socketId => {
//           io.to(socketId).emit("newNotification", populatedNotification);
//         });
//       } catch (error) {
//         console.error("Error saving offer notification:", error);
//       }
//     });

//     socket.on("disconnect", () => {
//       if (userId && userSocketMap[userId]) {
//         userSocketMap[userId].delete(socket.id);
//         if (userSocketMap[userId].size === 0) {
//           delete userSocketMap[userId];
//         }
//       }
//       io.emit("getOnlineUsers", Object.keys(userSocketMap));
//     });
//   });

//   return io;
// };

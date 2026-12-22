// import mongoose from "mongoose";
// import Conversation from "../models/conversation.model.js";
// import Message from "../models/message.model.js";
// import { getReceiverSocketIds } from "../socket/socket.js";
// import cloudinary from "cloudinary";
// import { encryptText, decryptText } from "../utils/encription.js";
// import { User} from "../models/user.model.js"
// import { Readable } from "stream";

// const getCloudinaryPublicId = (url) => {
//   if (!url) return null;
//   try {
//     // Splits URL to isolate the folder and filename without extension
//     const parts = url.split('/upload/');
//     if (parts.length < 2) return null;

//     const publicIdWithExtension = parts[1].replace(/^v\d+\//, ''); // Removes version tag like v1234567
//     return publicIdWithExtension.substring(0, publicIdWithExtension.lastIndexOf('.'));
//   } catch (error) {
//     console.error("Failed to parse Cloudinary Public ID:", error);
//     return null;
//   }
// };
// const emitMessagesRead = (req, senderId, readerId) => {
//   const io = req.app.get("io");
//   if (!io) return;

//   const senderSocketIds = getReceiverSocketIds(senderId);
//   senderSocketIds.forEach((socketId) => {
//     io.to(socketId).emit("messagesRead", {
//       readerId: String(readerId),
//     });
//   });
// };

// const uploadBufferToCloudinary = (buffer, options) =>
//   new Promise((resolve, reject) => {
//     const stream = cloudinary.v2.uploader.upload_stream(options, (error, result) => {
//       if (error) return reject(error);
//       resolve(result);
//     });
//     Readable.from(buffer).pipe(stream);
//   });

// export const sendMessage = async (req, res, next) => {
//   try {
//     const { content, messageType, voiceDuration, replyTo, fileName } = req.body;
//     const { id: receiverId } = req.params;
//     const senderId = req.user._id;

//     // 1. Validate receiverId and prevent self-messaging
//     if (!mongoose.Types.ObjectId.isValid(receiverId)) {
//       return res.status(400).json({ success: false, message: "Invalid recipient ID." });
//     }

//     if (String(senderId) === String(receiverId)) {
//       return res.status(400).json({
//         success: false,
//         message: "You cannot send a message to yourself.",
//       });
//     }

//     // 2. Prevent messaging if either user has blocked the other or recipient disabled DMs
//     const [sender, receiver] = await Promise.all([
//       User.findById(senderId).select("blockedUsers"),
//       User.findById(receiverId).select("blockedUsers privacySettings"),
//     ]);

//     if (!receiver) {
//       return res.status(404).json({ success: false, message: "Recipient not found." });
//     }

//     const senderBlockedReceiver = sender?.blockedUsers?.some(
//       (id) => String(id) === String(receiverId)
//     );
//     const receiverBlockedSender = receiver?.blockedUsers?.some(
//       (id) => String(id) === String(senderId)
//     );

//     if (senderBlockedReceiver) {
//       return res.status(403).json({
//         success: false,
//         message: "You have blocked this user. Unblock them to send a message.",
//       });
//     }

//     if (receiverBlockedSender) {
//       return res.status(403).json({
//         success: false,
//         message: "You cannot send messages to this user.",
//       });
//     }

//     if (receiver.privacySettings?.allowDirectMessages === false) {
//       return res.status(403).json({
//         success: false,
//         message: "This user has disabled direct messages.",
//       });
//     }

//     const activeType = messageType || "text";

//     // 3. Validate payload before uploading media
//     if (activeType === "text" && !content?.trim()) {
//       return res.status(400).json({
//         success: false,
//         message: "Text content parameter field cannot be empty.",
//       });
//     }

//     if (["image", "voice", "document"].includes(activeType) && !req.file) {
//       return res.status(400).json({
//         success: false,
//         message: `Missing required file parameter for: ${activeType}`,
//       });
//     }

//     // 4. Stream media buffer directly to Cloudinary
//     let uploadedAttachmentUrl = null;
//     if (req.file) {
//       try {
//         const uploadOptions = {
//           folder: "marketplace_chat_attachments",
//         };

//         if (activeType === "voice") {
//           uploadOptions.resource_type = "video";
//         } else if (activeType === "image") {
//           uploadOptions.resource_type = "image";
//         } else if (activeType === "document") {
//           uploadOptions.resource_type = "raw";
//         }

//         const uploadResponse = await uploadBufferToCloudinary(
//           req.file.buffer,
//           uploadOptions
//         );
//         uploadedAttachmentUrl = uploadResponse.secure_url;
//       } catch (uploadError) {
//         console.error("Cloudinary Chat Upload Error:", uploadError.message);
//         return res.status(500).json({
//           success: false,
//           message: "Failed to process media file storage uploads.",
//         });
//       }
//     }

//     // 5. Find or create the 1-on-1 conversation
//     let conversation = await Conversation.findOne({
//       participants: { $all: [senderId, receiverId], $size: 2 },
//     });

//     if (!conversation) {
//       conversation = await Conversation.create({
//         participants: [senderId, receiverId],
//         createdBy: senderId,
//       });
//     }

//     // 6. Verify replyTo belongs to this exact conversation
//     let validReplyTo = null;
//     if (replyTo && mongoose.Types.ObjectId.isValid(replyTo)) {
//       const parentMsg = await Message.findOne({
//         _id: replyTo,
//         conversationId: conversation._id,
//       }).select("_id");

//       if (parentMsg) {
//         validReplyTo = parentMsg._id;
//       }
//     }

//     // 7. Mark incoming unread messages from the other user as read
//     const updateResult = await Message.updateMany(
//       {
//         conversationId: conversation._id,
//         senderId: receiverId,
//         read: false,
//       },
//       { $set: { read: true } }
//     );

//     if (updateResult.modifiedCount > 0) {
//       emitMessagesRead(req, receiverId, senderId);
//     }

//     // 8. Encrypt text content before saving to MongoDB
//     const rawContent = activeType === "text" ? content : content || undefined;
//     const encryptedContent = rawContent ? encryptText(rawContent) : undefined;

//     const newMessage = new Message({
//       conversationId: conversation._id,
//       senderId,
//       content: encryptedContent,
//       attachment: uploadedAttachmentUrl,
//       fileName:
//         activeType === "document" ? fileName || req.file?.originalname : undefined,
//       messageType: activeType,
//       voiceDuration: activeType === "voice" ? Number(voiceDuration) || 0 : 0,
//       replyTo: validReplyTo,
//     });

//     conversation.lastMessage = newMessage._id;

//     await Promise.all([conversation.save(), newMessage.save()]);

//     if (newMessage.replyTo) {
//       await newMessage.populate({
//         path: "replyTo",
//         select: "content messageType attachment fileName senderId",
//         populate: { path: "senderId", select: "firstName lastName" },
//       });
//     }

//     // 9. Convert to plain object and decrypt for Socket.IO & HTTP response
//     const messagePayload = newMessage.toObject();
//     if (messagePayload.content) {
//       messagePayload.content = decryptText(messagePayload.content);
//     }
//     if (messagePayload.replyTo?.content) {
//       messagePayload.replyTo.content = decryptText(messagePayload.replyTo.content);
//     }

//     // --- SOCKET.IO REAL-TIME LOGIC ---
//     const io = req.app.get("io");
//     if (io) {
//       const receiverSocketIds = getReceiverSocketIds(receiverId);

//       if (receiverSocketIds && receiverSocketIds.length > 0) {
//         receiverSocketIds.forEach((socketId) => {
//           io.to(socketId).emit("newMessage", messagePayload);
//         });
//       }
//     }
//     // ---------------------------------

//     return res.status(201).json({ success: true, message: messagePayload });
//   } catch (error) {
//     console.error("Error in sendMessage controller:", error.message);
//     next(error);
//   }
// };

// // export const sendMessage = async (req, res, next) => {
// //   try {
// //     const { content, messageType, voiceDuration, replyTo, fileName } = req.body;
// //     const { id: receiverId } = req.params;
// //     const senderId = req.user._id;

// //     // 1. Validate receiverId and prevent self-messaging
// //     if (!mongoose.Types.ObjectId.isValid(receiverId)) {
// //       return res.status(400).json({ success: false, message: "Invalid recipient ID." });
// //     }

// //     if (String(senderId) === String(receiverId)) {
// //       return res.status(400).json({
// //         success: false,
// //         message: "You cannot send a message to yourself.",
// //       });
// //     }

// //     // 2. Prevent messaging if either user has blocked the other or recipient disabled DMs
// //     const [sender, receiver] = await Promise.all([
// //       User.findById(senderId).select("blockedUsers"),
// //       User.findById(receiverId).select("blockedUsers privacySettings"),
// //     ]);

// //     if (!receiver) {
// //       return res.status(404).json({ success: false, message: "Recipient not found." });
// //     }

// //     const senderBlockedReceiver = sender?.blockedUsers?.some(
// //       (id) => String(id) === String(receiverId)
// //     );
// //     const receiverBlockedSender = receiver?.blockedUsers?.some(
// //       (id) => String(id) === String(senderId)
// //     );

// //     if (senderBlockedReceiver) {
// //       return res.status(403).json({
// //         success: false,
// //         message: "You have blocked this user. Unblock them to send a message.",
// //       });
// //     }

// //     if (receiverBlockedSender) {
// //       return res.status(403).json({
// //         success: false,
// //         message: "You cannot send messages to this user.",
// //       });
// //     }

// //     if (receiver.privacySettings?.allowDirectMessages === false) {
// //       return res.status(403).json({
// //         success: false,
// //         message: "This user has disabled direct messages.",
// //       });
// //     }

// //     const activeType = messageType || "text";

// //     // 3. Validate payload before uploading media
// //     if (activeType === "text" && !content?.trim()) {
// //       return res.status(400).json({
// //         success: false,
// //         message: "Text content parameter field cannot be empty.",
// //       });
// //     }

// //     if (["image", "voice", "document"].includes(activeType) && !req.file) {
// //       return res.status(400).json({
// //         success: false,
// //         message: `Missing required file parameter for: ${activeType}`,
// //       });
// //     }

// //     // 4. Stream media buffer directly to Cloudinary
// //     let uploadedAttachmentUrl = null;
// //     if (req.file) {
// //       try {
// //         const uploadOptions = {
// //           folder: "marketplace_chat_attachments",
// //         };

// //         if (activeType === "voice") {
// //           uploadOptions.resource_type = "video";
// //         } else if (activeType === "image") {
// //           uploadOptions.resource_type = "image";
// //         } else if (activeType === "document") {
// //           uploadOptions.resource_type = "raw";
// //         }

// //         const uploadResponse = await uploadBufferToCloudinary(
// //           req.file.buffer,
// //           uploadOptions
// //         );
// //         uploadedAttachmentUrl = uploadResponse.secure_url;
// //       } catch (uploadError) {
// //         console.error("Cloudinary Chat Upload Error:", uploadError.message);
// //         return res.status(500).json({
// //           success: false,
// //           message: "Failed to process media file storage uploads.",
// //         });
// //       }
// //     }

// //     // 5. Find or create the 1-on-1 conversation
// //     let conversation = await Conversation.findOne({
// //       participants: { $all: [senderId, receiverId], $size: 2 },
// //     });

// //     if (!conversation) {
// //       conversation = await Conversation.create({
// //         participants: [senderId, receiverId],
// //         createdBy: senderId,
// //       });
// //     }

// //     // 6. Verify replyTo belongs to this exact conversation
// //     let validReplyTo = null;
// //     if (replyTo && mongoose.Types.ObjectId.isValid(replyTo)) {
// //       const parentMsg = await Message.findOne({
// //         _id: replyTo,
// //         conversationId: conversation._id,
// //       }).select("_id");

// //       if (parentMsg) {
// //         validReplyTo = parentMsg._id;
// //       }
// //     }

// //     // 7. Mark incoming unread messages from the other user as read
// //     const updateResult = await Message.updateMany(
// //       {
// //         conversationId: conversation._id,
// //         senderId: receiverId,
// //         read: false,
// //       },
// //       { $set: { read: true } }
// //     );

// //     if (updateResult.modifiedCount > 0) {
// //       emitMessagesRead(req, receiverId, senderId);
// //     }

// //     // 8. Encrypt text content before saving to MongoDB
// //     const rawContent = activeType === "text" ? content : content || undefined;
// //     const encryptedContent = rawContent ? encryptText(rawContent) : undefined;

// //     const newMessage = new Message({
// //       conversationId: conversation._id,
// //       senderId,
// //       content: encryptedContent,
// //       attachment: uploadedAttachmentUrl,
// //       fileName:
// //         activeType === "document" ? fileName || req.file?.originalname : undefined,
// //       messageType: activeType,
// //       voiceDuration: activeType === "voice" ? Number(voiceDuration) || 0 : 0,
// //       replyTo: validReplyTo,
// //     });

// //     conversation.lastMessage = newMessage._id;

// //     await Promise.all([conversation.save(), newMessage.save()]);

// //     if (newMessage.replyTo) {
// //       await newMessage.populate({
// //         path: "replyTo",
// //         select: "content messageType attachment fileName senderId",
// //         populate: { path: "senderId", select: "firstName lastName" },
// //       });
// //     }

// //     // 9. Convert to plain object and decrypt for Socket.IO & HTTP response
// //     const messagePayload = newMessage.toObject();
// //     if (messagePayload.content) {
// //       messagePayload.content = decryptText(messagePayload.content);
// //     }
// //     if (messagePayload.replyTo?.content) {
// //       messagePayload.replyTo.content = decryptText(messagePayload.replyTo.content);
// //     }

// //     // --- SOCKET.IO REAL-TIME LOGIC ---
// //     const io = req.app.get("io");
// //     if (io) {
// //       const receiverSocketIds = getReceiverSocketIds(receiverId);

// //       if (receiverSocketIds && receiverSocketIds.length > 0) {
// //         receiverSocketIds.forEach((socketId) => {
// //           io.to(socketId).emit("newMessage", messagePayload);
// //         });
// //       }
// //     }
// //     // ---------------------------------

// //     return res.status(201).json({ success: true, message: messagePayload });
// //   } catch (error) {
// //     console.error("Error in sendMessage controller:", error.message);
// //     next(error);
// //   }
// // };


// // export const sendMessage = async (req, res, next) => {
// //   try {
// //     const { content, messageType, voiceDuration, replyTo, fileName } = req.body;
// //     const { id: receiverId } = req.params;
// //     const senderId = req.user._id;

// //     // Prevent messaging if either user has blocked the other or recipient disabled DMs
// //     const [sender, receiver] = await Promise.all([
// //       User.findById(senderId).select("blockedUsers"),
// //       User.findById(receiverId).select("blockedUsers privacySettings"),
// //     ]);

// //     if (!receiver) {
// //       return res.status(404).json({ success: false, message: "Recipient not found." });
// //     }

// //     const senderBlockedReceiver = sender?.blockedUsers?.some(
// //       (id) => String(id) === String(receiverId)
// //     );
// //     const receiverBlockedSender = receiver?.blockedUsers?.some(
// //       (id) => String(id) === String(senderId)
// //     );

// //     if (senderBlockedReceiver) {
// //       return res.status(403).json({
// //         success: false,
// //         message: "You have blocked this user. Unblock them to send a message.",
// //       });
// //     }

// //     if (receiverBlockedSender) {
// //       return res.status(403).json({
// //         success: false,
// //         message: "You cannot send messages to this user.",
// //       });
// //     }

// //     if (receiver.privacySettings?.allowDirectMessages === false) {
// //       return res.status(403).json({
// //         success: false,
// //         message: "This user has disabled direct messages.",
// //       });
// //     }

// //     const activeType = messageType || "text";

// //     let uploadedAttachmentUrl = null;
// //     if (req.file) {
// //       try {
// //         const base64File = `data:${req.file.mimetype};base64,${req.file.buffer.toString("base64")}`;

// //         let uploadOptions = {
// //           folder: "marketplace_chat_attachments",
// //         };

// //         if (activeType === "voice") {
// //           uploadOptions.resource_type = "video";
// //         } else if (activeType === "image") {
// //           uploadOptions.resource_type = "image";
// //         } else if (activeType === "document") {
// //           uploadOptions.resource_type = "raw";
// //         }

// //         const uploadResponse = await cloudinary.v2.uploader.upload(base64File, uploadOptions);
// //         uploadedAttachmentUrl = uploadResponse.secure_url;
// //       } catch (uploadError) {
// //         console.error("Cloudinary Chat Upload Error:", uploadError.message);
// //         return res.status(500).json({ success: false, message: "Failed to process media file storage uploads." });
// //       }
// //     }

// //     if (activeType === "text" && !content?.trim()) {
// //       return res.status(400).json({ success: false, message: "Text content parameter field cannot be empty." });
// //     }

// //     if (["image", "voice", "document"].includes(activeType) && !uploadedAttachmentUrl) {
// //       return res.status(400).json({ success: false, message: `Missing required file parameter for: ${activeType}` });
// //     }

// //     let conversation = await Conversation.findOne({
// //       participants: { $all: [senderId, receiverId], $size: 2 },
// //     });

// //     if (!conversation) {
// //       conversation = await Conversation.create({
// //         participants: [senderId, receiverId],
// //         createdBy: senderId,
// //       });
// //     }

// //     const updateResult = await Message.updateMany(
// //       {
// //         conversationId: conversation._id,
// //         senderId: receiverId,
// //         read: false,
// //       },
// //       { $set: { read: true } }
// //     );

// //     if (updateResult.modifiedCount > 0) {
// //       emitMessagesRead(req, receiverId, senderId);
// //     }

// //     // 1. Encrypt text content before saving to MongoDB
// //     const rawContent = activeType === "text" ? content : (content || undefined);
// //     const encryptedContent = rawContent ? encryptText(rawContent) : undefined;

// //     const newMessage = new Message({
// //       conversationId: conversation._id,
// //       senderId,
// //       content: encryptedContent,
// //       attachment: uploadedAttachmentUrl,
// //       fileName: activeType === "document" ? (fileName || req.file?.originalname) : undefined,
// //       messageType: activeType,
// //       voiceDuration: activeType === "voice" ? (Number(voiceDuration) || 0) : 0,
// //       replyTo: replyTo || null,
// //     });

// //     conversation.lastMessage = newMessage._id;

// //     await Promise.all([conversation.save(), newMessage.save()]);

// //     if (newMessage.replyTo) {
// //       await newMessage.populate({
// //         path: "replyTo",
// //         select: "content messageType attachment fileName senderId",
// //         populate: { path: "senderId", select: "firstName lastName" },
// //       });
// //     }

// //     // 2. Convert to plain object and decrypt for Socket.io & HTTP response
// //     const messagePayload = newMessage.toObject();
// //     if (messagePayload.content) {
// //       messagePayload.content = decryptText(messagePayload.content);
// //     }
// //     if (messagePayload.replyTo?.content) {
// //       messagePayload.replyTo.content = decryptText(messagePayload.replyTo.content);
// //     }

// //     // --- SOCKET.IO REAL-TIME LOGIC ---
// //     const io = req.app.get("io");
// //     if (io) {
// //       const receiverSocketIds = getReceiverSocketIds(receiverId);

// //       if (receiverSocketIds && receiverSocketIds.length > 0) {
// //         receiverSocketIds.forEach((socketId) => {
// //           io.to(socketId).emit("newMessage", messagePayload);
// //         });
// //       }
// //     }
// //     // ---------------------------------

// //     return res.status(201).json({ success: true, message: messagePayload });
// //   } catch (error) {
// //     console.error("Error in sendMessage controller:", error.message);
// //     next(error);
// //   }
// // };

// // export const getMessages = async (req, res, next) => {
// //   try {
// //     const { id: userToChatId } = req.params;
// //     const senderId = req.user._id;

// //     const conversation = await Conversation.findOne({
// //       participants: { $all: [senderId, userToChatId], $size: 2 }
// //     });

// //     if (!conversation) {
// //       return res.status(200).json({ success: true, messages: [] });
// //     }

// //     const messages = await Message.find({
// //       conversationId: conversation._id
// //     })
// //       .populate({
// //         path: "replyTo",
// //         select: "content messageType attachment fileName senderId",
// //         populate: { path: "senderId", select: "firstName lastName" }
// //       })
// //       .sort({ createdAt: 1 });

// //     const decryptedMessages = messages.map((msg) => {
// //       const obj = msg.toObject();
// //       if (obj.content) {
// //         obj.content = decryptText(obj.content);
// //       }
// //       if (obj.replyTo?.content) {
// //         obj.replyTo.content = decryptText(obj.replyTo.content);
// //       }
// //       return obj;
// //     });

// //     return res.status(200).json({
// //       success: true,
// //       messages: decryptedMessages
// //     });

// //   } catch (error) {
// //     console.error("Error in getMessages controller:", error.message);
// //     next(error);
// //   }
// // };

// export const getMessages = async (req, res, next) => {
//   try {
//     const { id: userToChatId } = req.params;
//     const senderId = req.user._id;

//     if (!mongoose.Types.ObjectId.isValid(userToChatId)) {
//       return res.status(400).json({ success: false, message: "Invalid user ID." });
//     }

//     const conversation = await Conversation.findOne({
//       participants: { $all: [senderId, userToChatId], $size: 2 },
//     }).select("_id");

//     if (!conversation) {
//       return res.status(200).json({ success: true, messages: [] });
//     }

//     // Mark incoming unread messages as read when the chat is opened
//     const updateResult = await Message.updateMany(
//       {
//         conversationId: conversation._id,
//         senderId: userToChatId,
//         read: false,
//       },
//       { $set: { read: true } }
//     );

//     if (updateResult.modifiedCount > 0) {
//       emitMessagesRead(req, userToChatId, senderId);
//     }

//     const messages = await Message.find({
//       conversationId: conversation._id,
//     })
//       .populate({
//         path: "replyTo",
//         select: "content messageType attachment fileName senderId",
//         populate: { path: "senderId", select: "firstName lastName" },
//       })
//       .sort({ createdAt: 1 })
//       .lean();

//     const decryptedMessages = messages.map((msg) => ({
//       ...msg,
//       content: msg.content ? decryptText(msg.content) : msg.content,
//       replyTo: msg.replyTo
//         ? {
//             ...msg.replyTo,
//             content: msg.replyTo.content
//               ? decryptText(msg.replyTo.content)
//               : msg.replyTo.content,
//           }
//         : null,
//     }));

//     return res.status(200).json({
//       success: true,
//       messages: decryptedMessages,
//     });
//   } catch (error) {
//     console.error("Error in getMessages controller:", error.message);
//     next(error);
//   }
// };

// export const getConversations = async (req, res, next) => {
//   try {
//     const currentUserId = req.user._id;

//     const conversations = await Conversation.find({
//       participants: currentUserId,
//     })
//       .populate({
//         path: "participants",
//         select: "firstName lastName profilePicture",
//       })
//       .populate({
//         path: "lastMessage",
//         select: "content attachment messageType senderId createdAt",
//       })
//       .sort({ updatedAt: -1 });

//     // Count unread incoming messages per conversation in parallel
//     const formattedConversations = await Promise.all(
//       conversations.map(async (conversation) => {
//         const otherUser = conversation.participants.find(
//           (participant) => participant._id.toString() !== currentUserId.toString()
//         );

//         const unreadCount = await Message.countDocuments({
//           conversationId: conversation._id,
//           senderId: { $ne: currentUserId },
//           read: false,
//         });

//         let previewText = "No messages yet";
//         if (conversation.lastMessage) {
//           // Decrypt lastMessage content first so meme checks and text previews work properly
//           const decryptedContent = conversation.lastMessage.content
//             ? decryptText(conversation.lastMessage.content)
//             : "";

//           if (conversation.lastMessage.messageType === "image") {
//             previewText = "📷 Photo message";
//           } else if (conversation.lastMessage.messageType === "voice") {
//             previewText = "🎙️ Voice note";
//           } else if (decryptedContent.startsWith("[MEME]|")) {
//             previewText = "😄 Meme";
//           } else {
//             previewText = decryptedContent;
//           }
//         }

//         return {
//           _id: conversation._id,
//           user: {
//             _id: otherUser?._id,
//             firstName: otherUser?.firstName || "Unknown User",
//             lastName: otherUser?.lastName || "Unknown User",
//             profilePicture: otherUser?.profilePicture || null,
//           },
//           lastMessage: conversation.lastMessage
//             ? {
//                 content: previewText,
//                 createdAt: conversation.lastMessage.createdAt,
//                 senderId: conversation.lastMessage.senderId,
//               }
//             : null,
//           unreadCount,
//         };
//       })
//     );

//     return res.status(200).json({
//       success: true,
//       conversations: formattedConversations,
//     });
//   } catch (error) {
//     console.error("Error in getConversations controller:", error.message);
//     next(error);
//   }
// };


// export const deleteMessage = async (req, res, next) => {
//   try {
//     const { messageId } = req.params;
//     const userId = req.user._id;

//     const message = await Message.findById(messageId);
//     if (!message) {
//       return res.status(404).json({ success: false, message: "Message not found." });
//     }

//     if (String(message.senderId) !== String(userId)) {
//       return res
//         .status(403)
//         .json({ success: false, message: "You can only delete your own messages." });
//     }

//     // 1. Remove attached image or voice note from Cloudinary
//     if (message.attachment) {
//       const publicId = getCloudinaryPublicId(message.attachment);
//       if (publicId) {
//         try {
//           const resourceType = message.messageType === "voice" ? "video" : "image";
//           await cloudinary.v2.uploader.destroy(publicId, {
//             resource_type: resourceType,
//           });
//         } catch (cloudErr) {
//           console.error("Cloudinary chat asset deletion error:", cloudErr.message);
//         }
//       }
//     }

//     // 2. Delete message from MongoDB and update conversation.lastMessage if needed
//     const conversation = await Conversation.findById(message.conversationId);
//     await Message.findByIdAndDelete(messageId);

//     if (conversation && String(conversation.lastMessage) === String(messageId)) {
//       const previousMsg = await Message.findOne({
//         conversationId: conversation._id,
//       }).sort({ createdAt: -1 });

//       conversation.lastMessage = previousMsg ? previousMsg._id : null;
//       await conversation.save();
//     }

//     // 3. Notify the other participant in real time
//     const io = req.app.get("io");
//     if (io && conversation) {
//       const receiverId = conversation.participants.find(
//         (p) => String(p) !== String(userId)
//       );
//       if (receiverId) {
//         const receiverSocketIds = getReceiverSocketIds(receiverId);
//         receiverSocketIds.forEach((socketId) => {
//           io.to(socketId).emit("messageDeleted", {
//             messageId: String(messageId),
//             senderId: String(userId),
//           });
//         });
//       }
//     }

//     return res.status(200).json({ success: true, messageId });
//   } catch (error) {
//     console.error("Error in deleteMessage controller:", error.message);
//     next(error);
//   }
// };
// export const markMessagesAsRead = async (req, res, next) => {
//   try {
//     const { id: senderId } = req.params;
//     const readerId = req.user._id;

//     const conversation = await Conversation.findOne({
//       participants: { $all: [readerId, senderId], $size: 2 },
//     });

//     if (!conversation) {
//       return res.status(200).json({ success: true });
//     }

//     const result = await Message.updateMany(
//       {
//         conversationId: conversation._id,
//         senderId,
//         read: false,
//       },
//       { $set: { read: true } }
//     );

//     if (result.modifiedCount > 0) {
//       emitMessagesRead(req, senderId, readerId);
//     }

//     return res.status(200).json({ success: true });
//   } catch (error) {
//     console.error("Error in markMessagesAsRead:", error.message);
//     next(error);
//   }
// };

// export const clearChat = async (req, res, next) => {
//   try {
//     const { id: targetUserId } = req.params;
//     const currentUserId = req.user._id;

//     const conversation = await Conversation.findOne({
//       participants: { $all: [currentUserId, targetUserId], $size: 2 },
//     });

//     if (!conversation) {
//       return res.status(200).json({
//         success: true,
//         message: "Chat cleared successfully.",
//       });
//     }

//     // Delete any Cloudinary attachments belonging to messages in this conversation
//     const mediaMessages = await Message.find({
//       conversationId: conversation._id,
//       attachment: { $exists: true, $ne: null },
//     }).select("attachment messageType");

//     for (const msg of mediaMessages) {
//       const publicId = getCloudinaryPublicId(msg.attachment);
//       if (publicId) {
//         const resourceType = msg.messageType === "voice" ? "video" : "image";
//         await cloudinary.v2.uploader
//           .destroy(publicId, { resource_type: resourceType })
//           .catch(() => {});
//       }
//     }

//     await Message.deleteMany({ conversationId: conversation._id });

//     conversation.lastMessage = undefined;
//     await conversation.save();

//     return res.status(200).json({
//       success: true,
//       message: "Conversation cleared successfully.",
//     });
//   } catch (error) {
//     console.error("Error in clearChat controller:", error.message);
//     next(error);
//   }
// };


import mongoose from "mongoose";
import { Readable } from "stream";
import cloudinary from "cloudinary";
import Conversation from "../models/conversation.model.js";
import Message from "../models/message.model.js";
import { User } from "../models/user.model.js";
import { getReceiverSocketIds } from "../socket/socket.js";
import { encryptText, decryptText } from "../utils/encription.js";

const emitMessagesRead = (req, senderId, readerId) => {
  const io = req.app.get("io");
  if (!io) return;

  const senderSocketIds = getReceiverSocketIds(senderId);
  senderSocketIds.forEach((socketId) => {
    io.to(socketId).emit("messagesRead", {
      readerId: String(readerId),
    });
  });
};

const uploadBufferToCloudinary = (buffer, options) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.v2.uploader.upload_stream(options, (error, result) => {
      if (error) return reject(error);
      resolve(result);
    });
    Readable.from(buffer).pipe(stream);
  });

export const sendMessage = async (req, res, next) => {
  try {
    const { content, messageType, voiceDuration, replyTo, fileName } = req.body;
    const { id: receiverId } = req.params;
    const senderId = req.user._id;

    if (!mongoose.Types.ObjectId.isValid(receiverId)) {
      return res.status(400).json({ success: false, message: "Invalid recipient ID." });
    }

    if (String(senderId) === String(receiverId)) {
      return res.status(400).json({
        success: false,
        message: "You cannot send a message to yourself.",
      });
    }

    const [sender, receiver] = await Promise.all([
      User.findById(senderId).select("blockedUsers"),
      User.findById(receiverId).select("blockedUsers privacySettings"),
    ]);

    if (!receiver) {
      return res.status(404).json({ success: false, message: "Recipient not found." });
    }

    const senderBlockedReceiver = sender?.blockedUsers?.some(
      (id) => String(id) === String(receiverId)
    );
    const receiverBlockedSender = receiver?.blockedUsers?.some(
      (id) => String(id) === String(senderId)
    );

    if (senderBlockedReceiver) {
      return res.status(403).json({
        success: false,
        message: "You have blocked this user. Unblock them to send a message.",
      });
    }

    if (receiverBlockedSender) {
      return res.status(403).json({
        success: false,
        message: "You cannot send messages to this user.",
      });
    }

    if (receiver.privacySettings?.allowDirectMessages === false) {
      return res.status(403).json({
        success: false,
        message: "This user has disabled direct messages.",
      });
    }

    const activeType = messageType || "text";

    if (activeType === "text" && !content?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Text content parameter field cannot be empty.",
      });
    }

    if (["image", "voice", "document"].includes(activeType) && !req.file) {
      return res.status(400).json({
        success: false,
        message: `Missing required file parameter for: ${activeType}`,
      });
    }

    let uploadedAttachmentUrl = null;
    if (req.file) {
      try {
        const uploadOptions = {
          folder: "marketplace_chat_attachments",
        };

        if (activeType === "voice") {
          uploadOptions.resource_type = "video";
        } else if (activeType === "image") {
          uploadOptions.resource_type = "image";
        } else if (activeType === "document") {
          uploadOptions.resource_type = "raw";
        }

        const uploadResponse = await uploadBufferToCloudinary(
          req.file.buffer,
          uploadOptions
        );
        uploadedAttachmentUrl = uploadResponse.secure_url;
      } catch (uploadError) {
        console.error("Cloudinary Chat Upload Error:", uploadError.message);
        return res.status(500).json({
          success: false,
          message: "Failed to process media file storage uploads.",
        });
      }
    }

    let conversation = await Conversation.findOne({
      participants: { $all: [senderId, receiverId], $size: 2 },
    });

    if (!conversation) {
      conversation = await Conversation.create({
        participants: [senderId, receiverId],
        createdBy: senderId,
      });
    }

    let validReplyTo = null;
    if (replyTo && mongoose.Types.ObjectId.isValid(replyTo)) {
      const parentMsg = await Message.findOne({
        _id: replyTo,
        conversationId: conversation._id,
        isDeleted: { $ne: true },
      }).select("_id");

      if (parentMsg) {
        validReplyTo = parentMsg._id;
      }
    }

    const updateResult = await Message.updateMany(
      {
        conversationId: conversation._id,
        senderId: receiverId,
        read: false,
      },
      { $set: { read: true } }
    );

    if (updateResult.modifiedCount > 0) {
      emitMessagesRead(req, receiverId, senderId);
    }

    const rawContent = activeType === "text" ? content : content || undefined;
    const encryptedContent = rawContent ? encryptText(rawContent) : undefined;

    const newMessage = new Message({
      conversationId: conversation._id,
      senderId,
      content: encryptedContent,
      attachment: uploadedAttachmentUrl,
      fileName:
        activeType === "document" ? fileName || req.file?.originalname : undefined,
      messageType: activeType,
      voiceDuration: activeType === "voice" ? Number(voiceDuration) || 0 : 0,
      replyTo: validReplyTo,
    });

    conversation.lastMessage = newMessage._id;

    await Promise.all([conversation.save(), newMessage.save()]);

    if (newMessage.replyTo) {
      await newMessage.populate({
        path: "replyTo",
        select: "content messageType attachment fileName senderId isDeleted",
        populate: { path: "senderId", select: "firstName lastName" },
      });
    }

    const rawObj = newMessage.toObject();
    const messagePayload = {
      ...rawObj,
      _id: String(newMessage._id),
      conversationId: String(newMessage.conversationId),
      senderId: String(newMessage.senderId),
      content: rawObj.content ? decryptText(rawObj.content) : rawObj.content,
      replyTo: rawObj.replyTo
        ? {
          ...rawObj.replyTo,
          _id: String(rawObj.replyTo._id),
          content: rawObj.replyTo.content
            ? decryptText(rawObj.replyTo.content)
            : rawObj.replyTo.content,
        }
        : null,
    };

    const io = req.app.get("io");
    if (io) {
      const receiverSocketIds = getReceiverSocketIds(String(receiverId));
      if (receiverSocketIds && receiverSocketIds.length > 0) {
        receiverSocketIds.forEach((socketId) => {
          io.to(socketId).emit("newMessage", messagePayload);
        });
      }
    }

    return res.status(201).json({ success: true, message: messagePayload });
  } catch (error) {
    console.error("Error in sendMessage controller:", error.message);
    next(error);
  }
};

export const getMessages = async (req, res, next) => {
  try {
    const { id: userToChatId } = req.params;
    const senderId = req.user._id;

    if (!mongoose.Types.ObjectId.isValid(userToChatId)) {
      return res.status(400).json({ success: false, message: "Invalid user ID." });
    }

    const conversation = await Conversation.findOne({
      participants: { $all: [senderId, userToChatId], $size: 2 },
    })
      .select("_id clearedBy")
      .lean();

    if (!conversation) {
      return res.status(200).json({ success: true, messages: [] });
    }

    const clearEntry = conversation.clearedBy?.find(
      (entry) => String(entry.userId) === String(senderId)
    );

    const messageQuery = {
      conversationId: conversation._id,
      isDeleted: { $ne: true },
      ...(clearEntry?.clearedAt && {
        createdAt: { $gt: new Date(clearEntry.clearedAt) },
      }),
    };

    const updateResult = await Message.updateMany(
      {
        conversationId: conversation._id,
        senderId: userToChatId,
        read: false,
      },
      { $set: { read: true } }
    );

    if (updateResult.modifiedCount > 0) {
      emitMessagesRead(req, userToChatId, senderId);
    }

    const messages = await Message.find(messageQuery)
      .populate({
        path: "replyTo",
        select: "content messageType attachment fileName senderId isDeleted",
        populate: { path: "senderId", select: "firstName lastName" },
      })
      .sort({ createdAt: 1 })
      .lean();

    const decryptedMessages = messages.map((msg) => {
      let formattedReplyTo = null;
      if (msg.replyTo) {
        formattedReplyTo = msg.replyTo.isDeleted
          ? {
            ...msg.replyTo,
            content: "This message was deleted",
            attachment: null,
          }
          : {
            ...msg.replyTo,
            content: msg.replyTo.content
              ? decryptText(msg.replyTo.content)
              : msg.replyTo.content,
          };
      }

      return {
        ...msg,
        content: msg.content ? decryptText(msg.content) : msg.content,
        replyTo: formattedReplyTo,
      };
    });

    return res.status(200).json({
      success: true,
      messages: decryptedMessages,
    });
  } catch (error) {
    console.error("Error in getMessages controller:", error.message);
    next(error);
  }
};

export const getConversations = async (req, res, next) => {
  try {
    const currentUserId = req.user._id;

    const conversations = await Conversation.find({
      participants: currentUserId,
    })
      .populate({
        path: "participants",
        select: "firstName lastName profilePicture",
      })
      .populate({
        path: "lastMessage",
        select: "content attachment messageType fileName senderId createdAt isDeleted",
      })
      .sort({ updatedAt: -1 })
      .lean();

    const formattedConversations = await Promise.all(
      conversations.map(async (conversation) => {
        const otherUser = conversation.participants.find(
          (participant) => String(participant._id) !== String(currentUserId)
        );

        const unreadCount = await Message.countDocuments({
          conversationId: conversation._id,
          senderId: { $ne: currentUserId },
          read: false,
          isDeleted: { $ne: true },
        });

        const clearEntry = conversation.clearedBy?.find(
          (entry) => String(entry.userId) === String(currentUserId)
        );

        const isLastMessageHidden =
          !conversation.lastMessage ||
          conversation.lastMessage.isDeleted ||
          (clearEntry?.clearedAt &&
            conversation.lastMessage?.createdAt &&
            new Date(conversation.lastMessage.createdAt) <=
              new Date(clearEntry.clearedAt));

        const visibleLastMessage = isLastMessageHidden
          ? null
          : conversation.lastMessage;

        let previewText = "No messages yet";
        if (visibleLastMessage) {
          const decryptedContent = visibleLastMessage.content
            ? decryptText(visibleLastMessage.content)
            : "";

          if (visibleLastMessage.messageType === "image") {
            previewText = "📷 Photo message";
          } else if (visibleLastMessage.messageType === "voice") {
            previewText = "🎙️ Voice note";
          } else if (visibleLastMessage.messageType === "document") {
            previewText = `📄 ${visibleLastMessage.fileName || "Document"}`;
          } else if (decryptedContent.startsWith("[MEME]|")) {
            previewText = "😄 Meme";
          } else {
            previewText = decryptedContent;
          }
        }

        return {
          _id: conversation._id,
          user: {
            _id: otherUser?._id,
            firstName: otherUser?.firstName || "Unknown User",
            lastName: otherUser?.lastName || "Unknown User",
            profilePicture: otherUser?.profilePicture || null,
          },
          lastMessage: visibleLastMessage
            ? {
                content: previewText,
                createdAt: visibleLastMessage.createdAt,
                senderId: visibleLastMessage.senderId,
              }
            : null,
          unreadCount,
        };
      })
    );

    return res.status(200).json({
      success: true,
      conversations: formattedConversations,
    });
  } catch (error) {
    console.error("Error in getConversations controller:", error.message);
    next(error);
  }
};


export const deleteMessage = async (req, res, next) => {
  try {
    const { messageId } = req.params;
    const userId = req.user._id;

    if (!mongoose.Types.ObjectId.isValid(messageId)) {
      return res.status(400).json({ success: false, message: "Invalid message ID." });
    }

    const message = await Message.findById(messageId);
    if (!message) {
      return res.status(404).json({ success: false, message: "Message not found." });
    }

    if (String(message.senderId) !== String(userId)) {
      return res
        .status(403)
        .json({ success: false, message: "You can only delete your own messages." });
    }

    // Soft-delete so admins can still review flagged evidence
    message.isDeleted = true;
    message.deletedAt = new Date();
    await message.save();

    const conversation = await Conversation.findById(message.conversationId);

    if (conversation && String(conversation.lastMessage) === String(messageId)) {
      const previousMsg = await Message.findOne({
        conversationId: conversation._id,
        isDeleted: { $ne: true },
      }).sort({ createdAt: -1 });

      conversation.lastMessage = previousMsg ? previousMsg._id : null;
      await conversation.save();
    }

    const io = req.app.get("io");
    if (io && conversation) {
      const receiverId = conversation.participants.find(
        (p) => String(p) !== String(userId)
      );
      if (receiverId) {
        const receiverSocketIds = getReceiverSocketIds(receiverId);
        receiverSocketIds.forEach((socketId) => {
          io.to(socketId).emit("messageDeleted", {
            messageId: String(messageId),
            senderId: String(userId),
          });
        });
      }
    }

    return res.status(200).json({ success: true, messageId });
  } catch (error) {
    console.error("Error in deleteMessage controller:", error.message);
    next(error);
  }
};

export const markMessagesAsRead = async (req, res, next) => {
  try {
    const { id: senderId } = req.params;
    const readerId = req.user._id;

    if (!mongoose.Types.ObjectId.isValid(senderId)) {
      return res.status(400).json({ success: false, message: "Invalid sender ID." });
    }

    const conversation = await Conversation.findOne({
      participants: { $all: [readerId, senderId], $size: 2 },
    }).select("_id");

    if (!conversation) {
      return res.status(200).json({ success: true, modifiedCount: 0 });
    }

    const updateResult = await Message.updateMany(
      {
        conversationId: conversation._id,
        senderId,
        read: false,
      },
      { $set: { read: true } }
    );

    if (updateResult.modifiedCount > 0) {
      emitMessagesRead(req, senderId, readerId);
    }

    return res.status(200).json({
      success: true,
      modifiedCount: updateResult.modifiedCount,
    });
  } catch (error) {
    console.error("Error in markMessagesAsRead controller:", error.message);
    next(error);
  }
};

export const clearChat = async (req, res, next) => {
  try {
    const { id: targetUserId } = req.params;
    const currentUserId = req.user._id;

    if (!mongoose.Types.ObjectId.isValid(targetUserId)) {
      return res.status(400).json({ success: false, message: "Invalid user ID." });
    }

    const conversation = await Conversation.findOne({
      participants: { $all: [currentUserId, targetUserId], $size: 2 },
    });

    if (!conversation) {
      return res.status(200).json({
        success: true,
        message: "Chat cleared successfully.",
      });
    }

    // Soft-clear for currentUserId only so evidence remains available for admin review
    const now = new Date();
    const existingClear = conversation.clearedBy?.find(
      (entry) => String(entry.userId) === String(currentUserId)
    );

    if (existingClear) {
      existingClear.clearedAt = now;
    } else {
      conversation.clearedBy.push({
        userId: currentUserId,
        clearedAt: now,
      });
    }

    const [, updateResult] = await Promise.all([
      conversation.save(),
      Message.updateMany(
        {
          conversationId: conversation._id,
          senderId: targetUserId,
          read: false,
        },
        { $set: { read: true } }
      ),
    ]);

    if (updateResult.modifiedCount > 0) {
      emitMessagesRead(req, targetUserId, currentUserId);
    }

    return res.status(200).json({
      success: true,
      message: "Conversation cleared successfully.",
    });
  } catch (error) {
    console.error("Error in clearChat controller:", error.message);
    next(error);
  }
};

export const getAdminConversationMessages = async (req, res, next) => {
  try {
    if (req.user?.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Admin access required to inspect conversation logs.",
      });
    }

    const { conversationId, userAId, userBId } = req.query;

    let conversation = null;

    if (conversationId) {
      if (!mongoose.Types.ObjectId.isValid(conversationId)) {
        return res
          .status(400)
          .json({ success: false, message: "Invalid conversationId." });
      }
      conversation = await Conversation.findById(conversationId)
        .populate("participants", "firstName lastName email phone profilePicture role")
        .lean();
    } else if (userAId && userBId) {
      if (
        !mongoose.Types.ObjectId.isValid(userAId) ||
        !mongoose.Types.ObjectId.isValid(userBId)
      ) {
        return res
          .status(400)
          .json({ success: false, message: "Invalid participant user IDs." });
      }
      conversation = await Conversation.findOne({
        participants: { $all: [userAId, userBId], $size: 2 },
      })
        .populate("participants", "firstName lastName email phone profilePicture role")
        .lean();
    } else {
      return res.status(400).json({
        success: false,
        message: "Provide either conversationId or both userAId and userBId.",
      });
    }

    if (!conversation) {
      return res.status(200).json({
        success: true,
        conversation: null,
        messages: [],
      });
    }

    // Fetch ALL messages without filtering out isDeleted or clearedAt
    const messages = await Message.find({
      conversationId: conversation._id,
    })
      .populate("senderId", "firstName lastName email profilePicture")
      .populate({
        path: "replyTo",
        select: "content messageType attachment fileName senderId isDeleted deletedAt",
        populate: { path: "senderId", select: "firstName lastName" },
      })
      .sort({ createdAt: 1 })
      .lean();

    const decryptedMessages = messages.map((msg) => ({
      ...msg,
      content: msg.content ? decryptText(msg.content) : msg.content,
      replyTo: msg.replyTo
        ? {
          ...msg.replyTo,
          content: msg.replyTo.content
            ? decryptText(msg.replyTo.content)
            : msg.replyTo.content,
        }
        : null,
    }));

    return res.status(200).json({
      success: true,
      conversation: {
        _id: conversation._id,
        participants: conversation.participants,
        clearedBy: conversation.clearedBy || [],
        createdAt: conversation.createdAt,
        updatedAt: conversation.updatedAt,
      },
      totalMessages: decryptedMessages.length,
      deletedCount: decryptedMessages.filter((m) => m.isDeleted).length,
      messages: decryptedMessages,
    });
  } catch (error) {
    console.error("Error in getAdminConversationMessages controller:", error.message);
    next(error);
  }
};




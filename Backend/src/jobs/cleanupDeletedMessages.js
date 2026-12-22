import cloudinary from "../config/cloudinary.js";
import Conversation from "../models/conversation.model.js";
import Message from "../models/message.model.js";
import { Report } from "../models/report.model.js";

const RETENTION_DAYS = 90;
const DAY_IN_MS = 24 * 60 * 60 * 1000;

const getCloudinaryPublicId = (url, isRaw = false) => {
  if (!url) return null;
  try {
    const parts = url.split("/upload/");
    if (parts.length < 2) return null;

    const publicIdWithExtension = parts[1].replace(/^v\d+\//, "");
    if (isRaw) return publicIdWithExtension;

    const lastDotIndex = publicIdWithExtension.lastIndexOf(".");
    return lastDotIndex !== -1
      ? publicIdWithExtension.substring(0, lastDotIndex)
      : publicIdWithExtension;
  } catch {
    return null;
  }
};

export const purgeExpiredDeletedMessages = async () => {
  const cutoffDate = new Date(Date.now() - RETENTION_DAYS * DAY_IN_MS);

  try {
    // 1. Find all users involved in open safety reports ('pending' or 'under_review')
    const openReports = await Report.find({
      status: { $in: ["pending", "under_review"] },
    })
      .select("reporterId reportedUserId targetType targetId")
      .lean();

    const protectedUserIds = new Set();
    for (const rep of openReports) {
      if (rep.reporterId) protectedUserIds.add(String(rep.reporterId));
      if (rep.reportedUserId) protectedUserIds.add(String(rep.reportedUserId));
      if (rep.targetType === "User" && rep.targetId) {
        protectedUserIds.add(String(rep.targetId));
      }
    }

    // 2. Find conversations involving any protected user so their evidence is preserved
    let protectedConversationIds = [];
    if (protectedUserIds.size > 0) {
      const protectedConvos = await Conversation.find({
        participants: { $in: Array.from(protectedUserIds) },
      })
        .select("_id")
        .lean();

      protectedConversationIds = protectedConvos.map((c) => c._id);
    }

    const convoExclusionFilter =
      protectedConversationIds.length > 0
        ? { conversationId: { $nin: protectedConversationIds } }
        : {};

    // 3A. Find individually soft-deleted messages older than 90 days
    const expiredDeletedMessages = await Message.find({
      isDeleted: true,
      deletedAt: { $ne: null, $lte: cutoffDate },
      ...convoExclusionFilter,
    })
      .select("_id attachment messageType")
      .lean();

    // 3B. Find conversations where BOTH participants have cleared the chat
    //     and the older clearedAt timestamp is at least 90 days ago
    const mutuallyClearedConvos = await Conversation.find({
      "clearedBy.1": { $exists: true },
      ...(protectedConversationIds.length > 0 && {
        _id: { $nin: protectedConversationIds },
      }),
    })
      .select("_id participants clearedBy")
      .lean();

    const expiredClearedMessages = [];
    for (const convo of mutuallyClearedConvos) {
      const participantIds = (convo.participants || []).map((id) => String(id));
      if (participantIds.length < 2) continue;

      const clearTimestamps = participantIds
        .map((pid) => {
          const entry = convo.clearedBy?.find(
            (c) => String(c.userId) === pid && c.clearedAt
          );
          return entry ? new Date(entry.clearedAt).getTime() : null;
        })
        .filter((ts) => ts !== null);

      // Only purge messages cleared by ALL participants
      if (clearTimestamps.length < participantIds.length) continue;

      // Messages created on or before the earliest clearedAt were cleared by both users
      const mutualClearTime = Math.min(...clearTimestamps);
      if (mutualClearTime > cutoffDate.getTime()) continue;

      const msgs = await Message.find({
        conversationId: convo._id,
        createdAt: { $lte: new Date(mutualClearTime) },
      })
        .select("_id attachment messageType")
        .lean();

      expiredClearedMessages.push(...msgs);
    }

    // 4. Deduplicate message IDs across both cleanup sources
    const messageMap = new Map();
    for (const msg of [...expiredDeletedMessages, ...expiredClearedMessages]) {
      messageMap.set(String(msg._id), msg);
    }

    const messagesToPurge = Array.from(messageMap.values());
    if (messagesToPurge.length === 0) {
      return { purgedCount: 0 };
    }

    // 5. Delete attached Cloudinary media files in parallel
    const mediaMessages = messagesToPurge.filter((m) => Boolean(m.attachment));
    if (mediaMessages.length > 0) {
      await Promise.allSettled(
        mediaMessages.map((msg) => {
          const isRaw = msg.messageType === "document";
          const publicId = getCloudinaryPublicId(msg.attachment, isRaw);
          if (!publicId) return Promise.resolve();

          const resourceType =
            msg.messageType === "voice"
              ? "video"
              : isRaw
                ? "raw"
                : "image";

          return cloudinary.uploader.destroy(publicId, {
            resource_type: resourceType,
          });
        })
      );
    }

    // 6. Permanently delete expired records from MongoDB
    const expiredIds = messagesToPurge.map((m) => m._id);
    const deleteResult = await Message.deleteMany({
      _id: { $in: expiredIds },
    });

    console.log(
      `[Chat Cleanup] Purged ${deleteResult.deletedCount} expired messages (${expiredDeletedMessages.length} soft-deleted, ${expiredClearedMessages.length} mutually cleared) older than ${RETENTION_DAYS} days.`
    );

    return { purgedCount: deleteResult.deletedCount };
  } catch (error) {
    console.error("[Chat Cleanup] Failed to purge expired messages:", error.message);
    return { purgedCount: 0, error: error.message };
  }
};

export const startDeletedMessagesCleanupJob = () => {
  const startupTimer = setTimeout(() => {
    purgeExpiredDeletedMessages();
  }, 15_000);
  startupTimer.unref?.();

  const interval = setInterval(() => {
    purgeExpiredDeletedMessages();
  }, DAY_IN_MS);
  interval.unref?.();
};

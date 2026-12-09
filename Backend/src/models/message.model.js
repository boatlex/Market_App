import mongoose from "mongoose";

const messageSchema = new mongoose.Schema({
  conversationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Conversation",
    required: true
  },
  senderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  content: {
    type: String,
    trim: true
  },
  attachment: {
    type: String,
    trim: true
  },
  fileName: {
    type: String,
    trim: true
  },
  messageType: {
    type: String,
    enum: ["text", "image", "voice", "document"],
    default: "text",
    required: true
  },
  voiceDuration: {
    type: Number,
    default: 0
  },
  read: { type: Boolean, default: false },
  replyTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Message",
    default: null
  },
}, { timestamps: true });

const Message = mongoose.model("Message", messageSchema);
export default Message;

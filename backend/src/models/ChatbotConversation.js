import mongoose from "mongoose";

const chatbotConversationSchema = new mongoose.Schema(
  {
    sessionId: {
      type: String,
      required: true,
      index: true,
      trim: true,
    },
    title: {
      type: String,
      default: "New space",
      trim: true,
    },
    lastMessage: {
      type: String,
      default: "",
    },
    lastMessageAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

chatbotConversationSchema.index({ sessionId: 1, updatedAt: -1 });

const ChatbotConversation =
  mongoose.models.ChatbotConversation ||
  mongoose.model("ChatbotConversation", chatbotConversationSchema);

export default ChatbotConversation;

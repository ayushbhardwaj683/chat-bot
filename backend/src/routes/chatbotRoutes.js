import express from "express";
import {
  createChatbotConversation,
  deleteChatbotConversation,
  getChatbotConversations,
  getChatbotMessages,
  sendChatbotMessage,
} from "../controllers/chatbotController.js";

const router = express.Router();

router.post("/message", sendChatbotMessage);
router.post("/conversations", createChatbotConversation);
router.get("/conversations/:sessionId", getChatbotConversations);
router.delete("/conversations/:conversationId", deleteChatbotConversation);
router.get("/messages/:sessionId", getChatbotMessages);

export default router;

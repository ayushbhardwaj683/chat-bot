import { v4 as uuidv4 } from "uuid";
import ChatbotConversation from "../models/ChatbotConversation.js";
import Message from "../models/Message.js";
import { uploadDataUrl } from "../utils/cloudinary.js";

const MAX_FILE_SIZE = 50 * 1024 * 1024;
const DEFAULT_CONVERSATION_TITLE = "New space";
const DEFAULT_WELCOME_MESSAGE =
  "Hello! I'm Dr. Jii: Ai Assistant. How can I assist you today? You can ask me about medical information, appointments, or general questions.";

const fillerPhrases = [
  "i am",
  "i'm",
  "im",
  "i have",
  "i feel",
  "i am feeling",
  "i am suffering from",
  "please help me with",
  "can you help me with",
  "help me with",
  "tell me about",
  "how do i",
  "what should i do about",
];

const keywordTitlePatterns = [
  {
    match: /(fever|temperature).*(cough|cold)|(?:cough|cold).*(fever|temperature)/i,
    title: "Fever and Cough",
  },
  {
    match: /(cold|cough|throat|flu)/i,
    title: "Cold and Flu Symptoms",
  },
  {
    match: /(headache|migraine)/i,
    title: "Headache Concern",
  },
  {
    match: /(stomach|abdomen|gastric|vomit|nausea|diarrhea)/i,
    title: "Stomach Issue",
  },
  {
    match: /(skin|rash|itch|allergy)/i,
    title: "Skin Allergy Concern",
  },
  {
    match: /(stress|anxiety|panic|mental)/i,
    title: "Stress and Anxiety",
  },
  {
    match: /(appointment|book|schedule|consultation)/i,
    title: "Appointment Help",
  },
  {
    match: /(medicine|medication|tablet|dose)/i,
    title: "Medication Guidance",
  },
];

const toTitleCase = (value) =>
  value.replace(/\b\w/g, (char) => char.toUpperCase());

const sanitizeTopic = (value) =>
  (value || "")
    .replace(/[^\w\s]/g, " ")
    .replace(/\b(the|a|an|about|for|of|to|me|please)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const buildTopicTitle = (topic, suffix) => {
  const normalizedTopic = sanitizeTopic(topic);
  if (!normalizedTopic) {
    return null;
  }
  return `${toTitleCase(normalizedTopic)} ${suffix}`.trim();
};

const shouldRefreshTitle = (title) => {
  if (!title) {
    return true;
  }

  const normalizedTitle = title.trim().toLowerCase();
  return (
    normalizedTitle === DEFAULT_CONVERSATION_TITLE.toLowerCase() ||
    /^(what|how|can|should|tell|give|do|is|are)\b/.test(normalizedTitle)
  );
};

const summarizeConversationTitle = (
  message,
  fallback = DEFAULT_CONVERSATION_TITLE
) => {
  const normalizedMessage = (message || "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

  if (!normalizedMessage) {
    return fallback;
  }

  for (const { match, title } of keywordTitlePatterns) {
    if (match.test(normalizedMessage)) {
      return title;
    }
  }

  const symptomTopic =
    normalizedMessage.match(/symptoms?\s+(?:of|for)\s+([a-z\s]+)/i) ||
    normalizedMessage.match(/what are the symptoms of\s+([a-z\s]+)/i);
  if (symptomTopic?.[1]) {
    return buildTopicTitle(symptomTopic[1], "Symptoms") || fallback;
  }

  const treatmentTopic = normalizedMessage.match(
    /treatment\s+(?:of|for)\s+([a-z\s]+)/i
  );
  if (treatmentTopic?.[1]) {
    return buildTopicTitle(treatmentTopic[1], "Treatment") || fallback;
  }

  const causeTopic = normalizedMessage.match(
    /causes?\s+(?:of|for)\s+([a-z\s]+)/i
  );
  if (causeTopic?.[1]) {
    return buildTopicTitle(causeTopic[1], "Causes") || fallback;
  }

  const aboutTopic =
    normalizedMessage.match(/(?:tell me about|what is|information on)\s+([a-z\s]+)/i) ||
    normalizedMessage.match(/([a-z\s]+)\s+information/i);
  if (aboutTopic?.[1]) {
    return buildTopicTitle(aboutTopic[1], "Overview") || fallback;
  }

  let summaryBase = normalizedMessage;

  for (const phrase of fillerPhrases) {
    if (summaryBase.startsWith(`${phrase} `)) {
      summaryBase = summaryBase.slice(phrase.length).trim();
      break;
    }
  }

  summaryBase = summaryBase
    .replace(/[^\w\s]/g, " ")
    .replace(/\b(and|with|from|that|this|past|been|have|having|feel|feeling|about)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!summaryBase) {
    return fallback;
  }

  const words = summaryBase.split(" ").filter(Boolean).slice(0, 4);
  if (!words.length) {
    return fallback;
  }

  return toTitleCase(words.join(" "));
};

const buildAssistantResponse = (message) => {
  const trimmedMessage = (message || "").trim();

  if (!trimmedMessage) {
    return "I can help with general health guidance, appointments, and follow-up questions. Please tell me what you would like help with.";
  }

  const normalizedMessage = trimmedMessage.toLowerCase();

  if (
    normalizedMessage.includes("chest pain") ||
    normalizedMessage.includes("trouble breathing") ||
    normalizedMessage.includes("difficulty breathing") ||
    normalizedMessage.includes("stroke") ||
    normalizedMessage.includes("bleeding")
  ) {
    return "If this is severe chest pain, trouble breathing, stroke symptoms, or heavy bleeding, please seek emergency medical care immediately. For non-emergency concerns, share the symptoms, when they started, and any medicines already taken.";
  }

  if (
    normalizedMessage.includes("fever") ||
    normalizedMessage.includes("cold") ||
    normalizedMessage.includes("cough")
  ) {
    return "For fever, cold, or cough, monitor temperature, stay hydrated, rest, and watch for red flags like breathing difficulty, confusion, dehydration, or symptoms lasting several days. If you tell me the age, temperature, and symptom duration, I can guide the next steps.";
  }

  if (
    normalizedMessage.includes("appointment") ||
    normalizedMessage.includes("book") ||
    normalizedMessage.includes("schedule")
  ) {
    return "I can help you prepare for an appointment. Tell me the specialty you need, the main concern, and whether this is urgent, and I will suggest what information to keep ready.";
  }

  if (
    normalizedMessage.includes("medicine") ||
    normalizedMessage.includes("medication") ||
    normalizedMessage.includes("tablet")
  ) {
    return "Please avoid starting or stopping prescription medicines based only on chat advice. Share the medicine name, dose, why it was prescribed, and any side effects, and I will help with general guidance.";
  }

  return `I can help with general medical guidance, but I am not a substitute for a doctor. Based on what you shared about "${trimmedMessage}", tell me the symptoms, how long this has been happening, your age, and any medicines or conditions you already have so I can guide you better.`;
};

const buildAttachmentAcknowledgement = (fileName) =>
  `I received your report${fileName ? ` "${fileName}"` : ""}. Please share what you would like me to help review, such as symptoms, test values, or the main concern.`;

const resolveSessionId = (req) =>
  req.body?.sessionId || req.params?.sessionId || req.query?.sessionId;

const getRequestBaseUrl = (req) => {
  const publicBaseUrl = process.env.PUBLIC_APP_URL || process.env.PUBLIC_BASE_URL;
  if (publicBaseUrl) {
    return publicBaseUrl.replace(/\/$/, "");
  }

  return `${req.protocol}://${req.get("host")}`;
};

const uploadAttachmentIfPresent = async ({
  req,
  image,
  fileName,
  fileSize,
}) => {
  if (!image) {
    return null;
  }

  if (fileSize && fileSize > MAX_FILE_SIZE) {
    throw new Error(`File size exceeds maximum limit of ${MAX_FILE_SIZE / 1024 / 1024}MB`);
  }

  const safeFileName = fileName
    ? `${uuidv4()}_${fileName}`
    : `${uuidv4()}_attachment`;

  return uploadDataUrl(image, safeFileName, getRequestBaseUrl(req));
};

const getConversationForSession = async (conversationId, sessionId) => {
  if (!conversationId) {
    return null;
  }

  return ChatbotConversation.findOne({
    _id: conversationId,
    sessionId,
  });
};

const upsertConversationMetadata = async (conversation, message, fallbackLabel) => {
  const normalizedLastMessage =
    (message || "").trim() || fallbackLabel || "Attachment";
  const nextTitle =
    !conversation.title || shouldRefreshTitle(conversation.title)
      ? summarizeConversationTitle(message, conversation.title || DEFAULT_CONVERSATION_TITLE)
      : conversation.title;

  conversation.title = nextTitle || DEFAULT_CONVERSATION_TITLE;
  conversation.lastMessage = normalizedLastMessage;
  conversation.lastMessageAt = new Date();
  await conversation.save();
};

const createConversationWithWelcomeMessage = async (sessionId) => {
  const conversation = await ChatbotConversation.create({
    sessionId,
    title: DEFAULT_CONVERSATION_TITLE,
    lastMessage: DEFAULT_WELCOME_MESSAGE,
    lastMessageAt: new Date(),
  });

  await Message.create({
    sessionId,
    conversationId: conversation._id,
    role: "assistant",
    message: DEFAULT_WELCOME_MESSAGE,
  });

  return conversation;
};

export const createChatbotConversation = async (req, res) => {
  try {
    const sessionId = resolveSessionId(req);

    if (!sessionId) {
      return res.status(400).json({
        success: false,
        message: "sessionId is required",
      });
    }

    const conversation = await createConversationWithWelcomeMessage(sessionId);

    return res.status(201).json({
      success: true,
      conversation,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to create conversation",
    });
  }
};

export const getChatbotConversations = async (req, res) => {
  try {
    const sessionId = resolveSessionId(req);

    if (!sessionId) {
      return res.status(400).json({
        success: false,
        message: "sessionId is required",
      });
    }

    const conversations = await ChatbotConversation.find({ sessionId }).sort({
      updatedAt: -1,
      lastMessageAt: -1,
    });

    const normalizedConversations = await Promise.all(
      conversations.map(async (conversation) => {
        if (!shouldRefreshTitle(conversation.title)) {
          return conversation;
        }

        const firstUserMessage = await Message.findOne({
          conversationId: conversation._id,
          sessionId,
          role: "user",
        }).sort({ createdAt: 1 });

        if (!firstUserMessage?.message) {
          return conversation;
        }

        const refreshedTitle = summarizeConversationTitle(
          firstUserMessage.message,
          conversation.title || DEFAULT_CONVERSATION_TITLE
        );

        if (refreshedTitle && refreshedTitle !== conversation.title) {
          conversation.title = refreshedTitle;
          await conversation.save();
        }

        return conversation;
      })
    );

    return res.status(200).json({
      success: true,
      conversations: normalizedConversations,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch conversations",
    });
  }
};

export const deleteChatbotConversation = async (req, res) => {
  try {
    const sessionId = resolveSessionId(req);
    const { conversationId } = req.params;

    if (!sessionId) {
      return res.status(400).json({
        success: false,
        message: "sessionId is required",
      });
    }

    const conversation = await ChatbotConversation.findOne({
      _id: conversationId,
      sessionId,
    });

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found",
      });
    }

    await Message.deleteMany({
      conversationId: conversation._id,
      sessionId,
    });

    await ChatbotConversation.deleteOne({
      _id: conversation._id,
    });

    return res.status(200).json({
      success: true,
      message: "Conversation deleted successfully",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to delete conversation",
    });
  }
};

export const sendChatbotMessage = async (req, res) => {
  try {
    const sessionId = resolveSessionId(req);
    const { conversationId } = req.body;
    const {
      message = "",
      image = null,
      fileType = null,
      fileName = null,
      fileSize = null,
    } = req.body;

    if (!sessionId) {
      return res.status(400).json({
        success: false,
        message: "sessionId is required",
      });
    }

    const trimmedMessage = typeof message === "string" ? message.trim() : "";

    if (!trimmedMessage && !image) {
      return res.status(400).json({
        success: false,
        message: "Message or attachment is required",
      });
    }

    let conversation = await getConversationForSession(conversationId, sessionId);

    if (!conversation) {
      conversation = await ChatbotConversation.create({
        sessionId,
        title: summarizeConversationTitle(trimmedMessage, DEFAULT_CONVERSATION_TITLE),
        lastMessage: "",
        lastMessageAt: new Date(),
      });
    }

    let uploadedFileUrl = null;
    if (image) {
      uploadedFileUrl = await uploadAttachmentIfPresent({
        req,
        image,
        fileName,
        fileSize,
      });
    }

    const userMessage = await Message.create({
      sessionId,
      conversationId: conversation._id,
      role: "user",
      message: trimmedMessage,
      image: uploadedFileUrl,
      fileType,
      fileName,
      fileSize,
    });

    const botReply = trimmedMessage
      ? buildAssistantResponse(trimmedMessage)
      : buildAttachmentAcknowledgement(fileName);

    const botMessage = await Message.create({
      sessionId,
      conversationId: conversation._id,
      role: "assistant",
      message: botReply,
    });

    await upsertConversationMetadata(
      conversation,
      trimmedMessage,
      fileName || "Attachment"
    );

    return res.status(201).json({
      success: true,
      response: botReply,
      conversation,
      userMessage,
      botMessage,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to process chatbot message",
    });
  }
};

export const getChatbotMessages = async (req, res) => {
  try {
    const sessionId = resolveSessionId(req);
    const conversationId = req.query?.conversationId;

    if (!sessionId) {
      return res.status(400).json({
        success: false,
        message: "sessionId is required",
      });
    }

    let conversation = await getConversationForSession(conversationId, sessionId);

    if (!conversation) {
      conversation = await ChatbotConversation.findOne({ sessionId }).sort({
        updatedAt: -1,
        lastMessageAt: -1,
      });
    }

    if (!conversation) {
      return res.status(200).json({
        success: true,
        activeConversation: null,
        messages: [],
      });
    }

    const messages = await Message.find({
      sessionId,
      conversationId: conversation._id,
    }).sort({ createdAt: 1 });

    return res.status(200).json({
      success: true,
      activeConversation: conversation,
      messages,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch chatbot history",
    });
  }
};

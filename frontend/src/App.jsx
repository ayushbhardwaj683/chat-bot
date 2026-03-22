import { useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import { RiRobot2Line, RiRobot2Fill } from "react-icons/ri";
import { LuMessageSquarePlus, LuTrash2 } from "react-icons/lu";
import { BsArrowUpCircleFill, BsPaperclip } from "react-icons/bs";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:6060";
const SESSION_STORAGE_KEY = "standalone_chatbot_session_id";

const formatSidebarTime = (value) => {
  if (!value) return "";
  return new Date(value).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatBubbleTime = (value) => {
  if (!value) return "";
  return new Date(value).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
};

const getSessionId = () => {
  const existing = localStorage.getItem(SESSION_STORAGE_KEY);
  if (existing) {
    return existing;
  }

  const nextId =
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : `session-${Date.now()}`;
  localStorage.setItem(SESSION_STORAGE_KEY, nextId);
  return nextId;
};

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

const readFileAsDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

function App() {
  const [sessionId] = useState(() => getSessionId());
  const [conversations, setConversations] = useState([]);
  const [activeConversationId, setActiveConversationId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [sidebarLoading, setSidebarLoading] = useState(true);
  const [selectedFile, setSelectedFile] = useState(null);
  const fileInputRef = useRef(null);
  const messagesEndRef = useRef(null);

  const activeConversation = useMemo(
    () =>
      conversations.find(
        (conversation) => conversation._id === activeConversationId
      ) || null,
    [conversations, activeConversationId]
  );

  const scrollToBottom = () => {
    requestAnimationFrame(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    });
  };

  const loadConversations = async (nextConversationId = null) => {
    try {
      setSidebarLoading(true);
      const response = await api.get(`/api/chatbot/conversations/${sessionId}`);
      const nextConversations = response.data?.conversations || [];
      setConversations(nextConversations);

      if (nextConversationId) {
        setActiveConversationId(nextConversationId);
        return;
      }

      if (
        activeConversationId &&
        nextConversations.some(
          (conversation) => conversation._id === activeConversationId
        )
      ) {
        return;
      }

      setActiveConversationId(nextConversations[0]?._id || null);
    } catch (error) {
      toast.error("Unable to load spaces right now.");
    } finally {
      setSidebarLoading(false);
    }
  };

  const loadMessages = async (conversationId) => {
    if (!conversationId) {
      setMessages([]);
      return;
    }

    try {
      const response = await api.get(`/api/chatbot/messages/${sessionId}`, {
        params: { conversationId },
      });
      setMessages(response.data?.messages || []);
      scrollToBottom();
    } catch (error) {
      toast.error("Unable to load messages.");
    }
  };

  useEffect(() => {
    loadConversations();
  }, []);

  useEffect(() => {
    loadMessages(activeConversationId);
  }, [activeConversationId]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleCreateSpace = async () => {
    try {
      const response = await api.post("/api/chatbot/conversations", {
        sessionId,
        title: "New space",
      });
      const created = response.data?.conversation;
      if (!created?._id) {
        throw new Error("Conversation not created");
      }
      await loadConversations(created._id);
      setMessages([]);
    } catch (error) {
      toast.error("Unable to create a new space.");
    }
  };

  const handleDeleteSpace = async (event, conversationId) => {
    event.stopPropagation();

    try {
      await api.delete(`/api/chatbot/conversations/${conversationId}`, {
        params: { sessionId },
      });

      const remaining = conversations.filter(
        (conversation) => conversation._id !== conversationId
      );
      setConversations(remaining);

      if (activeConversationId === conversationId) {
        const nextActiveId = remaining[0]?._id || null;
        setActiveConversationId(nextActiveId);
        if (!nextActiveId) {
          setMessages([]);
        }
      }
    } catch (error) {
      toast.error("Unable to delete this space.");
    }
  };

  const handleSend = async () => {
    const trimmedInput = input.trim();
    if (!trimmedInput && !selectedFile) {
      return;
    }

    try {
      setLoading(true);

      let image = null;
      let fileName = null;
      let fileType = null;
      let fileSize = null;

      if (selectedFile) {
        image = await readFileAsDataUrl(selectedFile);
        fileName = selectedFile.name;
        fileType = selectedFile.type;
        fileSize = selectedFile.size;
      }

      const response = await api.post("/api/chatbot/message", {
        sessionId,
        conversationId: activeConversationId,
        message: trimmedInput,
        image,
        fileName,
        fileType,
        fileSize,
      });

      const conversation = response.data?.conversation;
      const userMessage = response.data?.userMessage;
      const botMessage = response.data?.botMessage;

      setInput("");
      setSelectedFile(null);

      if (conversation?._id) {
        setActiveConversationId(conversation._id);
      }

      setMessages((current) =>
        [...current, userMessage, botMessage].filter(Boolean)
      );

      await loadConversations(conversation?._id || activeConversationId);
    } catch (error) {
      toast.error(
        error.response?.data?.message || "AI assistant is unavailable right now."
      );
    } finally {
      setLoading(false);
    }
  };

  const onFileChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }
    setSelectedFile(file);
  };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="sidebar-brand-icon">
            <RiRobot2Fill />
          </div>
          <div>
            <h1>Dr. Jii AI</h1>
            <p>Standalone chatbot</p>
          </div>
        </div>

        <button className="new-space-button" onClick={handleCreateSpace}>
          <LuMessageSquarePlus />
          <span>New space</span>
        </button>

        <div className="spaces-header">My Spaces</div>

        <div className="spaces-list">
          {sidebarLoading ? (
            <div className="sidebar-empty">Loading spaces...</div>
          ) : conversations.length === 0 ? (
            <div className="sidebar-empty">No spaces yet. Create one to begin.</div>
          ) : (
            conversations.map((conversation) => (
              <button
                key={conversation._id}
                className={`space-row ${
                  conversation._id === activeConversationId ? "active" : ""
                }`}
                onClick={() => setActiveConversationId(conversation._id)}
              >
                <div className="space-icon">
                  <RiRobot2Line />
                </div>
                <div className="space-content">
                  <div className="space-topline">
                    <div className="space-title">{conversation.title}</div>
                    <div className="space-time">
                      {formatSidebarTime(conversation.lastMessageAt)}
                    </div>
                  </div>
                  <div className="space-preview">
                    {conversation.lastMessage || "Start a new AI conversation"}
                  </div>
                </div>
                <div className="space-actions">
                  <span
                    className="delete-space-button"
                    onClick={(event) => handleDeleteSpace(event, conversation._id)}
                    role="button"
                    tabIndex={0}
                  >
                    <LuTrash2 />
                  </span>
                </div>
              </button>
            ))
          )}
        </div>
      </aside>

      <main className="chat-panel">
        <div className="chat-header">
          <div className="chat-header-avatar">
            <RiRobot2Fill />
          </div>
          <div>
            <h2>{activeConversation?.title || "Dr. Jii AI Assistant"}</h2>
            <p>Ask about symptoms, appointments, medication, or general care.</p>
          </div>
        </div>

        <div className="message-container">
          {messages.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">
                <RiRobot2Fill />
              </div>
              <h3>Start a conversation</h3>
              <p>Your saved spaces and message history will appear here.</p>
            </div>
          ) : (
            messages.map((message) => {
              const isBot = message.role === "assistant";
              return (
                <div
                  key={message._id}
                  className={`message-group ${isBot ? "received" : "sent"}`}
                >
                  <div
                    className={`message ${
                      isBot ? "received-message bot-message" : "sent-message"
                    }`}
                  >
                    {isBot && (
                      <div className="message-sender">
                        <span>Dr. Jii</span>
                        <span className="ai-badge">AI Assistant</span>
                      </div>
                    )}
                    {message.message ? (
                      <p className="message-text">{message.message}</p>
                    ) : null}
                    {message.image ? (
                      <a
                        href={message.image}
                        target="_blank"
                        rel="noreferrer"
                        className="attachment-link"
                      >
                        {message.fileName || "Open attachment"}
                      </a>
                    ) : null}
                  </div>
                  <div className="message-status">
                    <span className="message-timestamp">
                      {formatBubbleTime(message.createdAt)}
                    </span>
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {selectedFile ? (
          <div className="selected-file">
            <span>{selectedFile.name}</span>
            <button onClick={() => setSelectedFile(null)}>Remove</button>
          </div>
        ) : null}

        <div className="input-container">
          <button
            className="icon-button"
            type="button"
            onClick={() => fileInputRef.current?.click()}
          >
            <BsPaperclip />
          </button>
          <input
            ref={fileInputRef}
            type="file"
            className="hidden-input"
            onChange={onFileChange}
          />
          <input
            className="input"
            placeholder="Type a message..."
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                handleSend();
              }
            }}
          />
          <button
            className="send-button"
            type="button"
            onClick={handleSend}
            disabled={loading}
          >
            <BsArrowUpCircleFill />
          </button>
        </div>
      </main>
    </div>
  );
}

export default App;

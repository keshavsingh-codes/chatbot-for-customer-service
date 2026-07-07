import React, { useState, useEffect, useRef } from 'react';
import { MessageSquare, Send, X, ThumbsUp, ThumbsDown, User, Bot, AlertTriangle } from 'lucide-react';
import api from '../../api/client';
import './ChatWidget.css';

// Simple UUID generator for sessions
function generateSessionId() {
  return 'sess_' + Math.random().toString(36).substr(2, 9);
}

export function ChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [sessionId, setSessionId] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [escalated, setEscalated] = useState(false);
  const [feedbackGiven, setFeedbackGiven] = useState({}); // { messageId: 1 | -1 }

  const messagesEndRef = useRef(null);

  // Initialize Session ID
  useEffect(() => {
    let sid = localStorage.getItem('chatbot_session_id');
    if (!sid) {
      sid = generateSessionId();
      localStorage.setItem('chatbot_session_id', sid);
    }
    setSessionId(sid);
  }, []);

  // Fetch Message History on open/init
  useEffect(() => {
    if (sessionId && isOpen) {
      api.getHistory(sessionId)
        .then(data => {
          setMessages(data);
          // Check if already escalated
          const lastMsg = data[data.length - 1];
          if (data.some(m => m.predicted_intent === 'human_handoff')) {
            setEscalated(true);
          }
        })
        .catch(err => console.error("Error fetching history:", err));
    }
  }, [sessionId, isOpen]);

  // Scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const handleSend = async (e, forcedText = null) => {
    e?.preventDefault();
    const textToSend = forcedText || inputText;
    if (!textToSend.trim()) return;

    if (!forcedText) setInputText('');

    // Append user message immediately
    const userTempId = Date.now();
    const userMsg = {
      id: userTempId,
      sender: 'user',
      text: textToSend,
      timestamp: new Date().toISOString()
    };
    setMessages(prev => [...prev, userMsg]);
    setIsTyping(true);

    try {
      const response = await api.sendMessage(sessionId, textToSend);
      
      // Simulate slight typing latency for human feel
      setTimeout(() => {
        setIsTyping(false);
        const botMsg = {
          id: Date.now() + 1,
          sender: 'bot',
          text: response.reply,
          predicted_intent: response.intent,
          confidence_score: response.confidence,
          timestamp: new Date().toISOString(),
          quick_replies: response.quick_replies || []
        };
        setMessages(prev => [...prev, botMsg]);
        if (response.escalated) {
          setEscalated(true);
        }
      }, 1000);

    } catch (err) {
      console.error(err);
      setIsTyping(false);
      setMessages(prev => [...prev, {
        id: Date.now() + 1,
        sender: 'bot',
        text: "Sorry, I am having trouble connecting to the server. Please try again.",
        timestamp: new Date().toISOString()
      }]);
    }
  };

  const handleFeedback = async (msgId, rating) => {
    if (feedbackGiven[msgId]) return; // Feedback already submitted
    try {
      await api.submitFeedback(msgId, rating);
      setFeedbackGiven(prev => ({ ...prev, [msgId]: rating }));
      // Update local message list
      setMessages(prev => prev.map(m => m.id === msgId ? { ...m, feedback: rating } : m));
    } catch (err) {
      console.error("Failed to submit feedback:", err);
    }
  };

  return (
    <div className="chat-widget-container">
      {/* Floating Toggle Button */}
      {!isOpen && (
        <button className="chat-trigger-btn" onClick={() => setIsOpen(true)}>
          <MessageSquare size={24} />
          <span className="pulse-indicator"></span>
        </button>
      )}

      {/* Main Chat Container */}
      {isOpen && (
        <div className="chat-window">
          {/* Header */}
          <div className="chat-header">
            <div className="bot-info">
              <div className="avatar-container">
                <Bot size={20} className="bot-icon" />
                <span className="active-dot"></span>
              </div>
              <div>
                <h4>Support System</h4>
                <p>{escalated ? "Escalating to Human Agent" : "Online Support Agent"}</p>
              </div>
            </div>
            <button className="close-btn" onClick={() => setIsOpen(false)}>
              <X size={18} />
            </button>
          </div>

          {/* Messages Wrapper */}
          <div className="chat-messages">
            {messages.length === 0 && (
              <div className="empty-chat-state">
                <Bot size={40} className="empty-icon" />
                <p>Hello! I am your virtual assistant. Ask me about tracking, returns, cancelation, or payments.</p>
                <div className="starter-prompts">
                  <button onClick={(e) => handleSend(e, "Hi, I want to track my order")}>Track Order</button>
                  <button onClick={(e) => handleSend(e, "What is the return policy?")}>Return Policy</button>
                  <button onClick={(e) => handleSend(e, "Talk to human representative")}>Talk to Agent</button>
                </div>
              </div>
            )}

            {messages.map((msg, index) => (
              <div key={msg.id || index} className={`message-row ${msg.sender === 'user' ? 'user-row' : 'bot-row'}`}>
                <div className="avatar">
                  {msg.sender === 'user' ? <User size={14} /> : <Bot size={14} />}
                </div>
                <div className="message-bubble-wrapper">
                  <div className="message-bubble">
                    <p>{msg.text}</p>
                  </div>
                  
                  {/* Bot feedback (thumbs up/down) */}
                  {msg.sender === 'bot' && !escalated && (
                    <div className="message-meta">
                      <span className="timestamp">
                        {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                      <div className="feedback-actions">
                        <button 
                          className={`feedback-btn ${feedbackGiven[msg.id] === 1 || msg.feedback === 1 ? 'liked' : ''}`}
                          onClick={() => handleFeedback(msg.id, 1)}
                        >
                          <ThumbsUp size={12} />
                        </button>
                        <button 
                          className={`feedback-btn ${feedbackGiven[msg.id] === -1 || msg.feedback === -1 ? 'disliked' : ''}`}
                          onClick={() => handleFeedback(msg.id, -1)}
                        >
                          <ThumbsDown size={12} />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {/* Typing Indicator */}
            {isTyping && (
              <div className="message-row bot-row">
                <div className="avatar"><Bot size={14} /></div>
                <div className="message-bubble typing-bubble">
                  <span className="dot"></span>
                  <span className="dot"></span>
                  <span className="dot"></span>
                </div>
              </div>
            )}

            {/* Quick replies suggestions */}
            {!isTyping && messages.length > 0 && messages[messages.length - 1]?.sender === 'bot' && messages[messages.length - 1]?.quick_replies?.length > 0 && (
              <div className="quick-replies-list">
                {messages[messages.length - 1].quick_replies.map((reply, i) => (
                  <button key={i} className="quick-reply-chip" onClick={(e) => handleSend(e, reply)}>
                    {reply}
                  </button>
                ))}
              </div>
            )}

            {/* Escalation active banner */}
            {escalated && (
              <div className="escalated-banner">
                <AlertTriangle size={14} className="warning-icon" />
                <span>Ticket pending. Agent joining session shortly.</span>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input Box */}
          <form className="chat-input-form" onSubmit={handleSend}>
            <input
              type="text"
              placeholder={escalated ? "Agent connecting..." : "Type your query here..."}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              disabled={isTyping}
            />
            <button type="submit" disabled={!inputText.trim() || isTyping}>
              <Send size={16} />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
export default ChatWidget;

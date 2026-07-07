import React, { useState, useEffect, useRef } from 'react';
import { Send, ThumbsUp, ThumbsDown, User, Bot, AlertTriangle, RefreshCw, Trash2, HelpCircle, MessageSquare } from 'lucide-react';
import api from '../../api/client';
import './ChatInterface.css';

// Simple UUID generator for sessions
function generateSessionId() {
  return 'sess_' + Math.random().toString(36).substr(2, 9);
}

export function ChatInterface() {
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

  // Fetch Message History
  useEffect(() => {
    if (sessionId) {
      api.getHistory(sessionId)
        .then(data => {
          setMessages(data);
          // Check if already escalated
          if (data.some(m => m.predicted_intent === 'human_handoff')) {
            setEscalated(true);
          }
        })
        .catch(err => console.error("Error fetching history:", err));
    }
  }, [sessionId]);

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
    const userMsg = {
      id: Date.now(),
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
      }, 800);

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
    if (feedbackGiven[msgId]) return;
    try {
      await api.submitFeedback(msgId, rating);
      setFeedbackGiven(prev => ({ ...prev, [msgId]: rating }));
      setMessages(prev => prev.map(m => m.id === msgId ? { ...m, feedback: rating } : m));
    } catch (err) {
      console.error("Failed to submit feedback:", err);
    }
  };

  const handleResetChat = () => {
    if (window.confirm("Are you sure you want to clear current chat session and start a new one?")) {
      const newSid = generateSessionId();
      localStorage.setItem('chatbot_session_id', newSid);
      setSessionId(newSid);
      setMessages([]);
      setEscalated(false);
      setFeedbackGiven({});
    }
  };

  return (
    <div className="chat-interface-container">
      {/* Sidebar Panel */}
      <aside className="chat-sidebar">
        <div className="sidebar-brand">
          <MessageSquare className="logo-icon-chat" />
          <span>Support Center</span>
        </div>

        <div className="sidebar-info">
          <h4>AI Assistant</h4>
          <p>Online & ready to help you with order tracking, returns, cancelation, refunds, payments, and account inquiries.</p>
        </div>

        <div className="quick-help-menu">
          <h5>Quick Queries</h5>
          <button onClick={(e) => handleSend(e, "Track my order")}>Track Order Status</button>
          <button onClick={(e) => handleSend(e, "What is your return policy?")}>Check Return Policy</button>
          <button onClick={(e) => handleSend(e, "I want to speak with a human agent")}>Connect to Human Agent</button>
        </div>

        <button className="reset-chat-btn" onClick={handleResetChat}>
          <Trash2 size={16} />
          <span>Clear & Reset Chat</span>
        </button>
      </aside>

      {/* Main Chat Stream */}
      <main className="chat-main-area">
        {/* Chat Window Header */}
        <header className="chat-main-header">
          <div className="bot-status-container">
            <div className="avatar-status">
              <Bot size={20} />
              <span className="online-dot"></span>
            </div>
            <div>
              <h3>Support Chatbot</h3>
              <p>{escalated ? "Escalating to Customer Representative..." : "Automated AI Support - Online"}</p>
            </div>
          </div>
        </header>

        {/* Message Log */}
        <div className="chat-message-log">
          {messages.length === 0 ? (
            <div className="chat-empty-view">
              <Bot size={48} className="chat-empty-icon" />
              <h2>How can I help you today?</h2>
              <p>Ask a question about your order, shipment tracking, returns, or payment transactions.</p>
              
              <div className="chat-starter-grid">
                <button className="starter-card" onClick={(e) => handleSend(e, "Hi, I need to track my order package")}>
                  <h4>Track Shipment</h4>
                  <p>Check the live status of your order</p>
                </button>
                <button className="starter-card" onClick={(e) => handleSend(e, "What is your refund policy?")}>
                  <h4>Refund & Returns</h4>
                  <p>Learn how to return items and get refunded</p>
                </button>
                <button className="starter-card" onClick={(e) => handleSend(e, "My payment failed at checkout")}>
                  <h4>Payment Decline</h4>
                  <p>Resolve checkout card transactions issues</p>
                </button>
                <button className="starter-card" onClick={(e) => handleSend(e, "Connect me to a real person")}>
                  <h4>Talk to Representative</h4>
                  <p>Escalate transaction issues to human support</p>
                </button>
              </div>
            </div>
          ) : (
            <div className="message-list-wrapper">
              {messages.map((msg, index) => (
                <div key={msg.id || index} className={`chat-msg-row ${msg.sender === 'user' ? 'user-row' : 'bot-row'}`}>
                  <div className="chat-avatar">
                    {msg.sender === 'user' ? <User size={14} /> : <Bot size={14} />}
                  </div>
                  
                  <div className="chat-bubble-container">
                    <div className="chat-msg-bubble">
                      <p>{msg.text}</p>
                    </div>

                    {msg.sender === 'bot' && !escalated && (
                      <div className="chat-msg-meta">
                        <span className="chat-timestamp">
                          {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                        <div className="chat-feedback-actions">
                          <button 
                            className={`chat-feedback-btn ${feedbackGiven[msg.id] === 1 || msg.feedback === 1 ? 'liked' : ''}`}
                            onClick={() => handleFeedback(msg.id, 1)}
                            title="Helpful response"
                          >
                            <ThumbsUp size={12} />
                          </button>
                          <button 
                            className={`chat-feedback-btn ${feedbackGiven[msg.id] === -1 || msg.feedback === -1 ? 'disliked' : ''}`}
                            onClick={() => handleFeedback(msg.id, -1)}
                            title="Unhelpful response"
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
                <div className="chat-msg-row bot-row">
                  <div className="chat-avatar"><Bot size={14} /></div>
                  <div className="chat-bubble-container">
                    <div className="chat-msg-bubble typing-bubble">
                      <span className="dot"></span>
                      <span className="dot"></span>
                      <span className="dot"></span>
                    </div>
                  </div>
                </div>
              )}

              {/* Quick Replies chips */}
              {!isTyping && messages.length > 0 && messages[messages.length - 1]?.sender === 'bot' && messages[messages.length - 1]?.quick_replies?.length > 0 && (
                <div className="chat-quick-replies">
                  {messages[messages.length - 1].quick_replies.map((reply, i) => (
                    <button key={i} className="chat-reply-chip" onClick={(e) => handleSend(e, reply)}>
                      {reply}
                    </button>
                  ))}
                </div>
              )}

              {/* Escalation Pending Banner */}
              {escalated && (
                <div className="chat-escalated-alert">
                  <AlertTriangle size={16} />
                  <span>Your request has been escalated. A customer support representative will join this chat session shortly.</span>
                </div>
              )}
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Footer Area */}
        <footer className="chat-input-footer">
          <form className="chat-input-form-full" onSubmit={handleSend}>
            <input
              type="text"
              placeholder={escalated ? "An agent will connect soon..." : "Ask the support bot a query..."}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              disabled={isTyping}
            />
            <button type="submit" disabled={!inputText.trim() || isTyping}>
              <Send size={16} />
            </button>
          </form>
          <p className="chat-disclaimer">ShopSphere Support Bot may collect diagnostic parameters. You can reset your session anytime.</p>
        </footer>
      </main>
    </div>
  );
}

export default ChatInterface;

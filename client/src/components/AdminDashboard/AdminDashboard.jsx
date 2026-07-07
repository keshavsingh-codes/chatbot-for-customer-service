import React, { useState, useEffect } from 'react';
import { BarChart3, Database, MessageSquare, RefreshCw, Plus, Trash2, Edit3, Check, HelpCircle, Eye } from 'lucide-react';
import api from '../../api/client';
import './AdminDashboard.css';

export function AdminDashboard({ onBackToStore }) {
  const [activeTab, setActiveTab] = useState('analytics');
  const [analytics, setAnalytics] = useState(null);
  const [intents, setIntents] = useState([]);
  const [escalations, setEscalations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [retraining, setRetraining] = useState(false);

  // Modals / Form states
  const [selectedEscalation, setSelectedEscalation] = useState(null);
  const [showIntentModal, setShowIntentModal] = useState(false);
  const [editingIntent, setEditingIntent] = useState(null);
  
  // Intent form fields
  const [intentName, setIntentName] = useState('');
  const [intentDesc, setIntentDesc] = useState('');
  const [phrasesText, setPhrasesText] = useState('');
  const [responsesText, setResponsesText] = useState('');

  // Fetch data
  const fetchData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'analytics') {
        const data = await api.getAnalytics();
        setAnalytics(data);
      } else if (activeTab === 'intents') {
        const data = await api.getIntents();
        setIntents(data);
      } else if (activeTab === 'escalations') {
        const data = await api.getEscalations();
        setEscalations(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  const handleRetrain = async () => {
    setRetraining(true);
    try {
      await api.triggerRetrain();
      alert("Retraining triggered! The model is rebuilding in the background.");
    } catch (err) {
      alert("Retraining failed: " + err.message);
    } finally {
      setRetraining(false);
    }
  };

  const handleOpenIntentModal = (intent = null) => {
    if (intent) {
      setEditingIntent(intent);
      setIntentName(intent.name);
      setIntentDesc(intent.description || '');
      setPhrasesText(intent.phrases.map(p => p.phrase).join('\n'));
      setResponsesText(intent.responses.map(r => r.response_text).join('\n'));
    } else {
      setEditingIntent(null);
      setIntentName('');
      setIntentDesc('');
      setPhrasesText('');
      setResponsesText('');
    }
    setShowIntentModal(true);
  };

  const handleSaveIntent = async (e) => {
    e.preventDefault();
    const payload = {
      name: intentName.trim(),
      description: intentDesc.trim(),
      phrases: phrasesText.split('\n').map(p => p.trim()).filter(Boolean),
      responses: responsesText.split('\n').map(r => r.trim()).filter(Boolean)
    };

    if (!payload.name || payload.phrases.length === 0 || payload.responses.length === 0) {
      alert("Intent name, phrases, and responses are required.");
      return;
    }

    try {
      if (editingIntent) {
        await api.updateIntent(editingIntent.id, payload);
      } else {
        await api.createIntent(payload);
      }
      setShowIntentModal(false);
      fetchData();
    } catch (err) {
      alert("Error saving intent: " + err.message);
    }
  };

  const handleDeleteIntent = async (id) => {
    if (!confirm("Are you sure you want to delete this intent?")) return;
    try {
      await api.deleteIntent(id);
      fetchData();
    } catch (err) {
      alert("Error deleting intent: " + err.message);
    }
  };

  const handleResolveEscalation = async (id) => {
    try {
      await api.resolveEscalation(id, 'resolved');
      setSelectedEscalation(null);
      fetchData();
    } catch (err) {
      alert("Error resolving ticket: " + err.message);
    }
  };

  return (
    <div className="admin-dashboard-container">
      {/* Sidebar Panel */}
      <div className="admin-sidebar">
        <div className="sidebar-brand">
          <h3>Chatbot Console</h3>
          <span className="badge">v1.0</span>
        </div>

        {onBackToStore && (
          <button className="back-store-btn" onClick={onBackToStore} style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            background: 'rgba(255, 255, 255, 0.03)',
            border: '1px solid var(--border-color)',
            color: 'var(--text-main)',
            padding: '8px 12px',
            borderRadius: '8px',
            fontSize: '12px',
            cursor: 'pointer',
            marginBottom: '16px',
            width: '100%',
            transition: 'var(--transition-smooth)'
          }}>
            <span>&larr; Back to Shop</span>
          </button>
        )}
        
        <nav className="sidebar-nav">
          <button className={`nav-item ${activeTab === 'analytics' ? 'active' : ''}`} onClick={() => setActiveTab('analytics')}>
            <BarChart3 size={18} />
            <span>Analytics</span>
          </button>
          <button className={`nav-item ${activeTab === 'intents' ? 'active' : ''}`} onClick={() => setActiveTab('intents')}>
            <Database size={18} />
            <span>Intent Manager</span>
          </button>
          <button className={`nav-item ${activeTab === 'escalations' ? 'active' : ''}`} onClick={() => setActiveTab('escalations')}>
            <MessageSquare size={18} />
            <span>Escalations</span>
          </button>
        </nav>

        <button className="retrain-btn" onClick={handleRetrain} disabled={retraining}>
          <RefreshCw size={16} className={retraining ? 'spin' : ''} />
          <span>Retrain Model</span>
        </button>
      </div>

      {/* Main Content Area */}
      <div className="admin-main">
        {loading ? (
          <div className="loading-state">
            <RefreshCw size={40} className="spin loading-icon" />
            <p>Fetching console logs and metrics...</p>
          </div>
        ) : (
          <div className="tab-content">
            
            {/* Analytics Tab */}
            {activeTab === 'analytics' && analytics && (
              <div className="analytics-view">
                <h2 className="section-title">System Metrics & KPIs</h2>
                
                {/* KPI Grid */}
                <div className="kpi-grid">
                  <div className="kpi-card">
                    <p className="kpi-label">Conversations</p>
                    <h3 className="kpi-value">{analytics.total_conversations}</h3>
                  </div>
                  <div className="kpi-card">
                    <p className="kpi-label">Fallback Rate</p>
                    <h3 className="kpi-value warning">{analytics.fallback_rate}%</h3>
                  </div>
                  <div className="kpi-card">
                    <p className="kpi-label">Avg Confidence</p>
                    <h3 className="kpi-value primary">{analytics.avg_confidence}</h3>
                  </div>
                  <div className="kpi-card">
                    <p className="kpi-label">Escalation Rate</p>
                    <h3 className="kpi-value danger">{analytics.escalation_rate}%</h3>
                  </div>
                </div>

                {/* SVG Charts */}
                <div className="charts-grid">
                  {/* Daily Volume Line Chart */}
                  <div className="chart-card">
                    <h4>Daily Message Volume</h4>
                    <div className="svg-container">
                      <svg viewBox="0 0 500 200" className="line-chart">
                        {/* Grid lines */}
                        <line x1="40" y1="20" x2="480" y2="20" stroke="rgba(255,255,255,0.05)" />
                        <line x1="40" y1="80" x2="480" y2="80" stroke="rgba(255,255,255,0.05)" />
                        <line x1="40" y1="140" x2="480" y2="140" stroke="rgba(255,255,255,0.05)" />
                        
                        {/* Draw Line */}
                        {(() => {
                          const points = analytics.daily_volume.map((v, idx) => {
                            const x = 40 + (idx * (440 / (analytics.daily_volume.length - 1 || 1)));
                            const maxVal = Math.max(...analytics.daily_volume.map(d => d.messages), 10);
                            const y = 180 - (v.messages * (140 / maxVal));
                            return `${x},${y}`;
                          }).join(' ');

                          return (
                            <>
                              <polyline fill="none" stroke="var(--color-primary)" strokeWidth="3" points={points} />
                              {analytics.daily_volume.map((v, idx) => {
                                const x = 40 + (idx * (440 / (analytics.daily_volume.length - 1 || 1)));
                                const maxVal = Math.max(...analytics.daily_volume.map(d => d.messages), 10);
                                const y = 180 - (v.messages * (140 / maxVal));
                                return (
                                  <g key={idx}>
                                    <circle cx={x} cy={y} r="5" fill="var(--color-secondary)" />
                                    <text x={x} y={y - 10} fill="var(--text-main)" fontSize="10" textAnchor="middle">{v.messages}</text>
                                    <text x={x} y="195" fill="var(--text-muted)" fontSize="9" textAnchor="middle">{v.date.substring(5)}</text>
                                  </g>
                                );
                              })}
                            </>
                          );
                        })()}
                      </svg>
                    </div>
                  </div>

                  {/* Intent Breakdown Bar Chart */}
                  <div className="chart-card">
                    <h4>Top Intents Distribution</h4>
                    <div className="intent-bars">
                      {Object.entries(analytics.intent_distribution).length === 0 ? (
                        <p className="no-data">No classifier outputs recorded yet.</p>
                      ) : (
                        Object.entries(analytics.intent_distribution)
                          .sort((a, b) => b[1] - a[1])
                          .slice(0, 5)
                          .map(([intent, count], idx) => {
                            const total = Object.values(analytics.intent_distribution).reduce((sum, v) => sum + v, 0);
                            const pct = total > 0 ? (count / total) * 100 : 0;
                            return (
                              <div key={idx} className="bar-row">
                                <span className="bar-label">{intent}</span>
                                <div className="bar-wrapper">
                                  <div className="bar-fill" style={{ width: `${pct}%` }}></div>
                                </div>
                                <span className="bar-count">{count}</span>
                              </div>
                            );
                          })
                      )}
                    </div>
                  </div>

                  {/* Feedback Pie/Ratio representation */}
                  <div className="chart-card feedback-card">
                    <h4>Customer Satisfaction Ratio</h4>
                    <div className="feedback-ratio-bar">
                      {analytics.feedback_stats.positive === 0 && analytics.feedback_stats.negative === 0 ? (
                        <p className="no-data">No message ratings submitted yet.</p>
                      ) : (
                        (() => {
                          const pos = analytics.feedback_stats.positive;
                          const neg = analytics.feedback_stats.negative;
                          const total = pos + neg;
                          const posPct = (pos / total) * 100;
                          return (
                            <div className="ratio-container">
                              <div className="ratio-visual">
                                <div className="ratio-pos" style={{ width: `${posPct}%` }}></div>
                                <div className="ratio-neg" style={{ width: `${100 - posPct}%` }}></div>
                              </div>
                              <div className="ratio-labels">
                                <span className="label-pos">Positive: {pos} ({posPct.toFixed(0)}%)</span>
                                <span className="label-neg">Negative: {neg} ({(100 - posPct).toFixed(0)}%)</span>
                              </div>
                            </div>
                          );
                        })()
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Intent Manager Tab */}
            {activeTab === 'intents' && (
              <div className="intents-view">
                <div className="section-header">
                  <h2 className="section-title">Intent Configuration</h2>
                  <button className="add-intent-btn" onClick={() => handleOpenIntentModal()}>
                    <Plus size={16} />
                    <span>Create Intent</span>
                  </button>
                </div>

                <div className="intents-grid">
                  {intents.map(intent => (
                    <div key={intent.id} className="intent-card">
                      <div className="intent-card-header">
                        <h4>{intent.name}</h4>
                        <div className="intent-actions">
                          <button className="action-btn edit" onClick={() => handleOpenIntentModal(intent)}>
                            <Edit3 size={14} />
                          </button>
                          <button className="action-btn delete" onClick={() => handleDeleteIntent(intent.id)}>
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                      <p className="intent-desc">{intent.description || "No description provided."}</p>
                      <div className="intent-stats">
                        <span>{intent.phrases_count} Phrases</span>
                        <span>{intent.responses_count} Variants</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Escalations Queue Tab */}
            {activeTab === 'escalations' && (
              <div className="escalations-view">
                <h2 className="section-title">Active Support Drawer</h2>
                
                <div className="escalations-layout">
                  {/* Ticket List */}
                  <div className="tickets-list">
                    {escalations.length === 0 ? (
                      <div className="empty-tickets">
                        <Check size={40} className="success-icon" />
                        <p>All clear! No pending customer escalations.</p>
                      </div>
                    ) : (
                      escalations.map(ticket => (
                        <div 
                          key={ticket.id} 
                          className={`ticket-item ${ticket.status} ${selectedEscalation?.id === ticket.id ? 'selected' : ''}`}
                          onClick={() => setSelectedEscalation(ticket)}
                        >
                          <div className="ticket-item-header">
                            <span className="session-lbl">ID: {ticket.session_id}</span>
                            <span className={`status-badge ${ticket.status}`}>{ticket.status}</span>
                          </div>
                          <p className="ticket-reason">{ticket.reason}</p>
                          <span className="ticket-time">{new Date(ticket.created_at).toLocaleTimeString()}</span>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Selected Transcript Drawer */}
                  <div className="ticket-drawer">
                    {selectedEscalation ? (
                      <div className="drawer-inner">
                        <div className="drawer-header">
                          <div>
                            <h4>Conversation Log ({selectedEscalation.session_id})</h4>
                            <p>Reason: {selectedEscalation.reason}</p>
                          </div>
                          {selectedEscalation.status === 'pending' && (
                            <button className="resolve-ticket-btn" onClick={() => handleResolveEscalation(selectedEscalation.id)}>
                              <Check size={14} />
                              <span>Resolve Ticket</span>
                            </button>
                          )}
                        </div>

                        {/* Masked transcript view */}
                        <div className="transcript-box">
                          {selectedEscalation.transcript.map(msg => (
                            <div key={msg.id} className={`transcript-bubble ${msg.sender}`}>
                              <span className="sender-lbl">{msg.sender.toUpperCase()}</span>
                              {/* Simple PII Masking layout visual indicators */}
                              <p>
                                {msg.text
                                  .replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g, '[EMAIL_MASKED]')
                                  .replace(/\b(?:ORD|#)-?\d{5,10}\b/gi, '[ORDER_ID_MASKED]')}
                              </p>
                              <span className="msg-time">{new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="empty-drawer">
                        <HelpCircle size={40} className="help-icon" />
                        <p>Select an escalation ticket to inspect conversation history.</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

          </div>
        )}
      </div>

      {/* Create / Edit Intent Modal overlay */}
      {showIntentModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3>{editingIntent ? 'Edit Intent Configuration' : 'Create New Intent'}</h3>
            <form onSubmit={handleSaveIntent}>
              <div className="form-group">
                <label>Intent Identifier (e.g. shipping_delay)</label>
                <input 
                  type="text" 
                  value={intentName} 
                  onChange={(e) => setIntentName(e.target.value.toLowerCase().replace(/\s+/g, '_'))}
                  placeholder="lowercase_with_underscores"
                  disabled={!!editingIntent} 
                  required 
                />
              </div>

              <div className="form-group">
                <label>Description</label>
                <input 
                  type="text" 
                  value={intentDesc} 
                  onChange={(e) => setIntentDesc(e.target.value)} 
                  placeholder="What is the purpose of this intent?"
                />
              </div>

              <div className="form-group">
                <label>Training Phrases (one per line, min 10-15 recommended)</label>
                <textarea 
                  rows="6" 
                  value={phrasesText} 
                  onChange={(e) => setPhrasesText(e.target.value)}
                  placeholder="where is my order&#10;track order&#10;where is my package" 
                  required
                />
              </div>

              <div className="form-group">
                <label>Responses (one per line, random variant picked at runtime)</label>
                <textarea 
                  rows="4" 
                  value={responsesText} 
                  onChange={(e) => setResponsesText(e.target.value)}
                  placeholder="I can help with that. Please provide order ID.&#10;Let me find your package." 
                  required
                />
              </div>

              <div className="modal-actions">
                <button type="button" className="cancel-btn" onClick={() => setShowIntentModal(false)}>Cancel</button>
                <button type="submit" className="save-btn">Save Intent</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
export default AdminDashboard;

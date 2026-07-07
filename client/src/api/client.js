const BASE_URL = '/api';

async function request(url, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  };
  
  const response = await fetch(`${BASE_URL}${url}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.detail || `Request failed with status ${response.status}`);
  }

  return response.json();
}

export const api = {
  // Chat endpoints
  sendMessage: (sessionId, message) => 
    request('/chat/message', {
      method: 'POST',
      body: JSON.stringify({ session_id: sessionId, message })
    }),
    
  getHistory: (sessionId) => 
    request(`/chat/history/${sessionId}`),
    
  submitFeedback: (messageId, rating) => 
    request('/chat/feedback', {
      method: 'POST',
      body: JSON.stringify({ message_id: messageId, rating })
    }),

  // Admin endpoints
  getIntents: () => request('/admin/intents'),
  
  createIntent: (data) => 
    request('/admin/intents', {
      method: 'POST',
      body: JSON.stringify(data)
    }),
    
  updateIntent: (id, data) => 
    request(`/admin/intents/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    }),
    
  deleteIntent: (id) => 
    request(`/admin/intents/${id}`, {
      method: 'DELETE'
    }),
    
  triggerRetrain: () => 
    request('/admin/train', {
      method: 'POST'
    }),
    
  getAnalytics: () => request('/admin/analytics'),
  
  getEscalations: () => request('/admin/escalations'),
  
  resolveEscalation: (id, status, assignedAgent = 'Agent') => 
    request(`/admin/escalations/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ status, assigned_agent: assignedAgent })
    })
};
export default api;

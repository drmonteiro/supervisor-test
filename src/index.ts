import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { CONFIG } from './config';
import { orchestratorGraph } from './graph/graph';
import { ChatRequest } from './types';

const app = new Hono();

app.use('*', cors());


app.get('/api/health', (c) => {
  return c.json({ status: 'ok', supervisor: true });
});

app.get('/', (c) => {
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Euroconsumers AI - Supervisor Test</title>
    <style>
        body { font-family: system-ui, -apple-system, sans-serif; background: #f9fafb; display: flex; justify-content: center; margin: 0; padding: 20px; }
        .chat-container { width: 100%; max-width: 800px; background: white; border-radius: 12px; box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1); display: flex; flex-direction: column; overflow: hidden; height: 90vh; }
        .header { background: #1e3a8a; color: white; padding: 20px; text-align: center; font-weight: bold; font-size: 1.25rem; }
        .settings { padding: 15px 20px; background: #f3f4f6; border-bottom: 1px solid #e5e7eb; display: flex; gap: 15px; flex-wrap: wrap; }
        .settings select, .settings input { padding: 8px; border-radius: 6px; border: 1px solid #d1d5db; }
        .messages { flex-grow: 1; padding: 20px; overflow-y: auto; display: flex; flex-direction: column; gap: 15px; }
        .message { padding: 12px 16px; border-radius: 8px; max-width: 80%; line-height: 1.5; }
        .user-message { background: #dbeafe; color: #1e40af; align-self: flex-end; border-bottom-right-radius: 0; }
        .ai-message { background: #f3f4f6; color: #1f2937; align-self: flex-start; border-bottom-left-radius: 0; }
        .meta-info { font-size: 0.75rem; color: #6b7280; margin-top: 6px; }
        .input-area { padding: 20px; border-top: 1px solid #e5e7eb; display: flex; gap: 10px; background: white; }
        input[type="text"] { flex-grow: 1; padding: 12px; border: 1px solid #d1d5db; border-radius: 8px; outline: none; }
        input[type="text"]:focus { border-color: #3b82f6; box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1); }
        button { background: #1e3a8a; color: white; border: none; padding: 0 24px; border-radius: 8px; font-weight: 600; cursor: pointer; transition: background 0.2s; }
        button:hover { background: #1e40af; }
        button:disabled { background: #9ca3af; cursor: not-allowed; }
        .loading { align-self: center; color: #6b7280; font-style: italic; display: none; }
    </style>
</head>
<body>
    <div class="chat-container">
        <div class="header">LangGraph Supervisor Engine</div>
        <div class="settings">
            <select id="tenant">
                <option value="decoproteste">Deco Proteste (PT)</option>
                <option value="altroconsumo">Altroconsumo (IT)</option>
                <option value="testaankoop">Test Aankoop (NL)</option>
                <option value="testachats">Test Achats (FR)</option>
                <option value="ocu">OCU (ES)</option>
            </select>
            <select id="language">
                <option value="pt">Portuguese</option>
                <option value="it">Italian</option>
                <option value="nl">Dutch</option>
                <option value="fr">French</option>
                <option value="es">Spanish</option>
            </select>
        </div>
        <div class="messages" id="messages">
            <div class="message ai-message">Hello! I am the Euroconsumers AI Orchestrator. Ask me anything about products, consumer rights, or our internal services.</div>
        </div>
        <div class="loading" id="loading">The Supervisor is thinking and routing your request...</div>
        <form class="input-area" id="chat-form">
            <input type="text" id="query" placeholder="Type your message..." required autocomplete="off">
            <button type="submit" id="send-btn">Send</button>
        </form>
    </div>

    <script>
        const form = document.getElementById('chat-form');
        const input = document.getElementById('query');
        const messagesDiv = document.getElementById('messages');
        const loadingDiv = document.getElementById('loading');
        const tenantSelect = document.getElementById('tenant');
        const languageSelect = document.getElementById('language');
        const sendBtn = document.getElementById('send-btn');
        
        let conversationHistory = [];

        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const query = input.value.trim();
            if (!query) return;

            // Add user message to UI
            appendMessage(query, 'user-message');
            input.value = '';
            
            // Show loading
            loadingDiv.style.display = 'block';
            input.disabled = true;
            sendBtn.disabled = true;

            try {
                const response = await fetch('/api/orchestrator/chat', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        query,
                        tenant: tenantSelect.value,
                        language: languageSelect.value,
                        user_id: 'test-local-user',
                        conversation_history: conversationHistory
                    })
                });

                const data = await response.json();
                
                if (data.error) {
                    appendMessage('Error: ' + data.error, 'ai-message');
                } else {
                    // Create meta string showing what the supervisor did
                    const workersStr = data.metadata?.visited_workers?.length 
                        ? data.metadata.visited_workers.join(' ➔ ') 
                        : 'None (Direct Synthesis)';
                    const metaContent = \`Routed through: \${workersStr} | Hops: \${data.metadata?.total_hops}\`;
                    
                    appendMessage(data.answer, 'ai-message', metaContent);
                    
                    // Update history
                    conversationHistory.push({ role: 'user', content: query });
                    conversationHistory.push({ role: 'assistant', content: data.answer });
                }
            } catch (err) {
                appendMessage('Failed to connect to the server.', 'ai-message');
            } finally {
                loadingDiv.style.display = 'none';
                input.disabled = false;
                sendBtn.disabled = false;
                input.focus();
            }
        });

        function appendMessage(text, className, metaText = null) {
            const msgEl = document.createElement('div');
            msgEl.className = \`message \${className}\`;
            
            // Simple markdown-ish parsing for bold and line breaks
            let formattedText = text
                .replace(/\\n/g, '<br>')
                .replace(/\\*\\*(.*?)\\*\\*/g, '<strong>$1</strong>');
            
            msgEl.innerHTML = formattedText;
            
            if (metaText) {
                const metaEl = document.createElement('div');
                metaEl.className = 'meta-info';
                metaEl.textContent = metaText;
                msgEl.appendChild(metaEl);
            }
            
            messagesDiv.appendChild(msgEl);
            messagesDiv.scrollTop = messagesDiv.scrollHeight;
        }
    </script>
</body>
</html>`;
  return c.html(html);
});

app.post('/api/orchestrator/chat', async (c) => {
  try {
    const body: ChatRequest = await c.req.json();
    
    const { 
      query, 
      user_id = 'default-user', 
      tenant, 
      language,
      conversation_history = [],
      thread_id = `thread-${Date.now()}`
    } = body;
    
    if (!query || !tenant || !language) {
      return c.json({ error: 'Missing required fields: query, tenant, language' }, 400);
    }

    // Prepare initial state map
    const initialState = {
      user_query: query,
      user_id,
      tenant,
      language,
      conversation_history,
      worker_results: {},
      visited_workers: [],
      current_hop: 0,
      execution_plan: [],
      next_action: 'end'
    };

    // Invoke the graph
    const finalState = await orchestratorGraph.invoke(
      initialState, 
      { configurable: { thread_id } }
    );

    return c.json({
      answer: finalState.final_answer,
      worker_results: finalState.worker_results,
      metadata: {
        visited_workers: finalState.visited_workers,
        total_hops: finalState.current_hop,
        thread_id
      }
    });
  } catch (error) {
    console.error('Orchestrator chat error:', error);
    return c.json({ error: 'Internal server error processing orchestrator chat' }, 500);
  }
});

console.log(`Starting LangGraph Supervisor on port ${CONFIG.PORT}...`);
serve({
  fetch: app.fetch,
  port: Number(CONFIG.PORT)
});

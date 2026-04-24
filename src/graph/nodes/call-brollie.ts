import { GraphState } from '../state';
import { CONFIG } from '../../config';
import { getWorkerToken } from '../../utils/auth';

export async function callBrollieNode(state: typeof GraphState.State) {
  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'X-Tenant': state.tenant,
    };

    const token = await getWorkerToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(CONFIG.WORKERS.BROLLIE_URL, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        messages: [
          ...state.conversation_history.map(m => ({ role: m.getType(), content: m.content })),
          { role: 'user', content: state.user_query }
        ],
        threadId: state.user_id + '-brollie', 
      }),
      signal: AbortSignal.timeout(60000), 
    });

    if (!response.ok) {
      throw new Error(`Brollie failed with HTTP ${response.status}`);
    }

    const jsonData = await response.json();
    const finalAnswer = jsonData.answer || 'Brollie did not return an answer.';

    return {
      worker_results: {
        brollie: {
          answer: finalAnswer,
        }
      }
    };
  } catch (error) {
    console.error('Call Brollie error:', error);
    return {
      worker_results: {
        brollie: { answer: 'Error: The Brollie articles specialist is currently unavailable.' }
      },
      error: `Brollie worker failed: ${error}`,
    };
  }
}

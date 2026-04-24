export interface Source {
  title?: string;
  url?: string;
  snippet?: string;
}

export interface WorkerResults {
  brollie?: { answer: string };
  tavily?: { answer: string; sources?: Source[] };
}

export interface ChatRequest {
  query: string;
  user_id?: string;
  tenant: string;
  language: string;
  conversation_history?: Array<{ role: 'user' | 'assistant' | 'system'; content: string }>;
  thread_id?: string;
}

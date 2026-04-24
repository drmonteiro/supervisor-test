import { Annotation } from '@langchain/langgraph';
import { BaseMessage } from '@langchain/core/messages';
import { WorkerResults } from '../types';

export const GraphState = Annotation.Root({
  user_query: Annotation<string>(),
  tenant: Annotation<string>(),
  language: Annotation<string>(),
  user_id: Annotation<string>(),
  conversation_history: Annotation<BaseMessage[]>({
    reducer: (state, update) => state.concat(update),
    default: () => [],
  }),
  
  worker_results: Annotation<WorkerResults>({
    reducer: (state, update) => ({ ...state, ...update }),
    default: () => ({}),
  }),
  
  next_action: Annotation<string>(),
  
  current_hop: Annotation<number>({
    reducer: (state, update) => (update === 0 ? 0 : state + update),
    default: () => 0,
  }),
  max_hops: Annotation<number>(),
  visited_workers: Annotation<string[]>({
    reducer: (state, update) => state.concat(update),
    default: () => [],
  }),
  final_answer: Annotation<string>(),
  
  // New flag to tell the synthesizer it must ask the user questions instead of trying to answer
  clarification_needed: Annotation<boolean>({
    reducer: (state, update) => update,
    default: () => false,
  })
});

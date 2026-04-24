import { GraphState } from './state';
import { END } from '@langchain/langgraph';

// Edge function after the Classifier Node
export function routeAfterClassifier(state: typeof GraphState.State) {
  if (state.clarification_needed) {
    // Skip the whole worker process, just ask questions directly
    return 'synthesizer';
  }
  
  if (state.next_action === 'call_brollie') return 'call_brollie';
  if (state.next_action === 'call_tavily') return 'call_tavily';
  
  return 'synthesizer';
}

// Edge function after Evaluator Node
export function routeAfterEvaluator(state: typeof GraphState.State) {
  if (state.next_action === 'synthesize') {
    return 'synthesizer';
  }

  // Very simple fallback logic, if evaluator wants to keep bouncing it can
  if (state.next_action === 'call_tavily') return 'call_tavily';
  if (state.next_action === 'call_brollie') return 'call_brollie';

  return 'synthesizer';
}

import { StateGraph, START, END, MemorySaver } from '@langchain/langgraph';
import { GraphState } from './state';
import { classifierNode } from './nodes/classifier';
import { callBrollieNode } from './nodes/call-brollie';
import { callTavilyNode } from './nodes/call-tavily';
import { evaluatorNode } from './nodes/evaluator';
import { synthesizerNode } from './nodes/synthesizer';
import { routeAfterClassifier, routeAfterEvaluator } from './edges';

const checkpointer = new MemorySaver();

const workflow = new StateGraph(GraphState)
  .addNode('classifier', classifierNode)
  .addNode('call_brollie', callBrollieNode)
  .addNode('call_tavily', callTavilyNode)
  .addNode('evaluator', evaluatorNode)
  .addNode('synthesizer', synthesizerNode)

  .addEdge(START, 'classifier')

  .addConditionalEdges('classifier', routeAfterClassifier, {
    synthesizer: 'synthesizer',
    call_brollie: 'call_brollie',
    call_tavily: 'call_tavily',
  })

  // All workers point back to the evaluator
  .addEdge('call_brollie', 'evaluator')
  .addEdge('call_tavily', 'evaluator')

  .addConditionalEdges('evaluator', routeAfterEvaluator, {
    synthesizer: 'synthesizer',
    call_brollie: 'call_brollie',
    call_tavily: 'call_tavily',
  })

  .addEdge('synthesizer', END);

export const orchestratorGraph = workflow.compile({ checkpointer });

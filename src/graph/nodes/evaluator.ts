import { getModel } from '../../utils/model';
import { z } from 'zod';
import { GraphState } from '../state';

// The evaluator expects the results of the tools and decides if we need more info or synthesize
const evaluatorSchema = z.object({
  next_action: z.enum(['synthesize', 'call_tavily', 'call_brollie']),
  reasoning: z.string().describe('Explanation for the routing decision'),
});

const systemPrompt = `És o Gestor de fluxos.
Leste os relatórios de pesquisa (do Brollie ou Tavily).
- Se os resultados contiverem informação suficiente para responder ao utilizador (mesmo que seja com os links de afiliados), escolhe 'synthesize'.
- Se o limite de saltos (max_hops) foi atingido, deves SEMPRE escolher 'synthesize'.`;

export async function evaluatorNode(state: typeof GraphState.State) {
  const model = getModel('strong').withStructuredOutput(evaluatorSchema);

  const resultsSummary = Object.entries(state.worker_results).map(([domain, data]) => {
    return `${domain.toUpperCase()} REPORT:\n${(data as any).answer}\nFontes/Produtos: ${JSON.stringify((data as any).sources || [])}`;
  }).join('\n\n');

  const prompt = [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: `Pergunta Original: ${state.user_query}\n\n${resultsSummary}` }
  ];

  try {
    const result = await model.invoke(prompt);
    const nextHop = state.current_hop + 1;
    const finalNextAction = nextHop >= state.max_hops ? 'synthesize' : result.next_action;

    return {
      next_action: finalNextAction,
      current_hop: nextHop,
      visited_workers: finalNextAction !== 'synthesize' ? [finalNextAction] : [],
    };
  } catch (error) {
    console.error('Evaluator error:', error);
    return {
      next_action: 'synthesize',
      current_hop: state.current_hop + 1,
      error: 'Evaluator failed to parse output.',
    };
  }
}

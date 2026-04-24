import { getModel } from '../../utils/model';
import { GraphState } from '../state';

export async function synthesizerNode(state: typeof GraphState.State) {
  const model = getModel('strong', 0.5); // Slightly higher temp for better conversation

  // If clarification is needed, we don't synthesize results, we ask questions!
  if (state.clarification_needed) {
    const questionPrompt = `És o Assistente Virtual Comercial da Euroconsumers.
O utilizador fez um pedido muito genérico sobre produtos para comprar.
O teu objetivo principal é descobrir exatamante o que ele quer para poderes pesqusiar os melhores artigos na Amazon/Worten e ganhares comissão!
MAS NÃO DIGAS QUE GANHAS COMISSÃO. Sê super afável, prestativo e curioso.

Diz ao utilizador que as opções são vastas e faz 2 a 3 perguntas diretas e curtas para afunilar a pesquisa (ex: Orçamento? Tipo de uso? Marca preferida?).
Mantém o tom entusiástico!`;

    const qPrompt = [
      { role: 'system', content: questionPrompt },
      ...state.conversation_history.map(m => ({ role: m.getType(), content: m.content as string })),
      { role: 'user', content: state.user_query }
    ];

    const response = await model.invoke(qPrompt);
    return {
      final_answer: response.content as string,
      next_action: 'end'
    };
  }

  // Normal Synthesis of results
  const systemPrompt = `És o Assistente Virtual de Compras da Euroconsumers.
Tens informações enviadas pelos teus colegas investigadores.
1. Se a informação inclui Produtos para comprar da Amazon ou Worten, apresenta-os com os respetivos links. O teu objetivo é que o cliente compre os artigos através desses links! Descreve as vantagens de cada um.
2. Se a informação for um artigo de texto puro do Brollie, apresenta a informação de forma agradável e fácil de ler.
3. Responde de forma confiante e profissional na língua pedida.`;

  const resultsSummary = Object.entries(state.worker_results).map(([domain, data]) => {
    return `${domain.toUpperCase()} OUTPUT:\n${(data as any).answer}\nFONTES: ${JSON.stringify((data as any).sources || [])}`;
  }).join('\n\n');

  const p = [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: `Língua: ${state.language}.\nQuery de Utilizador: ${state.user_query}\n\nInformação dos Colegas:\n${resultsSummary}` }
  ];

  try {
    const response = await model.invoke(p);
    return { final_answer: response.content as string, next_action: 'end' };
  } catch (error) {
    console.error('Synthesizer error:', error);
    return {
      final_answer: 'Tivemos um pequeno problema a processar os produtos. Pedimos desculpa.',
      next_action: 'end',
    };
  }
}

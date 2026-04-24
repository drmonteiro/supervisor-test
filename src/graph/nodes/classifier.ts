import { getModel } from '../../utils/model';
import { z } from 'zod';
import { GraphState } from '../state';

const classifierSchema = z.object({
  next_action: z.enum(['call_brollie', 'call_tavily', 'clarify']),
  reasoning: z.string().describe('Explicação para a decisão tomada.'),
});

const systemPrompt = `És o Cérebro de Classificação do Assistente de Compras Euroconsumers.

Tens 3 opções de encaminhamento, escolhe a correta para cada situação:

1. 'call_brollie': Usa APENAS se o utilizador quiser ler artigos, notícias, dicas, ou informação geral (especialmente no contexto Brasileiro/Brollie).
2. 'clarify': Usa OBRIGATORIAMENTE se o utilizador pedir uma recomendação de produto genérica ou muito subjetiva (Ex: "quero comprar umas sapatilhas", "qual o melhor telemóvel?"). Não deves tentar adivinhar: deves sempre escolher 'clarify' para forçar o sistema a perguntar o perfil do cliente, orçamento, uso, etc.
3. 'call_tavily': Usa APENAS se o utilizador quiser comprar um produto E JÁ TIVER DADO CRITÉRIOS SUFICIENTES para uma pesquisa na Amazon/Worten (Ex: "quero comprar uns asics nimbus tamanho 42", "mostra-me iphones 15 abaixo de 900 euros").

Sê muito rigoroso. Na dúvida sobre produtos, escolhe 'clarify'.`;

export async function classifierNode(state: typeof GraphState.State) {
  const model = getModel('fast').withStructuredOutput(classifierSchema);

  const prompt = [
    { role: 'system', content: systemPrompt },
    ...state.conversation_history.map(m => ({ role: m.getType(), content: m.content as string })),
    { role: 'user', content: state.user_query }
  ];

  try {
    const result = await model.invoke(prompt);
    
    return {
      next_action: result.next_action,
      // If we need clarification, we flag it so the synthesizer does the talking.
      clarification_needed: result.next_action === 'clarify',
    };
  } catch (error) {
    console.error('Classifier error:', error);
    return {
      next_action: 'call_brollie', // Fallback
      clarification_needed: false,
      error: 'Classifier failed to parse structured output.',
    };
  }
}

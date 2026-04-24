import { ChatOpenAI, AzureChatOpenAI } from '@langchain/openai';
import { CONFIG } from '../config';

export function getModel(type: 'fast' | 'strong', temperature: number = 0) {
  const isAzure = !!(CONFIG.LLM.AZURE.API_KEY && CONFIG.LLM.AZURE.ENDPOINT);

  if (isAzure) {
    return new AzureChatOpenAI({
      azureOpenAIApiKey: CONFIG.LLM.AZURE.API_KEY,
      azureOpenAIApiInstanceName: CONFIG.LLM.AZURE.ENDPOINT?.split('.')[0].replace('https://', ''),
      azureOpenAIApiDeploymentName: type === 'fast' ? CONFIG.LLM.AZURE.DEPLOYMENT_FAST : CONFIG.LLM.AZURE.DEPLOYMENT_STRONG,
      azureOpenAIApiVersion: CONFIG.LLM.AZURE.API_VERSION,
      temperature: temperature,
    });
  }

  return new ChatOpenAI({
    modelName: type === 'fast' ? CONFIG.LLM.FAST_MODEL : CONFIG.LLM.STRONG_MODEL,
    temperature: temperature,
  });
}

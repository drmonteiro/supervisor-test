import { GraphState } from '../state';
import { CONFIG } from '../../config';

export async function callTavilyNode(state: typeof GraphState.State) {
  try {
    const apiKey = CONFIG.EXTERNAL_SEARCH.TAVILY_API_KEY;
    if (!apiKey) {
      console.warn("No Tavily API Key provided. Set TAVILY_API_KEY in .env");
      return {
        worker_results: {
          tavily: { answer: "Tavily search is currently disabled because the API key is missing." }
        }
      };
    }

    // Force the search to focus on affiliate sites the user requested
    const externalQuery = `${state.user_query} site:amazon.es OR site:worten.pt`;

    const response = await fetch('https://api.tavily.com/search', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        api_key: apiKey,
        query: externalQuery,
        search_depth: "basic",
        max_results: 10,
        include_answer: true,
      }),
      signal: AbortSignal.timeout(30000), 
    });

    if (!response.ok) {
      throw new Error(`Tavily failed with HTTP ${response.status}`);
    }

    const data = await response.json();
    
    // Tavily usually returns { answer: "...", results: [{title, url, content}] }
    const answer = data.answer || "Aqui estão os resultados encontrados para a sua pesquisa.";
    const sources = data.results?.map((r: any) => ({
      title: r.title,
      url: r.url,
      snippet: r.content
    })) || [];

    return {
      worker_results: {
        tavily: {
          answer: answer,
          sources: sources
        }
      }
    };
  } catch (error) {
    console.error('Call Tavily error:', error);
    return {
      worker_results: {
        tavily: { answer: 'Ocorreu um erro ao tentar pesquisar produtos externos na Amazon/Worten.' }
      },
      error: `Tavily worker failed: ${error}`,
    };
  }
}

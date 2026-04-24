import { ConfidentialClientApplication } from '@azure/msal-node';
import { CONFIG } from '../config';

// Cache do token na memória do Node para não pedir um novo a cada mensagem
let cachedToken: string | null = null;
let tokenExpiration: number = 0;

export async function getWorkerToken(): Promise<string | undefined> {
  // 1. Se estivermos num modo onde passámos o token manual no .env, usamos esse
  if (CONFIG.WORKERS.STATIC_TOKEN) {
    return CONFIG.WORKERS.STATIC_TOKEN;
  }

  // 2. Se não temos a App configurada para MSAL, devolve undefined (usa tráfego livre)
  if (!CONFIG.AUTH.CLIENT_ID || (!CONFIG.AUTH.CLIENT_SECRET && !CONFIG.AUTH.CERT_THUMBPRINT)) {
    return undefined;
  }

  // 3. Se temos o token em cache e ele expira daqui a mais de 5 minutos, devolve esse!
  if (cachedToken && Date.now() < tokenExpiration - (5 * 60 * 1000)) {
    return cachedToken;
  }

  // 4. Vamos gerar um novo Token usando a Auth App Registration
  const cca = new ConfidentialClientApplication({
    auth: {
      clientId: CONFIG.AUTH.CLIENT_ID,
      authority: `https://login.microsoftonline.com/${CONFIG.AUTH.TENANT_ID}`,
      
      // Node.JS prefere Secrets. Se for usar certificado, seria: 
      // clientCertificate: { thumbprint: CONFIG.AUTH.CERT_THUMBPRINT, privateKey: CONFIG.AUTH.CERT_PRIVATE_KEY_PEM }
      clientSecret: CONFIG.AUTH.CLIENT_SECRET, 
    }
  });

  try {
    const response = await cca.acquireTokenByClientCredential({
      scopes: [CONFIG.AUTH.SCOPE || 'api://f9e55202-63c0-4821-9fc7-e38eb5bc3a08/.default'],
    });

    if (response?.accessToken) {
      cachedToken = response.accessToken;
      // expiresOn é devolvido em Data. Convertemos para timestamp (ms)
      tokenExpiration = response.expiresOn ? response.expiresOn.getTime() : Date.now() + 3500 * 1000;
      console.log('✅ Novo Token Azure MSAL gerado com sucesso! Expira em: ', response.expiresOn);
      return cachedToken;
    }
    
    throw new Error('Sem token devolvido');
  } catch (error) {
    console.error('❌ Erro a gerar o token no MSAL:', error);
    throw error;
  }
}

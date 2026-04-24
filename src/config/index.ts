import * as dotenv from 'dotenv';
dotenv.config();

export const CONFIG = {
  PORT: process.env.PORT || 3000,
  WORKERS: {
    BROLLIE_URL: process.env.BROLLIE_URL || 'http://localhost:4111/euroconsumers/chat/complete',
    STATIC_TOKEN: process.env.WORKER_AUTH_TOKEN, 
  },
  EXTERNAL_SEARCH: {
    TAVILY_API_KEY: process.env.TAVILY_API_KEY || '',
  },
  AUTH: {
    TENANT_ID: process.env.M365_TENANT_ID || 'f9e55202-63c0-4821-9fc7-e38eb5bc3a08',
    CLIENT_ID: process.env.M365_CLIENT_ID || '116e6d50-ffa7-41b4-9e29-7e5a05cb2ea7',
    CLIENT_SECRET: process.env.M365_CLIENT_SECRET,
    SCOPE: process.env.M365_SCOPE || 'api://f9e55202-63c0-4821-9fc7-e38eb5bc3a08/euroconsumers.tst.ai-team/.default',
    CERT_THUMBPRINT: process.env.M365_CERT_THUMBPRINT || 'B0962ACE305E72EF10B42972E850F6650',
    CERT_PRIVATE_KEY_PEM: process.env.M365_PRIVATE_KEY_PEM, 
  },
  LLM: {
    FAST_MODEL: process.env.FAST_MODEL || 'gpt-4o-mini',
    STRONG_MODEL: process.env.STRONG_MODEL || 'gpt-4o',
    AZURE: {
      API_KEY: process.env.AZURE_OPENAI_API_KEY,
      ENDPOINT: process.env.AZURE_OPENAI_ENDPOINT,
      API_VERSION: process.env.AZURE_OPENAI_API_VERSION || '2024-12-01-preview',
      DEPLOYMENT_FAST: process.env.AZURE_OPENAI_DEPLOYMENT_FAST || 'gpt-4.1-mini',
      DEPLOYMENT_STRONG: process.env.AZURE_OPENAI_DEPLOYMENT_STRONG || 'gpt-4.1-mini',
    }
  },
  MAX_HOPS: 3
};

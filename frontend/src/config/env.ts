export interface Env {
  API_URL: string;
  SOCKET_URL: string;
}

// Support Vite env variables, default to localhost:5000 in development
export const env: Env = {
  API_URL: (import.meta.env.VITE_API_URL as string) || 'http://localhost:5000',
  SOCKET_URL: (import.meta.env.VITE_SOCKET_URL as string) || 'http://localhost:5000',
};


import Constants from 'expo-constants';
import { Platform } from 'react-native';

const API_PORT = 8080;

function obterEnderecoApi(): string {
  const enderecoConfigurado =
    process.env.EXPO_PUBLIC_API_URL?.trim();

  if (enderecoConfigurado) {
    return enderecoConfigurado.replace(/\/+$/, '');
  }

  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined') {
      return `http://${window.location.hostname}:${API_PORT}/api`;
    }

    return `http://localhost:${API_PORT}/api`;
  }

  const hostUri = Constants.expoConfig?.hostUri;

  if (!hostUri) {
    // Permite que o aplicativo abra, mas a API
    // precisará de um endereço configurado.
    return `http://localhost:${API_PORT}/api`;
  }

  const host = hostUri.split(':')[0];

  // Quando o Expo estiver em túnel, localhost
  // não será o endereço correto da API no celular.
  if (
    host.includes('ngrok') ||
    host.includes('expo.dev') ||
    host.includes('exp.direct')
  ) {
    return `http://localhost:${API_PORT}/api`;
  }

  return `http://${host}:${API_PORT}/api`;
}

export const API_URL = obterEnderecoApi();
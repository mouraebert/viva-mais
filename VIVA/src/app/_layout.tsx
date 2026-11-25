
import {
  DarkTheme,
  DefaultTheme,
  Stack,
  ThemeProvider,
} from 'expo-router';

import { useEffect } from 'react';
import { useColorScheme } from 'react-native';

import {
  Nunito_400Regular,
  Nunito_500Medium,
  Nunito_600SemiBold,
  Nunito_700Bold,
  Nunito_800ExtraBold,
  Nunito_900Black,
  useFonts,
} from '@expo-google-fonts/nunito';

import * as SplashScreen from 'expo-splash-screen';

import { NotificacoesProvider } from '@/components/Notificacoes';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const colorScheme = useColorScheme();

  const [fontsLoaded] = useFonts({
    Nunito_400Regular,
    Nunito_500Medium,
    Nunito_600SemiBold,
    Nunito_700Bold,
    Nunito_800ExtraBold,
    Nunito_900Black,
  });

  useEffect(() => {
    if (fontsLoaded) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded]);

  if (!fontsLoaded) {
    return null;
  }

  return (
    <NotificacoesProvider>
      <ThemeProvider
        value={
          colorScheme === 'dark'
            ? DarkTheme
            : DefaultTheme
        }
      >
        <Stack>
          <Stack.Screen name="index" options={{ headerShown: false }} />
          <Stack.Screen name="login" options={{ headerShown: false }} />
          <Stack.Screen name="cadastro" options={{ headerShown: false }} />
          <Stack.Screen name="tipo-usuario" options={{ headerShown: false }} />
          <Stack.Screen name="home-familiar" options={{ headerShown: false }} />
          <Stack.Screen name="home-acompanhante" options={{ headerShown: false }} />
          <Stack.Screen name="acompanhantes" options={{ headerShown: false }} />
          <Stack.Screen name="acompanhante/[id]" options={{ headerShown: false }} />
          <Stack.Screen name="meus-atendimentos" options={{ headerShown: false }} />
          <Stack.Screen name="atendimento/[id]" options={{ headerShown: false }} />
          <Stack.Screen name="solicitacao/[id]" options={{ headerShown: false }} />
          <Stack.Screen name="avaliar/[id]" options={{ headerShown: false }} />
          <Stack.Screen name="perfil-acompanhante" options={{ headerShown: false }} />
        </Stack>
      </ThemeProvider>
    </NotificacoesProvider>
  );
}

import {
  DarkTheme,
  DefaultTheme,
  Stack,
  ThemeProvider,
} from 'expo-router';
import { useColorScheme } from 'react-native';

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <ThemeProvider
      value={
        colorScheme === 'dark'
          ? DarkTheme
          : DefaultTheme
      }
    >
      <Stack>
        <Stack.Screen
          name="index"
          options={{
            headerShown: false,
          }}
        />

        <Stack.Screen
          name="login"
          options={{
            headerShown: false,
          }}
        />

        <Stack.Screen
          name="cadastro"
          options={{
            headerShown: false,
          }}
        />

        <Stack.Screen
          name="tipo-usuario"
          options={{
            headerShown: false,
          }}
        />

        <Stack.Screen
          name="home-familiar"
          options={{
            headerShown: false,
          }}
        />

        <Stack.Screen
          name="home-acompanhante"
          options={{
            headerShown: false,
          }}
        />

        <Stack.Screen
          name="acompanhantes"
          options={{
            headerShown: false,
          }}
        />

        <Stack.Screen
          name="acompanhante/[id]"
          options={{
            headerShown: false,
          }}
        />

        <Stack.Screen
          name="meus-atendimentos"
          options={{
            headerShown: false,
          }}
        />

        <Stack.Screen
          name="atendimento/[id]"
          options={{
            headerShown: false,
          }}
        />

        <Stack.Screen
          name="solicitacao/[id]"
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen
        name="avaliar/[id]"
        options={{
          headerShown: false,
          }}
/>

        <Stack.Screen
          name="perfil-acompanhante"
          options={{
            headerShown: false,
          }}
        />
      </Stack>
    </ThemeProvider>
    
  );
}

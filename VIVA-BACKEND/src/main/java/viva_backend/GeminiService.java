
package viva_backend;

import tools.jackson.databind.JsonNode;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.HttpServerErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;

@Service
public class GeminiService {

    @Value("${gemini.api.key:}")
    private String apiKey;

    private final RestClient restClient = RestClient.create();

    private static final int MAX_TENTATIVAS = 4;

    public String conversar(String mensagem) {

        if (apiKey == null || apiKey.isBlank()) {
            throw new ResponseStatusException(
                HttpStatus.SERVICE_UNAVAILABLE,
                "A inteligência artificial ainda não foi configurada."
            );
        }

        String url =
            "https://generativelanguage.googleapis.com/v1beta/models/"
    +       "gemini-flash-lite-latest:generateContent";

        String instrucao = """
            Você é o assistente virtual do VIVA+, um aplicativo que
            conecta familiares a acompanhantes.

            Responda em português brasileiro, com educação, clareza
            e acolhimento.

            Ajude com dúvidas sobre acompanhamento e uso do aplicativo.

            Não invente dados sobre acompanhantes, preços, agendamentos
            ou solicitações.

            Não substitua orientações de profissionais de saúde.
            """;

        Map<String, Object> corpo = Map.of(
            "system_instruction",
            Map.of("parts", List.of(Map.of("text", instrucao))),
            "contents",
            List.of(Map.of(
                "parts", List.of(Map.of("text", mensagem))
            ))
        );

        for (int tentativa = 1; tentativa <= MAX_TENTATIVAS; tentativa++) {

            try {

                JsonNode resposta = restClient.post()
                    .uri(url)
                    .header("x-goog-api-key", apiKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(corpo)
                    .retrieve()
                    .body(JsonNode.class);

                if (resposta == null
                        || !resposta.path("candidates").isArray()
                        || resposta.path("candidates").isEmpty()) {

                    throw new ResponseStatusException(
                        HttpStatus.SERVICE_UNAVAILABLE,
                        "O Gemini não retornou uma resposta."
                    );
                }

                return resposta.path("candidates").get(0)
                    .path("content").path("parts").get(0)
                    .path("text").asText();

            } catch (HttpServerErrorException.ServiceUnavailable erro) {

                if (tentativa == MAX_TENTATIVAS) {
                    throw new ResponseStatusException(
                        HttpStatus.SERVICE_UNAVAILABLE,
                        "Nosso assistente está temporariamente ocupado. Tente novamente em alguns instantes.",
                        erro
                    );
                }

                long espera = 1000L * (1L << (tentativa - 1));

                try {
                    Thread.sleep(espera);
                } catch (InterruptedException interrupcao) {
                    Thread.currentThread().interrupt();

                    throw new ResponseStatusException(
                        HttpStatus.SERVICE_UNAVAILABLE,
                        "A tentativa de conexão com o assistente foi interrompida.",
                        interrupcao
                    );
                }
            }
        }

        throw new ResponseStatusException(
            HttpStatus.SERVICE_UNAVAILABLE,
            "Não foi possível conectar ao assistente."
        );
    }
}

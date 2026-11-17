
package viva_backend;

import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.util.List;
import java.util.Map;

@Service
public class GeminiService {

    @Value("${gemini.api.key:}")
    private String apiKey;

    private final RestClient restClient = RestClient.create();

    public String conversar(String mensagem) {

        if (apiKey == null || apiKey.isBlank()) {
            throw new IllegalStateException(
                "Assistente VIVA+ indisponível no momento. A IA ainda não foi configurada."
            );
        }

        String url =
            "https://generativelanguage.googleapis.com/v1beta/models/"
            + "gemini-3.7-flash:generateContent";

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
            throw new IllegalStateException(
                "O Gemini não retornou uma resposta."
            );
        }

        return resposta.path("candidates").get(0)
            .path("content").path("parts").get(0)
            .path("text").asText();
    }
}


package viva_backend;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;

@RestController
@RequestMapping("/api/ia")
public class IaController {

    private final GeminiService geminiService;

    public IaController(GeminiService geminiService) {
        this.geminiService = geminiService;
    }

    @PostMapping("/chat")
    public Map<String, String> conversar(
            @RequestBody Map<String, String> corpo) {

        String mensagem = corpo.get("mensagem");

        if (mensagem == null || mensagem.isBlank()) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "A mensagem não pode estar vazia."
            );
        }

        if (mensagem.length() > 4000) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "A mensagem deve ter no máximo 4000 caracteres."
            );
        }

        String resposta = geminiService.conversar(mensagem);

        return Map.of("resposta", resposta);
    }
}
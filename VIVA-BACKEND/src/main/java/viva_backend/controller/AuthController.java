
package viva_backend.controller;

import viva_backend.model.Usuario;
import viva_backend.service.AuthService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@CrossOrigin(origins = "*")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/cadastro")
    public ResponseEntity<?> cadastrar(@RequestBody Map<String, String> dados) {
        try {
            Usuario usuario = authService.cadastrar(
                dados.get("nome"),
                dados.get("email"),
                dados.get("senha"),
                dados.get("tipo")
            );

            return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
                "mensagem", "Cadastro realizado com sucesso!",
                "id", usuario.getId(),
                "nome", usuario.getNome(),
                "email", usuario.getEmail(),
                "tipo", usuario.getTipo()
            ));

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(
                Map.of("erro", e.getMessage())
            );
        }
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody Map<String, String> dados) {
        try {
            Usuario usuario = authService.login(
                dados.get("email"),
                dados.get("senha")
            );

            return ResponseEntity.ok(Map.of(
                "mensagem", "Login realizado com sucesso!",
                "id", usuario.getId(),
                "nome", usuario.getNome(),
                "email", usuario.getEmail(),
                "tipo", usuario.getTipo()
            ));

        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(
                Map.of("erro", e.getMessage())
            );
        }
    }

    @PutMapping("/tipo")
    public ResponseEntity<?> atualizarTipo(
            @RequestBody Map<String, String> dados) {

        try {
            Usuario usuario = authService.atualizarTipo(
                dados.get("email"),
                dados.get("tipo")
            );

            return ResponseEntity.ok(Map.of(
                "mensagem", "Tipo de usuário atualizado com sucesso!",
                "id", usuario.getId(),
                "nome", usuario.getNome(),
                "email", usuario.getEmail(),
                "tipo", usuario.getTipo()
            ));

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(
                Map.of("erro", e.getMessage())
            );
        }
    }
}
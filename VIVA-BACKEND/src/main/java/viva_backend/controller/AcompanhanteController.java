
package viva_backend.controller;

import viva_backend.model.Acompanhante;
import viva_backend.model.Usuario;
import viva_backend.repository.AcompanhanteRepository;
import viva_backend.repository.UsuarioRepository;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.List;

@RestController
@RequestMapping("/api/acompanhantes")
public class AcompanhanteController {

    private final AcompanhanteRepository repository;
    private final UsuarioRepository usuarioRepository;

    public AcompanhanteController(
            AcompanhanteRepository repository,
            UsuarioRepository usuarioRepository
    ) {
        this.repository = repository;
        this.usuarioRepository = usuarioRepository;
    }

    // ==========================================
    // LISTAR ACOMPANHANTES
    // ==========================================

    @GetMapping
    public List<Acompanhante> listar() {
        return repository.findAll();
    }

    // ==========================================
    // BUSCAR ACOMPANHANTE POR ID
    // ==========================================

    @GetMapping("/{id}")
    public Acompanhante buscarPorId(@PathVariable Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Acompanhante não encontrado"
                ));
    }

    // ==========================================
    // CRIAR OU ATUALIZAR PERFIL
    // ==========================================

    @PostMapping("/perfil")
    public Acompanhante salvarPerfil(
            @RequestBody PerfilRequest dados
    ) {
        if (dados.usuarioId() == null
                || dados.experiencia() == null
                || dados.experiencia().isBlank()
                || dados.servico() == null
                || dados.servico().isBlank()
                || dados.valorHora() == null
                || dados.valorHora().compareTo(BigDecimal.ZERO) <= 0) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Preencha todos os campos corretamente"
            );
        }

        Usuario usuario = usuarioRepository
                .findById(dados.usuarioId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Usuário não encontrado"
                ));

        if (!"acompanhante".equalsIgnoreCase(usuario.getTipo())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Somente acompanhantes podem cadastrar esse perfil"
            );
        }

        Acompanhante acompanhante = repository
                .findByUsuarioId(usuario.getId())
                .orElseGet(Acompanhante::new);

        acompanhante.setUsuarioId(usuario.getId());
        acompanhante.setNome(usuario.getNome());
        acompanhante.setExperiencia(dados.experiencia().trim());
        acompanhante.setServico(dados.servico().trim());
        acompanhante.setValorHora(dados.valorHora());

        // Novos campos do perfil
        acompanhante.setApresentacao(
                dados.apresentacao() != null
                        ? dados.apresentacao().trim()
                        : null
        );

        acompanhante.setDisponibilidade(
                dados.disponibilidade() != null
                        ? dados.disponibilidade().trim()
                        : null
        );

        return repository.save(acompanhante);
    }

    // ==========================================
    // DADOS RECEBIDOS DO APLICATIVO
    // ==========================================

    public record PerfilRequest(
            Long usuarioId,
            String experiencia,
            String servico,
            BigDecimal valorHora,
            String apresentacao,
            String disponibilidade
    ) {
    }
}


package viva_backend.controller;

import viva_backend.model.Solicitacao;
import viva_backend.model.Usuario;
import viva_backend.model.Acompanhante;
import viva_backend.repository.SolicitacaoRepository;
import viva_backend.repository.UsuarioRepository;
import viva_backend.repository.AcompanhanteRepository;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/solicitacoes")
public class SolicitacaoController {

    private final SolicitacaoRepository solicitacaoRepository;
    private final UsuarioRepository usuarioRepository;
    private final AcompanhanteRepository acompanhanteRepository;

    public SolicitacaoController(
            SolicitacaoRepository solicitacaoRepository,
            UsuarioRepository usuarioRepository,
            AcompanhanteRepository acompanhanteRepository
    ) {
        this.solicitacaoRepository = solicitacaoRepository;
        this.usuarioRepository = usuarioRepository;
        this.acompanhanteRepository = acompanhanteRepository;
    }

    // CRIAR SOLICITACAO
    @PostMapping
    public Solicitacao criar(@RequestBody Solicitacao solicitacao) {

        if (solicitacao.getFamiliarId() == null
                || solicitacao.getAcompanhanteId() == null
                || solicitacao.getData() == null
                || solicitacao.getHorario() == null
                || solicitacao.getLocal() == null
                || solicitacao.getLocal().isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Preencha os dados obrigatorios da solicitacao"
            );
        }

        Usuario familiar = usuarioRepository
                .findById(solicitacao.getFamiliarId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Familiar nao encontrado"
                ));

        if (!"familiar".equalsIgnoreCase(familiar.getTipo())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Somente familiares podem solicitar atendimentos"
            );
        }

        if (!acompanhanteRepository.existsById(
                solicitacao.getAcompanhanteId())) {

            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Acompanhante nao encontrado"
            );
        }

        solicitacao.setStatus("Pendente");

        return solicitacaoRepository.save(solicitacao);
    }

    // LISTAR SOLICITACOES DO FAMILIAR
    @GetMapping("/familiar/{id}")
    public List<Solicitacao> listarPorFamiliar(@PathVariable Long id) {

        validarUsuario(id, "familiar");

        return solicitacaoRepository
                .findByFamiliarIdOrderByCreatedAtDesc(id);
    }

    // LISTAR SOLICITACOES DO ACOMPANHANTE
    @GetMapping("/acompanhante/{id}")
    public List<Solicitacao> listarPorAcompanhante(@PathVariable Long id) {

        Acompanhante acompanhante = acompanhanteRepository
                .findByUsuarioId(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Perfil de acompanhante nao encontrado"
                ));

        return solicitacaoRepository
                .findByAcompanhanteIdOrderByCreatedAtDesc(
                        acompanhante.getId()
                );
    }

    // LIMPAR HISTORICO DO ACOMPANHANTE
    @DeleteMapping("/acompanhante/{id}/historico")
    public Map<String, Object> limparHistorico(
            @PathVariable Long id
    ) {

        validarUsuario(id, "acompanhante");

        Acompanhante acompanhante = acompanhanteRepository
                .findByUsuarioId(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Perfil de acompanhante nao encontrado"
                ));

        List<String> statusParaExcluir = List.of(
                "Aceito",
                "Recusado",
                "Cancelado"
        );

        List<Solicitacao> solicitacoes = solicitacaoRepository
                .findByAcompanhanteIdAndStatusIn(
                        acompanhante.getId(),
                        statusParaExcluir
                );

        solicitacaoRepository.deleteAll(solicitacoes);

        return Map.of(
                "mensagem", "Historico limpo com sucesso",
                "quantidadeExcluida", solicitacoes.size()
        );
    }

    // BUSCAR SOLICITACAO POR ID
    @GetMapping("/{id}")
    public Solicitacao buscarPorId(@PathVariable Long id) {

        return solicitacaoRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Solicitacao nao encontrada"
                ));
    }

    // ALTERAR STATUS
    @PatchMapping("/{id}/status")
    public Solicitacao alterarStatus(
            @PathVariable Long id,
            @RequestBody Map<String, String> dados
    ) {

        String novoStatus = dados.get("status");
        String tipoUsuario = dados.get("tipoUsuario");
        Long usuarioId;

        try {
            usuarioId = Long.valueOf(dados.get("usuarioId"));
        } catch (Exception e) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Usuario invalido"
            );
        }

        if (novoStatus == null || tipoUsuario == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Informe o status e o tipo de usuario"
            );
        }

        Solicitacao solicitacao = buscarPorId(id);

        if ("familiar".equalsIgnoreCase(tipoUsuario)) {

            validarUsuario(usuarioId, "familiar");

            if (!usuarioId.equals(solicitacao.getFamiliarId())) {
                throw new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "Esta solicitacao nao pertence a este familiar"
                );
            }

            if (!"Cancelado".equals(novoStatus)
                    || !("Pendente".equals(solicitacao.getStatus())
                    || "Aceito".equals(solicitacao.getStatus()))) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Este familiar nao pode realizar essa alteracao"
                );
            }

        } else if ("acompanhante".equalsIgnoreCase(tipoUsuario)) {

            Acompanhante acompanhante = acompanhanteRepository
                    .findByUsuarioId(usuarioId)
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND,
                            "Perfil de acompanhante nao encontrado"
                    ));

            if (!acompanhante.getId().equals(
                    solicitacao.getAcompanhanteId())) {

                throw new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "Esta solicitacao nao pertence a este acompanhante"
                );
            }

            boolean transicaoValida =
                    (("Aceito".equals(novoStatus)
                            || "Recusado".equals(novoStatus))
                            && "Pendente".equals(solicitacao.getStatus()))
                    || ("Concluído".equals(novoStatus)
                            && "Aceito".equals(solicitacao.getStatus()));

            if (!transicaoValida) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Nao e possivel realizar essa alteracao"
                );
            }

        } else {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Tipo de usuario invalido"
            );
        }

        solicitacao.setStatus(novoStatus);

        return solicitacaoRepository.save(solicitacao);
    }

    private Usuario validarUsuario(Long id, String tipoEsperado) {

        Usuario usuario = usuarioRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Usuario nao encontrado"
                ));

        if (!tipoEsperado.equalsIgnoreCase(usuario.getTipo())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Tipo de usuario invalido"
            );
        }

        return usuario;
    }
}

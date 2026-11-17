
package viva_backend.controller;

import viva_backend.model.Avaliacao;
import viva_backend.model.Solicitacao;
import viva_backend.model.Usuario;
import viva_backend.model.Acompanhante;
import viva_backend.repository.AvaliacaoRepository;
import viva_backend.repository.SolicitacaoRepository;
import viva_backend.repository.UsuarioRepository;
import viva_backend.repository.AcompanhanteRepository;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/avaliacoes")
public class AvaliacaoController {

    private final AvaliacaoRepository avaliacaoRepository;
    private final SolicitacaoRepository solicitacaoRepository;
    private final UsuarioRepository usuarioRepository;
    private final AcompanhanteRepository acompanhanteRepository;

    public AvaliacaoController(
            AvaliacaoRepository avaliacaoRepository,
            SolicitacaoRepository solicitacaoRepository,
            UsuarioRepository usuarioRepository,
            AcompanhanteRepository acompanhanteRepository) {
        this.avaliacaoRepository = avaliacaoRepository;
        this.solicitacaoRepository = solicitacaoRepository;
        this.usuarioRepository = usuarioRepository;
        this.acompanhanteRepository = acompanhanteRepository;
    }

    @PostMapping
    @Transactional
    public Avaliacao criar(@RequestBody Map<String, Object> dados) {

        Long solicitacaoId = Long.valueOf(dados.get("solicitacaoId").toString());
        Long familiarId = Long.valueOf(dados.get("familiarId").toString());
        Integer nota = Integer.valueOf(dados.get("nota").toString());

        String comentario = dados.get("comentario") == null
                ? null
                : dados.get("comentario").toString();

        if (nota < 1 || nota > 5) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "A nota deve estar entre 1 e 5."
            );
        }

        Usuario familiar = usuarioRepository.findById(familiarId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Familiar não encontrado."
                ));

        if (!"familiar".equalsIgnoreCase(familiar.getTipo())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "Somente familiares podem avaliar."
            );
        }

        Solicitacao solicitacao = solicitacaoRepository.findById(solicitacaoId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Atendimento não encontrado."
                ));

        if (!familiarId.equals(solicitacao.getFamiliarId())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "Este atendimento não pertence ao familiar."
            );
        }

        if (!"Concluído".equalsIgnoreCase(solicitacao.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Somente atendimentos concluídos podem ser avaliados."
            );
        }

        if (avaliacaoRepository.findBySolicitacaoId(solicitacaoId).isPresent()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Este atendimento já foi avaliado."
            );
        }

        Avaliacao avaliacao = new Avaliacao();
        avaliacao.setSolicitacaoId(solicitacaoId);
        avaliacao.setFamiliarId(familiarId);
        avaliacao.setAcompanhanteId(solicitacao.getAcompanhanteId());
        avaliacao.setNota(nota);
        avaliacao.setComentario(comentario);

        Avaliacao salva = avaliacaoRepository.save(avaliacao);

        atualizarMedia(solicitacao.getAcompanhanteId());

        return salva;
    }

    @GetMapping("/acompanhante/{id}")
    public List<Avaliacao> listarPorAcompanhante(@PathVariable Long id) {

        if (!acompanhanteRepository.existsById(id)) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "Acompanhante não encontrado."
            );
        }

        return avaliacaoRepository.findByAcompanhanteId(id);
    }

    private void atualizarMedia(Long acompanhanteId) {

        List<Avaliacao> avaliacoes =
                avaliacaoRepository.findByAcompanhanteId(acompanhanteId);

        if (avaliacoes.isEmpty()) {
            return;
        }

        double media = avaliacoes.stream()
                .mapToInt(Avaliacao::getNota)
                .average()
                .orElse(0);

        Acompanhante acompanhante = acompanhanteRepository.findById(acompanhanteId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Acompanhante não encontrado."
                ));

        acompanhante.setAvaliacao(
                BigDecimal.valueOf(media).setScale(2, RoundingMode.HALF_UP)
        );

        acompanhanteRepository.save(acompanhante);
    }
}

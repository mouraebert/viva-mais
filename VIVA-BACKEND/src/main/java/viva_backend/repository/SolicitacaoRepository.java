
package viva_backend.repository;

import viva_backend.model.Solicitacao;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SolicitacaoRepository
        extends JpaRepository<Solicitacao, Long> {

    List<Solicitacao> findByFamiliarIdOrderByCreatedAtDesc(Long familiarId);

    List<Solicitacao> findByAcompanhanteIdOrderByCreatedAtDesc(Long acompanhanteId);

    List<Solicitacao> findByAcompanhanteIdAndStatusIn(
            Long acompanhanteId,
            List<String> status
    );
}


package viva_backend.repository;

import viva_backend.model.Solicitacao;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SolicitacaoRepository
        extends JpaRepository<Solicitacao, Long> {
}
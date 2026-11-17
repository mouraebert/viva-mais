package viva_backend.repository;

import viva_backend.model.Acompanhante;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface AcompanhanteRepository
        extends JpaRepository<Acompanhante, Long> {

    Optional<Acompanhante> findByUsuarioId(Long usuarioId);
}
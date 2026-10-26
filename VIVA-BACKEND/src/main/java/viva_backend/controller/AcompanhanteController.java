
package viva_backend.controller;

import viva_backend.model.Acompanhante;
import viva_backend.repository.AcompanhanteRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/acompanhantes")
public class AcompanhanteController {

    private final AcompanhanteRepository repository;

    public AcompanhanteController(AcompanhanteRepository repository) {
        this.repository = repository;
    }

    @GetMapping
    public List<Acompanhante> listar() {
        return repository.findAll();
    }
}
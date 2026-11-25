
package viva_backend.service;

import java.time.OffsetDateTime;

import viva_backend.model.Usuario;
import viva_backend.model.Acompanhante;

import viva_backend.repository.UsuarioRepository;
import viva_backend.repository.AcompanhanteRepository;

import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final UsuarioRepository usuarioRepository;
    private final AcompanhanteRepository acompanhanteRepository;
    private final BCryptPasswordEncoder passwordEncoder;

    public AuthService(
            UsuarioRepository usuarioRepository,
            AcompanhanteRepository acompanhanteRepository) {

        this.usuarioRepository = usuarioRepository;
        this.acompanhanteRepository = acompanhanteRepository;
        this.passwordEncoder = new BCryptPasswordEncoder();
    }

    @Transactional
    public Usuario cadastrar(
            String nome,
            String email,
            String senha,
            String tipo) {

        if (nome == null || nome.isBlank()) {
            throw new IllegalArgumentException("Informe seu nome.");
        }

        if (email == null || email.isBlank()) {
            throw new IllegalArgumentException("Informe seu e-mail.");
        }

        if (senha == null || senha.length() < 8) {
            throw new IllegalArgumentException(
                "A senha deve possuir pelo menos 8 caracteres."
            );
        }

        if (tipo == null ||
            (!tipo.equals("familiar") && !tipo.equals("acompanhante"))) {
            throw new IllegalArgumentException("Tipo de usuário inválido.");
        }

        String emailNormalizado = email.trim().toLowerCase();

        if (usuarioRepository.existsByEmailIgnoreCase(emailNormalizado)) {
            throw new IllegalArgumentException(
                "Este e-mail já está cadastrado."
            );
        }

        Usuario usuario = new Usuario();
        usuario.setCreatedAt(OffsetDateTime.now());
        usuario.setNome(nome.trim());
        usuario.setEmail(emailNormalizado);
        usuario.setTipo(tipo);
        usuario.setSenha(passwordEncoder.encode(senha));

        Usuario usuarioSalvo = usuarioRepository.save(usuario);

        // Garante um perfil associado quando o cadastro já é de acompanhante.
        if ("acompanhante".equals(tipo)) {
            criarPerfilInicialAcompanhante(usuarioSalvo);
        }

        return usuarioSalvo;
    }

    public Usuario login(String email, String senha) {

        if (email == null || email.isBlank() ||
            senha == null || senha.isBlank()) {
            throw new IllegalArgumentException(
                "Informe e-mail e senha."
            );
        }

        Usuario usuario = usuarioRepository
            .findByEmailIgnoreCase(email.trim())
            .orElseThrow(() ->
                new IllegalArgumentException(
                    "E-mail ou senha incorretos."
                )
            );

        if (usuario.getSenha() == null ||
            !passwordEncoder.matches(senha, usuario.getSenha())) {
            throw new IllegalArgumentException(
                "E-mail ou senha incorretos."
            );
        }

        return usuario;
    }

    @Transactional
    public Usuario atualizarTipo(String email, String tipo) {

        if (email == null || email.isBlank()) {
            throw new IllegalArgumentException("Informe o e-mail.");
        }

        if (tipo == null ||
            (!tipo.equals("familiar") && !tipo.equals("acompanhante"))) {
            throw new IllegalArgumentException("Tipo de usuário inválido.");
        }

        Usuario usuario = usuarioRepository
            .findByEmailIgnoreCase(email.trim())
            .orElseThrow(() ->
                new IllegalArgumentException("Usuário não encontrado.")
            );

        usuario.setTipo(tipo);

        Usuario usuarioSalvo = usuarioRepository.save(usuario);

        if ("acompanhante".equals(tipo)) {
            criarPerfilInicialAcompanhante(usuarioSalvo);
        }

        return usuarioSalvo;
    }

    private void criarPerfilInicialAcompanhante(Usuario usuario) {

        boolean perfilExiste = acompanhanteRepository
            .findByUsuarioId(usuario.getId())
            .isPresent();

        if (perfilExiste) {
            return;
        }

        Acompanhante acompanhante = new Acompanhante();

        acompanhante.setUsuarioId(usuario.getId());
        acompanhante.setNome(usuario.getNome());

        acompanhanteRepository.save(acompanhante);
    }
}


package viva_backend.model;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.OffsetDateTime;

@Entity
@Table(name = "acompanhantes", schema = "public")
public class Acompanhante {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "created_at")
    private OffsetDateTime createdAt;

    @Column(name = "usuario_id")
    private Long usuarioId;

    @Column(name = "nome")
    private String nome;

    @Column(name = "experiencia")
    private String experiencia;

    @Column(name = "avaliacao")
    private BigDecimal avaliacao;

    @Column(name = "servico")
    private String servico;

    @Column(name = "valor_hora")
    private BigDecimal valorHora;

    public Acompanhante() {
    }

    public Long getId() {
        return id;
    }

    public OffsetDateTime getCreatedAt() {
        return createdAt;
    }

    public Long getUsuarioId() {
        return usuarioId;
    }

    public String getNome() {
        return nome;
    }

    public String getExperiencia() {
        return experiencia;
    }

    public BigDecimal getAvaliacao() {
        return avaliacao;
    }

    public String getServico() {
        return servico;
    }

    public BigDecimal getValorHora() {
        return valorHora;
    }
}
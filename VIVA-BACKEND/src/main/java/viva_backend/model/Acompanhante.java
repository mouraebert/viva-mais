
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

    @Column(name = "created_at", insertable = false, updatable = false)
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

    // NOVOS CAMPOS
    @Column(name = "apresentacao", columnDefinition = "TEXT")
    private String apresentacao;

    @Column(name = "disponibilidade", columnDefinition = "TEXT")
    private String disponibilidade;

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

    public String getApresentacao() {
        return apresentacao;
    }

    public String getDisponibilidade() {
        return disponibilidade;
    }

    public void setUsuarioId(Long usuarioId) {
        this.usuarioId = usuarioId;
    }

    public void setNome(String nome) {
        this.nome = nome;
    }

    public void setExperiencia(String experiencia) {
        this.experiencia = experiencia;
    }

    public void setAvaliacao(BigDecimal avaliacao) {
        this.avaliacao = avaliacao;
    }

    public void setServico(String servico) {
        this.servico = servico;
    }

    public void setValorHora(BigDecimal valorHora) {
        this.valorHora = valorHora;
    }

    public void setApresentacao(String apresentacao) {
        this.apresentacao = apresentacao;
    }

    public void setDisponibilidade(String disponibilidade) {
        this.disponibilidade = disponibilidade;
    }
}

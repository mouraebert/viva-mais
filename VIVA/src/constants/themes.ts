export const colors = {
  // Fundos
  background: '#FAF9F5',           // Fundo da aplicação
  fundoCard: '#FFFFFF',         
  destaque: '#F7F3E8',    // Card em destaque 
  badgeConfirmBg: '#E3EBD8', //Fundo do status do atendimento

  // Textos
  text: '#1A1A1A',         
  textSec: '#666666', // Descrições e legendas
  textInat: '#888888',    // Placeholders e ícones inativos
  badgeConfirmText: '#3B5323',

  // Bordas
  border: '#EEEEEE',
  borderDestaque: '#EBDCC5',

  // Ações
  danger: '#B00020',

} as const;

export const tipografia = {
  // Família: usa a padrão do sistema

  logo: { // Logo do app
    fontSize: 22,
    fontWeight: '800' as const,
    color: colors.text,
  },

    title: { // Saudação / título principal
    fontSize: 26,
    fontWeight: '700' as const,
    color: colors.text,
  },

  titleSecao: {
    // H2 / títulos de seção
    fontSize: 18,
    fontWeight: '700' as const,
    color: colors.text,
  },

  cardTitle: {
    // Subtítulos de cards
    fontSize: 14,
    fontWeight: '700' as const,
    color: colors.text,
  },

  body: {
    // Texto do corpo / descrições 
    fontSize: 13,
    fontWeight: '400' as const,
    color: colors.textSec,
  },

  bodySmall: { //texto pequeno / legendas
    fontSize: 12,
    fontWeight: '400' as const,
    color: colors.textInat,

  },
  link: {
    fontSize: 13,
    fontWeight: '600' as const,
    color: colors.text,

  },
  navLabel: {
    fontSize: 10,
    fontWeight: '500' as const,
    color: colors.textInat,

  },
  navLabelActive: {
    fontSize: 10,
    fontWeight: '700' as const,
    color: colors.text,
  },

  button: {
    fontSize: 15,
    fontWeight: '700' as const,
    color: colors.text,
  },
} as const;

export const espacamentos = {
  telaHorizontal: 20,  // Padding lateral da tela
  secaoGap: 24,        // entre seções
  cardGap: 12,         // entre cards da grade
  p: 8,
  m: 12,
  g: 16,
  gg: 20,
  exg: 24,
} as const;

export const radius = {
  sm: 12,
  md: 16,   // Cards de serviços e atendimentos
  lg: 24,   // Barra de busca
  full: 999, // Circular /avatar
} as const;

/** Estilos prontos de componentes mais usados */
export const componentes = {

  searchBar: {
    backgroundColor: colors.fundoCard,
    borderWidth: 1,
    borderRadius: radius.lg,
    borderColor: colors.border,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },

  card: {
    backgroundColor: colors.fundoCard,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: 16,
  },

  cardDestaque: {
    backgroundColor: colors.destaque,
    borderWidth: 1,
    borderColor: colors.borderDestaque,
    borderRadius: radius.md,
    padding: 16,
  },

  badgeConfirmado: {
    backgroundColor: colors.badgeConfirmBg,
    borderRadius: radius.sm,
    paddingVertical: 6,
    paddingHorizontal: 10,
    alignSelf: 'flex-start' as const,
  },

  BtnPrimario: {
    height: 52,
    backgroundColor: colors.background,
    borderRadius: radius.sm,
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
  },
  
  BtnBorda: {
    height: 52,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.text,
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
    backgroundColor: 'transparent',
  },
} as const;
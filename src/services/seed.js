// =========================================
// SEED — dados de exemplo para demonstração
// Espelha as tabelas: usuarios, clientes,
// estoque_produtos, oportunidades_mercado,
// atividades_agenda, checklist_funil, historico_cliente
// =========================================

function diasAtras(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}
function diasAFrente(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}

export const SEED = {
  usuarios: [
    { id: 1, nome: "Gabriel", iniciais: "GB", foto: null, cor: "#4F7DFF" },
    { id: 2, nome: "Vendedor 1", iniciais: "V1", foto: null, cor: "#10D9A0" },
  ],

  clientes: [
    {
      id: 1, nome: "Padaria Pão Dourado", segmento: "Alimentação",
      valor: 12500, telefone: "(17) 99123-4567", email: "contato@paodourado.com.br",
      cep: "15015-110", endereco: "Rua Bernardino de Campos, 3200, Centro",
      cidade: "São José do Rio Preto", uf: "SP",
      lat: -20.8113, lng: -49.3758, responsavel_id: 1,
      etapa: "Quente", status: "Lead", cor: "#FB6B6B", created_at: diasAtras(40),
      contato_nome: "Marcos Pereira", contato_cargo: "Proprietário",
      contato_telefone: "(17) 99123-4567", contato_email: "marcos@paodourado.com.br",
      cnpj: "12.345.678/0001-90", razao_social: "Pão Dourado Panificação LTDA",
      ramo: "Panificação e confeitaria", funcionarios: 12,
      observacoes: "Cliente tem 3 lojas na região. Interessado em antecipação de recebíveis.",
      data_ganho: null,
    },
    {
      id: 2, nome: "Auto Peças Rio Preto", segmento: "Automotivo",
      valor: 34000, telefone: "(17) 98877-1122", email: "vendas@autopecasrp.com.br",
      cep: "15025-000", endereco: "Av. Bady Bassitt, 4400, Boa Vista",
      cidade: "São José do Rio Preto", uf: "SP",
      lat: -20.8250, lng: -49.3900, responsavel_id: 1,
      etapa: "Morno", status: "Lead", cor: "#F5B544", created_at: diasAtras(25),
      contato_nome: "Sandra Lima", contato_cargo: "Gerente Financeira",
      contato_telefone: "(17) 98877-1122", contato_email: "sandra@autopecasrp.com.br",
      cnpj: "23.456.789/0001-01", razao_social: "Auto Peças Rio Preto ME",
      ramo: "Comércio de autopeças", funcionarios: 8,
      observacoes: "",
      data_ganho: null,
    },
    {
      id: 3, nome: "Farmácia Vida Plena", segmento: "Saúde",
      valor: 21000, telefone: "(17) 99765-3344", email: "financeiro@vidaplena.com.br",
      cep: "15060-000", endereco: "Rua Voluntários de São Paulo, 2900, Redentora",
      cidade: "São José do Rio Preto", uf: "SP",
      lat: -20.8060, lng: -49.3820, responsavel_id: 2,
      etapa: "Frio", status: "Lead", cor: "#4F7DFF", created_at: diasAtras(10),
      contato_nome: "Dr. Ricardo Alves", contato_cargo: "Sócio-administrador",
      contato_telefone: "(17) 99765-3344", contato_email: "ricardo@vidaplena.com.br",
      cnpj: "34.567.890/0001-12", razao_social: "Drogaria Vida Plena LTDA",
      ramo: "Farmácia e drogaria", funcionarios: 15,
      observacoes: "",
      data_ganho: null,
    },
    {
      id: 4, nome: "Restaurante Sabor Mineiro", segmento: "Alimentação",
      valor: 18700, telefone: "(17) 99234-8899", email: "sabor@mineiro.com.br",
      cep: "15085-000", endereco: "Av. Juscelino K. de Oliveira, 1200, Jd. Panorama",
      cidade: "São José do Rio Preto", uf: "SP",
      lat: -20.7890, lng: -49.3610, responsavel_id: 1,
      etapa: "Ganhou", status: "Cliente", cor: "#10D9A0", created_at: diasAtras(60),
      contato_nome: "Joana Ribeiro", contato_cargo: "Proprietária",
      contato_telefone: "(17) 99234-8899", contato_email: "joana@mineiro.com.br",
      cnpj: "45.678.901/0001-23", razao_social: "Sabor Mineiro Restaurante ME",
      ramo: "Restaurante", funcionarios: 20,
      observacoes: "Fechou no plano completo. Ótimo relacionamento, indicou 2 clientes.",
      data_ganho: diasAtras(15),
      produtos: [
        { produto_id: 1, modelo: "Modelo Avançado", serial: "MA-00123", plano: "Plano 2", modalidade: "Aluguel" },
      ],
    },
    {
      id: 5, nome: "Pet Shop Amigo Fiel", segmento: "Pet",
      valor: 8900, telefone: "(17) 98111-2233", email: "amigo@fiel.com.br",
      cep: "15091-000", endereco: "Rua Redentora, 3555, Redentora",
      cidade: "São José do Rio Preto", uf: "SP",
      lat: -20.8005, lng: -49.3765, responsavel_id: 2,
      etapa: "Perdeu", status: "Inativo", cor: "#64748B", created_at: diasAtras(90),
      contato_nome: "Pedro Gomes", contato_cargo: "Dono",
      contato_telefone: "(17) 98111-2233", contato_email: "pedro@fiel.com.br",
      cnpj: "56.789.012/0001-34", razao_social: "Amigo Fiel Pet Shop ME",
      ramo: "Pet shop e veterinária", funcionarios: 5,
      observacoes: "",
      data_ganho: null, motivo_perda: "Fechou com concorrente",
    },
  ],

  estoque_produtos: [
    { id: 1, modelo: "Modelo Avançado", serial: "MA-00123", status: "Em uso", cliente_id: 4, plano: "Plano 2", modalidade: "Aluguel", motivo_saida: null, created_at: diasAtras(30) },
    { id: 2, modelo: "Modelo Avançado", serial: "MA-00124", status: "Disponível", cliente_id: null, plano: null, modalidade: null, motivo_saida: null, created_at: diasAtras(30) },
    { id: 3, modelo: "Modelo Intermediário", serial: "MI-00501", status: "Disponível", cliente_id: null, plano: null, modalidade: null, motivo_saida: null, created_at: diasAtras(20) },
    { id: 4, modelo: "Modelo Básico", serial: "MB-00777", status: "Disponível", cliente_id: null, plano: null, modalidade: null, motivo_saida: null, created_at: diasAtras(20) },
    { id: 5, modelo: "Modelo Premium", serial: "MP-00999", status: "Fora do estoque", cliente_id: null, plano: null, modalidade: null, motivo_saida: "Defeito identificado na revisão", created_at: diasAtras(50) },
    { id: 6, modelo: "Modelo Profissional", serial: "MPR-00222", status: "Disponível", cliente_id: null, plano: null, modalidade: null, motivo_saida: null, created_at: diasAtras(10) },
  ],

  oportunidades_mercado: [
    { id: 1, grupo: "Alimentação", oportunidade: "Alta" },
    { id: 2, grupo: "Automotivo", oportunidade: "Média Alta" },
    { id: 3, grupo: "Saúde", oportunidade: "Alta" },
    { id: 4, grupo: "Pet", oportunidade: "Baixa" },
    { id: 5, grupo: "Varejo", oportunidade: "Média" },
    { id: 6, grupo: "Serviços", oportunidade: "Média" },
  ],

  atividades_agenda: [
    {
      id: 1, titulo: "Ligar para Padaria Pão Dourado", descricao: "Negociação final das taxas",
      data_atividade: diasAFrente(0), hora: "09:30", prioridade: "Alta",
      tipo: "Ligação", cliente_id: 1, responsavel_id: 1, status: "Pendente",
    },
    {
      id: 2, titulo: "Visita Auto Peças Rio Preto", descricao: "Coletar dados de faturamento",
      data_atividade: diasAFrente(2), hora: "14:00", prioridade: "Média",
      tipo: "Visita", cliente_id: 2, responsavel_id: 1, status: "Pendente",
    },
    {
      id: 3, titulo: "Follow-up Farmácia Vida Plena", descricao: "Enviar material comercial",
      data_atividade: diasAtras(1), hora: "10:00", prioridade: "Normal",
      tipo: "Follow-up", cliente_id: 3, responsavel_id: 2, status: "Pendente",
    },
    {
      id: 4, titulo: "Pós-venda Sabor Mineiro", descricao: "Verificar funcionamento do produto",
      data_atividade: diasAtras(3), hora: "16:00", prioridade: "Baixa",
      tipo: "Pós-venda", cliente_id: 4, responsavel_id: 1, status: "Concluída",
    },
  ],

  checklist_funil: [
    { id: 1, cliente_id: 1, etapa: "Quente", item_index: 0, concluido: true },
    { id: 2, cliente_id: 1, etapa: "Quente", item_index: 1, concluido: true },
    { id: 3, cliente_id: 2, etapa: "Morno", item_index: 0, concluido: true },
  ],

  historico_cliente: [],
};

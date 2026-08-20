const CLASSE = {
  Frio: "badge-frio",
  Morno: "badge-morno",
  Quente: "badge-quente",
  Ganhou: "badge-ganhou",
  Perdeu: "badge-perdeu",
  Baixa: "badge-perdeu",
  Normal: "badge-frio",
  "Média": "badge-morno",
  Alta: "badge-quente",
  Pendente: "badge-morno",
  "Concluída": "badge-ganhou",
};

export default function Badge({ children }) {
  return <span className={`badge ${CLASSE[children] ?? "badge-frio"}`}>{children}</span>;
}

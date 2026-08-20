import { useMemo, useState } from "react";
import { buscarClientes, formatarValor } from "../services/clienteService";
import Badge from "../components/Badge";

const COLUNAS = [
  "id", "nome", "segmento", "valor", "telefone", "email", "cep",
  "endereco", "cidade", "uf", "etapa", "status", "responsavel_nome", "created_at",
];

export default function Clientes() {
  const [busca, setBusca] = useState("");
  const clientes = useMemo(() => buscarClientes(), []);

  const filtrados = clientes.filter((c) =>
    [c.nome, c.segmento, c.cidade, c.etapa, c.status]
      .join(" ")
      .toLowerCase()
      .includes(busca.toLowerCase())
  );

  function baixarCsv() {
    const linhas = [
      COLUNAS.join(";"),
      ...filtrados.map((c) => COLUNAS.map((col) => c[col] ?? "").join(";")),
    ];
    // BOM UTF-8 para abrir corretamente no Excel (mesmo encoding utf-8-sig do TCC)
    const blob = new Blob(["\uFEFF" + linhas.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "clientes_horizonCRM.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div>
      <h1 className="page-title">Clientes</h1>
      <p className="page-caption">Base completa de clientes cadastrados no HORIZON CRM.</p>

      {clientes.length === 0 ? (
        <div className="empty-state">Nenhum cliente cadastrado.</div>
      ) : (
        <div className="section-card">
          <div className="section-title">Tabela geral de clientes</div>

          <div style={{ display: "flex", gap: 12, marginBottom: 14 }}>
            <input
              placeholder="Buscar por nome, segmento, cidade, etapa..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              style={{ maxWidth: 380 }}
            />
            <button className="ghost" onClick={baixarCsv}>Baixar clientes em CSV</button>
          </div>

          <div className="table-wrap" style={{ maxHeight: 650, overflowY: "auto" }}>
            <table>
              <thead>
                <tr>{COLUNAS.map((c) => <th key={c}>{c}</th>)}</tr>
              </thead>
              <tbody>
                {filtrados.map((c) => (
                  <tr key={c.id}>
                    {COLUNAS.map((col) => (
                      <td key={col}>
                        {col === "valor" ? formatarValor(c[col])
                          : col === "etapa" || col === "status" ? <Badge>{c[col]}</Badge>
                          : String(c[col] ?? "—")}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p style={{ fontSize: 11, color: "var(--text-4)", marginTop: 10 }}>
            {filtrados.length} de {clientes.length} clientes
          </p>
        </div>
      )}
    </div>
  );
}

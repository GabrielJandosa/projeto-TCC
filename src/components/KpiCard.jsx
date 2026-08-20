export default function KpiCard({ titulo, valor, subtitulo = "", tipo = "info" }) {
  return (
    <div className={`kpi-card ${tipo}`}>
      <div className="card-title">{titulo}</div>
      <div className="card-value">{valor}</div>
      {subtitulo && <div className="card-sub">{subtitulo}</div>}
    </div>
  );
}

// Avatar do vendedor: mostra a foto se houver, senão as iniciais sobre a cor do usuário.
export default function AvatarVendedor({ usuario, size = 30, title }) {
  if (!usuario) return null;

  const estilo = {
    width: size,
    height: size,
    borderRadius: "50%",
    fontSize: size * 0.4,
    fontWeight: 700,
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    color: "#fff",
    background: usuario.cor ?? "var(--accent)",
    border: "2px solid var(--surface)",
    flexShrink: 0,
    overflow: "hidden",
  };

  return (
    <span style={estilo} title={title ?? usuario.nome}>
      {usuario.foto ? (
        <img src={usuario.foto} alt={usuario.nome} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      ) : (
        usuario.iniciais ?? usuario.nome?.slice(0, 2).toUpperCase()
      )}
    </span>
  );
}

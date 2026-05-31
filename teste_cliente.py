from services.cliente import (
    cadastrar_cliente,
    buscar_clientes
)

# 🔥 CADASTRAR CLIENTE TESTE
cadastrar_cliente(
    nome="Cliente Teste",
    segmento="Alimentação",
    valor=5000,
    telefone="11999999999",
    email="teste@email.com",
    cep="15000000",
    endereco="Rua Teste",
    cidade="São José do Rio Preto",
    uf="SP",
    lat=-20.8113,
    lng=-49.3758,
    responsavel_id=1,
    etapa="Quente",
    status="Lead",
    cor="blue"
)

print(buscar_clientes())
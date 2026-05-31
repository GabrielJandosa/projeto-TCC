from database import (
    testar_conexao,
    buscar_clientes,
    buscar_usuarios,
    buscar_oportunidades
)

print(testar_conexao())

print("\nCLIENTES:")
print(buscar_clientes())

print("\nUSUÁRIOS:")
print(buscar_usuarios())

print("\nOPORTUNIDADES:")
print(buscar_oportunidades())
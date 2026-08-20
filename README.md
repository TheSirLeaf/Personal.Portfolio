# Personal.Portfolio

Site de portfólio profissional pessoal, construído com **Blazor** e **.NET 10**.

## Sobre

Projeto de site pessoal para apresentar perfil profissional, habilidades, projetos e formas de contato. Atualmente em desenvolvimento inicial, partindo da estrutura base de um *Blazor Web App* com renderização interativa via Server.

## Tecnologias

- [.NET 10](https://dotnet.microsoft.com/download/dotnet/10.0)
- [Blazor Web App](https://learn.microsoft.com/aspnet/core/blazor) com componentes interativos (Server)
- Razor Components
- Bootstrap 5 + Bootstrap Icons

## Estrutura do projeto

```
Personal.Portfolio/
├── Components/
│   ├── Layout/        # Layout principal, menu de navegação e modal de reconexão
│   ├── Pages/         # Páginas do site (Home, etc.)
│   ├── App.razor      # Componente raiz da aplicação
│   └── Routes.razor   # Configuração de rotas
├── Properties/        # Configurações de execução (launchSettings.json)
├── wwwroot/           # Arquivos estáticos (CSS, JS, imagens)
└── Program.cs         # Ponto de entrada e configuração dos serviços
```

## Como executar

### Pré-requisitos

- [.NET 10 SDK](https://dotnet.microsoft.com/download/dotnet/10.0)

### Passos

```bash
# Clonar o repositório
git clone https://github.com/TheSirLeaf/Personal.Portfolio.git

# Entrar na pasta do projeto
cd Personal.Portfolio

# Restaurar dependências e executar
dotnet run
```

Acesse `https://localhost:<porta>` no navegador (a porta é exibida no console ao iniciar).

## Status

🚧 Em construção — novas seções e conteúdo serão adicionados ao longo do desenvolvimento.

## Licença

Este projeto está licenciado sob a [MIT License](LICENSE).

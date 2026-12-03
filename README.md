# Convívio Animal Hotel

Aplicação de demonstração de um hotel rural pet-friendly em Monsaraz. [Experimentar a versão pública](https://sandu-curagau.github.io/convivio-animal-hotel/). Inclui reservas, serviços e experiências, adoção responsável, apadrinhamento, donativos, informação sobre sustentabilidade, área de cliente e painel de gestão.

## Abrir e executar

Instala o Node.js 24 ou posterior. Num terminal aberto nesta pasta, corre `npm start` e abre [http://127.0.0.1:4173/](http://127.0.0.1:4173/). O projeto usa o SQLite integrado no Node.js e dispensa a instalação de dependências adicionais.

A aplicação guarda os dados em `data/hotel.sqlite` por predefinição. Define `HOTEL_DB` para usar um ficheiro noutra pasta ou `:memory:` para uma sessão temporária. Define `PORT` se a porta 4173 estiver ocupada. O servidor só escuta no endereço local `127.0.0.1`.

Para verificar a instalação e correr os testes de integração, executa `npm test`. Os testes usam uma base de dados temporária e não alteram as simulações que já guardaste.

## Contas de demonstração

Na Área de cliente, os quatro botões de demonstração preenchem as credenciais automaticamente. A palavra-passe de todas estas contas é `Demo2027!`.

| Perfil | E-mail | Acesso |
|---|---|---|
| Visitante | visitante@convivio.example | Área de cliente, historial e preferências |
| Administrador | gestao@convivio.example | Operações, gestão de utilizadores e contas |
| Colaborador | equipa@convivio.example | Receção, alojamento, serviços e contactos |
| Associação | associacao@convivio.example | Registos da associação atribuída |

Também é possível criar uma conta de cliente com dados fictícios. Para ver uma ação na Área de cliente, inicia sessão antes de a realizar. A área inclui uma opção para eliminar contas criadas durante a demonstração.

## Dados e idiomas

- O catálogo inicial contém 15 quartos de três tipos, 12 animais, três campanhas e três associações fictícias. Cada tipo de quarto tem uma galeria de três fotografias de referência. Durante a reserva é apresentada a fotografia do tipo selecionado.
- A interface tem versões em português de Portugal, inglês, italiano, francês, chinês simplificado, coreano, polaco e espanhol. O seletor guarda a escolha no navegador.
- Os preços e o projeto são demonstrativos. Os planos mensais registam a primeira contribuição simulada. Esta versão não executa cobranças recorrentes.
- Os fundos solidários são registados separadamente das reservas. A previsão de 2027 a 2031 é apresentada como uma estimativa do plano de negócios.
- O logótipo fornecido foi incluído no ficheiro original. As fotografias são ilustrações geradas para a demonstração. O pedido de geração descreveu uma quinta caiada em Monsaraz com pessoas e um cão, interiores rurais, serviços, paisagens do Alentejo e retratos de animais acolhidos. Os tipos de letra DM Sans e Playfair Display são servidos localmente com as respetivas licenças.

## Estrutura e publicação

`public/` contém a interface, as traduções, o catálogo inicial e as imagens. `server.mjs` serve a interface e a API, calcula a disponibilidade e os preços, valida os formulários, gere sessões e aplica as permissões no servidor. A simulação de pagamento tem um ponto de integração identificado em `server.mjs`.

A versão pública no GitHub Pages executa as mesmas regras da demonstração com SQLite em WebAssembly. A base de dados é guardada no IndexedDB de cada navegador, sem sincronização entre dispositivos. A sessão de demonstração é mantida no separador. Usa dados fictícios em ambos os ambientes.

Para gerar a versão estática, executa `npm ci` e `npm run build:pages`. O GitHub Actions testa, gera e publica a pasta `dist/` quando há alterações no ramo `main`.

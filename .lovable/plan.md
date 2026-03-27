
# Central de Obrigações Acessórias — ELCONTE

## Identidade Visual
- Azul escuro (#1B3A5C) como cor primária + Verde institucional (#2E7D32) como cor de destaque
- Layout profissional com sidebar de navegação e logo ELCONTE no topo
- Ícones Lucide para cada seção

## Estrutura de Navegação (Sidebar)
- **Dashboard** — painel principal com indicadores
- **Empresas** — cadastro e gestão
- **Obrigações** — cadastro de obrigações acessórias
- **Tarefas** — lista operacional com filtros
- **Relatórios** — visão analítica

## Tela 1: Login Simples
- Tela de login com email/senha (validação local, sem backend)
- Usuário padrão pré-configurado para acesso imediato
- Identidade visual ELCONTE aplicada

## Tela 2: Dashboard Principal
- Cards de resumo: Pendentes, Em Andamento, Concluídas, Atrasadas, Vencendo em 3 dias
- Gráfico de distribuição por esfera (Federal/Estadual/Municipal)
- Lista de obrigações urgentes com destaque de risco
- Distribuição de tarefas por responsável
- Ranking de maior risco

## Tela 3: Cadastro de Empresas
- Formulário completo: razão social, nome fantasia, CNPJ, regime tributário, UF, município, situação cadastral, responsável, observações
- Listagem com busca e filtros
- Vinculação de obrigações à empresa

## Tela 4: Cadastro de Obrigações Acessórias
- Formulário: nome, esfera, periodicidade, órgão, data de vencimento padrão, nível de risco, multa, tipo (A/B/C/D conforme mapa), necessidade de comprovante
- Obrigações pré-cadastradas no MVP (DCTFWeb, EFD-Reinf, eSocial, ECD, ECF, DMED, DIMOB, EFD ICMS/IPI, DeSTDA, DES municipal)
- Classificação por tipo: Nacional, Segmento, Estadual parametrizável, Municipal parametrizável

## Tela 5: Gestão de Tarefas
- Geração semiautomática: botão "Gerar tarefas do mês" cria tarefas com base nas obrigações vinculadas às empresas
- Lista com colunas: empresa, obrigação, competência, prazo, responsável, status, risco, prioridade
- Status: Pendente, Em Andamento, Aguardando Cliente, Concluída, Atrasada, Não Aplicável
- Filtros por: empresa, obrigação, esfera, status, responsável, competência, vencimento, risco
- Alertas visuais: vermelho (vencida), laranja (3 dias), amarelo (7 dias), destaque especial para risco alto
- Atualização automática de status para "Atrasada" quando vencida

## Tela 6: Detalhe da Tarefa
- Dados completos da tarefa: empresa, obrigação, prazo, risco, multa
- Seção de observações/comentários com autor e data
- Campo para registrar protocolo/comprovante (texto por enquanto, sem upload de arquivo)
- Histórico de alterações de status
- Botão de conclusão com registro de data/usuário

## Tela 7: Relatórios
- Tarefas concluídas por período
- Tarefas atrasadas
- Tarefas por responsável (carga de trabalho)
- Tarefas por empresa
- Mapa de risco operacional

## Persistência
- Todos os dados em localStorage para validação do fluxo
- Estrutura preparada para migração futura a Supabase

## Dados pré-cadastrados
- Lista de obrigações federais, estaduais e municipais conforme o mapa definido
- Classificação de risco padrão (Alto/Médio/Baixo) por obrigação

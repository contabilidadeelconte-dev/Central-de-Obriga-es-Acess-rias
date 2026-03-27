import { ObrigacaoAcessoria } from '@/types';

export const obrigacoesPadrao: ObrigacaoAcessoria[] = [
  // Federal Mensal — Tipo A
  {
    id: 'ob-001', nome: 'DCTFWeb + MIT', esfera: 'federal', periodicidade: 'mensal',
    descricao: 'Declaração de Débitos e Créditos Tributários Federais via Web com Módulo de Inclusão de Tributos',
    orgao: 'Receita Federal', diaVencimentoPadrao: 15, nivelRisco: 'alto',
    multa: '2% ao mês sobre o montante dos tributos', tipo: 'A', necessitaComprovante: true, ativa: true,
  },
  {
    id: 'ob-002', nome: 'EFD-Reinf', esfera: 'federal', periodicidade: 'mensal',
    descricao: 'Escrituração Fiscal Digital de Retenções e Outras Informações Fiscais',
    orgao: 'Receita Federal / SPED', diaVencimentoPadrao: 15, nivelRisco: 'alto',
    multa: 'R$ 500 a R$ 1.500 por mês-calendário', tipo: 'A', necessitaComprovante: true, ativa: true,
  },
  {
    id: 'ob-003', nome: 'eSocial', esfera: 'federal', periodicidade: 'mensal',
    descricao: 'Sistema de Escrituração Digital das Obrigações Fiscais, Previdenciárias e Trabalhistas',
    orgao: 'Governo Federal', diaVencimentoPadrao: 15, nivelRisco: 'alto',
    multa: 'Varia conforme evento — R$ 400 a R$ 181.284,63', tipo: 'A', necessitaComprovante: true, ativa: true,
  },
  // Federal Anual — Tipo A
  {
    id: 'ob-004', nome: 'ECD', esfera: 'federal', periodicidade: 'anual',
    descricao: 'Escrituração Contábil Digital',
    orgao: 'Receita Federal / SPED', diaVencimentoPadrao: 30, nivelRisco: 'alto',
    multa: '0,5% do valor da receita bruta', tipo: 'A', necessitaComprovante: true, ativa: true,
  },
  {
    id: 'ob-005', nome: 'ECF', esfera: 'federal', periodicidade: 'anual',
    descricao: 'Escrituração Contábil Fiscal — apuração de IRPJ e CSLL',
    orgao: 'Receita Federal / SPED', diaVencimentoPadrao: 31, nivelRisco: 'alto',
    multa: '3% do valor omitido', tipo: 'A', necessitaComprovante: true, ativa: true,
  },
  {
    id: 'ob-006', nome: 'DEFIS', esfera: 'federal', periodicidade: 'anual',
    descricao: 'Declaração de Informações Socioeconômicas e Fiscais — Simples Nacional',
    orgao: 'Receita Federal', diaVencimentoPadrao: 31, nivelRisco: 'medio',
    multa: 'Impedimento de gerar DAS', tipo: 'A', necessitaComprovante: false, ativa: true,
  },
  // Federal Setorial — Tipo B
  {
    id: 'ob-007', nome: 'DMED', esfera: 'federal', periodicidade: 'anual',
    descricao: 'Declaração de Serviços Médicos e de Saúde',
    orgao: 'Receita Federal', diaVencimentoPadrao: 28, nivelRisco: 'medio',
    multa: 'R$ 500 por mês-calendário', tipo: 'B', necessitaComprovante: true, ativa: true,
  },
  {
    id: 'ob-008', nome: 'DIMOB', esfera: 'federal', periodicidade: 'anual',
    descricao: 'Declaração de Informações sobre Atividades Imobiliárias',
    orgao: 'Receita Federal', diaVencimentoPadrao: 28, nivelRisco: 'medio',
    multa: 'R$ 500 por mês-calendário', tipo: 'B', necessitaComprovante: true, ativa: true,
  },
  {
    id: 'ob-009', nome: 'e-Financeira', esfera: 'federal', periodicidade: 'semestral',
    descricao: 'Prestação de informações relativas às operações financeiras',
    orgao: 'Receita Federal / SPED', diaVencimentoPadrao: 31, nivelRisco: 'medio',
    multa: 'R$ 500 a R$ 1.500 por mês-calendário', tipo: 'B', necessitaComprovante: true, ativa: true,
  },
  {
    id: 'ob-010', nome: 'DeRE', esfera: 'federal', periodicidade: 'mensal',
    descricao: 'Declaração de Regime Específico — Reforma Tributária CBS/IBS',
    orgao: 'Receita Federal', diaVencimentoPadrao: 20, nivelRisco: 'medio',
    multa: 'Conforme regulamentação', tipo: 'B', necessitaComprovante: true, ativa: true,
  },
  // Estadual — Tipo C
  {
    id: 'ob-011', nome: 'EFD ICMS/IPI', esfera: 'estadual', periodicidade: 'mensal',
    descricao: 'Escrituração Fiscal Digital do ICMS e IPI',
    orgao: 'SEFAZ / SPED', diaVencimentoPadrao: 20, nivelRisco: 'alto',
    multa: 'Varia por UF — R$ 200 a R$ 5.000 por período', tipo: 'C', necessitaComprovante: true, ativa: true,
  },
  {
    id: 'ob-012', nome: 'DeSTDA', esfera: 'estadual', periodicidade: 'mensal',
    descricao: 'Declaração de Substituição Tributária, Diferencial de Alíquota e Antecipação',
    orgao: 'SEFAZ', diaVencimentoPadrao: 28, nivelRisco: 'medio',
    multa: 'Varia por UF', tipo: 'C', necessitaComprovante: false, ativa: true,
  },
  {
    id: 'ob-013', nome: 'GIA', esfera: 'estadual', periodicidade: 'mensal',
    descricao: 'Guia de Informação e Apuração do ICMS',
    orgao: 'SEFAZ', diaVencimentoPadrao: 15, nivelRisco: 'medio',
    multa: 'Varia por UF', tipo: 'C', necessitaComprovante: false, ativa: true,
  },
  // Municipal — Tipo D
  {
    id: 'ob-014', nome: 'DES / Declaração de Serviços', esfera: 'municipal', periodicidade: 'mensal',
    descricao: 'Declaração Eletrônica de Serviços prestados e tomados',
    orgao: 'Prefeitura Municipal', diaVencimentoPadrao: 10, nivelRisco: 'medio',
    multa: 'Varia por município', tipo: 'D', necessitaComprovante: false, ativa: true,
  },
  {
    id: 'ob-015', nome: 'NFS-e / Conferência de Emissão', esfera: 'municipal', periodicidade: 'mensal',
    descricao: 'Rotina de conferência e fechamento das notas fiscais de serviço eletrônicas',
    orgao: 'Prefeitura Municipal', diaVencimentoPadrao: 5, nivelRisco: 'baixo',
    multa: 'Varia por município', tipo: 'D', necessitaComprovante: false, ativa: true,
  },
];

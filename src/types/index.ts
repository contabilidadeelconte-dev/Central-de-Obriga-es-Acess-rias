export type Esfera = 'federal' | 'estadual' | 'municipal';
export type Periodicidade = 'mensal' | 'anual' | 'semestral' | 'eventual';
export type TipoObrigacao = 'A' | 'B' | 'C' | 'D';
export type NivelRisco = 'alto' | 'medio' | 'baixo';
export type Prioridade = 'alta' | 'media' | 'baixa';
export type RegimeTributario = 'simples_nacional' | 'lucro_presumido' | 'lucro_real' | 'mei';
export type SituacaoCadastral = 'ativa' | 'inativa' | 'suspensa' | 'baixada';

export type StatusTarefa =
  | 'pendente'
  | 'em_andamento'
  | 'aguardando_cliente'
  | 'concluida'
  | 'atrasada'
  | 'nao_aplicavel';

export interface Empresa {
  id: string;
  razaoSocial: string;
  nomeFantasia: string;
  cnpj: string;
  inscricaoEstadual?: string;
  inscricaoMunicipal?: string;
  regimeTributario: RegimeTributario;
  esfera: Esfera[];
  uf: string;
  municipio: string;
  situacaoCadastral: SituacaoCadastral;
  responsavel: string;
  observacoes: string;
  obrigacoesIds: string[];
  tipoCertificado?: string;
  vencimentoCertificado?: string;
  certificadoUrl?: string;
  criadoEm: string;
}

export interface ObrigacaoAcessoria {
  id: string;
  nome: string;
  esfera: Esfera;
  periodicidade: Periodicidade;
  descricao: string;
  orgao: string;
  diaVencimentoPadrao: number;
  nivelRisco: NivelRisco;
  multa: string;
  tipo: TipoObrigacao;
  necessitaComprovante: boolean;
  ativa: boolean;
}

export interface Observacao {
  id: string;
  texto: string;
  autor: string;
  criadoEm: string;
}

export interface HistoricoStatus {
  status: StatusTarefa;
  data: string;
  usuario: string;
}

export interface Tarefa {
  id: string;
  empresaId: string;
  obrigacaoId: string;
  competencia: string; // "2026-03"
  prazoEntrega: string; // ISO date
  responsavel: string;
  status: StatusTarefa;
  prioridade: Prioridade;
  nivelRisco: NivelRisco;
  multa: string;
  observacoes: Observacao[];
  protocolo: string;
  concluidaEm: string | null;
  concluidaPor: string | null;
  historicoStatus: HistoricoStatus[];
  criadoEm: string;
}

export interface Usuario {
  email: string;
  nome: string;
  perfil: 'administrador' | 'gestor' | 'operacional';
}

export type StatusParcelamento = 'ativo' | 'quitado' | 'inadimplente' | 'suspenso';

export interface Parcelamento {
  id: string;
  empresaId: string;
  esfera: Esfera;
  orgao: string;
  descricao: string;
  numeroProcesso: string;
  valorTotal: number;
  valorParcela: number;
  totalParcelas: number;
  parcelaAtual: number;
  dataInicio: string;
  vencimentoProximaParcela: string;
  status: StatusParcelamento;
  observacoes: string;
  criadoEm: string;
}

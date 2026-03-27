import { useState, useEffect, useCallback } from 'react';
import { Empresa, ObrigacaoAcessoria, Tarefa, StatusTarefa, Observacao, HistoricoStatus, Usuario, Parcelamento, StatusParcelamento } from '@/types';
import { obrigacoesPadrao } from '@/data/obrigacoes-padrao';
import { supabase } from '@/lib/supabase';

// ─────────────────────────────────────────────
// Column-name mappers (DB snake_case ↔ TS camelCase)
// ─────────────────────────────────────────────

function dbToEmpresa(row: Record<string, unknown>): Empresa {
  return {
    id: row.id as string,
    razaoSocial: row.razao_social as string,
    nomeFantasia: (row.nome_fantasia as string) ?? '',
    cnpj: row.cnpj as string,
    inscricaoEstadual: (row.inscricao_estadual as string) ?? '',
    inscricaoMunicipal: (row.inscricao_municipal as string) ?? '',
    regimeTributario: row.regime_tributario as Empresa['regimeTributario'],
    esfera: (row.esfera as Empresa['esfera']) ?? [],
    uf: (row.uf as string) ?? '',
    municipio: (row.municipio as string) ?? '',
    situacaoCadastral: row.situacao_cadastral as Empresa['situacaoCadastral'],
    responsavel: (row.responsavel as string) ?? '',
    observacoes: (row.observacoes as string) ?? '',
    tipoCertificado: (row.tipo_certificado as string) ?? '',
    vencimentoCertificado: (row.vencimento_certificado as string) ?? '',
    certificadoUrl: (row.certificado_url as string) ?? '',
    obrigacoesIds: (row.obrigacoes_ids as string[]) ?? [],
    criadoEm: row.criado_em as string,
  };
}

function empresaToDB(e: Empresa) {
  return {
    id: e.id,
    razao_social: e.razaoSocial,
    nome_fantasia: e.nomeFantasia,
    cnpj: e.cnpj,
    inscricao_estadual: e.inscricaoEstadual || null,
    inscricao_municipal: e.inscricaoMunicipal || null,
    regime_tributario: e.regimeTributario,
    esfera: e.esfera,
    uf: e.uf,
    municipio: e.municipio,
    situacao_cadastral: e.situacaoCadastral,
    responsavel: e.responsavel,
    observacoes: e.observacoes,
    tipo_certificado: e.tipoCertificado || null,
    vencimento_certificado: e.vencimentoCertificado || null,
    certificado_url: e.certificadoUrl || null,
    obrigacoes_ids: e.obrigacoesIds,
  };
}

function dbToObrigacao(row: Record<string, unknown>): ObrigacaoAcessoria {
  return {
    id: row.id as string,
    nome: row.nome as string,
    esfera: row.esfera as ObrigacaoAcessoria['esfera'],
    periodicidade: row.periodicidade as ObrigacaoAcessoria['periodicidade'],
    descricao: (row.descricao as string) ?? '',
    orgao: (row.orgao as string) ?? '',
    diaVencimentoPadrao: (row.dia_vencimento_padrao as number) ?? 15,
    nivelRisco: row.nivel_risco as ObrigacaoAcessoria['nivelRisco'],
    multa: (row.multa as string) ?? '',
    tipo: row.tipo as ObrigacaoAcessoria['tipo'],
    necessitaComprovante: (row.necessita_comprovante as boolean) ?? false,
    ativa: (row.ativa as boolean) ?? true,
  };
}

function obrigacaoToDB(o: ObrigacaoAcessoria) {
  return {
    id: o.id,
    nome: o.nome,
    esfera: o.esfera,
    periodicidade: o.periodicidade,
    descricao: o.descricao,
    orgao: o.orgao,
    dia_vencimento_padrao: o.diaVencimentoPadrao,
    nivel_risco: o.nivelRisco,
    multa: o.multa,
    tipo: o.tipo,
    necessita_comprovante: o.necessitaComprovante,
    ativa: o.ativa,
  };
}

function dbToTarefa(row: Record<string, unknown>): Tarefa {
  return {
    id: row.id as string,
    empresaId: row.empresa_id as string,
    obrigacaoId: row.obrigacao_id as string,
    competencia: row.competencia as string,
    prazoEntrega: row.prazo_entrega as string,
    responsavel: (row.responsavel as string) ?? '',
    status: row.status as StatusTarefa,
    prioridade: row.prioridade as Tarefa['prioridade'],
    nivelRisco: row.nivel_risco as Tarefa['nivelRisco'],
    multa: (row.multa as string) ?? '',
    observacoes: (row.observacoes as Observacao[]) ?? [],
    protocolo: (row.protocolo as string) ?? '',
    concluidaEm: (row.concluida_em as string) ?? null,
    concluidaPor: (row.concluida_por as string) ?? null,
    historicoStatus: (row.historico_status as HistoricoStatus[]) ?? [],
    criadoEm: row.criado_em as string,
  };
}

function tarefaToDB(t: Tarefa) {
  return {
    id: t.id,
    empresa_id: t.empresaId,
    obrigacao_id: t.obrigacaoId,
    competencia: t.competencia,
    prazo_entrega: t.prazoEntrega,
    responsavel: t.responsavel,
    status: t.status,
    prioridade: t.prioridade,
    nivel_risco: t.nivelRisco,
    multa: t.multa,
    observacoes: t.observacoes,
    protocolo: t.protocolo,
    concluida_em: t.concluidaEm,
    concluida_por: t.concluidaPor,
    historico_status: t.historicoStatus,
  };
}

// ─────────────────────────────────────────────
// Hooks
// ─────────────────────────────────────────────

export function useEmpresas() {
  const [empresas, setEmpresas] = useState<Empresa[]>([]);

  useEffect(() => {
    supabase.from('empresas').select('*').then(({ data }) => {
      if (data) setEmpresas(data.map(dbToEmpresa));
    });
  }, []);

  const addEmpresa = useCallback(async (e: Empresa): Promise<string | null> => {
    const { data, error } = await supabase.from('empresas').insert(empresaToDB(e)).select().single();
    if (error) return error.message;
    if (data) setEmpresas(prev => [...prev, dbToEmpresa(data)]);
    return null;
  }, []);

  const updateEmpresa = useCallback(async (e: Empresa): Promise<string | null> => {
    const { data, error } = await supabase.from('empresas').update(empresaToDB(e)).eq('id', e.id).select().single();
    if (error) return error.message;
    if (data) setEmpresas(prev => prev.map(x => x.id === e.id ? dbToEmpresa(data) : x));
    return null;
  }, []);

  const deleteEmpresa = useCallback(async (id: string) => {
    await supabase.from('empresas').delete().eq('id', id);
    setEmpresas(prev => prev.filter(x => x.id !== id));
  }, []);

  const uploadCertificado = useCallback(async (empresaId: string, file: File): Promise<string | null> => {
    const ext = file.name.split('.').pop();
    const path = `${empresaId}/${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from('certificados').upload(path, file, { upsert: true });
    if (error) return null;
    const { data } = supabase.storage.from('certificados').getPublicUrl(path);
    return data.publicUrl;
  }, []);

  return { empresas, addEmpresa, updateEmpresa, deleteEmpresa, uploadCertificado };
}

export function useObrigacoes() {
  const [obrigacoes, setObrigacoes] = useState<ObrigacaoAcessoria[]>([]);

  useEffect(() => {
    supabase.from('obrigacoes_acessorias').select('*').then(async ({ data }) => {
      if (data && data.length > 0) {
        setObrigacoes(data.map(dbToObrigacao));
      } else {
        // Seed with default obligations if table is empty
        // Omit 'id' so Postgres generates valid UUIDs (seed IDs like 'ob-001' are not UUIDs)
        const rows = obrigacoesPadrao.map(o => {
          const { id: _id, ...rest } = obrigacaoToDB(o);
          return rest;
        });
        const { data: inserted } = await supabase.from('obrigacoes_acessorias').insert(rows).select();
        if (inserted) setObrigacoes(inserted.map(dbToObrigacao));
      }
    });
  }, []);

  const addObrigacao = useCallback(async (o: ObrigacaoAcessoria) => {
    const { data } = await supabase.from('obrigacoes_acessorias').insert(obrigacaoToDB(o)).select().single();
    if (data) setObrigacoes(prev => [...prev, dbToObrigacao(data)]);
  }, []);

  const updateObrigacao = useCallback(async (o: ObrigacaoAcessoria) => {
    const { data } = await supabase.from('obrigacoes_acessorias').update(obrigacaoToDB(o)).eq('id', o.id).select().single();
    if (data) setObrigacoes(prev => prev.map(x => x.id === o.id ? dbToObrigacao(data) : x));
  }, []);

  return { obrigacoes, addObrigacao, updateObrigacao };
}

export function useTarefas() {
  const [tarefas, setTarefas] = useState<Tarefa[]>([]);

  useEffect(() => {
    supabase.from('tarefas').select('*').then(({ data }) => {
      if (data) setTarefas(data.map(dbToTarefa));
    });

    // Realtime subscription for collaborative updates
    const channel = supabase
      .channel('tarefas-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tarefas' }, () => {
        supabase.from('tarefas').select('*').then(({ data }) => {
          if (data) setTarefas(data.map(dbToTarefa));
        });
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, []);

  const addTarefa = useCallback(async (t: Tarefa) => {
    const { data } = await supabase.from('tarefas').insert(tarefaToDB(t)).select().single();
    if (data) setTarefas(prev => [...prev, dbToTarefa(data)]);
  }, []);

  const addTarefas = useCallback(async (ts: Tarefa[]) => {
    const { data } = await supabase.from('tarefas').insert(ts.map(tarefaToDB)).select();
    if (data) setTarefas(prev => [...prev, ...data.map(dbToTarefa)]);
  }, []);

  const updateStatus = useCallback(async (id: string, status: StatusTarefa, usuario: string) => {
    const tarefa = await supabase.from('tarefas').select('*').eq('id', id).single();
    if (!tarefa.data) return;
    const current = dbToTarefa(tarefa.data);
    const hist: HistoricoStatus = { status, data: new Date().toISOString(), usuario };
    const updated: Partial<ReturnType<typeof tarefaToDB>> = {
      status,
      historico_status: [...current.historicoStatus, hist],
      ...(status === 'concluida' ? { concluida_em: new Date().toISOString(), concluida_por: usuario } : {}),
    };
    const { data } = await supabase.from('tarefas').update(updated).eq('id', id).select().single();
    if (data) setTarefas(prev => prev.map(t => t.id === id ? dbToTarefa(data) : t));
  }, []);

  const addObservacao = useCallback(async (tarefaId: string, obs: Observacao) => {
    const tarefa = await supabase.from('tarefas').select('observacoes').eq('id', tarefaId).single();
    if (!tarefa.data) return;
    const current = (tarefa.data.observacoes as Observacao[]) ?? [];
    const { data } = await supabase.from('tarefas').update({ observacoes: [...current, obs] }).eq('id', tarefaId).select().single();
    if (data) setTarefas(prev => prev.map(t => t.id === tarefaId ? dbToTarefa(data) : t));
  }, []);

  const updateProtocolo = useCallback(async (tarefaId: string, protocolo: string) => {
    const { data } = await supabase.from('tarefas').update({ protocolo }).eq('id', tarefaId).select().single();
    if (data) setTarefas(prev => prev.map(t => t.id === tarefaId ? dbToTarefa(data) : t));
  }, []);

  const updateResponsavel = useCallback(async (tarefaId: string, responsavel: string) => {
    const { data } = await supabase.from('tarefas').update({ responsavel }).eq('id', tarefaId).select().single();
    if (data) setTarefas(prev => prev.map(t => t.id === tarefaId ? dbToTarefa(data) : t));
  }, []);

  const checkAtrasadas = useCallback(async () => {
    const now = new Date().toISOString();
    // Fetch tasks that are overdue and not already in a terminal state
    const { data: vencidas } = await supabase
      .from('tarefas')
      .select('*')
      .lt('prazo_entrega', now)
      .not('status', 'in', '("concluida","nao_aplicavel","atrasada")');

    if (!vencidas || vencidas.length === 0) return;

    const atualizadas = await Promise.all(vencidas.map(async (row) => {
      const current = dbToTarefa(row);
      const hist: HistoricoStatus = { status: 'atrasada', data: now, usuario: 'Sistema' };
      const { data } = await supabase.from('tarefas').update({
        status: 'atrasada',
        historico_status: [...current.historicoStatus, hist],
      }).eq('id', current.id).select().single();
      return data ? dbToTarefa(data) : current;
    }));

    setTarefas(prev => prev.map(t => {
      const atualizada = atualizadas.find(a => a.id === t.id);
      return atualizada ?? t;
    }));
  }, []);

  return { tarefas, addTarefa, addTarefas, updateStatus, addObservacao, updateProtocolo, updateResponsavel, checkAtrasadas };
}

function usuarioFromSession(session: { user: { id: string; email?: string; user_metadata?: Record<string, unknown> } }): Usuario {
  const meta = session.user.user_metadata ?? {};
  return {
    email: session.user.email ?? '',
    nome: (meta.nome as string) ?? session.user.email ?? '',
    perfil: (meta.perfil as Usuario['perfil']) ?? 'administrador',
  };
}

export function useAuth() {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // onAuthStateChange fires INITIAL_SESSION from localStorage cache — near-instant, no network.
    // We release loading immediately and then update perfil from DB in the background.
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        // Show app immediately with JWT data (no network wait)
        setUsuario(usuarioFromSession(session));
        // Then silently update perfil from the usuarios table in background
        supabase.from('usuarios').select('nome, perfil').eq('id', session.user.id).single()
          .then(({ data }) => {
            if (data) {
              setUsuario({
                email: session.user.email ?? '',
                nome: data.nome ?? session.user.email ?? '',
                perfil: (data.perfil as Usuario['perfil']) ?? 'administrador',
              });
            }
          });
      } else {
        setUsuario(null);
      }
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const login = useCallback(async (email: string, senha: string): Promise<string | null> => {
    const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
    if (error) return error.message;
    return null;
  }, []);

  const register = useCallback(async (email: string, senha: string, nome: string): Promise<string | null> => {
    const { error } = await supabase.auth.signUp({
      email,
      password: senha,
      options: { data: { nome, perfil: 'operacional' } },
    });
    if (error) return error.message;
    return null;
  }, []);

  const logout = useCallback(async () => {
    await supabase.auth.signOut();
  }, []);

  return { usuario, loading, login, register, logout };
}

function dbToParcelamento(row: Record<string, unknown>): Parcelamento {
  return {
    id: row.id as string,
    empresaId: row.empresa_id as string,
    esfera: row.esfera as Parcelamento['esfera'],
    orgao: (row.orgao as string) ?? '',
    descricao: (row.descricao as string) ?? '',
    numeroProcesso: (row.numero_processo as string) ?? '',
    valorTotal: (row.valor_total as number) ?? 0,
    valorParcela: (row.valor_parcela as number) ?? 0,
    totalParcelas: (row.total_parcelas as number) ?? 1,
    parcelaAtual: (row.parcela_atual as number) ?? 1,
    dataInicio: (row.data_inicio as string) ?? '',
    vencimentoProximaParcela: (row.vencimento_proxima_parcela as string) ?? '',
    status: (row.status as StatusParcelamento) ?? 'ativo',
    observacoes: (row.observacoes as string) ?? '',
    criadoEm: row.criado_em as string,
  };
}

function parcelamentoToDB(p: Parcelamento) {
  return {
    id: p.id,
    empresa_id: p.empresaId,
    esfera: p.esfera,
    orgao: p.orgao,
    descricao: p.descricao,
    numero_processo: p.numeroProcesso,
    valor_total: p.valorTotal,
    valor_parcela: p.valorParcela,
    total_parcelas: p.totalParcelas,
    parcela_atual: p.parcelaAtual,
    data_inicio: p.dataInicio || null,
    vencimento_proxima_parcela: p.vencimentoProximaParcela || null,
    status: p.status,
    observacoes: p.observacoes,
  };
}

export function useParcelamentos() {
  const [parcelamentos, setParcelamentos] = useState<Parcelamento[]>([]);

  useEffect(() => {
    supabase.from('parcelamentos').select('*').order('criado_em', { ascending: false }).then(({ data }) => {
      if (data) setParcelamentos(data.map(dbToParcelamento));
    });
  }, []);

  const addParcelamento = useCallback(async (p: Parcelamento): Promise<string | null> => {
    const { data, error } = await supabase.from('parcelamentos').insert(parcelamentoToDB(p)).select().single();
    if (error) return error.message;
    if (data) setParcelamentos(prev => [dbToParcelamento(data), ...prev]);
    return null;
  }, []);

  const updateParcelamento = useCallback(async (p: Parcelamento): Promise<string | null> => {
    const { data, error } = await supabase.from('parcelamentos').update(parcelamentoToDB(p)).eq('id', p.id).select().single();
    if (error) return error.message;
    if (data) setParcelamentos(prev => prev.map(x => x.id === p.id ? dbToParcelamento(data) : x));
    return null;
  }, []);

  const deleteParcelamento = useCallback(async (id: string) => {
    await supabase.from('parcelamentos').delete().eq('id', id);
    setParcelamentos(prev => prev.filter(x => x.id !== id));
  }, []);

  return { parcelamentos, addParcelamento, updateParcelamento, deleteParcelamento };
}

export function useUsuarios() {
  const [usuarios, setUsuarios] = useState<{ id: string; nome: string; email: string; perfil: string }[]>([]);
  useEffect(() => {
    supabase.from('usuarios').select('id, nome, email, perfil').then(({ data }) => {
      if (data) setUsuarios(data as typeof usuarios);
    });
  }, []);
  return { usuarios };
}

export function generateId() {
  return crypto.randomUUID();
}

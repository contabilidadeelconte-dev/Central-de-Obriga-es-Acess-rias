import { useState, useMemo } from 'react';
import { useEmpresas, useObrigacoes, useTarefas, useAuth, useUsuarios, generateId } from '@/store/useStore';
import { Tarefa, StatusTarefa, NivelRisco, Observacao } from '@/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { CheckSquare, Calendar, Plus, Search, MessageSquare, Send } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { toast } from 'sonner';

const STATUS_OPTIONS: { value: StatusTarefa; label: string; color: string }[] = [
  { value: 'pendente', label: 'Pendente', color: 'bg-muted text-muted-foreground' },
  { value: 'em_andamento', label: 'Em Andamento', color: 'bg-primary/10 text-primary' },
  { value: 'aguardando_cliente', label: 'Aguardando Cliente', color: 'bg-[hsl(var(--warning))]/10 text-[hsl(var(--warning))]' },
  { value: 'concluida', label: 'Concluída', color: 'bg-accent/10 text-accent' },
  { value: 'atrasada', label: 'Atrasada', color: 'bg-destructive/10 text-destructive' },
  { value: 'nao_aplicavel', label: 'Não Aplicável', color: 'bg-muted text-muted-foreground' },
];

const Tarefas = () => {
  const { empresas } = useEmpresas();
  const { obrigacoes } = useObrigacoes();
  const { tarefas, addTarefas, updateStatus, addObservacao, updateProtocolo, updateResponsavel } = useTarefas();
  const { usuario } = useAuth();
  const { usuarios } = useUsuarios();
  const canGenerate = usuario?.perfil !== 'operacional';

  const now = new Date();
  const competenciaAtual = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

  const [busca, setBusca] = useState('');
  const [filtroStatus, setFiltroStatus] = useState<string>('todos');
  const [filtroEsfera, setFiltroEsfera] = useState<string>('todas');
  const [filtroRisco, setFiltroRisco] = useState<string>('todos');
  const [filtroCompetencia, setFiltroCompetencia] = useState<string>('todas');
  const [competenciaGerar, setCompetenciaGerar] = useState<string>(competenciaAtual);
  const [selectedTarefa, setSelectedTarefa] = useState<Tarefa | null>(null);
  const [novaObs, setNovaObs] = useState('');
  const [protocolo, setProtocolo] = useState('');

  // Build list of competência options for selector (12 months back + 3 months forward)
  const competenciaOptions = useMemo(() => {
    const options: string[] = [];
    for (let i = -12; i <= 3; i++) {
      const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
      options.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
    }
    return options.sort((a, b) => b.localeCompare(a));
  }, []);

  // Unique competências present in existing tasks (for filter)
  const competenciasExistentes = useMemo(() => {
    const set = new Set(tarefas.map(t => t.competencia));
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [tarefas]);

  const [pagina, setPagina] = useState(0);
  const POR_PAGINA = 20;

  const filtered = useMemo(() => {
    setPagina(0);
    const buscaLower = busca.toLowerCase();
    const buscaDigits = busca.replace(/\D/g, '');
    return tarefas.filter(t => {
      const ob = obrigacoes.find(o => o.id === t.obrigacaoId);
      const emp = empresas.find(e => e.id === t.empresaId);
      const matchBusca = !busca
        || ob?.nome.toLowerCase().includes(buscaLower)
        || emp?.razaoSocial.toLowerCase().includes(buscaLower)
        || emp?.nomeFantasia?.toLowerCase().includes(buscaLower)
        || (buscaDigits.length >= 3 && emp?.cnpj.replace(/\D/g, '').includes(buscaDigits))
        || t.responsavel?.toLowerCase().includes(buscaLower);
      const matchStatus = filtroStatus === 'todos' || t.status === filtroStatus;
      const matchEsfera = filtroEsfera === 'todas' || ob?.esfera === filtroEsfera;
      const matchRisco = filtroRisco === 'todos' || t.nivelRisco === filtroRisco;
      const matchCompetencia = filtroCompetencia === 'todas' || t.competencia === filtroCompetencia;
      return matchBusca && matchStatus && matchEsfera && matchRisco && matchCompetencia;
    }).sort((a, b) => new Date(a.prazoEntrega).getTime() - new Date(b.prazoEntrega).getTime());
  }, [tarefas, busca, filtroStatus, filtroEsfera, filtroRisco, filtroCompetencia, obrigacoes, empresas]);

  const paginadas = useMemo(() => filtered.slice(pagina * POR_PAGINA, (pagina + 1) * POR_PAGINA), [filtered, pagina]);
  const totalPaginas = Math.ceil(filtered.length / POR_PAGINA);

  const gerarTarefas = () => {
    const [ano, mes] = competenciaGerar.split('-').map(Number);
    const refDate = new Date(ano, mes - 1, 1); // first day of selected month
    const novas: Tarefa[] = [];

    empresas.forEach(emp => {
      if (emp.situacaoCadastral !== 'ativa') return;
      emp.obrigacoesIds.forEach(obId => {
        const ob = obrigacoes.find(o => o.id === obId);
        if (!ob || !ob.ativa) return;
        if (ob.periodicidade === 'anual' && refDate.getMonth() !== 0) return;
        if (ob.periodicidade === 'semestral' && ![0, 6].includes(refDate.getMonth())) return;
        const exists = tarefas.some(t => t.empresaId === emp.id && t.obrigacaoId === obId && t.competencia === competenciaGerar);
        if (exists) return;

        const prazo = new Date(ano, mes - 1, Math.min(ob.diaVencimentoPadrao, 28));

        novas.push({
          id: generateId(), empresaId: emp.id, obrigacaoId: obId, competencia: competenciaGerar, prazoEntrega: prazo.toISOString(),
          responsavel: emp.responsavel, status: 'pendente', prioridade: ob.nivelRisco === 'alto' ? 'alta' : ob.nivelRisco === 'medio' ? 'media' : 'baixa',
          nivelRisco: ob.nivelRisco, multa: ob.multa, observacoes: [], protocolo: '', concluidaEm: null, concluidaPor: null,
          historicoStatus: [{ status: 'pendente', data: new Date().toISOString(), usuario: usuario?.nome || 'Sistema' }],
          criadoEm: new Date().toISOString(),
        });
      });
    });

    if (novas.length > 0) {
      addTarefas(novas);
      toast.success(`${novas.length} tarefas geradas para ${competenciaGerar}`);
    } else {
      toast.info('Nenhuma nova tarefa para gerar. Verifique se há empresas com obrigações vinculadas.');
    }
  };

  const handleStatusChange = (tarefaId: string, status: StatusTarefa) => {
    const nomeUsuario = usuario?.nome || 'Sistema';
    updateStatus(tarefaId, status, nomeUsuario);
    if (selectedTarefa?.id === tarefaId) {
      const agora = new Date().toISOString();
      setSelectedTarefa(prev => prev ? {
        ...prev,
        status,
        ...(status === 'concluida' ? { concluidaEm: agora, concluidaPor: nomeUsuario } : {}),
        historicoStatus: [...prev.historicoStatus, { status, data: agora, usuario: nomeUsuario }],
      } : null);
    }
    toast.success(`Status atualizado para "${STATUS_OPTIONS.find(s => s.value === status)?.label}"`);
  };

  const handleAddObs = () => {
    if (!novaObs.trim() || !selectedTarefa) return;
    const obs: Observacao = { id: generateId(), texto: novaObs, autor: usuario?.nome || 'Sistema', criadoEm: new Date().toISOString() };
    addObservacao(selectedTarefa.id, obs);
    setSelectedTarefa(prev => prev ? { ...prev, observacoes: [...prev.observacoes, obs] } : null);
    setNovaObs('');
  };

  const handleProtocolo = () => {
    if (!selectedTarefa) return;
    updateProtocolo(selectedTarefa.id, protocolo);
    setSelectedTarefa(prev => prev ? { ...prev, protocolo } : null);
    toast.success('Protocolo salvo');
  };

  const handleResponsavel = (novoResponsavel: string) => {
    if (!selectedTarefa) return;
    updateResponsavel(selectedTarefa.id, novoResponsavel);
    setSelectedTarefa(prev => prev ? { ...prev, responsavel: novoResponsavel } : null);
    toast.success('Responsável atualizado');
  };

  const getEmpresaNome = (id: string) => { const e = empresas.find(x => x.id === id); return e?.nomeFantasia || e?.razaoSocial || '—'; };
  const getObrigacaoNome = (id: string) => obrigacoes.find(o => o.id === id)?.nome || '—';
  const getObrigacao = (id: string) => obrigacoes.find(o => o.id === id);

  const statusBadge = (status: StatusTarefa) => {
    const opt = STATUS_OPTIONS.find(s => s.value === status);
    return <Badge variant="outline" className={opt?.color}>{opt?.label}</Badge>;
  };
  const riskBadge = (r: NivelRisco) => {
    const cls = r === 'alto' ? 'bg-destructive/10 text-destructive' : r === 'medio' ? 'bg-[hsl(var(--warning))]/10 text-[hsl(var(--warning))]' : 'bg-accent/10 text-accent';
    return <Badge variant="outline" className={cls}>{r}</Badge>;
  };

  const getRowHighlight = (t: Tarefa) => {
    if (t.status === 'concluida' || t.status === 'nao_aplicavel') return '';
    const dias = Math.ceil((new Date(t.prazoEntrega).getTime() - Date.now()) / 86400000);
    if (dias < 0) return 'bg-destructive/5';
    if (dias <= 3) return 'bg-[hsl(var(--warning))]/5';
    if (dias <= 7) return 'bg-[hsl(var(--warning))]/3';
    return '';
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-bold">Tarefas</h2>
          <p className="text-sm text-muted-foreground">{tarefas.length} tarefas no sistema</p>
        </div>
        {canGenerate && (
        <div className="flex items-center gap-2">
          <Select value={competenciaGerar} onValueChange={setCompetenciaGerar}>
            <SelectTrigger className="w-36"><SelectValue placeholder="Competência" /></SelectTrigger>
            <SelectContent>
              {competenciaOptions.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
          <Button onClick={gerarTarefas}><Calendar className="mr-2 h-4 w-4" />Gerar Tarefas</Button>
        </div>
        )}
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Buscar por empresa, CNPJ, obrigação ou responsável..." value={busca} onChange={e => setBusca(e.target.value)} className="pl-10" />
        </div>
        <Select value={filtroCompetencia} onValueChange={setFiltroCompetencia}>
          <SelectTrigger className="w-36"><SelectValue placeholder="Competência" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="todas">Todas as Comp.</SelectItem>
            {competenciasExistentes.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filtroStatus} onValueChange={setFiltroStatus}>
          <SelectTrigger className="w-44"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent><SelectItem value="todos">Todos os Status</SelectItem>{STATUS_OPTIONS.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}</SelectContent>
        </Select>
        <Select value={filtroEsfera} onValueChange={setFiltroEsfera}>
          <SelectTrigger className="w-36"><SelectValue placeholder="Esfera" /></SelectTrigger>
          <SelectContent><SelectItem value="todas">Todas</SelectItem><SelectItem value="federal">Federal</SelectItem><SelectItem value="estadual">Estadual</SelectItem><SelectItem value="municipal">Municipal</SelectItem></SelectContent>
        </Select>
        <Select value={filtroRisco} onValueChange={setFiltroRisco}>
          <SelectTrigger className="w-32"><SelectValue placeholder="Risco" /></SelectTrigger>
          <SelectContent><SelectItem value="todos">Todos</SelectItem><SelectItem value="alto">Alto</SelectItem><SelectItem value="medio">Médio</SelectItem><SelectItem value="baixo">Baixo</SelectItem></SelectContent>
        </Select>
      </div>

      {filtered.length > 0 ? (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Empresa</TableHead>
                  <TableHead>Obrigação</TableHead>
                  <TableHead>Competência</TableHead>
                  <TableHead>Prazo</TableHead>
                  <TableHead>Responsável</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Risco</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginadas.map(t => (
                  <TableRow key={t.id} className={`cursor-pointer ${getRowHighlight(t)}`} onClick={() => { setSelectedTarefa(t); setProtocolo(t.protocolo); }}>
                    <TableCell className="text-sm font-medium">{getEmpresaNome(t.empresaId)}</TableCell>
                    <TableCell className="text-sm">{getObrigacaoNome(t.obrigacaoId)}</TableCell>
                    <TableCell className="text-sm">{t.competencia}</TableCell>
                    <TableCell className="text-sm">{new Date(t.prazoEntrega).toLocaleDateString('pt-BR')}</TableCell>
                    <TableCell className="text-sm">{t.responsavel || '—'}</TableCell>
                    <TableCell>{statusBadge(t.status)}</TableCell>
                    <TableCell>{riskBadge(t.nivelRisco)}</TableCell>
                    <TableCell>
                      {t.observacoes.length > 0 && <MessageSquare className="h-4 w-4 text-muted-foreground" />}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            {totalPaginas > 1 && (
              <div className="flex items-center justify-between px-4 py-3 border-t text-sm text-muted-foreground">
                <span>{filtered.length} tarefas — página {pagina + 1} de {totalPaginas}</span>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => setPagina(p => Math.max(0, p - 1))} disabled={pagina === 0}>Anterior</Button>
                  <Button variant="outline" size="sm" onClick={() => setPagina(p => Math.min(totalPaginas - 1, p + 1))} disabled={pagina >= totalPaginas - 1}>Próxima</Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card><CardContent className="py-12 text-center"><CheckSquare className="mx-auto h-12 w-12 text-muted-foreground/30 mb-4" /><p className="text-muted-foreground">Nenhuma tarefa encontrada</p><p className="text-sm text-muted-foreground/60">Cadastre empresas com obrigações e clique em "Gerar Tarefas"</p></CardContent></Card>
      )}

      {/* Task Detail Dialog */}
      <Dialog open={!!selectedTarefa} onOpenChange={(v) => { if (!v) setSelectedTarefa(null); }}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Detalhe da Tarefa</DialogTitle></DialogHeader>
          {selectedTarefa && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div><Label className="text-xs text-muted-foreground">Empresa</Label><p className="font-medium">{getEmpresaNome(selectedTarefa.empresaId)}</p></div>
                <div><Label className="text-xs text-muted-foreground">Obrigação</Label><p className="font-medium">{getObrigacaoNome(selectedTarefa.obrigacaoId)}</p></div>
                <div><Label className="text-xs text-muted-foreground">Competência</Label><p>{selectedTarefa.competencia}</p></div>
                <div><Label className="text-xs text-muted-foreground">Prazo</Label><p>{new Date(selectedTarefa.prazoEntrega).toLocaleDateString('pt-BR')}</p></div>
                <div><Label className="text-xs text-muted-foreground">Risco</Label><p>{riskBadge(selectedTarefa.nivelRisco)}</p></div>
                <div><Label className="text-xs text-muted-foreground">Multa</Label><p className="text-sm">{selectedTarefa.multa || '—'}</p></div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Responsável</Label>
                  <Select value={selectedTarefa.responsavel || ''} onValueChange={handleResponsavel}>
                    <SelectTrigger><SelectValue placeholder="Selecionar responsável" /></SelectTrigger>
                    <SelectContent>
                      {usuarios.map(u => (
                        <SelectItem key={u.id} value={u.nome}>{u.nome}</SelectItem>
                      ))}
                      {selectedTarefa.responsavel && !usuarios.some(u => u.nome === selectedTarefa.responsavel) && (
                        <SelectItem value={selectedTarefa.responsavel}>{selectedTarefa.responsavel}</SelectItem>
                      )}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Status</Label>
                  <Select value={selectedTarefa.status} onValueChange={(v) => handleStatusChange(selectedTarefa.id, v as StatusTarefa)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{STATUS_OPTIONS.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>

              {selectedTarefa.concluidaEm && (
                <div className="p-3 bg-green-50 dark:bg-green-950/20 rounded-lg border border-green-200 dark:border-green-800">
                  <p className="text-sm text-green-700 dark:text-green-400 font-medium">
                    ✅ Entregue em {new Date(selectedTarefa.concluidaEm).toLocaleString('pt-BR')} por <strong>{selectedTarefa.concluidaPor}</strong>
                  </p>
                </div>
              )}

              <div className="space-y-2">
                <Label>Protocolo / Comprovante</Label>
                <div className="flex gap-2">
                  <Input value={protocolo} onChange={e => setProtocolo(e.target.value)} placeholder="Nº do protocolo ou referência..." />
                  <Button variant="outline" onClick={handleProtocolo}>Salvar</Button>
                </div>
              </div>

              <div className="space-y-3">
                <Label>Observações</Label>
                {selectedTarefa.observacoes.map(obs => (
                  <div key={obs.id} className="border rounded-lg p-3">
                    <div className="flex justify-between text-xs text-muted-foreground mb-1">
                      <span className="font-medium">{obs.autor}</span>
                      <span>{new Date(obs.criadoEm).toLocaleString('pt-BR')}</span>
                    </div>
                    <p className="text-sm">{obs.texto}</p>
                  </div>
                ))}
                <div className="flex gap-2">
                  <Textarea value={novaObs} onChange={e => setNovaObs(e.target.value)} placeholder="Adicionar observação..." rows={2} className="flex-1" />
                  <Button variant="outline" size="icon" onClick={handleAddObs} className="self-end"><Send className="h-4 w-4" /></Button>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Histórico</Label>
                <div className="space-y-1">
                  {selectedTarefa.historicoStatus.map((h, i) => (
                    <div key={i} className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span className="w-2 h-2 rounded-full bg-primary shrink-0" />
                      <span>{new Date(h.data).toLocaleString('pt-BR')}</span>
                      <span>—</span>
                      <span className="capitalize font-medium">{h.status.replace('_', ' ')}</span>
                      <span>({h.usuario})</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Tarefas;

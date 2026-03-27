import { useState, useMemo } from 'react';
import { useObrigacoes, useEmpresas, useParcelamentos, useAuth, generateId } from '@/store/useStore';
import { ObrigacaoAcessoria, Esfera, Periodicidade, NivelRisco, TipoObrigacao, Parcelamento, StatusParcelamento } from '@/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Plus, Search, FileText, Edit, Building2, List, Landmark, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';

const ESFERAS: { value: Esfera; label: string }[] = [
  { value: 'federal', label: 'Federal' }, { value: 'estadual', label: 'Estadual' }, { value: 'municipal', label: 'Municipal' },
];
const PERIODICIDADES: { value: Periodicidade; label: string }[] = [
  { value: 'mensal', label: 'Mensal' }, { value: 'anual', label: 'Anual' }, { value: 'semestral', label: 'Semestral' }, { value: 'eventual', label: 'Eventual' },
];
const RISCOS: { value: NivelRisco; label: string }[] = [
  { value: 'alto', label: 'Alto' }, { value: 'medio', label: 'Médio' }, { value: 'baixo', label: 'Baixo' },
];
const TIPOS: { value: TipoObrigacao; label: string }[] = [
  { value: 'A', label: 'A — Nacional' }, { value: 'B', label: 'B — Segmento' }, { value: 'C', label: 'C — Estadual' }, { value: 'D', label: 'D — Municipal' },
];

const emptyOb = (): Partial<ObrigacaoAcessoria> => ({
  nome: '', esfera: 'federal', periodicidade: 'mensal', descricao: '', orgao: '',
  diaVencimentoPadrao: 15, nivelRisco: 'medio', multa: '', tipo: 'A', necessitaComprovante: false, ativa: true,
});

const STATUS_PARCELAMENTO: { value: StatusParcelamento; label: string; cls: string }[] = [
  { value: 'ativo',        label: 'Ativo',        cls: 'bg-blue-100 text-blue-700' },
  { value: 'quitado',      label: 'Quitado',      cls: 'bg-green-100 text-green-700' },
  { value: 'inadimplente', label: 'Inadimplente', cls: 'bg-red-100 text-red-700' },
  { value: 'suspenso',     label: 'Suspenso',     cls: 'bg-yellow-100 text-yellow-700' },
];

const emptyParcelamento = (empresaId = ''): Partial<Parcelamento> => ({
  empresaId, esfera: 'federal', orgao: '', descricao: '', numeroProcesso: '',
  valorTotal: 0, valorParcela: 0, totalParcelas: 1, parcelaAtual: 1,
  dataInicio: '', vencimentoProximaParcela: '', status: 'ativo', observacoes: '',
});

const formatCurrency = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

const Obrigacoes = () => {
  const { obrigacoes, addObrigacao, updateObrigacao } = useObrigacoes();
  const { empresas } = useEmpresas();
  const { parcelamentos, addParcelamento, updateParcelamento, deleteParcelamento } = useParcelamentos();
  const { usuario } = useAuth();
  const canEdit = usuario?.perfil !== 'operacional';

  // Tabs: obrigacoes | parcelamentos
  const [tab, setTab] = useState<'obrigacoes' | 'parcelamentos'>('obrigacoes');

  // Obrigações state
  const [busca, setBusca] = useState('');
  const [filtroEsfera, setFiltroEsfera] = useState<string>('todas');
  const [view, setView] = useState<'catalogo' | 'por_empresa'>('catalogo');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<Partial<ObrigacaoAcessoria>>(emptyOb());
  const [editing, setEditing] = useState(false);

  // Parcelamentos state
  const [parcBusca, setParcBusca] = useState('');
  const [parcFiltroEsfera, setParcFiltroEsfera] = useState<string>('todas');
  const [parcFiltroStatus, setParcFiltroStatus] = useState<string>('todos');
  const [parcOpen, setParcOpen] = useState(false);
  const [parcForm, setParcForm] = useState<Partial<Parcelamento>>(emptyParcelamento());
  const [parcEditing, setParcEditing] = useState(false);
  const [parcSalvando, setParcSalvando] = useState(false);

  const filtered = obrigacoes.filter(o => {
    const matchBusca = o.nome.toLowerCase().includes(busca.toLowerCase()) ||
      o.orgao.toLowerCase().includes(busca.toLowerCase());
    const matchEsfera = filtroEsfera === 'todas' || o.esfera === filtroEsfera;
    return matchBusca && matchEsfera;
  });

  // Group obligations by company
  const porEmpresa = useMemo(() => {
    return empresas
      .filter(e => e.situacaoCadastral === 'ativa' && e.obrigacoesIds.length > 0)
      .map(emp => ({
        empresa: emp,
        obrigacoes: emp.obrigacoesIds
          .map(id => obrigacoes.find(o => o.id === id))
          .filter((o): o is ObrigacaoAcessoria => !!o && o.ativa)
          .filter(o => {
            if (!busca) return true;
            return o.nome.toLowerCase().includes(busca.toLowerCase()) ||
              o.orgao.toLowerCase().includes(busca.toLowerCase());
          })
          .filter(o => filtroEsfera === 'todas' || o.esfera === filtroEsfera),
      }))
      .filter(g => g.obrigacoes.length > 0)
      .sort((a, b) => (a.empresa.nomeFantasia || a.empresa.razaoSocial).localeCompare(b.empresa.nomeFantasia || b.empresa.razaoSocial));
  }, [empresas, obrigacoes, busca, filtroEsfera]);

  const handleSave = () => {
    if (!form.nome) { toast.error('Nome da obrigação é obrigatório'); return; }
    if (editing && form.id) {
      updateObrigacao(form as ObrigacaoAcessoria);
    } else {
      addObrigacao({ ...form, id: generateId() } as ObrigacaoAcessoria);
    }
    setOpen(false); setForm(emptyOb()); setEditing(false);
  };

  const handleEdit = (o: ObrigacaoAcessoria) => { setForm(o); setEditing(true); setOpen(true); };

  // Parcelamentos handlers
  const parcFiltered = useMemo(() => {
    const buscaL = parcBusca.toLowerCase();
    return parcelamentos.filter(p => {
      const emp = empresas.find(e => e.id === p.empresaId);
      const matchBusca = !parcBusca
        || p.descricao.toLowerCase().includes(buscaL)
        || p.orgao.toLowerCase().includes(buscaL)
        || p.numeroProcesso.toLowerCase().includes(buscaL)
        || emp?.razaoSocial.toLowerCase().includes(buscaL)
        || emp?.nomeFantasia?.toLowerCase().includes(buscaL)
        || emp?.cnpj.replace(/\D/g,'').includes(parcBusca.replace(/\D/g,''));
      const matchEsfera = parcFiltroEsfera === 'todas' || p.esfera === parcFiltroEsfera;
      const matchStatus = parcFiltroStatus === 'todos' || p.status === parcFiltroStatus;
      return matchBusca && matchEsfera && matchStatus;
    });
  }, [parcelamentos, parcBusca, parcFiltroEsfera, parcFiltroStatus, empresas]);

  const handleParcSave = async () => {
    if (!parcForm.empresaId) { toast.error('Selecione a empresa'); return; }
    if (!parcForm.descricao || !parcForm.orgao) { toast.error('Preencha descrição e órgão'); return; }
    setParcSalvando(true);
    const p = parcEditing && parcForm.id
      ? await updateParcelamento(parcForm as Parcelamento)
      : await addParcelamento({ ...parcForm, id: generateId(), criadoEm: new Date().toISOString() } as Parcelamento);
    setParcSalvando(false);
    if (p) { toast.error(`Erro: ${p}`); return; }
    toast.success(parcEditing ? 'Parcelamento atualizado!' : 'Parcelamento cadastrado!');
    setParcOpen(false); setParcForm(emptyParcelamento()); setParcEditing(false);
  };

  const handleParcEdit = (p: Parcelamento) => { setParcForm(p); setParcEditing(true); setParcOpen(true); };

  const getEmpresaNome = (id: string) => { const e = empresas.find(x => x.id === id); return e?.nomeFantasia || e?.razaoSocial || '—'; };

  const esferaBadge = (e: Esfera) => {
    const cls = e === 'federal' ? 'bg-primary/10 text-primary' : e === 'estadual' ? 'bg-accent/10 text-accent' : 'bg-[hsl(var(--warning))]/10 text-[hsl(var(--warning))]';
    return <Badge variant="outline" className={cls}>{e}</Badge>;
  };
  const riscoBadge = (r: NivelRisco) => {
    const cls = r === 'alto' ? 'bg-destructive/10 text-destructive' : r === 'medio' ? 'bg-[hsl(var(--warning))]/10 text-[hsl(var(--warning))]' : 'bg-accent/10 text-accent';
    return <Badge variant="outline" className={cls}>{r}</Badge>;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-bold">Obrigações Acessórias</h2>
          <p className="text-sm text-muted-foreground">{obrigacoes.length} obrigações · {parcelamentos.length} parcelamentos</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {/* Tab principal */}
          <div className="flex rounded-lg border p-1 gap-1">
            <button type="button" onClick={() => setTab('obrigacoes')}
              className={`flex items-center gap-1.5 text-sm px-3 py-1.5 rounded-md transition-colors ${tab === 'obrigacoes' ? 'bg-primary text-primary-foreground font-medium' : 'text-muted-foreground hover:text-foreground'}`}>
              <FileText className="h-3.5 w-3.5" />Obrigações
            </button>
            <button type="button" onClick={() => setTab('parcelamentos')}
              className={`flex items-center gap-1.5 text-sm px-3 py-1.5 rounded-md transition-colors ${tab === 'parcelamentos' ? 'bg-primary text-primary-foreground font-medium' : 'text-muted-foreground hover:text-foreground'}`}>
              <Landmark className="h-3.5 w-3.5" />Parcelamentos
              {parcelamentos.filter(p => p.status === 'inadimplente').length > 0 && (
                <span className="ml-1 bg-destructive text-white text-[10px] rounded-full px-1.5">{parcelamentos.filter(p => p.status === 'inadimplente').length}</span>
              )}
            </button>
          </div>

          {tab === 'obrigacoes' && (
            <>
          <div className="flex rounded-lg border p-1 gap-1">
            <button type="button" onClick={() => setView('catalogo')}
              className={`flex items-center gap-1.5 text-sm px-3 py-1.5 rounded-md transition-colors ${view === 'catalogo' ? 'bg-primary text-primary-foreground font-medium' : 'text-muted-foreground hover:text-foreground'}`}>
              <List className="h-3.5 w-3.5" />Catálogo
            </button>
            <button type="button" onClick={() => setView('por_empresa')}
              className={`flex items-center gap-1.5 text-sm px-3 py-1.5 rounded-md transition-colors ${view === 'por_empresa' ? 'bg-primary text-primary-foreground font-medium' : 'text-muted-foreground hover:text-foreground'}`}>
              <Building2 className="h-3.5 w-3.5" />Por Empresa
            </button>
          </div>
        {canEdit && (
        <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) { setForm(emptyOb()); setEditing(false); } }}>
          <DialogTrigger asChild><Button><Plus className="mr-2 h-4 w-4" />Nova Obrigação</Button></DialogTrigger>
          <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
            <DialogHeader><DialogTitle>{editing ? 'Editar Obrigação' : 'Nova Obrigação'}</DialogTitle></DialogHeader>
            <div className="grid gap-4">
              <div className="space-y-2"><Label>Nome *</Label><Input value={form.nome || ''} onChange={e => setForm({ ...form, nome: e.target.value })} /></div>
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2"><Label>Esfera</Label>
                  <Select value={form.esfera} onValueChange={v => setForm({ ...form, esfera: v as Esfera })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{ESFERAS.map(e => <SelectItem key={e.value} value={e.value}>{e.label}</SelectItem>)}</SelectContent></Select>
                </div>
                <div className="space-y-2"><Label>Periodicidade</Label>
                  <Select value={form.periodicidade} onValueChange={v => setForm({ ...form, periodicidade: v as Periodicidade })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{PERIODICIDADES.map(p => <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>)}</SelectContent></Select>
                </div>
                <div className="space-y-2"><Label>Tipo</Label>
                  <Select value={form.tipo} onValueChange={v => setForm({ ...form, tipo: v as TipoObrigacao })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{TIPOS.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}</SelectContent></Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2"><Label>Órgão</Label><Input value={form.orgao || ''} onChange={e => setForm({ ...form, orgao: e.target.value })} /></div>
                <div className="space-y-2"><Label>Dia Vencimento Padrão</Label><Input type="number" min={1} max={31} value={form.diaVencimentoPadrao || 15} onChange={e => setForm({ ...form, diaVencimentoPadrao: Number(e.target.value) })} /></div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2"><Label>Nível de Risco</Label>
                  <Select value={form.nivelRisco} onValueChange={v => setForm({ ...form, nivelRisco: v as NivelRisco })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{RISCOS.map(r => <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>)}</SelectContent></Select>
                </div>
                <div className="space-y-2"><Label>Multa</Label><Input value={form.multa || ''} onChange={e => setForm({ ...form, multa: e.target.value })} /></div>
              </div>
              <div className="space-y-2"><Label>Descrição</Label><Textarea value={form.descricao || ''} onChange={e => setForm({ ...form, descricao: e.target.value })} rows={2} /></div>
              <div className="flex items-center gap-2">
                <Switch checked={form.necessitaComprovante} onCheckedChange={v => setForm({ ...form, necessitaComprovante: v })} />
                <Label>Necessita comprovante</Label>
              </div>
              <Button onClick={handleSave}>Salvar</Button>
            </div>
          </DialogContent>
        </Dialog>
        )}
            </>
          )}

          {tab === 'parcelamentos' && canEdit && (
            <Dialog open={parcOpen} onOpenChange={(v) => { setParcOpen(v); if (!v) { setParcForm(emptyParcelamento()); setParcEditing(false); } }}>
              <DialogTrigger asChild><Button><Plus className="mr-2 h-4 w-4" />Novo Parcelamento</Button></DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader><DialogTitle>{parcEditing ? 'Editar Parcelamento' : 'Novo Parcelamento'}</DialogTitle></DialogHeader>
                <div className="grid gap-4">
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Empresa *</Label>
                      <Select value={parcForm.empresaId || ''} onValueChange={v => setParcForm({ ...parcForm, empresaId: v })}>
                        <SelectTrigger><SelectValue placeholder="Selecione a empresa" /></SelectTrigger>
                        <SelectContent>{empresas.map(e => <SelectItem key={e.id} value={e.id}>{e.nomeFantasia || e.razaoSocial}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Esfera *</Label>
                      <Select value={parcForm.esfera || 'federal'} onValueChange={v => setParcForm({ ...parcForm, esfera: v as Esfera })}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>{ESFERAS.map(e => <SelectItem key={e.value} value={e.value}>{e.label}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Órgão / Receita *</Label>
                      <Input value={parcForm.orgao || ''} onChange={e => setParcForm({ ...parcForm, orgao: e.target.value })} placeholder="Ex: Receita Federal, SEFAZ, Prefeitura" />
                    </div>
                    <div className="space-y-2">
                      <Label>Nº Processo / Protocolo</Label>
                      <Input value={parcForm.numeroProcesso || ''} onChange={e => setParcForm({ ...parcForm, numeroProcesso: e.target.value })} placeholder="Número do REFIS, PERT, etc." />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Descrição / Tributos Incluídos *</Label>
                    <Textarea value={parcForm.descricao || ''} onChange={e => setParcForm({ ...parcForm, descricao: e.target.value })} rows={2} placeholder="Ex: IRPJ, CSLL, PIS, COFINS — PERT 2023" />
                  </div>
                  <div className="grid md:grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label>Valor Total (R$)</Label>
                      <Input type="number" min={0} step={0.01} value={parcForm.valorTotal || 0} onChange={e => setParcForm({ ...parcForm, valorTotal: Number(e.target.value) })} />
                    </div>
                    <div className="space-y-2">
                      <Label>Valor da Parcela (R$)</Label>
                      <Input type="number" min={0} step={0.01} value={parcForm.valorParcela || 0} onChange={e => setParcForm({ ...parcForm, valorParcela: Number(e.target.value) })} />
                    </div>
                    <div className="space-y-2">
                      <Label>Status</Label>
                      <Select value={parcForm.status || 'ativo'} onValueChange={v => setParcForm({ ...parcForm, status: v as StatusParcelamento })}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>{STATUS_PARCELAMENTO.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="grid md:grid-cols-4 gap-4">
                    <div className="space-y-2">
                      <Label>Total Parcelas</Label>
                      <Input type="number" min={1} value={parcForm.totalParcelas || 1} onChange={e => setParcForm({ ...parcForm, totalParcelas: Number(e.target.value) })} />
                    </div>
                    <div className="space-y-2">
                      <Label>Parcela Atual</Label>
                      <Input type="number" min={1} value={parcForm.parcelaAtual || 1} onChange={e => setParcForm({ ...parcForm, parcelaAtual: Number(e.target.value) })} />
                    </div>
                    <div className="space-y-2">
                      <Label>Início</Label>
                      <Input type="date" value={parcForm.dataInicio || ''} onChange={e => setParcForm({ ...parcForm, dataInicio: e.target.value })} />
                    </div>
                    <div className="space-y-2">
                      <Label>Venc. Próxima Parcela</Label>
                      <Input type="date" value={parcForm.vencimentoProximaParcela || ''} onChange={e => setParcForm({ ...parcForm, vencimentoProximaParcela: e.target.value })} />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Observações</Label>
                    <Textarea value={parcForm.observacoes || ''} onChange={e => setParcForm({ ...parcForm, observacoes: e.target.value })} rows={2} />
                  </div>
                  <Button onClick={handleParcSave} disabled={parcSalvando}>{parcSalvando ? 'Salvando...' : 'Salvar'}</Button>
                </div>
              </DialogContent>
            </Dialog>
          )}
        </div>
      </div>

      {tab === 'parcelamentos' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Buscar por empresa, CNPJ, órgão ou processo..." value={parcBusca} onChange={e => setParcBusca(e.target.value)} className="pl-10" />
            </div>
            <Select value={parcFiltroEsfera} onValueChange={setParcFiltroEsfera}>
              <SelectTrigger className="w-36"><SelectValue placeholder="Esfera" /></SelectTrigger>
              <SelectContent><SelectItem value="todas">Todas</SelectItem>{ESFERAS.map(e => <SelectItem key={e.value} value={e.value}>{e.label}</SelectItem>)}</SelectContent>
            </Select>
            <Select value={parcFiltroStatus} onValueChange={setParcFiltroStatus}>
              <SelectTrigger className="w-40"><SelectValue placeholder="Status" /></SelectTrigger>
              <SelectContent><SelectItem value="todos">Todos</SelectItem>{STATUS_PARCELAMENTO.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}</SelectContent>
            </Select>
          </div>

          {parcFiltered.length > 0 ? (
            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Empresa</TableHead>
                      <TableHead>Esfera</TableHead>
                      <TableHead>Órgão / Descrição</TableHead>
                      <TableHead>Processo</TableHead>
                      <TableHead>Parcelas</TableHead>
                      <TableHead>Valor Parcela</TableHead>
                      <TableHead>Próx. Vencimento</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {parcFiltered.map(p => {
                      const statusOpt = STATUS_PARCELAMENTO.find(s => s.value === p.status);
                      const venc = p.vencimentoProximaParcela ? new Date(p.vencimentoProximaParcela + 'T00:00:00') : null;
                      const hoje = new Date(); hoje.setHours(0,0,0,0);
                      const vencendo = venc && venc <= new Date(hoje.getTime() + 5 * 86400000);
                      return (
                        <TableRow key={p.id} className={p.status === 'inadimplente' ? 'bg-red-50 dark:bg-red-950/20' : ''}>
                          <TableCell className="font-medium text-sm">{getEmpresaNome(p.empresaId)}</TableCell>
                          <TableCell>
                            <Badge variant="outline" className={p.esfera === 'federal' ? 'bg-primary/10 text-primary' : p.esfera === 'estadual' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}>
                              {p.esfera}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <p className="font-medium text-sm">{p.orgao}</p>
                            <p className="text-xs text-muted-foreground truncate max-w-[200px]">{p.descricao}</p>
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">{p.numeroProcesso || '—'}</TableCell>
                          <TableCell className="text-sm">
                            <span className="font-medium">{p.parcelaAtual}</span>
                            <span className="text-muted-foreground">/{p.totalParcelas}</span>
                            <div className="w-full bg-muted rounded-full h-1 mt-1">
                              <div className="bg-primary h-1 rounded-full" style={{ width: `${Math.min(100, (p.parcelaAtual / p.totalParcelas) * 100)}%` }} />
                            </div>
                          </TableCell>
                          <TableCell className="text-sm font-medium">{formatCurrency(p.valorParcela)}</TableCell>
                          <TableCell className="text-sm">
                            {venc ? (
                              <span className={vencendo && p.status === 'ativo' ? 'text-destructive font-medium' : ''}>
                                {venc.toLocaleDateString('pt-BR')}
                              </span>
                            ) : '—'}
                          </TableCell>
                          <TableCell><Badge variant="outline" className={statusOpt?.cls}>{statusOpt?.label}</Badge></TableCell>
                          <TableCell>
                            <div className="flex gap-1">
                              {canEdit && <Button variant="ghost" size="icon" onClick={() => handleParcEdit(p)}><Edit className="h-4 w-4" /></Button>}
                              {canEdit && (
                                <AlertDialog>
                                  <AlertDialogTrigger asChild>
                                    <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive"><Trash2 className="h-4 w-4" /></Button>
                                  </AlertDialogTrigger>
                                  <AlertDialogContent>
                                    <AlertDialogHeader>
                                      <AlertDialogTitle>Excluir parcelamento?</AlertDialogTitle>
                                      <AlertDialogDescription>Esta ação não pode ser desfeita.</AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                      <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                      <AlertDialogAction className="bg-destructive text-destructive-foreground" onClick={() => { deleteParcelamento(p.id); toast.success('Parcelamento excluído'); }}>Excluir</AlertDialogAction>
                                    </AlertDialogFooter>
                                  </AlertDialogContent>
                                </AlertDialog>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          ) : (
            <Card><CardContent className="py-12 text-center"><Landmark className="mx-auto h-12 w-12 text-muted-foreground/30 mb-4" /><p className="text-muted-foreground">Nenhum parcelamento encontrado</p><p className="text-sm text-muted-foreground/60">Cadastre parcelamentos tributários (REFIS, PERT, etc.)</p></CardContent></Card>
          )}
        </div>
      )}

      {tab === 'obrigacoes' && (
      <>
      <div className="flex gap-4">
        <div className="relative max-w-sm flex-1">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Buscar..." value={busca} onChange={e => setBusca(e.target.value)} className="pl-10" />
        </div>
        <Select value={filtroEsfera} onValueChange={setFiltroEsfera}>
          <SelectTrigger className="w-40"><SelectValue placeholder="Esfera" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="todas">Todas</SelectItem>
            {ESFERAS.map(e => <SelectItem key={e.value} value={e.value}>{e.label}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {view === 'catalogo' ? (
        filtered.length > 0 ? (
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Obrigação</TableHead>
                    <TableHead>Esfera</TableHead>
                    <TableHead>Periodicidade</TableHead>
                    <TableHead>Vencimento</TableHead>
                    <TableHead>Risco</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map(o => (
                    <TableRow key={o.id}>
                      <TableCell>
                        <p className="font-medium text-sm">{o.nome}</p>
                        <p className="text-xs text-muted-foreground truncate max-w-xs">{o.descricao}</p>
                      </TableCell>
                      <TableCell>{esferaBadge(o.esfera)}</TableCell>
                      <TableCell className="text-sm capitalize">{o.periodicidade}</TableCell>
                      <TableCell className="text-sm">Dia {o.diaVencimentoPadrao}</TableCell>
                      <TableCell>{riscoBadge(o.nivelRisco)}</TableCell>
                      <TableCell><Badge variant="outline">{TIPOS.find(t => t.value === o.tipo)?.label}</Badge></TableCell>
                      <TableCell>{canEdit && <Button variant="ghost" size="icon" onClick={() => handleEdit(o)}><Edit className="h-4 w-4" /></Button>}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        ) : (
          <Card><CardContent className="py-12 text-center"><FileText className="mx-auto h-12 w-12 text-muted-foreground/30 mb-4" /><p className="text-muted-foreground">Nenhuma obrigação encontrada</p></CardContent></Card>
        )
      ) : (
        porEmpresa.length > 0 ? (
          <div className="space-y-4">
            {porEmpresa.map(({ empresa, obrigacoes: obs }) => (
              <Card key={empresa.id}>
                <CardHeader className="pb-3 pt-4 px-4">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base flex items-center gap-2">
                      <Building2 className="h-4 w-4 text-muted-foreground" />
                      {empresa.nomeFantasia || empresa.razaoSocial}
                    </CardTitle>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground">{empresa.cnpj}</span>
                      <Badge variant="outline" className="text-xs">{obs.length} obrigações</Badge>
                      <Badge variant="outline" className="text-xs capitalize">{empresa.regimeTributario?.replace('_', ' ')}</Badge>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/30">
                        <TableHead>Obrigação</TableHead>
                        <TableHead>Esfera</TableHead>
                        <TableHead>Periodicidade</TableHead>
                        <TableHead>Vencimento</TableHead>
                        <TableHead>Risco</TableHead>
                        <TableHead>Tipo</TableHead>
                        <TableHead></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {obs.map(o => (
                        <TableRow key={o.id}>
                          <TableCell>
                            <p className="font-medium text-sm">{o.nome}</p>
                            {o.orgao && <p className="text-xs text-muted-foreground">{o.orgao}</p>}
                          </TableCell>
                          <TableCell>{esferaBadge(o.esfera)}</TableCell>
                          <TableCell className="text-sm capitalize">{o.periodicidade}</TableCell>
                          <TableCell className="text-sm">Dia {o.diaVencimentoPadrao}</TableCell>
                          <TableCell>{riscoBadge(o.nivelRisco)}</TableCell>
                          <TableCell><Badge variant="outline">{TIPOS.find(t => t.value === o.tipo)?.label}</Badge></TableCell>
                          <TableCell>{canEdit && <Button variant="ghost" size="icon" onClick={() => handleEdit(o)}><Edit className="h-4 w-4" /></Button>}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card><CardContent className="py-12 text-center"><Building2 className="mx-auto h-12 w-12 text-muted-foreground/30 mb-4" /><p className="text-muted-foreground">Nenhuma empresa com obrigações vinculadas</p><p className="text-sm text-muted-foreground/60">Cadastre empresas e vincule obrigações a elas</p></CardContent></Card>
        )
      )}
      </>
      )}
    </div>
  );
};

export default Obrigacoes;

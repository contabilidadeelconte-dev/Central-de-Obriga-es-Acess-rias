import { useState } from 'react';
import { useEmpresas, useObrigacoes, useAuth, generateId } from '@/store/useStore';
import { Empresa, Esfera, RegimeTributario, SituacaoCadastral } from '@/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Plus, Search, Building2, Edit, Trash2, SearchCheck, Upload, FileKey } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from 'sonner';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';

const REGIMES: { value: RegimeTributario; label: string }[] = [
  { value: 'simples_nacional', label: 'Simples Nacional' },
  { value: 'lucro_presumido', label: 'Lucro Presumido' },
  { value: 'lucro_real', label: 'Lucro Real' },
  { value: 'mei', label: 'MEI' },
];

const SITUACOES: { value: SituacaoCadastral; label: string }[] = [
  { value: 'ativa', label: 'Ativa' },
  { value: 'inativa', label: 'Inativa' },
  { value: 'suspensa', label: 'Suspensa' },
  { value: 'baixada', label: 'Baixada' },
];

const UFS = ['AC','AL','AM','AP','BA','CE','DF','ES','GO','MA','MG','MS','MT','PA','PB','PE','PI','PR','RJ','RN','RO','RR','RS','SC','SE','SP','TO'];

const ESFERAS: { value: Esfera; label: string }[] = [
  { value: 'federal', label: 'Federal' },
  { value: 'estadual', label: 'Estadual' },
  { value: 'municipal', label: 'Municipal' },
];

// Parses a YYYY-MM-DD string as local time (avoids UTC midnight → day-before bug in UTC-3)
const parseLocalDate = (dateStr: string) => new Date(dateStr + 'T00:00:00');

const TIPOS_CERTIFICADO = [
  { value: 'e-CNPJ A1', label: 'e-CNPJ A1' },
  { value: 'e-CNPJ A3', label: 'e-CNPJ A3' },
  { value: 'e-CPF A1', label: 'e-CPF A1' },
  { value: 'e-CPF A3', label: 'e-CPF A3' },
  { value: 'NF-e', label: 'NF-e' },
];

const emptyEmpresa = (): Partial<Empresa> => ({
  razaoSocial: '', nomeFantasia: '', cnpj: '', inscricaoEstadual: '', inscricaoMunicipal: '',
  regimeTributario: 'simples_nacional', uf: '', municipio: '', situacaoCadastral: 'ativa', esfera: [],
  responsavel: '', observacoes: '', obrigacoesIds: [],
  tipoCertificado: '', vencimentoCertificado: '', certificadoUrl: '',
});

const formatCNPJ = (value: string) => {
  const digits = value.replace(/\D/g, '').slice(0, 14);
  if (digits.length <= 2) return digits;
  if (digits.length <= 5) return `${digits.slice(0,2)}.${digits.slice(2)}`;
  if (digits.length <= 8) return `${digits.slice(0,2)}.${digits.slice(2,5)}.${digits.slice(5)}`;
  if (digits.length <= 12) return `${digits.slice(0,2)}.${digits.slice(2,5)}.${digits.slice(5,8)}/${digits.slice(8)}`;
  return `${digits.slice(0,2)}.${digits.slice(2,5)}.${digits.slice(5,8)}/${digits.slice(8,12)}-${digits.slice(12)}`;
};

const validateCNPJ = (cnpj: string) => {
  const digits = cnpj.replace(/\D/g, '');
  if (digits.length !== 14) return false;
  if (/^(\d)\1{13}$/.test(digits)) return false;
  let sum = 0, factor = 5;
  for (let i = 0; i < 12; i++) { sum += Number(digits[i]) * factor; factor = factor === 2 ? 9 : factor - 1; }
  const digit1 = (sum % 11 < 2) ? 0 : 11 - (sum % 11);
  sum = 0; factor = 6;
  for (let i = 0; i < 13; i++) { sum += Number(digits[i]) * factor; factor = factor === 2 ? 9 : factor - 1; }
  const digit2 = (sum % 11 < 2) ? 0 : 11 - (sum % 11);
  return digits[12] === String(digit1) && digits[13] === String(digit2);
};

const Empresas = () => {
  const { empresas, addEmpresa, updateEmpresa, deleteEmpresa, uploadCertificado } = useEmpresas();
  const { obrigacoes } = useObrigacoes();
  const { usuario } = useAuth();
  const canEdit = usuario?.perfil !== 'operacional';
  const canDelete = usuario?.perfil === 'administrador';
  const [busca, setBusca] = useState('');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<Partial<Empresa>>(emptyEmpresa());
  const [editing, setEditing] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [buscandoCNPJ, setBuscandoCNPJ] = useState(false);
  const [certFile, setCertFile] = useState<File | null>(null);

  const filtered = empresas.filter(e =>
    e.razaoSocial.toLowerCase().includes(busca.toLowerCase()) ||
    e.nomeFantasia.toLowerCase().includes(busca.toLowerCase()) ||
    e.cnpj.includes(busca)
  );

  const handleBuscarCNPJ = async () => {
    const digits = (form.cnpj || '').replace(/\D/g, '');
    if (digits.length !== 14) { toast.error('Digite o CNPJ completo antes de buscar'); return; }
    setBuscandoCNPJ(true);
    try {
      const res = await fetch(`https://brasilapi.com.br/api/cnpj/v1/${digits}`);
      if (!res.ok) { toast.error('CNPJ não encontrado na Receita Federal'); return; }
      const d = await res.json();
      const situacaoMap: Record<string, Empresa['situacaoCadastral']> = {
        'ATIVA': 'ativa', 'INAPTA': 'inativa', 'SUSPENSA': 'suspensa', 'BAIXADA': 'baixada',
      };
      setForm(prev => ({
        ...prev,
        razaoSocial: d.razao_social ?? prev.razaoSocial,
        nomeFantasia: d.nome_fantasia || d.razao_social || prev.nomeFantasia,
        municipio: d.municipio ?? prev.municipio,
        uf: d.uf ?? prev.uf,
        situacaoCadastral: situacaoMap[d.descricao_situacao_cadastral?.toUpperCase()] ?? prev.situacaoCadastral ?? 'ativa',
      }));
      toast.success('Dados preenchidos automaticamente pela Receita Federal');
    } catch {
      toast.error('Erro ao consultar Receita Federal. Preencha manualmente.');
    } finally {
      setBuscandoCNPJ(false);
    }
  };

  const handleSave = async () => {
    if (!form.razaoSocial || !form.cnpj) {
      toast.error('Preencha razão social e CNPJ');
      return;
    }
    if (!validateCNPJ(form.cnpj)) {
      toast.error('CNPJ inválido');
      return;
    }
    setSalvando(true);
    try {
      let empresaParaSalvar = { ...form } as Empresa;
      if (!empresaParaSalvar.id) {
        empresaParaSalvar = { ...empresaParaSalvar, id: generateId(), criadoEm: new Date().toISOString() };
      }

      // Upload certificate file if selected
      if (certFile) {
        const url = await uploadCertificado(empresaParaSalvar.id, certFile);
        if (url) empresaParaSalvar.certificadoUrl = url;
      }

      const erro = editing && form.id
        ? await updateEmpresa(empresaParaSalvar)
        : await addEmpresa(empresaParaSalvar);

      if (erro) {
        toast.error(`Erro ao salvar: ${erro}`);
        return;
      }
      toast.success(editing ? 'Empresa atualizada!' : 'Empresa cadastrada!');
      setOpen(false);
      setForm(emptyEmpresa());
      setEditing(false);
      setCertFile(null);
    } finally {
      setSalvando(false);
    }
  };

  const handleEdit = (e: Empresa) => {
    setForm(e);
    setEditing(true);
    setOpen(true);
    setCertFile(null);
  };

  const toggleObrigacao = (obId: string) => {
    const ids = form.obrigacoesIds || [];
    setForm({ ...form, obrigacoesIds: ids.includes(obId) ? ids.filter(i => i !== obId) : [...ids, obId] });
  };

  const toggleEsfera = (esfera: Esfera) => {
    const esferas = form.esfera || [];
    setForm({ ...form, esfera: esferas.includes(esfera) ? esferas.filter(e => e !== esfera) : [...esferas, esfera] });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Empresas</h2>
          <p className="text-sm text-muted-foreground">{empresas.length} empresas cadastradas</p>
        </div>
        {canEdit && (
        <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) { setForm(emptyEmpresa()); setEditing(false); } }}>
          <DialogTrigger asChild>
            <Button><Plus className="mr-2 h-4 w-4" />Nova Empresa</Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader><DialogTitle>{editing ? 'Editar Empresa' : 'Nova Empresa'}</DialogTitle></DialogHeader>
            <div className="grid gap-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Razão Social *</Label>
                  <Input value={form.razaoSocial || ''} onChange={e => setForm({ ...form, razaoSocial: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>Nome Fantasia</Label>
                  <Input value={form.nomeFantasia || ''} onChange={e => setForm({ ...form, nomeFantasia: e.target.value })} />
                </div>
              </div>
              <div className="grid md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>CNPJ *</Label>
                  <div className="flex gap-2">
                    <Input
                      value={form.cnpj || ''}
                      onChange={e => setForm({ ...form, cnpj: formatCNPJ(e.target.value) })}
                      placeholder="00.000.000/0000-00"
                      maxLength={18}
                    />
                    <Button type="button" variant="outline" size="icon" onClick={handleBuscarCNPJ} disabled={buscandoCNPJ} title="Buscar na Receita Federal">
                      <SearchCheck className={`h-4 w-4 ${buscandoCNPJ ? 'animate-pulse' : ''}`} />
                    </Button>
                  </div>
                  <p className="text-[11px] text-muted-foreground">Digite o CNPJ e clique em <SearchCheck className="inline h-3 w-3" /> para preencher automaticamente</p>
                </div>
                <div className="space-y-2">
                  <Label>Inscrição Estadual</Label>
                  <Input value={form.inscricaoEstadual || ''} onChange={e => setForm({ ...form, inscricaoEstadual: e.target.value })} placeholder="IE ou ISENTO" />
                </div>
                <div className="space-y-2">
                  <Label>Inscrição Municipal</Label>
                  <Input value={form.inscricaoMunicipal || ''} onChange={e => setForm({ ...form, inscricaoMunicipal: e.target.value })} placeholder="IM / CCM" />
                </div>
              </div>
              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Regime Tributário</Label>
                  <Select value={form.regimeTributario} onValueChange={v => setForm({ ...form, regimeTributario: v as RegimeTributario })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{REGIMES.map(r => <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Situação Cadastral</Label>
                  <Select value={form.situacaoCadastral} onValueChange={v => setForm({ ...form, situacaoCadastral: v as SituacaoCadastral })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{SITUACOES.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>UF</Label>
                  <Select value={form.uf} onValueChange={v => setForm({ ...form, uf: v })}>
                    <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                    <SelectContent>{UFS.map(u => <SelectItem key={u} value={u}>{u}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Município</Label>
                  <Input value={form.municipio || ''} onChange={e => setForm({ ...form, municipio: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>Responsável</Label>
                  <Input value={form.responsavel || ''} onChange={e => setForm({ ...form, responsavel: e.target.value })} />
                </div>
              </div>
              <div className="border rounded-lg p-4 space-y-3 bg-muted/30">
                <div className="flex items-center gap-2 text-sm font-medium">
                  <FileKey className="h-4 w-4" />
                  Certificado Digital
                </div>
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Tipo</Label>
                    <Select value={form.tipoCertificado || ''} onValueChange={v => setForm({ ...form, tipoCertificado: v })}>
                      <SelectTrigger><SelectValue placeholder="Selecione o tipo" /></SelectTrigger>
                      <SelectContent>
                        {TIPOS_CERTIFICADO.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Data de Vencimento</Label>
                    <Input type="date" value={form.vencimentoCertificado || ''} onChange={e => setForm({ ...form, vencimentoCertificado: e.target.value })} />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Arquivo do Certificado (.pfx / .p12)</Label>
                  <div className="flex items-center gap-3">
                    <label className="flex items-center gap-2 cursor-pointer border rounded-md px-3 py-2 text-sm hover:bg-muted transition-colors">
                      <Upload className="h-4 w-4" />
                      {certFile ? certFile.name : 'Escolher arquivo'}
                      <input
                        type="file"
                        className="hidden"
                        accept=".pfx,.p12,.pem,.cer,.crt"
                        onChange={e => setCertFile(e.target.files?.[0] ?? null)}
                      />
                    </label>
                    {certFile && <span className="text-xs text-muted-foreground">{(certFile.size / 1024).toFixed(1)} KB</span>}
                    {!certFile && form.certificadoUrl && (
                      <a href={form.certificadoUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-primary underline">Ver arquivo atual</a>
                    )}
                  </div>
                </div>
              </div>
              <div className="space-y-2">
                <Label>Esfera de Atuação</Label>
                <div className="flex gap-4">
                  {ESFERAS.map(esf => (
                    <div key={esf.value} className="flex items-center gap-2">
                      <Checkbox
                        checked={(form.esfera || []).includes(esf.value)}
                        onCheckedChange={() => toggleEsfera(esf.value)}
                      />
                      <span className="text-sm">{esf.label}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <Label>Observações</Label>
                <Textarea value={form.observacoes || ''} onChange={e => setForm({ ...form, observacoes: e.target.value })} rows={2} />
              </div>
              <div className="space-y-2">
                <Label>Obrigações Vinculadas</Label>
                <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto border rounded-md p-3">
                  {obrigacoes.filter(o => o.ativa).map(o => (
                    <div key={o.id} className="flex items-center gap-2">
                      <Checkbox checked={(form.obrigacoesIds || []).includes(o.id)} onCheckedChange={() => toggleObrigacao(o.id)} />
                      <span className="text-sm">{o.nome}</span>
                    </div>
                  ))}
                </div>
              </div>
              <Button onClick={handleSave} disabled={salvando}>
                {salvando ? 'Salvando...' : 'Salvar'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
        )}
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
        <Input placeholder="Buscar por razão social, nome ou CNPJ..." value={busca} onChange={e => setBusca(e.target.value)} className="pl-10" />
      </div>

      {filtered.length > 0 ? (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Empresa</TableHead>
                  <TableHead>CNPJ / Inscrições</TableHead>
                  <TableHead>Regime</TableHead>
                  <TableHead>UF</TableHead>
                  <TableHead>Situação</TableHead>
                  <TableHead>Certificado Digital</TableHead>
                  <TableHead>Obrigações</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map(e => (
                  <TableRow key={e.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium text-sm">{e.nomeFantasia || e.razaoSocial}</p>
                        {e.nomeFantasia && <p className="text-xs text-muted-foreground">{e.razaoSocial}</p>}
                      </div>
                    </TableCell>
                    <TableCell className="text-sm">
                      <div>
                        <p>{e.cnpj}</p>
                        {e.inscricaoEstadual && <p className="text-xs text-muted-foreground">IE: {e.inscricaoEstadual}</p>}
                        {e.inscricaoMunicipal && <p className="text-xs text-muted-foreground">IM: {e.inscricaoMunicipal}</p>}
                      </div>
                    </TableCell>
                    <TableCell><Badge variant="outline" className="text-xs">{REGIMES.find(r => r.value === e.regimeTributario)?.label}</Badge></TableCell>
                    <TableCell className="text-sm">{e.uf}</TableCell>
                    <TableCell>
                      <Badge variant={e.situacaoCadastral === 'ativa' ? 'default' : 'secondary'} className="text-xs">
                        {SITUACOES.find(s => s.value === e.situacaoCadastral)?.label}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm">
                      {e.vencimentoCertificado ? (
                        <div>
                          {e.tipoCertificado && <p className="text-xs text-muted-foreground mb-1">{e.tipoCertificado}</p>}
                          {parseLocalDate(e.vencimentoCertificado) < new Date(new Date().setHours(0,0,0,0)) ? (
                            <Badge variant="destructive" className="text-[10px]">Expirado</Badge>
                          ) : parseLocalDate(e.vencimentoCertificado) < new Date(new Date().getTime() + 30 * 24 * 60 * 60 * 1000) ? (
                            <Badge className="bg-yellow-500 text-white text-[10px]">Expira em {Math.ceil((parseLocalDate(e.vencimentoCertificado).getTime() - new Date().getTime()) / (1000 * 3600 * 24))} dias</Badge>
                          ) : (
                            <span className="text-xs">{parseLocalDate(e.vencimentoCertificado).toLocaleDateString('pt-BR')}</span>
                          )}
                        </div>
                      ) : <span className="text-xs text-muted-foreground">-</span>}
                    </TableCell>
                    <TableCell className="text-sm">{e.obrigacoesIds.length}</TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        {canEdit && (
                        <Button variant="ghost" size="icon" onClick={() => handleEdit(e)}>
                          <Edit className="h-4 w-4" />
                        </Button>
                        )}
                        {canDelete && (<AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive">
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Excluir empresa?</AlertDialogTitle>
                              <AlertDialogDescription>
                                Esta ação não pode ser desfeita. A empresa <strong>{e.nomeFantasia || e.razaoSocial}</strong> e todas as suas tarefas associadas serão excluídas permanentemente.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancelar</AlertDialogCancel>
                              <AlertDialogAction
                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                onClick={() => { deleteEmpresa(e.id); toast.success('Empresa excluída'); }}
                              >
                                Excluir
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>)}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="py-12 text-center">
            <Building2 className="mx-auto h-12 w-12 text-muted-foreground/30 mb-4" />
            <p className="text-muted-foreground">Nenhuma empresa cadastrada</p>
            <p className="text-sm text-muted-foreground/60">Clique em "Nova Empresa" para começar</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default Empresas;

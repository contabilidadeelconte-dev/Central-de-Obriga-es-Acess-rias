import { useEffect, useMemo } from 'react';
import { useEmpresas, useObrigacoes, useTarefas } from '@/store/useStore';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Clock, CheckCircle, AlertTriangle, PlayCircle, CalendarClock, ShieldAlert, KeyRound, XCircle
} from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

const ESFERA_COLORS = ['hsl(213,52%,23%)', 'hsl(125,54%,33%)', 'hsl(38,92%,50%)'];
const STATUS_LABELS: Record<string, string> = {
  pendente: 'Pendentes', em_andamento: 'Em Andamento', concluida: 'Concluídas',
  atrasada: 'Atrasadas', aguardando_cliente: 'Aguardando Cliente', nao_aplicavel: 'N/A',
};

const Dashboard = () => {
  const { empresas } = useEmpresas();
  const { obrigacoes } = useObrigacoes();
  const { tarefas, checkAtrasadas } = useTarefas();

  useEffect(() => { checkAtrasadas(); }, [checkAtrasadas]);

  const stats = useMemo(() => {
    const now = new Date();
    const in3Days = new Date(now.getTime() + 3 * 86400000);
    return {
      pendentes: tarefas.filter(t => t.status === 'pendente').length,
      emAndamento: tarefas.filter(t => t.status === 'em_andamento').length,
      concluidas: tarefas.filter(t => t.status === 'concluida').length,
      atrasadas: tarefas.filter(t => t.status === 'atrasada').length,
      vencendo3d: tarefas.filter(t => !['concluida', 'nao_aplicavel', 'atrasada'].includes(t.status) && new Date(t.prazoEntrega) <= in3Days && new Date(t.prazoEntrega) >= now).length,
      riscoAlto: tarefas.filter(t => t.nivelRisco === 'alto' && !['concluida', 'nao_aplicavel'].includes(t.status)).length,
    };
  }, [tarefas]);

  const parseLocalDate = (dateStr: string) => new Date(dateStr + 'T00:00:00');

  const { certsExpirados, certsVencendo } = useMemo(() => {
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    const in30Days = new Date(hoje.getTime() + 30 * 86400000);

    const comCert = empresas.filter(e => !!e.vencimentoCertificado);
    const expirados = comCert
      .filter(e => parseLocalDate(e.vencimentoCertificado!) < hoje)
      .sort((a, b) => parseLocalDate(a.vencimentoCertificado!).getTime() - parseLocalDate(b.vencimentoCertificado!).getTime());
    const vencendo = comCert
      .filter(e => {
        const d = parseLocalDate(e.vencimentoCertificado!);
        return d >= hoje && d <= in30Days;
      })
      .sort((a, b) => parseLocalDate(a.vencimentoCertificado!).getTime() - parseLocalDate(b.vencimentoCertificado!).getTime());

    return { certsExpirados: expirados, certsVencendo: vencendo };
  }, [empresas]);

  const esferaData = useMemo(() => {
    const map: Record<string, number> = { Federal: 0, Estadual: 0, Municipal: 0 };
    tarefas.forEach(t => {
      const ob = obrigacoes.find(o => o.id === t.obrigacaoId);
      if (ob) {
        const key = ob.esfera.charAt(0).toUpperCase() + ob.esfera.slice(1);
        map[key] = (map[key] || 0) + 1;
      }
    });
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [tarefas, obrigacoes]);

  const responsavelData = useMemo(() => {
    const map: Record<string, number> = {};
    tarefas.filter(t => !['concluida', 'nao_aplicavel'].includes(t.status)).forEach(t => {
      map[t.responsavel || 'Não atribuído'] = (map[t.responsavel || 'Não atribuído'] || 0) + 1;
    });
    return Object.entries(map).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value).slice(0, 8);
  }, [tarefas]);

  const urgentes = useMemo(() => {
    const now = new Date();
    const in7d = new Date(now.getTime() + 7 * 86400000);
    return tarefas
      .filter(t => !['concluida', 'nao_aplicavel'].includes(t.status) && new Date(t.prazoEntrega) <= in7d)
      .sort((a, b) => new Date(a.prazoEntrega).getTime() - new Date(b.prazoEntrega).getTime())
      .slice(0, 10);
  }, [tarefas]);

  const cards = [
    { label: 'Pendentes', value: stats.pendentes, icon: Clock, color: 'text-muted-foreground' },
    { label: 'Em Andamento', value: stats.emAndamento, icon: PlayCircle, color: 'text-primary' },
    { label: 'Concluídas', value: stats.concluidas, icon: CheckCircle, color: 'text-accent' },
    { label: 'Atrasadas', value: stats.atrasadas, icon: AlertTriangle, color: 'text-destructive' },
    { label: 'Vencendo em 3 dias', value: stats.vencendo3d, icon: CalendarClock, color: 'text-[hsl(var(--warning))]' },
    { label: 'Risco Alto', value: stats.riscoAlto, icon: ShieldAlert, color: 'text-destructive' },
  ];

  const getEmpresaNome = (id: string) => empresas.find(e => e.id === id)?.nomeFantasia || empresas.find(e => e.id === id)?.razaoSocial || '—';
  const getObrigacaoNome = (id: string) => obrigacoes.find(o => o.id === id)?.nome || '—';

  const riskBadge = (risk: string) => {
    const cls = risk === 'alto' ? 'bg-destructive/10 text-destructive' : risk === 'medio' ? 'bg-[hsl(var(--warning))]/10 text-[hsl(var(--warning))]' : 'bg-accent/10 text-accent';
    return <Badge variant="outline" className={cls}>{risk}</Badge>;
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-foreground">Dashboard</h2>
        <p className="text-muted-foreground text-sm">Visão geral das obrigações acessórias</p>
      </div>

      {(certsExpirados.length > 0 || certsVencendo.length > 0) && (
        <Card className="border-destructive/30">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <KeyRound className="h-5 w-5 text-destructive" />
              Alertas de Certificado Digital
              <div className="flex gap-2 ml-auto">
                {certsExpirados.length > 0 && <Badge className="bg-destructive text-white">{certsExpirados.length} expirado{certsExpirados.length > 1 ? 's' : ''}</Badge>}
                {certsVencendo.length > 0 && <Badge className="bg-yellow-500 text-white">{certsVencendo.length} vencendo em breve</Badge>}
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {certsExpirados.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-destructive uppercase tracking-wide mb-2 flex items-center gap-1">
                  <XCircle className="h-3.5 w-3.5" /> Certificados Expirados
                </p>
                <div className="space-y-2">
                  {certsExpirados.map(e => {
                    const dias = Math.abs(Math.ceil((parseLocalDate(e.vencimentoCertificado!).getTime() - Date.now()) / 86400000));
                    return (
                      <Alert key={e.id} variant="destructive" className="py-2 px-3 bg-destructive/5 border-destructive/30">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-semibold text-sm">{e.nomeFantasia || e.razaoSocial}</p>
                            <p className="text-xs text-muted-foreground">{e.cnpj}{e.tipoCertificado ? ` · ${e.tipoCertificado}` : ''}</p>
                          </div>
                          <div className="text-right shrink-0">
                            <Badge variant="destructive" className="text-xs">Expirado há {dias} dia{dias !== 1 ? 's' : ''}</Badge>
                            <p className="text-xs text-muted-foreground mt-1">{parseLocalDate(e.vencimentoCertificado!).toLocaleDateString('pt-BR')}</p>
                          </div>
                        </div>
                      </Alert>
                    );
                  })}
                </div>
              </div>
            )}
            {certsVencendo.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-yellow-700 dark:text-yellow-400 uppercase tracking-wide mb-2 flex items-center gap-1">
                  <AlertTriangle className="h-3.5 w-3.5" /> Vencendo nos próximos 30 dias
                </p>
                <div className="space-y-2">
                  {certsVencendo.map(e => {
                    const dias = Math.ceil((parseLocalDate(e.vencimentoCertificado!).getTime() - Date.now()) / 86400000);
                    const urgente = dias <= 7;
                    return (
                      <div key={e.id} className={`flex items-center justify-between rounded-lg border px-3 py-2 ${urgente ? 'border-yellow-400 bg-yellow-50 dark:bg-yellow-950/20' : 'border-muted bg-muted/30'}`}>
                        <div>
                          <p className="font-semibold text-sm">{e.nomeFantasia || e.razaoSocial}</p>
                          <p className="text-xs text-muted-foreground">{e.cnpj}{e.tipoCertificado ? ` · ${e.tipoCertificado}` : ''}</p>
                        </div>
                        <div className="text-right shrink-0">
                          <Badge className={`text-xs ${urgente ? 'bg-yellow-500 text-white' : 'bg-muted text-muted-foreground'}`}>
                            {dias === 0 ? 'Vence hoje' : dias === 1 ? 'Vence amanhã' : `${dias} dias`}
                          </Badge>
                          <p className="text-xs text-muted-foreground mt-1">{parseLocalDate(e.vencimentoCertificado!).toLocaleDateString('pt-BR')}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {cards.map(c => (
          <Card key={c.label}>
            <CardContent className="p-4 flex flex-col items-center text-center">
              <c.icon className={`h-6 w-6 mb-2 ${c.color}`} />
              <p className="text-2xl font-bold">{c.value}</p>
              <p className="text-xs text-muted-foreground">{c.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle className="text-base">Distribuição por Esfera</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={esferaData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={70} label={({ name, value }) => `${name}: ${value}`}>
                  {esferaData.map((_, i) => <Cell key={i} fill={ESFERA_COLORS[i % ESFERA_COLORS.length]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Tarefas por Responsável</CardTitle></CardHeader>
          <CardContent>
            {responsavelData.length > 0 ? (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={responsavelData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="value" fill="hsl(213,52%,23%)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : <p className="text-sm text-muted-foreground text-center py-8">Nenhuma tarefa ativa</p>}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Obrigações Urgentes</CardTitle></CardHeader>
        <CardContent>
          {urgentes.length > 0 ? (
            <div className="space-y-2">
              {urgentes.map(t => {
                const diasRestantes = Math.ceil((new Date(t.prazoEntrega).getTime() - Date.now()) / 86400000);
                const rowColor = diasRestantes < 0 ? 'bg-destructive/5 border-destructive/20' : diasRestantes <= 3 ? 'bg-[hsl(var(--warning))]/5 border-[hsl(var(--warning))]/20' : 'bg-card';
                return (
                  <div key={t.id} className={`flex items-center justify-between rounded-lg border p-3 ${rowColor}`}>
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{getObrigacaoNome(t.obrigacaoId)}</p>
                      <p className="text-xs text-muted-foreground truncate">{getEmpresaNome(t.empresaId)} — {t.competencia}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {riskBadge(t.nivelRisco)}
                      <span className="text-xs font-medium">
                        {diasRestantes < 0 ? `${Math.abs(diasRestantes)}d atrasada` : diasRestantes === 0 ? 'Hoje' : `${diasRestantes}d`}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : <p className="text-sm text-muted-foreground text-center py-8">Nenhuma obrigação urgente</p>}
        </CardContent>
      </Card>
    </div>
  );
};

export default Dashboard;

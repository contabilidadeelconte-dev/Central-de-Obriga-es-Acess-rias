import { useMemo, useState } from 'react';
import { useEmpresas, useObrigacoes, useTarefas } from '@/store/useStore';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Download, Printer, CheckCircle2, XCircle, Clock } from 'lucide-react';

const Relatorios = () => {
  const { empresas } = useEmpresas();
  const { obrigacoes } = useObrigacoes();
  const { tarefas } = useTarefas();
  const [periodo, setPeriodo] = useState<string>('todos');

  const competencias = useMemo(() => [...new Set(tarefas.map(t => t.competencia))].sort().reverse(), [tarefas]);

  const filtradas = useMemo(() => {
    return periodo === 'todos' ? tarefas : tarefas.filter(t => t.competencia === periodo);
  }, [tarefas, periodo]);

  const porResponsavel = useMemo(() => {
    const map: Record<string, { total: number; concluidas: number; atrasadas: number; pendentes: number }> = {};
    filtradas.forEach(t => {
      const r = t.responsavel || 'Não atribuído';
      if (!map[r]) map[r] = { total: 0, concluidas: 0, atrasadas: 0, pendentes: 0 };
      map[r].total++;
      if (t.status === 'concluida') map[r].concluidas++;
      if (t.status === 'atrasada') map[r].atrasadas++;
      if (t.status === 'pendente' || t.status === 'em_andamento') map[r].pendentes++;
    });
    return Object.entries(map).map(([name, data]) => ({ name, ...data })).sort((a, b) => b.total - a.total);
  }, [filtradas]);

  const porEmpresa = useMemo(() => {
    const map: Record<string, { total: number; concluidas: number; atrasadas: number }> = {};
    filtradas.forEach(t => {
      const emp = empresas.find(e => e.id === t.empresaId);
      const name = emp?.nomeFantasia || emp?.razaoSocial || 'Desconhecida';
      if (!map[name]) map[name] = { total: 0, concluidas: 0, atrasadas: 0 };
      map[name].total++;
      if (t.status === 'concluida') map[name].concluidas++;
      if (t.status === 'atrasada') map[name].atrasadas++;
    });
    return Object.entries(map).map(([name, data]) => ({ name, ...data })).sort((a, b) => b.total - a.total);
  }, [filtradas, empresas]);

  const mapaRisco = useMemo(() => {
    return filtradas
      .filter(t => !['concluida', 'nao_aplicavel'].includes(t.status))
      .sort((a, b) => {
        const riskOrder = { alto: 0, medio: 1, baixo: 2 };
        return riskOrder[a.nivelRisco] - riskOrder[b.nivelRisco] || new Date(a.prazoEntrega).getTime() - new Date(b.prazoEntrega).getTime();
      })
      .slice(0, 20);
  }, [filtradas]);

  const resumo = useMemo(() => ({
    total: filtradas.length,
    concluidas: filtradas.filter(t => t.status === 'concluida').length,
    atrasadas: filtradas.filter(t => t.status === 'atrasada').length,
    pendentes: filtradas.filter(t => ['pendente', 'em_andamento', 'aguardando_cliente'].includes(t.status)).length,
  }), [filtradas]);

  const STATUS_LABEL: Record<string, string> = {
    pendente: 'Pendente', em_andamento: 'Em Andamento', aguardando_cliente: 'Aguard. Cliente',
    concluida: 'Entregue', atrasada: 'Atrasada', nao_aplicavel: 'N/A',
  };

  const riskBadge = (r: string) => {
    const cls = r === 'alto' ? 'bg-destructive/10 text-destructive' : r === 'medio' ? 'bg-yellow-100 text-yellow-700' : 'bg-green-100 text-green-700';
    return <Badge variant="outline" className={cls}>{r}</Badge>;
  };

  const entregaBadge = (status: string) => {
    if (status === 'concluida') return <span className="flex items-center gap-1 text-green-600 font-medium text-xs"><CheckCircle2 className="h-4 w-4" />Entregue</span>;
    if (status === 'atrasada') return <span className="flex items-center gap-1 text-destructive font-medium text-xs"><XCircle className="h-4 w-4" />Atrasada</span>;
    if (status === 'nao_aplicavel') return <span className="text-xs text-muted-foreground">N/A</span>;
    return <span className="flex items-center gap-1 text-yellow-600 text-xs"><Clock className="h-4 w-4" />{STATUS_LABEL[status] ?? status}</span>;
  };

  const getEmpresaNome = (id: string) => { const e = empresas.find(x => x.id === id); return e?.nomeFantasia || e?.razaoSocial || '—'; };
  const getObrigacaoNome = (id: string) => obrigacoes.find(o => o.id === id)?.nome || '—';

  const exportarCSV = () => {
    const cabecalho = ['Empresa', 'Obrigação', 'Competência', 'Prazo', 'Responsável', 'Entregue', 'Status', 'Concluída Em', 'Concluída Por', 'Risco', 'Multa'];
    const linhas = filtradas.map(t => [
      `"${getEmpresaNome(t.empresaId).replace(/"/g, '""')}"`,
      `"${getObrigacaoNome(t.obrigacaoId).replace(/"/g, '""')}"`,
      t.competencia,
      new Date(t.prazoEntrega).toLocaleDateString('pt-BR'),
      `"${(t.responsavel || 'Não atribuído').replace(/"/g, '""')}"`,
      t.status === 'concluida' ? 'Sim' : 'Não',
      STATUS_LABEL[t.status] ?? t.status,
      t.concluidaEm ? new Date(t.concluidaEm).toLocaleDateString('pt-BR') : '',
      `"${(t.concluidaPor || '').replace(/"/g, '""')}"`,
      t.nivelRisco,
      `"${(t.multa || '').replace(/"/g, '""')}"`,
    ].join(';'));
    const csv = [cabecalho.join(';'), ...linhas].join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `relatorio-elconte-${periodo === 'todos' ? 'geral' : periodo}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportarPDF = () => { window.print(); };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-bold">Relatórios</h2>
          <p className="text-sm text-muted-foreground">Análise operacional das obrigações</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Select value={periodo} onValueChange={setPeriodo}>
            <SelectTrigger className="w-48"><SelectValue placeholder="Período" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todos os Períodos</SelectItem>
              {competencias.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" onClick={exportarCSV} className="print:hidden">
            <Download className="mr-2 h-4 w-4" />CSV
          </Button>
          <Button variant="outline" size="sm" onClick={exportarPDF} className="print:hidden">
            <Printer className="mr-2 h-4 w-4" />PDF
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card><CardContent className="p-4 text-center"><p className="text-3xl font-bold">{resumo.total}</p><p className="text-xs text-muted-foreground">Total</p></CardContent></Card>
        <Card><CardContent className="p-4 text-center"><p className="text-3xl font-bold text-accent">{resumo.concluidas}</p><p className="text-xs text-muted-foreground">Concluídas</p></CardContent></Card>
        <Card><CardContent className="p-4 text-center"><p className="text-3xl font-bold text-destructive">{resumo.atrasadas}</p><p className="text-xs text-muted-foreground">Atrasadas</p></CardContent></Card>
        <Card><CardContent className="p-4 text-center"><p className="text-3xl font-bold text-primary">{resumo.pendentes}</p><p className="text-xs text-muted-foreground">Em Aberto</p></CardContent></Card>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle className="text-base">Carga por Responsável</CardTitle></CardHeader>
          <CardContent>
            {porResponsavel.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={porResponsavel}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="concluidas" fill="hsl(125,54%,33%)" name="Concluídas" stackId="a" />
                  <Bar dataKey="pendentes" fill="hsl(213,52%,23%)" name="Pendentes" stackId="a" />
                  <Bar dataKey="atrasadas" fill="hsl(0,84%,60%)" name="Atrasadas" stackId="a" />
                </BarChart>
              </ResponsiveContainer>
            ) : <p className="text-sm text-muted-foreground text-center py-8">Sem dados</p>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Tarefas por Empresa</CardTitle></CardHeader>
          <CardContent>
            {porEmpresa.length > 0 ? (
              <div className="space-y-2 max-h-[250px] overflow-y-auto">
                {porEmpresa.map(e => (
                  <div key={e.name} className="flex items-center justify-between border-b pb-2">
                    <span className="text-sm font-medium truncate max-w-[50%]">{e.name}</span>
                    <div className="flex gap-2">
                      <Badge variant="outline" className="bg-accent/10 text-accent">{e.concluidas} ok</Badge>
                      {e.atrasadas > 0 && <Badge variant="outline" className="bg-destructive/10 text-destructive">{e.atrasadas} atrasadas</Badge>}
                      <Badge variant="outline">{e.total} total</Badge>
                    </div>
                  </div>
                ))}
              </div>
            ) : <p className="text-sm text-muted-foreground text-center py-8">Sem dados</p>}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Obrigações — Responsável e Entrega</CardTitle></CardHeader>
        <CardContent className="p-0">
          {filtradas.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Obrigação</TableHead>
                  <TableHead>Empresa</TableHead>
                  <TableHead>Competência</TableHead>
                  <TableHead>Responsável</TableHead>
                  <TableHead>Prazo</TableHead>
                  <TableHead>Entrega</TableHead>
                  <TableHead>Concluída por</TableHead>
                  <TableHead>Data Entrega</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtradas.map(t => (
                  <TableRow key={t.id} className={t.status === 'concluida' ? 'bg-green-50 dark:bg-green-950/20' : t.status === 'atrasada' ? 'bg-red-50 dark:bg-red-950/20' : ''}>
                    <TableCell className="font-medium text-sm">{getObrigacaoNome(t.obrigacaoId)}</TableCell>
                    <TableCell className="text-sm">{getEmpresaNome(t.empresaId)}</TableCell>
                    <TableCell className="text-sm">{t.competencia}</TableCell>
                    <TableCell className="text-sm font-medium">{t.responsavel || <span className="text-muted-foreground italic">Não atribuído</span>}</TableCell>
                    <TableCell className="text-sm">{new Date(t.prazoEntrega).toLocaleDateString('pt-BR')}</TableCell>
                    <TableCell>{entregaBadge(t.status)}</TableCell>
                    <TableCell className="text-sm">{t.concluidaPor || <span className="text-muted-foreground">—</span>}</TableCell>
                    <TableCell className="text-sm">{t.concluidaEm ? new Date(t.concluidaEm).toLocaleDateString('pt-BR') : <span className="text-muted-foreground">—</span>}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : <p className="text-sm text-muted-foreground text-center py-8">Sem obrigações no período</p>}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Mapa de Risco Operacional</CardTitle></CardHeader>
        <CardContent className="p-0">
          {mapaRisco.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Obrigação</TableHead>
                  <TableHead>Empresa</TableHead>
                  <TableHead>Responsável</TableHead>
                  <TableHead>Prazo</TableHead>
                  <TableHead>Risco</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {mapaRisco.map(t => (
                  <TableRow key={t.id}>
                    <TableCell className="font-medium text-sm">{getObrigacaoNome(t.obrigacaoId)}</TableCell>
                    <TableCell className="text-sm">{getEmpresaNome(t.empresaId)}</TableCell>
                    <TableCell className="text-sm font-medium">{t.responsavel || <span className="text-muted-foreground italic">Não atribuído</span>}</TableCell>
                    <TableCell className="text-sm">{new Date(t.prazoEntrega).toLocaleDateString('pt-BR')}</TableCell>
                    <TableCell>{riskBadge(t.nivelRisco)}</TableCell>
                    <TableCell>{entregaBadge(t.status)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : <p className="text-sm text-muted-foreground text-center py-8">Sem dados de risco</p>}
        </CardContent>
      </Card>
    </div>
  );
};

export default Relatorios;

import { describe, it, expect } from 'vitest';

// ─── Helpers (extracted from component logic) ────────────────────────────────

/** Parses YYYY-MM-DD as local time (same fix applied in Empresas.tsx / Dashboard.tsx) */
function parseLocalDate(dateStr: string): Date {
  return new Date(dateStr + 'T00:00:00');
}

/** Mirrors the periodicidade guard logic from Tarefas.tsx gerarTarefas() */
function deveGerarParaMes(periodicidade: string, mes: number): boolean {
  if (periodicidade === 'eventual') return false;
  if (periodicidade === 'anual' && mes !== 0) return false;
  if (periodicidade === 'semestral' && ![0, 6].includes(mes)) return false;
  return true;
}

/** CNPJ validation from Empresas.tsx */
function validateCNPJ(cnpj: string): boolean {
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
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('deveGerarParaMes — periodicidade guards', () => {
  it('mensal: gera em todos os meses', () => {
    for (let m = 0; m <= 11; m++) {
      expect(deveGerarParaMes('mensal', m)).toBe(true);
    }
  });

  it('anual: gera apenas em janeiro (mês 0)', () => {
    expect(deveGerarParaMes('anual', 0)).toBe(true);
    for (let m = 1; m <= 11; m++) {
      expect(deveGerarParaMes('anual', m)).toBe(false);
    }
  });

  it('semestral: gera em janeiro (0) e julho (6)', () => {
    expect(deveGerarParaMes('semestral', 0)).toBe(true);
    expect(deveGerarParaMes('semestral', 6)).toBe(true);
  });

  it('semestral: NÃO gera nos demais meses', () => {
    const mesesInvalidos = [1, 2, 3, 4, 5, 7, 8, 9, 10, 11];
    mesesInvalidos.forEach(m => {
      expect(deveGerarParaMes('semestral', m)).toBe(false);
    });
  });

  it('eventual: nunca gera automaticamente', () => {
    for (let m = 0; m <= 11; m++) {
      expect(deveGerarParaMes('eventual', m)).toBe(false);
    }
  });
});

describe('parseLocalDate — timezone fix', () => {
  it('retorna a data no fuso local, não UTC', () => {
    const date = parseLocalDate('2026-01-10');
    expect(date.getDate()).toBe(10);
    expect(date.getMonth()).toBe(0); // janeiro
    expect(date.getFullYear()).toBe(2026);
  });

  it('new Date("YYYY-MM-DD") pode retornar dia errado em UTC-3', () => {
    // This documents the BUG that parseLocalDate fixes:
    // "2026-01-10" parsed as UTC returns midnight UTC, which in UTC-3 is still Jan 9
    const buggy = new Date('2026-01-10');
    const fixed = parseLocalDate('2026-01-10');
    // Fixed version always returns day 10 regardless of timezone
    expect(fixed.getDate()).toBe(10);
    // Document that buggy version MAY differ (in UTC-3 it returns day 9)
    expect(typeof buggy.getDate()).toBe('number');
  });

  it('certificado vencendo amanhã é detectado corretamente', () => {
    const amanha = new Date();
    amanha.setDate(amanha.getDate() + 1);
    const yyyy = amanha.getFullYear();
    const mm = String(amanha.getMonth() + 1).padStart(2, '0');
    const dd = String(amanha.getDate()).padStart(2, '0');
    const certDate = parseLocalDate(`${yyyy}-${mm}-${dd}`);
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    expect(certDate >= hoje).toBe(true);
  });
});

describe('validateCNPJ', () => {
  it('aceita CNPJ válido formatado', () => {
    expect(validateCNPJ('11.222.333/0001-81')).toBe(true);
  });

  it('aceita CNPJ válido sem formatação', () => {
    expect(validateCNPJ('11222333000181')).toBe(true);
  });

  it('rejeita CNPJ com todos os dígitos iguais', () => {
    expect(validateCNPJ('00.000.000/0000-00')).toBe(false);
    expect(validateCNPJ('11.111.111/1111-11')).toBe(false);
  });

  it('rejeita CNPJ com tamanho errado', () => {
    expect(validateCNPJ('123')).toBe(false);
    expect(validateCNPJ('1234567890123456')).toBe(false);
  });

  it('rejeita CNPJ com dígito verificador errado', () => {
    expect(validateCNPJ('11.222.333/0001-99')).toBe(false);
  });
});

describe('checkAtrasadas — lógica de marcação', () => {
  type StatusTarefa = 'pendente' | 'em_andamento' | 'concluida' | 'atrasada' | 'nao_aplicavel' | 'aguardando_cliente';

  /** Mirrors checkAtrasadas() logic from useStore.ts */
  function aplicarCheckAtrasadas(tarefas: Array<{ status: StatusTarefa; prazoEntrega: string }>) {
    const now = new Date();
    return tarefas.map(t => {
      if (['concluida', 'nao_aplicavel', 'atrasada'].includes(t.status)) return t;
      if (new Date(t.prazoEntrega) < now) return { ...t, status: 'atrasada' as StatusTarefa };
      return t;
    });
  }

  it('marca pendente vencida como atrasada', () => {
    const tarefas = [{ status: 'pendente' as StatusTarefa, prazoEntrega: '2020-01-01T00:00:00Z' }];
    const resultado = aplicarCheckAtrasadas(tarefas);
    expect(resultado[0].status).toBe('atrasada');
  });

  it('não altera tarefa concluída vencida', () => {
    const tarefas = [{ status: 'concluida' as StatusTarefa, prazoEntrega: '2020-01-01T00:00:00Z' }];
    const resultado = aplicarCheckAtrasadas(tarefas);
    expect(resultado[0].status).toBe('concluida');
  });

  it('não altera tarefa nao_aplicavel vencida', () => {
    const tarefas = [{ status: 'nao_aplicavel' as StatusTarefa, prazoEntrega: '2020-01-01T00:00:00Z' }];
    const resultado = aplicarCheckAtrasadas(tarefas);
    expect(resultado[0].status).toBe('nao_aplicavel');
  });

  it('não marca tarefa com prazo futuro como atrasada', () => {
    const futuro = new Date(Date.now() + 86400000 * 10).toISOString();
    const tarefas = [{ status: 'pendente' as StatusTarefa, prazoEntrega: futuro }];
    const resultado = aplicarCheckAtrasadas(tarefas);
    expect(resultado[0].status).toBe('pendente');
  });
});

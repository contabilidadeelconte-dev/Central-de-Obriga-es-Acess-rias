-- ==========================================
-- ESTRUTURA DO BANCO DE DADOS (SUPABASE)
-- Copie este script e rode no SQL Editor do Supabase do seu projeto.
-- ==========================================

-- 1. TABELA DE USUÁRIOS
-- O Supabase já possui auth.users; aqui guardamos perfil e nome extra.
CREATE TABLE IF NOT EXISTS public.usuarios (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  nome TEXT NOT NULL,
  perfil TEXT CHECK (perfil IN ('administrador', 'gestor', 'operacional')) DEFAULT 'operacional',
  criado_em TIMESTAMPTZ DEFAULT NOW()
);

-- 2. TABELA DE EMPRESAS
CREATE TABLE IF NOT EXISTS public.empresas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  razao_social TEXT NOT NULL,
  nome_fantasia TEXT,
  cnpj TEXT NOT NULL UNIQUE,
  regime_tributario TEXT CHECK (regime_tributario IN ('simples_nacional', 'lucro_presumido', 'lucro_real', 'mei')),
  esfera TEXT[],                       -- Array: ['federal', 'estadual', 'municipal']
  uf VARCHAR(2),
  municipio TEXT,
  situacao_cadastral TEXT CHECK (situacao_cadastral IN ('ativa', 'inativa', 'suspensa', 'baixada')) DEFAULT 'ativa',
  responsavel TEXT,
  observacoes TEXT,
  vencimento_certificado DATE,
  obrigacoes_ids JSONB DEFAULT '[]',   -- Array de UUIDs das obrigações vinculadas
  criado_em TIMESTAMPTZ DEFAULT NOW()
);

-- 3. TABELA DE OBRIGAÇÕES ACESSÓRIAS
CREATE TABLE IF NOT EXISTS public.obrigacoes_acessorias (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome TEXT NOT NULL,
  esfera TEXT CHECK (esfera IN ('federal', 'estadual', 'municipal')),
  periodicidade TEXT CHECK (periodicidade IN ('mensal', 'anual', 'semestral', 'eventual')),
  descricao TEXT,
  orgao TEXT,
  dia_vencimento_padrao INTEGER DEFAULT 15,
  nivel_risco TEXT CHECK (nivel_risco IN ('alto', 'medio', 'baixo')) DEFAULT 'medio',
  multa TEXT,
  tipo TEXT CHECK (tipo IN ('A', 'B', 'C', 'D')) DEFAULT 'A',
  necessita_comprovante BOOLEAN DEFAULT false,
  ativa BOOLEAN DEFAULT true,
  criado_em TIMESTAMPTZ DEFAULT NOW()
);

-- 4. TABELA DE TAREFAS
CREATE TABLE IF NOT EXISTS public.tarefas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id UUID REFERENCES public.empresas(id) ON DELETE CASCADE,
  obrigacao_id UUID REFERENCES public.obrigacoes_acessorias(id) ON DELETE CASCADE,
  competencia VARCHAR(7),              -- Formato: "2026-03"
  prazo_entrega TIMESTAMPTZ,
  responsavel TEXT,
  status TEXT CHECK (status IN ('pendente', 'em_andamento', 'aguardando_cliente', 'concluida', 'atrasada', 'nao_aplicavel')) DEFAULT 'pendente',
  prioridade TEXT CHECK (prioridade IN ('alta', 'media', 'baixa')) DEFAULT 'media',
  nivel_risco TEXT CHECK (nivel_risco IN ('alto', 'medio', 'baixo')) DEFAULT 'medio',
  multa TEXT,
  protocolo TEXT DEFAULT '',
  concluida_em TIMESTAMPTZ,
  concluida_por TEXT,
  observacoes JSONB DEFAULT '[]',      -- Array de { id, texto, autor, criadoEm }
  historico_status JSONB DEFAULT '[]', -- Array de { status, data, usuario }
  criado_em TIMESTAMPTZ DEFAULT NOW()
);

-- ==========================================
-- ROW LEVEL SECURITY (RLS)
-- ==========================================
ALTER TABLE public.usuarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.empresas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.obrigacoes_acessorias ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tarefas ENABLE ROW LEVEL SECURITY;

-- Policies: usuários autenticados têm acesso total
CREATE POLICY "Acesso autenticado - usuarios"
  ON public.usuarios FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Acesso autenticado - empresas"
  ON public.empresas FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Acesso autenticado - obrigacoes_acessorias"
  ON public.obrigacoes_acessorias FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Acesso autenticado - tarefas"
  ON public.tarefas FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- ==========================================
-- REALTIME
-- ==========================================
ALTER PUBLICATION supabase_realtime ADD TABLE public.tarefas;

-- ==========================================
-- FUNÇÃO: criar perfil de usuário automaticamente após signup
-- ==========================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.usuarios (id, email, nome, perfil)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'nome', NEW.email),
    COALESCE(NEW.raw_user_meta_data->>'perfil', 'operacional')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger: dispara após cada novo usuário no Supabase Auth
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

import { useState } from 'react';
import { useAuth } from '@/store/useStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Lock, Mail, User } from 'lucide-react';

const Login = () => {
  const { login, register } = useAuth();
  const [modo, setModo] = useState<'login' | 'cadastro'>('login');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');
  const [nome, setNome] = useState('');
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState('');
  const [carregando, setCarregando] = useState(false);

  const resetForm = () => {
    setEmail(''); setSenha(''); setConfirmarSenha(''); setNome('');
    setErro(''); setSucesso('');
  };

  const handleModoChange = (novoModo: 'login' | 'cadastro') => {
    setModo(novoModo);
    resetForm();
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro(''); setSucesso('');
    setCarregando(true);
    const error = await login(email, senha);
    setCarregando(false);
    if (error) {
      if (error.toLowerCase().includes('invalid') || error.toLowerCase().includes('credentials')) {
        setErro('Email ou senha inválidos.');
      } else {
        setErro(error);
      }
    }
  };

  const handleCadastro = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro(''); setSucesso('');
    if (!nome.trim()) { setErro('Informe seu nome.'); return; }
    if (senha.length < 6) { setErro('A senha deve ter pelo menos 6 caracteres.'); return; }
    if (senha !== confirmarSenha) { setErro('As senhas não conferem.'); return; }
    setCarregando(true);
    const error = await register(email, senha, nome.trim());
    setCarregando(false);
    if (error) {
      setErro(error);
    } else {
      setSucesso('Cadastro realizado! Verifique seu email para confirmar a conta e faça o login.');
      setModo('login');
      setEmail(email);
      setSenha('');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-primary/5">
      <Card className="w-full max-w-md shadow-xl border-0">
        <CardHeader className="text-center space-y-4 pb-2">
          <div className="mx-auto w-16 h-16 rounded-xl bg-primary flex items-center justify-center">
            <span className="text-primary-foreground font-bold text-xl">EL</span>
          </div>
          <div>
            <CardTitle className="text-2xl font-bold text-primary">ELCONTE</CardTitle>
            <CardDescription className="text-muted-foreground mt-1">
              Central de Obrigações Acessórias
            </CardDescription>
          </div>
          <div className="flex rounded-lg border p-1 gap-1">
            <button
              type="button"
              onClick={() => handleModoChange('login')}
              className={`flex-1 text-sm py-1.5 rounded-md transition-colors ${modo === 'login' ? 'bg-primary text-primary-foreground font-medium' : 'text-muted-foreground hover:text-foreground'}`}
            >
              Entrar
            </button>
            <button
              type="button"
              onClick={() => handleModoChange('cadastro')}
              className={`flex-1 text-sm py-1.5 rounded-md transition-colors ${modo === 'cadastro' ? 'bg-primary text-primary-foreground font-medium' : 'text-muted-foreground hover:text-foreground'}`}
            >
              Cadastrar
            </button>
          </div>
        </CardHeader>
        <CardContent>
          {modo === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input id="email" type="email" placeholder="seu@email.com.br" value={email} onChange={e => setEmail(e.target.value)} className="pl-10" required />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="senha">Senha</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input id="senha" type="password" placeholder="••••••••" value={senha} onChange={e => setSenha(e.target.value)} className="pl-10" required />
                </div>
              </div>
              {erro && <p className="text-sm text-destructive">{erro}</p>}
              {sucesso && <p className="text-sm text-green-600">{sucesso}</p>}
              <Button type="submit" className="w-full" disabled={carregando}>
                {carregando ? 'Entrando...' : 'Entrar'}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleCadastro} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="nome">Nome completo</Label>
                <div className="relative">
                  <User className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input id="nome" type="text" placeholder="Seu nome" value={nome} onChange={e => setNome(e.target.value)} className="pl-10" required />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="email-cad">Email</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input id="email-cad" type="email" placeholder="seu@email.com.br" value={email} onChange={e => setEmail(e.target.value)} className="pl-10" required />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="senha-cad">Senha</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input id="senha-cad" type="password" placeholder="Mínimo 6 caracteres" value={senha} onChange={e => setSenha(e.target.value)} className="pl-10" required />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirmar-senha">Confirmar senha</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input id="confirmar-senha" type="password" placeholder="Repita a senha" value={confirmarSenha} onChange={e => setConfirmarSenha(e.target.value)} className="pl-10" required />
                </div>
              </div>
              {erro && <p className="text-sm text-destructive">{erro}</p>}
              {sucesso && <p className="text-sm text-green-600">{sucesso}</p>}
              <Button type="submit" className="w-full" disabled={carregando}>
                {carregando ? 'Cadastrando...' : 'Criar conta'}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default Login;

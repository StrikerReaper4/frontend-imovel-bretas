import api from "./api";
import { local } from "../utils/storage";

// Validade da sessão no front (o JWT do backend também expira).
const SESSION_MS = 60 * 60 * 1000;

export const Login = async (login) => {
  try {
    const response = await api.post("/login/usuario", login);

    const data = response.data;
    // A API responde { user, token } — versões antigas usavam `pessoa`.
    const user = data.user || data.pessoa || null;

    // O backend devolve o JWT dentro de um objeto ({ token: { token } }), e
    // versões antigas devolviam a string direto. Sem este desembrulho o header
    // vira "Bearer [object Object]" e toda rota protegida responde 401.
    const token =
      typeof data.token === "string" ? data.token : data.token?.token;

    if (token) {
      local.set("token", token);
      local.set("token_expiry", String(Date.now() + SESSION_MS));
    }
    if (user) {
      // Nunca guardar a senha (mesmo em hash) no navegador.
      // eslint-disable-next-line no-unused-vars
      const { senha, ...safeUser } = user;
      local.setJSON("user", safeUser);
    }

    return response;
  } catch (error) {
    console.error("Erro ao fazer login:", error);
    return 0;
  }
};

export const criarAdmin = (dados) => api.post("/admin/criar", dados);

export const alterarSenha = (senhaAtual, novaSenha) =>
  api.post("/admin/alterar-senha", { senha_atual: senhaAtual, nova_senha: novaSenha });

export const esqueciSenha = (email) => api.post("/senha/esqueci", { email });

export const redefinirSenha = (token, novaSenha) =>
  api.post("/senha/redefinir", { token, nova_senha: novaSenha });

export const listarAdmins = () => api.post("/admin/listar", {});

// imoveis: "ficar" (passam para quem exclui) ou "excluir" (são apagados)
export const excluirAdmin = (id, imoveis = "ficar") =>
  api.post("/admin/excluir", { id, imoveis });

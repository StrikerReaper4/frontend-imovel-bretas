import { local } from "./storage";

// Sessão válida = token presente e ainda dentro do prazo gravado no login.
export function isLoggedIn() {
  const token = local.get("token");
  const expiry = Number(local.get("token_expiry"));
  // "[object Object]" = token salvo errado por uma versão anterior do front
  if (!token || token.startsWith("[object")) return false;
  return Boolean(expiry && Date.now() < expiry);
}

// Papel de quem está logado: "admin" (admin geral), "corretor" ou outro.
// A tela usa isso só para mostrar/esconder opções — quem barra de verdade
// é a API, que confere o papel no banco a cada ação.
export function papel() {
  if (!isLoggedIn()) return null;
  const user = local.getJSON("user");
  // Usuários antigos podem não ter `role` salvo — eram sempre admin.
  return user?.role ? String(user.role).trim().toLowerCase() : "admin";
}

// Admin geral: faz tudo, inclusive gerenciar a equipe.
export function isAdmin() {
  return papel() === "admin";
}

// Corretor parceiro: só os próprios imóveis.
export function isCorretor() {
  return papel() === "corretor";
}

// Quem pode entrar no painel (admin geral ou corretor).
export function isPainel() {
  return isAdmin() || isCorretor();
}

// Id de quem está logado (dono dos imóveis que cadastrar).
export function meuId() {
  return Number(local.getJSON("user")?.id) || 0;
}

export function logout() {
  local.remove("token");
  local.remove("token_expiry");
  local.remove("user");
}

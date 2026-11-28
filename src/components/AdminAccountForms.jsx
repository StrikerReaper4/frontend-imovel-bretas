import { useEffect, useState } from "react";
import Input from "./Input";
import Button from "./Button";
import { alterarSenha, criarAdmin, excluirAdmin, listarAdmins } from "../services/userService";
import { apiErrorMessage } from "../services/api";

const SENHA_MINIMA = 8;

function Feedback({ erro, sucesso }) {
  if (erro)
    return (
      <p
        role="alert"
        className="m-0 mt-1 border-l-2 border-red-700 bg-red-700/8 px-4 py-2.5 text-[14px] text-red-800"
      >
        {erro}
      </p>
    );
  if (sucesso)
    return (
      <p
        role="status"
        className="m-0 mt-1 border-l-2 border-gold bg-gold/10 px-4 py-2.5 text-[14px] text-gold-ink"
      >
        {sucesso}
      </p>
    );
  return null;
}

export function ChangePasswordForm({ onDone }) {
  const [form, setForm] = useState({ atual: "", nova: "", confirma: "" });
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");
  const [enviando, setEnviando] = useState(false);

  const enviar = async (e) => {
    e.preventDefault();
    setErro("");
    if (form.nova.length < SENHA_MINIMA)
      return setErro(`A nova senha precisa ter pelo menos ${SENHA_MINIMA} caracteres.`);
    if (form.nova !== form.confirma) return setErro("As senhas não coincidem.");

    setEnviando(true);
    try {
      await alterarSenha(form.atual, form.nova);
      setSucesso("Senha alterada com sucesso!");
      setForm({ atual: "", nova: "", confirma: "" });
      setTimeout(onDone, 1500);
    } catch (err) {
      setErro(apiErrorMessage(err, "Não foi possível alterar a senha."));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <form onSubmit={enviar} className="flex flex-col gap-4">
      <Input type="password" label="Senha atual" wid="full" value={form.atual}
        placeholder="A senha que você usa hoje"
        setValue={(v) => setForm({ ...form, atual: v })} />
      <Input type="password" label="Nova senha" wid="full" value={form.nova}
        placeholder={`Mínimo ${SENHA_MINIMA} caracteres`}
        setValue={(v) => setForm({ ...form, nova: v })} />
      <Input type="password" label="Confirmar nova senha" wid="full" value={form.confirma}
        placeholder="Repita a nova senha"
        setValue={(v) => setForm({ ...form, confirma: v })} />
      <Feedback erro={erro} sucesso={sucesso} />
      <Button label={enviando ? "Salvando..." : "Alterar senha"} wid="full"
        className="mt-2" disabled={enviando} onClick={enviar} />
    </form>
  );
}

const PAPEIS = { "Corretor parceiro": "corretor", "Administrador geral": "admin" };

// Cria conta do painel. Corretor: só mexe nos próprios imóveis.
// Administrador geral: faz tudo, inclusive gerenciar a equipe.
export function NewAdminForm({ onDone }) {
  const vazio = { nome: "", email: "", senha: "", confirma: "", papel: "Corretor parceiro" };
  const [form, setForm] = useState(vazio);
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");
  const [enviando, setEnviando] = useState(false);

  const enviar = async (e) => {
    e.preventDefault();
    setErro("");
    if (!form.nome.trim() || !form.email.trim()) return setErro("Preencha nome e email.");
    if (form.senha.length < SENHA_MINIMA)
      return setErro(`A senha precisa ter pelo menos ${SENHA_MINIMA} caracteres.`);
    if (form.senha !== form.confirma) return setErro("As senhas não coincidem.");

    setEnviando(true);
    try {
      await criarAdmin({ nome: form.nome, email: form.email, senha: form.senha, papel: PAPEIS[form.papel] });
      setSucesso(`${form.papel} ${form.email} criado! Já pode entrar pelo botão "Entrar".`);
      setForm(vazio);
      setTimeout(onDone, 2500);
    } catch (err) {
      setErro(apiErrorMessage(err, "Não foi possível criar a conta."));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <form onSubmit={enviar} className="flex flex-col gap-4">
      <Input type="text" label="Tipo de conta" wid="full" select="true"
        selectOptions={Object.keys(PAPEIS)} value={form.papel}
        dica={form.papel === "Corretor parceiro"
          ? "Cadastra, edita e exclui só os próprios imóveis."
          : "Acesso total: todos os imóveis e a equipe."}
        setValue={(v) => setForm({ ...form, papel: v })} />
      <Input type="text" label="Nome" wid="full" value={form.nome}
        placeholder="Nome de quem vai usar o painel"
        setValue={(v) => setForm({ ...form, nome: v })} />
      <Input type="email" label="Email" wid="full" value={form.email}
        placeholder="nome@bretasimoveis.cloud"
        dica="Serve para entrar e para recuperar a senha."
        setValue={(v) => setForm({ ...form, email: v })} />
      <Input type="password" label="Senha" wid="full" value={form.senha}
        placeholder={`Mínimo ${SENHA_MINIMA} caracteres`}
        setValue={(v) => setForm({ ...form, senha: v })} />
      <Input type="password" label="Confirmar senha" wid="full" value={form.confirma}
        placeholder="Repita a senha"
        setValue={(v) => setForm({ ...form, confirma: v })} />
      <Feedback erro={erro} sucesso={sucesso} />
      <Button label={enviando ? "Criando..." : "Criar conta"} wid="full"
        className="mt-2" disabled={enviando} onClick={enviar} />
    </form>
  );
}

// Equipe do painel (admin geral + corretores) com exclusão. As regras de
// segurança ficam no backend (não excluir a si mesmo nem o último admin
// geral); aqui quem exclui escolhe o destino dos imóveis de quem sai.
export function AdminsList() {
  const [equipe, setEquipe] = useState([]);
  const [eu, setEu] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [confirmar, setConfirmar] = useState(null);
  const [destino, setDestino] = useState("ficar");
  const [excluindo, setExcluindo] = useState(false);
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");

  const carregar = async () => {
    setCarregando(true);
    try {
      const { data } = await listarAdmins();
      setEquipe(data.equipe || []);
      setEu(data.eu);
    } catch (err) {
      setErro(apiErrorMessage(err, "Não foi possível carregar a equipe."));
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    carregar();
  }, []);

  const admins = equipe.filter((m) => m.papel === "admin").length;
  const podeExcluir = (m) => m.id !== eu && !(m.papel === "admin" && admins <= 1);

  const excluir = async () => {
    if (!confirmar) return;
    setErro("");
    setSucesso("");
    setExcluindo(true);
    try {
      const { data } = await excluirAdmin(confirmar.id, destino);
      const n = data.imoveis_afetados || 0;
      let sobre = "";
      if (n > 0 && destino === "excluir")
        sobre = ` ${n} ${n === 1 ? "imóvel foi apagado" : "imóveis foram apagados"}.`;
      else if (n > 0)
        sobre = ` ${n} ${n === 1 ? "imóvel passou" : "imóveis passaram"} para a sua conta.`;
      setSucesso(`${confirmar.nome} foi excluído.${sobre}`);
      setConfirmar(null);
      carregar();
    } catch (err) {
      setErro(apiErrorMessage(err, "Não foi possível excluir a conta."));
    } finally {
      setExcluindo(false);
    }
  };

  if (carregando) return <p className="m-0 text-[15px] text-muted">Carregando…</p>;

  return (
    <div className="flex flex-col gap-3">
      <ul className="m-0 flex list-none flex-col p-0">
        {equipe.map((m) => (
          <li
            key={m.id}
            className="flex items-center justify-between gap-4 border-b border-line py-3.5 last:border-b-0"
          >
            <div className="min-w-0">
              <p className="m-0 truncate text-[15.5px] font-semibold text-ink">
                {m.nome}
                {m.id === eu && <span className="ml-2 text-[13px] font-normal text-gold-ink">(você)</span>}
              </p>
              <p className="m-0 truncate text-[14px] text-muted">
                {m.papel === "admin" ? "Administrador geral" : "Corretor"} · {m.email} ·{" "}
                {m.imoveis} {m.imoveis === 1 ? "imóvel" : "imóveis"}
              </p>
            </div>
            {podeExcluir(m) && (
              <button
                type="button"
                onClick={() => {
                  setErro("");
                  setSucesso("");
                  setDestino("ficar");
                  setConfirmar(m);
                }}
                className="shrink-0 cursor-pointer text-[14px] font-semibold text-red-800 underline-offset-4 hover:underline"
              >
                Excluir
              </button>
            )}
          </li>
        ))}
      </ul>

      {confirmar && (
        <div className="border border-red-700/40 bg-red-700/5 p-4">
          <p className="m-0 text-[15px] text-ink">
            Excluir <b>{confirmar.nome}</b> ({confirmar.email})? Ele não vai mais conseguir entrar no painel.
          </p>

          {confirmar.imoveis > 0 && (
            <fieldset className="m-0 mt-3 flex flex-col gap-2 border-0 p-0">
              <legend className="mb-1 p-0 text-[14px] font-semibold text-ink">
                O que fazer com {confirmar.imoveis === 1 ? "o imóvel" : `os ${confirmar.imoveis} imóveis`} dele?
              </legend>
              <label className="flex cursor-pointer items-center gap-2 text-[15px]">
                <input type="radio" name="destino" checked={destino === "ficar"} onChange={() => setDestino("ficar")} />
                Ficar com os imóveis (passam para a minha conta)
              </label>
              <label className="flex cursor-pointer items-center gap-2 text-[15px] text-red-800">
                <input type="radio" name="destino" checked={destino === "excluir"} onChange={() => setDestino("excluir")} />
                Excluir os imóveis do site (não dá para desfazer)
              </label>
            </fieldset>
          )}

          <div className="mt-4 flex gap-3">
            <Button
              label={excluindo ? "Excluindo…" : `Excluir ${confirmar.nome}`}
              disabled={excluindo}
              onClick={excluir}
            />
            <Button label="Cancelar" variant="ghost" onClick={() => setConfirmar(null)} />
          </div>
        </div>
      )}

      <Feedback erro={erro} sucesso={sucesso} />
    </div>
  );
}

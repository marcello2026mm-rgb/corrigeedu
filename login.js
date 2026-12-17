
/* CORRIGEEDU 2.0.2 - AUTENTICACAO */

let usuarioCorrigeEdu = null;
let modoAutenticacao = "login";
let recuperacaoAtivaCorrigeEdu = false;

const enderecoCorrigeEdu =
    "https://marcello2026mm-rgb.github.io/corrigeedu/";

function bloquearAplicativo() {
    pararCamera();
    document.body.classList.add("autenticacao-bloqueada");
}

function mostrarLogin(modo = "login") {
    bloquearAplicativo();
    modoAutenticacao = modo;

    let tela = $("telaAutenticacao");

    if (!tela) {
        tela = document.createElement("section");
        tela.id = "telaAutenticacao";
        document.body.appendChild(tela);
    }

    tela.style.display = "flex";

    tela.innerHTML = `
        <div class="login-container">
            <div class="login-cabecalho">
                <div style="font-size:45px">📋</div>
                <h1>CorrigeEdu</h1>
                <p>Correção inteligente de avaliações</p>
            </div>

            <div class="login-conteudo">
                <div class="login-abas">
                    <button onclick="mostrarLogin('login')"
                        class="${modo === "login" ? "selecionado" : ""}">
                        Entrar
                    </button>

                    <button onclick="mostrarLogin('cadastro')"
                        class="${modo === "cadastro" ? "selecionado" : ""}">
                        Criar conta
                    </button>
                </div>

                <h2>${modo === "cadastro"
                    ? "Cadastro do professor"
                    : "Bem-vindo ao CorrigeEdu"}</h2>

                <form id="formAutenticacao">

                    ${modo === "cadastro" ? `
                        <label>Nome completo</label>
                        <input id="nomeAutenticacao"
                            autocomplete="name"
                            placeholder="Nome do professor"
                            required>
                    ` : ""}

                    <label>E-mail</label>
                    <input id="emailAutenticacao"
                        type="email"
                        autocomplete="email"
                        placeholder="Digite seu e-mail"
                        required>

                    <label>Senha</label>
                    <input id="senhaAutenticacao"
                        type="password"
                        autocomplete="${modo === "cadastro"
                            ? "new-password"
                            : "current-password"}"
                        minlength="8"
                        placeholder="Digite sua senha"
                        required>

                    ${modo === "cadastro" ? `
                        <label>Confirmar senha</label>
                        <input id="confirmarSenhaAutenticacao"
                            type="password"
                            autocomplete="new-password"
                            minlength="8"
                            required>
                    ` : ""}

                    <button id="botaoAutenticacao"
                        class="login-principal"
                        type="submit">
                        ${modo === "cadastro"
                            ? "Criar minha conta"
                            : "Entrar"}
                    </button>
                </form>

                ${modo === "login" ? `
                    <button class="login-link"
                        onclick="recuperarSenhaCorrigeEdu()">
                        Esqueci minha senha
                    </button>
                ` : ""}

                <div id="mensagemAutenticacao"
                    role="status" aria-live="polite"></div>

                <div class="login-rodape">

    🔒 Acesso individual

    <div role="navigation"
         aria-label="Informações sobre o CorrigeEdu"
         style="
            display:flex;
            flex-wrap:wrap;
            justify-content:center;
            gap:10px;
            margin:18px 0;
         ">

        <a href="./apresentacao.html"
           target="_blank"
           rel="noopener noreferrer"
           style="color:#164e63;">

            Apresentação

        </a>

        <a href="./ajuda.html"
           target="_blank"
           rel="noopener noreferrer"
           style="color:#164e63;">

            Central de Ajuda

        </a>

        <a href="./politica-de-privacidade.html"
           target="_blank"
           rel="noopener noreferrer"
           style="color:#164e63;">

            Política de Privacidade

        </a>

        <a href="./exclusao-de-conta.html"
           target="_blank"
           rel="noopener noreferrer"
           style="color:#164e63;">

            Exclusão de Conta

        </a>

    </div>

    <div style="color:#64748b;font-size:12px;">

        CorrigeEdu © 2026

    </div>

</div>
            </div>
        </div>
    `;

    $("formAutenticacao").onsubmit = autenticarProfessor;
}

function mensagemLogin(texto, erro = false) {
    const area = $("mensagemAutenticacao");

    if (!area) return;

    area.textContent = texto;
    area.style.color = erro ? "#dc2626" : "#15803d";
}

function traduzirErroLogin(erro) {
    const mensagem = String(erro?.message || "").toLowerCase();

    if (mensagem.includes("invalid login"))
        return "E-mail ou senha incorretos.";

    if (mensagem.includes("email not confirmed"))
        return "Confirme seu e-mail antes de entrar.";

    if (mensagem.includes("already registered"))
        return "Este e-mail já está cadastrado.";

    if (mensagem.includes("rate limit"))
        return "Muitas tentativas. Aguarde alguns minutos.";

    if (mensagem.includes("failed to fetch"))
        return "Não foi possível conectar ao servidor.";

    return "Não foi possível concluir a operação.";
}

async function autenticarProfessor(evento) {
    evento.preventDefault();

    const email = $("emailAutenticacao").value.trim();
    const senha = $("senhaAutenticacao").value;
    const botao = $("botaoAutenticacao");
    const modo = modoAutenticacao;

    botao.disabled = true;
    botao.textContent = "Aguarde...";

    mensagemLogin("");

    try {
        if (modo === "cadastro") {
            const nome = $("nomeAutenticacao").value.trim();
            const confirmar = $("confirmarSenhaAutenticacao").value;

            if (!nome) {
                mensagemLogin("Informe seu nome.", true);
                return;
            }

            if (senha !== confirmar) {
                mensagemLogin("As senhas não coincidem.", true);
                return;
            }

            const { data, error } =
                await bancoSupabase.auth.signUp({
                    email,
                    password: senha,
                    options: {
                        data: { nome },
                        emailRedirectTo: enderecoCorrigeEdu
                    }
                });

            if (error) throw error;

            if (data.session) {
                liberarAplicativo(data.session.user);
            } else {
                mensagemLogin(
                    "Confira seu e-mail para confirmar o cadastro."
                );
            }

        } else {
            const { data, error } =
                await bancoSupabase.auth.signInWithPassword({
                    email,
                    password: senha
                });

            if (error) throw error;

            liberarAplicativo(data.user);
        }

    } catch (erro) {
        mensagemLogin(traduzirErroLogin(erro), true);

    } finally {
        botao.disabled = false;
        botao.textContent = modo === "cadastro"
            ? "Criar minha conta"
            : "Entrar";
    }
}

function liberarAplicativo(usuario) {
    if (!usuario || recuperacaoAtivaCorrigeEdu) return;

    usuarioCorrigeEdu = usuario;

    document.body.classList.remove("autenticacao-bloqueada");

    const tela = $("telaAutenticacao");

    if (tela) tela.style.display = "none";

    mostrarContaConectada();
    abrir("inicio");
}

function mostrarContaConectada() {
    let area = $("contaConectada");

    if (!area) {
        area = document.createElement("div");
        area.id = "contaConectada";
        document.querySelector("main").prepend(area);
    }

    area.replaceChildren();

    const identificacao = document.createElement("span");

    identificacao.textContent =
        "👤 " + (usuarioCorrigeEdu.user_metadata?.nome ||
                 usuarioCorrigeEdu.email);

    const sair = document.createElement("button");

    sair.textContent = "Sair";
    sair.onclick = sairCorrigeEdu;

    area.append(identificacao, sair);
}

async function sairCorrigeEdu() {
    if (!confirm("Deseja sair da sua conta?")) return;

    bloquearAplicativo();

    try {
        const { error } = await bancoSupabase.auth.signOut();

        if (error) throw error;

        usuarioCorrigeEdu = null;
        $("contaConectada")?.remove();

        mostrarLogin();

    } catch {
        mostrarLogin();
        mensagemLogin(
            "Não foi possível encerrar a sessão. Tente novamente.",
            true
        );
    }
}

async function recuperarSenhaCorrigeEdu() {
    const campo = $("emailAutenticacao");
    const email = campo.value.trim();

    if (!email || !campo.checkValidity()) {
        mensagemLogin("Informe um e-mail válido primeiro.", true);
        return;
    }

    try {
        const { error } =
            await bancoSupabase.auth.resetPasswordForEmail(
                email,
                { redirectTo: enderecoCorrigeEdu }
            );

        if (error) throw error;

        mensagemLogin(
            "Se a conta estiver cadastrada, você receberá um e-mail de recuperação."
        );

    } catch (erro) {
        mensagemLogin(traduzirErroLogin(erro), true);
    }
}

function mostrarNovaSenha() {
    mostrarLogin();

    $("telaAutenticacao").innerHTML = `
        <div class="login-container">
            <div class="login-cabecalho">
                <h1>CorrigeEdu</h1>
                <p>Recuperação de senha</p>
            </div>

            <div class="login-conteudo">
                <h2>Definir nova senha</h2>

                <form id="formNovaSenha">
                    <label>Nova senha</label>
                    <input id="novaSenha"
                        type="password"
                        autocomplete="new-password"
                        minlength="8"
                        required>

                    <label>Confirmar nova senha</label>
                    <input id="confirmarNovaSenha"
                        type="password"
                        autocomplete="new-password"
                        minlength="8"
                        required>

                    <button class="login-principal" type="submit">
                        Alterar senha
                    </button>
                </form>

                <div id="mensagemAutenticacao" role="status"></div>
            </div>
        </div>
    `;

    $("formNovaSenha").onsubmit = async function(evento) {
        evento.preventDefault();

        const senha = $("novaSenha").value;

        if (senha !== $("confirmarNovaSenha").value) {
            mensagemLogin("As senhas não coincidem.", true);
            return;
        }

        try {
            const { error } =
                await bancoSupabase.auth.updateUser({
                    password: senha
                });

            if (error) throw error;

            const saida = await bancoSupabase.auth.signOut();

            if (saida.error) throw saida.error;

            usuarioCorrigeEdu = null;
            recuperacaoAtivaCorrigeEdu = false;

            mostrarLogin();
            mensagemLogin("Senha alterada. Entre novamente.");

        } catch (erro) {
            mensagemLogin(traduzirErroLogin(erro), true);
        }
    };
}

async function iniciarAutenticacao() {
    bloquearAplicativo();
    mostrarLogin();

    bancoSupabase.auth.onAuthStateChange((evento, sessao) => {

        if (evento === "PASSWORD_RECOVERY") {
            recuperacaoAtivaCorrigeEdu = true;
            mostrarNovaSenha();

        } else if (evento === "SIGNED_OUT") {
            recuperacaoAtivaCorrigeEdu = false;
            usuarioCorrigeEdu = null;
            $("contaConectada")?.remove();
            mostrarLogin();
        }
    });

    try {
        const { data, error } =
            await bancoSupabase.auth.getSession();

        if (error) throw error;

        if (recuperacaoAtivaCorrigeEdu) return;

        if (data.session) {
            const resposta = await bancoSupabase.auth.getUser();

            if (resposta.error) throw resposta.error;

            if (!recuperacaoAtivaCorrigeEdu) {
                liberarAplicativo(resposta.data.user);
            }
        }

    } catch {
        mensagemLogin(
            "Não foi possível validar a sessão. Verifique sua conexão.",
            true
        );
    }
}

/* ESTILO VISUAL */

const estiloLogin = document.createElement("style");

estiloLogin.textContent = `

body.autenticacao-bloqueada
> :not(#telaAutenticacao):not(script):not(style) {
    display: none !important;
}

#telaAutenticacao {
    position: fixed;
    inset: 0;
    z-index: 99999;
    background: #f1f5f9;
    display: flex;
    justify-content: center;
    align-items: flex-start;
    overflow-y: auto;
    box-sizing: border-box;
    padding: 24px 15px;
}

.login-container {
    width: 100%;
    max-width: 430px;
    background: white;
    border-radius: 18px;
    overflow: hidden;
    box-shadow: 0 8px 30px #00000015;
    margin: auto;
}

.login-cabecalho {
    background: #164e63;
    color: white;
    padding: 30px 20px;
    text-align: center;
}

.login-cabecalho h1 {
    color: white;
    font-size: 32px;
    margin: 8px 0;
}

.login-cabecalho p {
    font-size: 14px;
    margin: 8px 0;
}

.login-conteudo {
    padding: 24px;
}

.login-conteudo h2 {
    color: #164e63;
    font-size: 21px;
    text-align: center;
    margin: 20px 0;
}

.login-conteudo label {
    display: block;
    font-size: 14px;
    font-weight: 600;
    color: #334155;
}

.login-conteudo input {
    display: block;
    width: 100%;
    padding: 13px;
    border: 1px solid #cbd5e1;
    border-radius: 9px;
    box-sizing: border-box;
    margin: 8px 0 17px;
    font-size: 16px;
}

.login-abas {
    display: flex;
    background: #f1f5f9;
    border-radius: 10px;
    padding: 4px;
}

.login-abas button {
    flex: 1;
    padding: 11px;
    border: 0;
    border-radius: 8px;
    background: transparent;
    color: #475569;
    cursor: pointer;
}

.login-abas button.selecionado {
    background: #164e63;
    color: white;
}

.login-principal {
    width: 100%;
    border: 0;
    padding: 14px;
    border-radius: 9px;
    background: #15803d;
    color: white;
    font-size: 16px;
    font-weight: bold;
    cursor: pointer;
}

.login-principal:disabled {
    opacity: 0.6;
}

.login-link {
    width: 100%;
    border: 0;
    background: transparent;
    color: #0369a1;
    margin-top: 15px;
    padding: 10px;
    cursor: pointer;
}

#mensagemAutenticacao {
    margin-top: 15px;
    text-align: center;
    font-size: 14px;
}

.login-rodape {
    text-align: center;
    color: #64748b;
    font-size: 12px;
    margin-top: 25px;
    border-top: 1px solid #e2e8f0;
    padding-top: 20px;
}

#contaConectada {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    background: #e0f2fe;
    padding: 12px;
    border-radius: 8px;
    margin-bottom: 15px;
    font-size: 13px;
    overflow-wrap: anywhere;
}

#contaConectada button {
    background: #164e63;
    color: white;
    border: 0;
    padding: 8px 14px;
    border-radius: 6px;
    cursor: pointer;
}

@media print {
    #contaConectada {
        display: none !important;
    }
}

`;

document.head.appendChild(estiloLogin);

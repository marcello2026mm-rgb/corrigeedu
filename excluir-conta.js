
/* CorrigeEdu - Versão 2.1.4-C
   Exclusão de conta */

function adicionarExclusaoConta() {

    const tela = document.getElementById("telaPerfil");

    if (!tela || !usuarioCorrigeEdu) return;

    document.getElementById(
        "painelExclusaoConta"
    )?.remove();

    const painel = document.createElement("section");

    painel.id = "painelExclusaoConta";
    painel.className = "painel";

    painel.style.cssText = `
        border: 1px solid #fecaca;
        border-radius: 12px;
        padding: 18px;
        margin-top: 20px;
        background: #fff;
        color: #334155;
    `;

    painel.innerHTML = `
        <h2 style="color:#164e63">
            Segurança e privacidade
        </h2>

        <h3 style="color:#b91c1c">
            Excluir minha conta
        </h3>

        <p>
            A exclusão definitiva removerá sua conta,
            turmas, alunos, avaliações, gabaritos
            e resultados associados.
        </p>

        <p>
            Exporte seus relatórios antes de prosseguir.
        </p>

        <p style="color:#92400e">
            Modo de desenvolvimento:
            a exclusão está desabilitada.
        </p>

        <form id="formExclusaoConta">

            <label for="senhaExclusaoConta">
                Confirme sua senha atual
            </label>

            <input
                type="password"
                id="senhaExclusaoConta"
                autocomplete="current-password"
                required
            >

            <label for="confirmacaoExclusaoConta">
                Digite EXCLUIR para confirmar
            </label>

            <input
                type="text"
                id="confirmacaoExclusaoConta"
                autocomplete="off"
                placeholder="EXCLUIR"
                required
            >

            <button
                type="submit"
                id="botaoExclusaoConta"
                class="btn vermelho largo"
            >
                Testar confirmação de identidade
            </button>

        </form>

        <p
            id="statusExclusaoConta"
            role="status"
            aria-live="polite"
        ></p>
    `;

    tela.appendChild(painel);

    document.getElementById(
        "formExclusaoConta"
    ).onsubmit = solicitarExclusaoConta;
}

async function solicitarExclusaoConta(evento) {

    evento.preventDefault();

    if (!usuarioCorrigeEdu) return;

    const professorId = usuarioCorrigeEdu.id;

    const campoSenha = document.getElementById(
        "senhaExclusaoConta"
    );

    const campoConfirmacao = document.getElementById(
        "confirmacaoExclusaoConta"
    );

    const status = document.getElementById(
        "statusExclusaoConta"
    );

    const botao = document.getElementById(
        "botaoExclusaoConta"
    );

    const senha = campoSenha.value;
    const confirmacao = campoConfirmacao.value.trim();

    if (confirmacao !== "EXCLUIR") {

        status.textContent =
            "Digite EXCLUIR para confirmar.";

        status.style.color = "#b91c1c";

        return;
    }

    if (!senha) {

        status.textContent =
            "Informe sua senha atual.";

        return;
    }

    if (!window.confirm(
        "Deseja testar a confirmação de identidade?"
    )) {

        campoSenha.value = "";

        return;
    }

    botao.disabled = true;
    campoSenha.value = "";

    status.style.color = "#475569";

    status.textContent =
        "Verificando sua identidade...";

    try {

        const sessao =
            await bancoSupabase.auth.getSession();

        if (
            sessao.error ||
            !sessao.data.session ||
            sessao.data.session.user.id !== professorId ||
            usuarioCorrigeEdu?.id !== professorId
        ) {

            throw new Error("Sessão inválida.");
        }

        const { data, error } =
            await bancoSupabase.functions.invoke(
                "excluir-conta",
                {
                    headers: {
                        Authorization:
                            "Bearer " +
                            sessao.data.session.access_token
                    },
                    body: {
                        senha: senha,
                        confirmacao: confirmacao
                    }
                }
            );

        if (
            usuarioCorrigeEdu?.id !== professorId ||
            !status.isConnected
        ) {
            return;
        }

        if (error) {

            status.style.color = "#b91c1c";

            status.textContent =
                "Não foi possível confirmar a identidade.";

            return;
        }

        if (
            data?.identidadeConfirmada === true &&
            data?.excluido === false
        ) {

            status.style.color = "#15803d";

            status.textContent =
                "Identidade confirmada! " +
                "Nenhum dado foi excluído.";

            campoConfirmacao.value = "";

            return;
        }

        if (data?.excluido === true) {

            bloquearAplicativo();

            usuarioCorrigeEdu = null;

            await bancoSupabase.auth.signOut({
                scope: "local"
            });

            mostrarLogin("login");

            alert("Conta excluída.");

            return;
        }

        status.style.color = "#b91c1c";

        status.textContent =
            "Resposta inesperada do servidor.";

    } catch {

        if (
            usuarioCorrigeEdu?.id === professorId &&
            status.isConnected
        ) {

            status.style.color = "#b91c1c";

            status.textContent =
                "Não foi possível concluir a solicitação.";
        }

    } finally {

        campoSenha.value = "";
        botao.disabled = false;
    }
}

const abrirPerfilAntesExclusao = abrirPerfil;

abrirPerfil = async function() {

    const professorId = usuarioCorrigeEdu?.id;

    await abrirPerfilAntesExclusao();

    if (
        professorId &&
        usuarioCorrigeEdu?.id === professorId
    ) {

        adicionarExclusaoConta();
    }
};

console.log(
    "CorrigeEdu: módulo de exclusão carregado."
);

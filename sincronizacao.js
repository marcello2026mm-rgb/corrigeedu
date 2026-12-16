
/* CORRIGEEDU 2.0.3 */
/* SINCRONIZACAO COM SUPABASE */

let dadosOnlineCorrigeEdu = null;

function professorConectado() {
    return usuarioCorrigeEdu?.id || null;
}

async function consultarDadosOnline(tabela, campo, professorId) {

    const { data, error } = await bancoSupabase
        .from(tabela)
        .select("*")
        .eq(campo, professorId);

    if (error) throw error;

    return data || [];
}

async function carregarDadosOnline() {

    const professorId = professorConectado();

    if (!professorId) {
        throw new Error("Professor não autenticado.");
    }

    dadosOnlineCorrigeEdu = null;

    const [
        perfilOnline,
        turmasOnline,
        alunosOnline,
        avaliacoesOnline,
        gabaritosOnline,
        resultadosOnline
    ] = await Promise.all([

        consultarDadosOnline(
            "professores", "id", professorId
        ),

        consultarDadosOnline(
            "turmas", "professor_id", professorId
        ),

        consultarDadosOnline(
            "alunos", "professor_id", professorId
        ),

        consultarDadosOnline(
            "avaliacoes", "professor_id", professorId
        ),

        consultarDadosOnline(
            "gabaritos", "professor_id", professorId
        ),

        consultarDadosOnline(
            "resultados", "professor_id", professorId
        )

    ]);

    if (professorConectado() !== professorId) {
        throw new Error("A conta conectada foi alterada.");
    }

    if (perfilOnline.length !== 1) {
        throw new Error("Perfil do professor não encontrado.");
    }

    dadosOnlineCorrigeEdu = {
        professorId,
        perfil: perfilOnline[0],
        turmas: turmasOnline,
        alunos: alunosOnline,
        avaliacoes: avaliacoesOnline,
        gabaritos: gabaritosOnline,
        resultados: resultadosOnline
    };

    return dadosOnlineCorrigeEdu;
}

async function testarSincronizacao() {

    const status = $("statusSincronizacao");
    const botao = $("botaoSincronizacao");

    if (!status || !botao) return;

    botao.disabled = true;

    status.textContent = "Consultando banco de dados...";
    status.style.color = "#0369a1";

    try {

        const dados = await carregarDadosOnline();

        if (!status.isConnected ||
            professorConectado() !== dados.professorId) {
            return;
        }

        status.style.color = "#15803d";

        status.textContent =

            "Conexão realizada com sucesso!\n\n" +

            "Perfil encontrado: SIM\n" +

            "Turmas online: " +
            dados.turmas.length + "\n" +

            "Alunos online: " +
            dados.alunos.length + "\n" +

            "Avaliações online: " +
            dados.avaliacoes.length + "\n" +

            "Questões cadastradas: " +
            dados.gabaritos.length + "\n" +

            "Resultados online: " +
            dados.resultados.length;

    } catch (erro) {

        dadosOnlineCorrigeEdu = null;

        status.style.color = "#dc2626";

        status.textContent =
            "Erro de sincronização: " + erro.message;

    } finally {

        botao.disabled = false;

    }
}

function mostrarPainelSincronizacao() {

    $("painelSincronizacao")?.remove();

    if (!professorConectado()) return;

    const conta = $("contaConectada");

    if (!conta) return;

    const painel = document.createElement("section");

    painel.id = "painelSincronizacao";

    painel.className = "painel";

    painel.innerHTML = `

        <h3>☁️ Armazenamento online</h3>

        <p>
            Teste de conexão com o banco de dados
            individual do professor.
        </p>

        <button
            id="botaoSincronizacao"
            class="btn verde largo"
            onclick="testarSincronizacao()">

            Testar conexão online

        </button>

        <div id="statusSincronizacao"
            role="status"
            style="
                white-space:pre-line;
                margin-top:12px;
                font-size:14px;
                line-height:1.6;
            ">

            Aguardando teste de conexão.

        </div>

    `;

    conta.after(painel);
}

/* INTEGRACAO COM AUTENTICACAO */

const liberarOriginalSincronizacao =
    liberarAplicativo;

liberarAplicativo = function(usuario) {

    dadosOnlineCorrigeEdu = null;

    liberarOriginalSincronizacao(usuario);

    if (professorConectado()) {
        mostrarPainelSincronizacao();
    }
};

const bloquearOriginalSincronizacao =
    bloquearAplicativo;

bloquearAplicativo = function() {

    dadosOnlineCorrigeEdu = null;

    $("painelSincronizacao")?.remove();

    bloquearOriginalSincronizacao();
};

const estiloSincronizacao =
    document.createElement("style");

estiloSincronizacao.textContent = `

#painelSincronizacao {

    background: #f0fdf4;
    border: 1px solid #bbf7d0;
    border-radius: 12px;
    padding: 15px;
    margin-bottom: 15px;

}

#painelSincronizacao h3 {

    color: #166534;
    margin-top: 0;

}

@media print {

    #painelSincronizacao {
        display: none !important;
    }

}

`;

document.head.appendChild(estiloSincronizacao);

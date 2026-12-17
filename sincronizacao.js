
/* ========================================
   CORRIGEEDU - VERSAO 2.2.9
   Sincronizacao e conexao automatica
======================================== */

let dadosOnlineCorrigeEdu = null;
let geracaoSincronizacaoCE = 0;
let verificandoConexaoCE = false;

function professorConectado() {

    return usuarioCorrigeEdu?.id || null;
}

/* CONSULTA DOS DADOS ONLINE */

async function consultarDadosOnline(
    tabela, campo, professorId
) {

    const registros = [];
    const limite = 500;

    for (let inicio = 0; ; inicio += limite) {

        if (professorConectado() !== professorId) {
            throw new Error("Sessão alterada.");
        }

        const { data, error } = await bancoSupabase
            .from(tabela)
            .select("*")
            .eq(campo, professorId)
            .order("id")
            .range(inicio, inicio + limite - 1);

        if (error) throw error;

        registros.push(...(data || []));

        if (!data || data.length < limite) break;
    }

    return registros;
}

async function carregarDadosOnline() {

    const professorId = professorConectado();
    const geracao = geracaoSincronizacaoCE;

    if (!professorId) {
        throw new Error("Professor não autenticado.");
    }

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

    if (
        professorConectado() !== professorId ||
        geracao !== geracaoSincronizacaoCE
    ) {
        throw new Error("Sessão alterada.");
    }

    if (perfilOnline.length !== 1) {
        throw new Error("Perfil não encontrado.");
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

/* INDICADOR DE CONEXAO */

function atualizarStatusSincronizacaoCE(
    tipo, titulo, descricao
) {

    const painel = $("painelSincronizacao");
    const status = $("statusSincronizacao");
    const detalhe = $("detalheSincronizacao");

    if (!painel || !status || !detalhe) return;

    painel.dataset.estado = tipo;

    status.textContent = titulo;
    detalhe.textContent = descricao;
}

/* VERIFICACAO LEVE DO BANCO DE DADOS */

async function testarSincronizacao() {

    const professorId = professorConectado();
    const geracao = geracaoSincronizacaoCE;
    const botao = $("botaoSincronizacao");

    if (!professorId || !botao) return;

    if (verificandoConexaoCE) return;

    if (!navigator.onLine) {

        atualizarStatusSincronizacaoCE(
            "offline",
            "⚠ Sem conexão",
            "Verifique sua conexão com a internet."
        );

        return;
    }

    verificandoConexaoCE = true;
    botao.disabled = true;

    atualizarStatusSincronizacaoCE(
        "verificando",
        "⏳ Verificando conexão...",
        "Consultando o armazenamento online."
    );

    const controlador = new AbortController();

    const tempoLimite = setTimeout(
        () => controlador.abort(),
        10000
    );

    try {

        const { data, error } = await bancoSupabase
            .from("professores")
            .select("id")
            .eq("id", professorId)
            .abortSignal(controlador.signal)
            .maybeSingle();

        if (error) throw error;

        if (
            geracao !== geracaoSincronizacaoCE ||
            professorConectado() !== professorId
        ) return;

        if (!navigator.onLine) {

            atualizarStatusSincronizacaoCE(
                "offline",
                "⚠ Sem conexão",
                "Verifique sua conexão com a internet."
            );

            return;
        }

        if (!data || data.id !== professorId) {

            throw new Error(
                "Perfil indisponível."
            );
        }

        atualizarStatusSincronizacaoCE(
            "online",
            "✓ Conectado ao Supabase",
            "Armazenamento online disponível."
        );

    } catch (erro) {

        if (
            geracao !== geracaoSincronizacaoCE ||
            professorConectado() !== professorId
        ) return;

        atualizarStatusSincronizacaoCE(
            "offline",
            "⚠ Conexão indisponível",
            "Não foi possível confirmar o acesso ao banco."
        );

    } finally {

        clearTimeout(tempoLimite);

        if (geracao === geracaoSincronizacaoCE) {

            verificandoConexaoCE = false;

            if (botao.isConnected) {
                botao.disabled = false;
            }
        }
    }
}

/* PAINEL COMPACTO */

function mostrarPainelSincronizacao() {

    $("painelSincronizacao")?.remove();

    if (!professorConectado()) return;

    const conta = $("contaConectada");

    if (!conta) return;

    const painel = document.createElement("section");

    painel.id = "painelSincronizacao";

    painel.dataset.estado = "verificando";

    painel.innerHTML = `

        <div class="ce-sync-linha">

            <div id="statusSincronizacao"
                 role="status"
                 aria-live="polite">

                Verificando conexão...

            </div>

            <button
                type="button"
                id="botaoSincronizacao"
                aria-label="Verificar conexão novamente"
                title="Verificar conexão"
                onclick="testarSincronizacao()">

                ↻

            </button>

        </div>

        <div id="detalheSincronizacao">

            Consultando armazenamento online.

        </div>

    `;

    conta.after(painel);

    testarSincronizacao();
}

/* EVENTOS DE CONEXAO */

window.addEventListener("online", () => {

    if (professorConectado()) {
        testarSincronizacao();
    }
});

window.addEventListener("offline", () => {

    if (!professorConectado()) return;

    atualizarStatusSincronizacaoCE(
        "offline",
        "⚠ Sem conexão",
        "Verifique sua conexão com a internet."
    );
});

/* INTEGRACAO COM AUTENTICACAO */

const liberarOriginalSincronizacao =
    liberarAplicativo;

liberarAplicativo = function(usuario) {

    geracaoSincronizacaoCE++;
    dadosOnlineCorrigeEdu = null;
    verificandoConexaoCE = false;

    const retorno =
        liberarOriginalSincronizacao(usuario);

    if (professorConectado()) {
        mostrarPainelSincronizacao();
    }

    return retorno;
};

const bloquearOriginalSincronizacao =
    bloquearAplicativo;

bloquearAplicativo = function() {

    geracaoSincronizacaoCE++;
    dadosOnlineCorrigeEdu = null;
    verificandoConexaoCE = false;

    $("painelSincronizacao")?.remove();

    return bloquearOriginalSincronizacao();
};

/* IDENTIDADE VISUAL */

const estiloSincronizacao =
    document.createElement("style");

estiloSincronizacao.textContent = `

    #painelSincronizacao {

        background: #f0fdf4;
        border: 1px solid #bbf7d0;
        border-radius: 12px;
        padding: 10px 14px;
        margin-bottom: 12px;
        color: #166534;

    }

    #painelSincronizacao .ce-sync-linha {

        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;

    }

    #statusSincronizacao {

        font-size: 13px;
        font-weight: 700;

    }

    #detalheSincronizacao {

        font-size: 11px;
        line-height: 1.5;

    }

    #botaoSincronizacao {

        flex-shrink: 0;
        width: 44px;
        height: 44px;
        padding: 0;
        border: none;
        border-radius: 8px;
        background: #dcfce7;
        color: #166534;
        font-size: 21px;
        cursor: pointer;

    }

    #painelSincronizacao[data-estado="verificando"] {

        background: #eff6ff;
        border-color: #bfdbfe;
        color: #1d4ed8;

    }

    #painelSincronizacao[data-estado="offline"] {

        background: #fff7ed;
        border-color: #fed7aa;
        color: #9a3412;

    }

    @media print {

        #painelSincronizacao {
            display: none !important;
        }

    }

`;

document.head.appendChild(estiloSincronizacao);

console.log(
    "CorrigeEdu: sincronizacao 2.2.9 carregada."
);

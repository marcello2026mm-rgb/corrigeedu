
/* ========================================
   CORRIGEEDU - VERSAO 2.1.5
   Interface e painel inicial
======================================== */

let sessaoInterface = 0;

function montarInterfaceCorrigeEdu() {

    const inicio = document.getElementById("inicio");

    if (!inicio || !usuarioCorrigeEdu) return;

    inicio.innerHTML = `
        <div class="ce-boas-vindas">

            <h2 id="ceNomeProfessor">
                Olá, professor!
            </h2>

            <p>
                Gerencie suas avaliações em um só lugar.
            </p>

        </div>

        <div class="ce-indicadores">

            <div class="ce-indicador">
                <div class="ce-indicador-icone">🏫</div>
                <strong id="ceTotalTurmas">—</strong>
                <span>Turmas</span>
            </div>

            <div class="ce-indicador">
                <div class="ce-indicador-icone">👥</div>
                <strong id="ceTotalAlunos">—</strong>
                <span>Alunos</span>
            </div>

            <div class="ce-indicador">
                <div class="ce-indicador-icone">📝</div>
                <strong id="ceTotalAvaliacoes">—</strong>
                <span>Avaliações</span>
            </div>

        </div>

        <button
            type="button"
            class="ce-corrigir"
            onclick="abrir('corrigir')"
        >

            <span class="ce-corrigir-icone">
                📷
            </span>

            <span>

                <strong>Corrigir avaliação</strong>

                <small>
                    Câmera, imagem ou PDF
                </small>

            </span>

            <span class="ce-corrigir-seta">›</span>

        </button>

        <h3 style="color:#164e63">
            Gerenciamento
        </h3>

        <div class="ce-menu">

            <button class="ce-menu-item"
                    onclick="abrir('turmas')">

                <span class="ce-menu-icone ce-azul">
                    🏫
                </span>

                <strong>Turmas</strong>

            </button>

            <button class="ce-menu-item"
                    onclick="abrir('alunos')">

                <span class="ce-menu-icone ce-ciano">
                    👥
                </span>

                <strong>Alunos</strong>

            </button>

            <button class="ce-menu-item"
                    onclick="abrir('avaliacoes')">

                <span class="ce-menu-icone ce-roxo">
                    📝
                </span>

                <strong>Avaliações</strong>

            </button>

            <button class="ce-menu-item"
                    onclick="abrir('gabaritos')">

                <span class="ce-menu-icone ce-verde">
                    ✔️
                </span>

                <strong>Gabaritos</strong>

            </button>

            <button class="ce-menu-item"
                    onclick="abrir('cartoes')">

                <span class="ce-menu-icone ce-laranja">
                    ▦
                </span>

                <strong>Cartões de respostas</strong>

            </button>

            <button class="ce-menu-item"
                    onclick="abrir('resultados')">

                <span class="ce-menu-icone ce-verde">
                    🏆
                </span>

                <strong>Resultados</strong>

            </button>

            <button class="ce-menu-item"
                    onclick="abrir('desempenho')">

                <span class="ce-menu-icone ce-azul">
                    📊
                </span>

                <strong>Desempenho</strong>

            </button>

            <button class="ce-menu-item"
                    onclick="abrir('relatorios')">

                <span class="ce-menu-icone ce-ciano">
                    📄
                </span>

                <strong>Relatórios</strong>

            </button>

            <button class="ce-menu-item"
                    onclick="abrir('perfil')">

                <span class="ce-menu-icone ce-cinza">
                    ⚙️
                </span>

                <strong>Meu perfil</strong>

            </button>

        </div>

        <p class="ce-status"
           id="ceStatusConexao"
           role="status"
           aria-live="polite">

            ☁️ Consultando dados online...

        </p>

        <div class="ce-rodape">

            <strong>CorrigeEdu — Versão 2.1.5</strong>

            <p>
                Tecnologia a serviço da educação
            </p>

            <a href="./politica-de-privacidade.html"
               target="_blank"
               rel="noopener noreferrer">

                Política de privacidade

            </a>

            <span> | </span>

            <a href="./exclusao-de-conta.html"
               target="_blank"
               rel="noopener noreferrer">

                Exclusão de conta

            </a>

            <p>© 2026 CorrigeEdu</p>

        </div>
    `;

    atualizarIndicadoresCorrigeEdu();
}

async function atualizarIndicadoresCorrigeEdu() {

    if (!usuarioCorrigeEdu) return;

    const professorId = usuarioCorrigeEdu.id;
    const sessao = ++sessaoInterface;

    const status = document.getElementById(
        "ceStatusConexao"
    );

    if (!status) return;

    try {

        const [
            perfil,
            turmas,
            alunos,
            avaliacoes
        ] = await Promise.all([

            bancoSupabase
                .from("professores")
                .select("nome")
                .eq("id", professorId)
                .maybeSingle(),

            bancoSupabase
                .from("turmas")
                .select("id", {
                    count: "exact",
                    head: true
                })
                .eq("professor_id", professorId),

            bancoSupabase
                .from("alunos")
                .select("id", {
                    count: "exact",
                    head: true
                })
                .eq("professor_id", professorId),

            bancoSupabase
                .from("avaliacoes")
                .select("id", {
                    count: "exact",
                    head: true
                })
                .eq("professor_id", professorId)

        ]);

        if (
            sessao !== sessaoInterface ||
            usuarioCorrigeEdu?.id !== professorId ||
            !status.isConnected
        ) {
            return;
        }

        if (
            perfil.error ||
            turmas.error ||
            alunos.error ||
            avaliacoes.error
        ) {
            throw new Error(
                "Erro ao consultar indicadores."
            );
        }

        const nome =
            perfil.data?.nome?.trim() || "";

        const saudacao = document.getElementById(
            "ceNomeProfessor"
        );

        saudacao.textContent = nome
            ? "Olá, " + nome.split(/\s+/)[0] + "!"
            : "Olá, professor!";

        document.getElementById(
            "ceTotalTurmas"
        ).textContent = turmas.count ?? "—";

        document.getElementById(
            "ceTotalAlunos"
        ).textContent = alunos.count ?? "—";

        document.getElementById(
            "ceTotalAvaliacoes"
        ).textContent = avaliacoes.count ?? "—";

        status.textContent =
            "☁️ Dados atualizados pelo Supabase";

        status.style.color = "#15803d";

    } catch (erro) {

        if (
            sessao === sessaoInterface &&
            usuarioCorrigeEdu?.id === professorId &&
            status.isConnected
        ) {

            status.textContent =
                "⚠️ Não foi possível atualizar os indicadores.";

            status.style.color = "#b91c1c";
        }
    }
}

/* ATUALIZAR AO ABRIR A PAGINA INICIAL */

function iniciarInterfaceCorrigeEdu() {

    const abrirAntesInterface = abrir;

    abrir = function(pagina) {

        const retorno = abrirAntesInterface(pagina);

        if (
            pagina === "inicio" &&
            usuarioCorrigeEdu
        ) {

            montarInterfaceCorrigeEdu();
        }

        return retorno;
    };
}

/* LIMPAR AO ENCERRAR A SESSAO */

const bloquearAntesInterface =
    bloquearAplicativo;

bloquearAplicativo = function() {

    sessaoInterface++;

    const inicio = document.getElementById(
        "inicio"
    );

    if (inicio) {
        inicio.replaceChildren();
    }

    bloquearAntesInterface();
};

console.log(
    "CorrigeEdu: interface 2.1.5 carregada."
);

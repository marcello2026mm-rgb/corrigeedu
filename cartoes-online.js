
/* CORRIGEEDU 2.0.8 */
/* CARTOES RESPOSTA ONLINE */

let avaliacoesCartoesOnline = [];
let alunosCartoesOnline = [];
let turmasCartoesOnline = [];
let requisicaoCartoesOnline = 0;
let consultaAlunosCartoesOnline = 0;

function mensagemCartoesOnline(texto, erro = false) {

    const status = $("statusCartoesOnline");

    if (!status) return;

    status.textContent = texto;
    status.style.color = erro ? "#dc2626" : "#15803d";
}

function sessaoCartoesValida(id, requisicao) {

    return professorConectado() === id &&
        requisicaoCartoesOnline === requisicao &&
        $("telaCartoesOnline")?.classList.contains("ativa");
}

async function abrirCartoesOnline() {

    const professorId = professorConectado();
    const requisicao = ++requisicaoCartoesOnline;

    if (!professorId) return;

    avaliacoesCartoesOnline = [];
    alunosCartoesOnline = [];
    turmasCartoesOnline = [];

    document.querySelectorAll(".pagina")
        .forEach(p => p.classList.remove("ativa"));

    let tela = $("telaCartoesOnline");

    if (!tela) {

        tela = document.createElement("section");
        tela.id = "telaCartoesOnline";
        tela.className = "pagina";

        document.querySelector("main").appendChild(tela);
    }

    tela.classList.add("ativa");

    tela.innerHTML = `

        <h2>📋 Cartões-resposta online</h2>

        <div class="aviso"
            style="background:#f0fdf4;color:#166534">

            ☁️ Cartões integrados ao Supabase.

        </div>

        <div class="painel">

            <label>Selecione a avaliação</label>

            <select id="avaliacaoCartaoOnline"
                onchange="carregarAlunosCartoesOnline()"
                disabled>

                <option value="">
                    Carregando avaliações...
                </option>

            </select>

            <label>Selecione o aluno</label>

            <select id="alunoCartaoOnline" disabled>

                <option value="">
                    Selecione a avaliação
                </option>

            </select>

            <button class="btn verde largo"
                id="botaoGerarCartoesOnline"
                onclick="gerarCartoesOnline()" disabled>

                Gerar cartões-resposta

            </button>

            <button class="btn largo"
                id="botaoImprimirCartoesOnline"
                onclick="imprimirCartoesOnline()" disabled>

                🖨️ Imprimir / Salvar PDF

            </button>

            <p id="statusCartoesOnline" role="status">
                Carregando informações...
            </p>

        </div>

        <div id="areaCartoesOnline"></div>

        <button class="btn largo"
            onclick="abrir('inicio')">

            ← Voltar ao início

        </button>
    `;

    try {

        const [avaliacoes, turmas] = await Promise.all([

            bancoSupabase
                .from("avaliacoes")
                .select("*")
                .eq("professor_id", professorId)
                .order("nome"),

            bancoSupabase
                .from("turmas")
                .select("*")
                .eq("professor_id", professorId)
                .order("nome")
        ]);

        if (avaliacoes.error) throw avaliacoes.error;
        if (turmas.error) throw turmas.error;

        if (!sessaoCartoesValida(
            professorId, requisicao
        )) return;

        avaliacoesCartoesOnline = avaliacoes.data || [];
        turmasCartoesOnline = turmas.data || [];

        const campo = $("avaliacaoCartaoOnline");

        campo.replaceChildren(
            new Option("Selecione uma avaliação", "")
        );

        avaliacoesCartoesOnline.forEach(avaliacao => {

            const turma = turmasCartoesOnline.find(
                t => t.id === avaliacao.turma_id
            );

            campo.add(new Option(

                avaliacao.nome + " - " +
                (turma?.nome || ""),

                avaliacao.id
            ));
        });

        campo.disabled = false;

        if (avaliacoesCartoesOnline.length === 1) {

            campo.value = avaliacoesCartoesOnline[0].id;

            await carregarAlunosCartoesOnline();

        } else {

            mensagemCartoesOnline(

                avaliacoesCartoesOnline.length
                ? "Selecione uma avaliação."
                : "Nenhuma avaliação online cadastrada."
            );
        }

    } catch (erro) {

        if (sessaoCartoesValida(
            professorId, requisicao
        )) {

            mensagemCartoesOnline(
                "Erro: " + erro.message, true
            );
        }
    }
}


async function carregarAlunosCartoesOnline() {

    const professorId = professorConectado();
    const requisicao = requisicaoCartoesOnline;
    const consulta = ++consultaAlunosCartoesOnline;

    if (!professorId) return;

    const avaliacaoId = $("avaliacaoCartaoOnline").value;

    const avaliacao = avaliacoesCartoesOnline.find(
        a => a.id === avaliacaoId
    );

    alunosCartoesOnline = [];

    $("areaCartoesOnline").replaceChildren();

    $("botaoGerarCartoesOnline").disabled = true;
    $("botaoImprimirCartoesOnline").disabled = true;

    const campo = $("alunoCartaoOnline");

    campo.disabled = true;

    campo.replaceChildren(
        new Option("Carregando alunos...", "")
    );

    if (!avaliacao) {

        campo.replaceChildren(
            new Option("Selecione a avaliação", "")
        );

        mensagemCartoesOnline("Selecione uma avaliação.");

        return;
    }

    try {

        const { data, error } = await bancoSupabase
            .from("alunos")
            .select("*")
            .eq("professor_id", professorId)
            .eq("turma_id", avaliacao.turma_id)
            .order("nome");

        if (error) throw error;

        if (!sessaoCartoesValida(
            professorId, requisicao
        ) || consulta !== consultaAlunosCartoesOnline) {
            return;
        }

        alunosCartoesOnline = data || [];

        campo.replaceChildren(
            new Option("Todos os alunos da turma", "todos")
        );

        alunosCartoesOnline.forEach(aluno => {

            campo.add(
                new Option(aluno.nome, aluno.id)
            );
        });

        campo.disabled = !alunosCartoesOnline.length;

        $("botaoGerarCartoesOnline").disabled =
            !alunosCartoesOnline.length;

        mensagemCartoesOnline(
            alunosCartoesOnline.length +
            " aluno(s) encontrado(s)."
        );

    } catch (erro) {

        if (sessaoCartoesValida(
            professorId, requisicao
        ) && consulta === consultaAlunosCartoesOnline) {

            mensagemCartoesOnline(
                "Erro ao carregar alunos: " +
                erro.message, true
            );
        }
    }
}


async function gerarCartoesOnline() {

    const professorId = professorConectado();
    const requisicao = requisicaoCartoesOnline;
    const consulta = consultaAlunosCartoesOnline;

    if (!professorId) return;

    const avaliacaoId = $("avaliacaoCartaoOnline").value;
    const alunoId = $("alunoCartaoOnline").value;

    const avaliacao = avaliacoesCartoesOnline.find(
        a => a.id === avaliacaoId
    );

    if (!avaliacao) return;

    const turma = turmasCartoesOnline.find(
        t => t.id === avaliacao.turma_id
    );

    if (!turma) {

        mensagemCartoesOnline(
            "Turma não encontrada.", true
        );

        return;
    }

    const selecionados = alunosCartoesOnline.filter(
        aluno => alunoId === "todos" ||
            aluno.id === alunoId
    );

    if (!selecionados.length) {

        mensagemCartoesOnline(
            "Nenhum aluno selecionado.", true
        );

        return;
    }

    const botao = $("botaoGerarCartoesOnline");

    botao.disabled = true;
    $("botaoImprimirCartoesOnline").disabled = true;

    try {

        const { data, error } = await bancoSupabase
            .from("professores")
            .select("nome,instituicao,logo")
            .eq("id", professorId)
            .single();

        if (error) throw error;

        if (!sessaoCartoesValida(
            professorId, requisicao
        ) || consulta !== consultaAlunosCartoesOnline) {
            return;
        }

        const area = $("areaCartoesOnline");

        area.replaceChildren();

        const avaliacaoAdaptada = {

            ...avaliacao,

            turmaId: avaliacao.turma_id,

            quantidade: Number(avaliacao.quantidade),

            alternativas: Number(avaliacao.alternativas),

            valor: Number(avaliacao.valor)
        };

        const fragmento = document.createDocumentFragment();

        selecionados.forEach(aluno => {

            const alunoAdaptado = {

                ...aluno,

                turmaId: aluno.turma_id
            };

            const cartao = omrCriarCartao(

                avaliacaoAdaptada,

                turma,

                alunoAdaptado
            );

            personalizarCartaoOnline(cartao, data);

            adicionarSimuladorOnline(cartao, aluno);

            fragmento.appendChild(cartao);
        });

        area.appendChild(fragmento);

        $("botaoImprimirCartoesOnline").disabled = false;

        mensagemCartoesOnline(

            selecionados.length +
            " cartão(ões) gerado(s) com sucesso!"
        );

    } catch (erro) {

        if (sessaoCartoesValida(
            professorId, requisicao
        ) && consulta === consultaAlunosCartoesOnline) {

            mensagemCartoesOnline(
                "Erro ao gerar cartões: " +
                erro.message, true
            );
        }

    } finally {

        if (sessaoCartoesValida(
            professorId, requisicao
        ) && consulta === consultaAlunosCartoesOnline) {

            botao.disabled = false;
        }
    }
}


function personalizarCartaoOnline(cartao, perfil) {

    const svg = cartao.querySelector("svg");

    if (!svg) return;

    const ns = "http://www.w3.org/2000/svg";

    function adicionarTexto(texto, y) {

        if (!texto) return;

        const elemento = document.createElementNS(
            ns, "text"
        );

        elemento.setAttribute("x", "60");
        elemento.setAttribute("y", String(y));
        elemento.setAttribute("font-size", "11");
        elemento.setAttribute("fill", "#000000");

        elemento.textContent = texto.slice(0, 65);

        svg.appendChild(elemento);
    }

    adicionarTexto(perfil.instituicao, 205);

    adicionarTexto(
        perfil.nome ? "Professor: " + perfil.nome : "",
        219
    );

    if (perfil.logo &&
        perfil.logo.startsWith("data:image/png;base64,")) {

        const logo = document.createElementNS(
            ns, "image"
        );

        logo.setAttribute("x", "660");
        logo.setAttribute("y", "190");
        logo.setAttribute("width", "45");
        logo.setAttribute("height", "30");
        logo.setAttribute("href", perfil.logo);

        svg.appendChild(logo);
    }
}


function adicionarSimuladorOnline(cartao, aluno) {

    const svg = cartao.querySelector("svg");

    if (!svg) return;

    const bolhas = svg.querySelectorAll("circle");

    bolhas.forEach(bolha => {

        bolha.style.cursor = "pointer";

        bolha.setAttribute("fill", "#ffffff");

        bolha.addEventListener("click", () => {

            const preenchida =
                bolha.getAttribute("fill") === "#000000";

            bolha.setAttribute(

                "fill",

                preenchida ? "#ffffff" : "#000000"
            );
        });
    });

    const painel = document.createElement("div");

    painel.className =
        "painel controles-cartao-online";

    const aviso = document.createElement("p");

    aviso.textContent =
        "Simulação: clique nas alternativas para marcar.";

    const limpar = criarBotao(
        "Limpar marcações", "", () => {

            bolhas.forEach(bolha =>
                bolha.setAttribute("fill", "#ffffff")
            );
        }
    );

    const salvar = criarBotao(
        "Salvar cartão PNG", "verde", async () => {

            try {

                const imagem = await omrExportarPNG(svg);

                const link = document.createElement("a");

                link.href = imagem;

                link.download =
                    "Cartao-" +
                    aluno.nome.replace(/[^\p{L}\p{N}-]/gu, "_") +
                    ".png";

                link.click();

            } catch (erro) {

                alert("Erro ao exportar: " + erro.message);
            }
        }
    );

    painel.append(aviso, limpar, salvar);

    cartao.appendChild(painel);
}


function imprimirCartoesOnline() {

    if (!$("areaCartoesOnline")?.children.length) {

        alert("Gere os cartões primeiro.");

        return;
    }

    document.body.classList.add(
        "imprimindo-cartoes-online"
    );

    try {

        window.print();

    } finally {

        document.body.classList.remove(
            "imprimindo-cartoes-online"
        );
    }
}


/* ESTILO DE IMPRESSAO */

const estiloCartoesOnline =
    document.createElement("style");

estiloCartoesOnline.textContent = `

    #areaCartoesOnline .cartao-resposta {
        margin: 15px auto;
        background: white;
    }

    @media print {

        @page {
            size: A4 portrait;
            margin: 8mm;
        }

        body.imprimindo-cartoes-online {
            background: white !important;
            margin: 0 !important;
            padding: 0 !important;
        }

        body.imprimindo-cartoes-online header,
        body.imprimindo-cartoes-online nav,
        body.imprimindo-cartoes-online footer,
        body.imprimindo-cartoes-online #contaConectada,
        body.imprimindo-cartoes-online
            main > :not(#telaCartoesOnline),
        body.imprimindo-cartoes-online
            #telaCartoesOnline > :not(#areaCartoesOnline),
        body.imprimindo-cartoes-online
            .controles-cartao-online {

            display: none !important;
        }

        body.imprimindo-cartoes-online main,
        body.imprimindo-cartoes-online #telaCartoesOnline,
        body.imprimindo-cartoes-online #areaCartoesOnline {

            display: block !important;
            width: 100% !important;
            max-width: none !important;
            padding: 0 !important;
            margin: 0 !important;
        }

        body.imprimindo-cartoes-online .cartao-resposta {

            width: 190mm !important;
            max-width: 100% !important;
            margin: 0 auto !important;
            padding: 0 !important;
            border: none !important;
            box-shadow: none !important;
            break-inside: avoid;
            break-after: page;
        }

        body.imprimindo-cartoes-online
            .cartao-resposta:last-child {

            break-after: auto;
        }

        body.imprimindo-cartoes-online svg {

            display: block;
            width: 100% !important;
            height: auto !important;
        }
    }
`;

document.head.appendChild(estiloCartoesOnline);


/* LIMPEZA AO SAIR DA CONTA */

const bloquearOriginalCartoesOnline =
    bloquearAplicativo;

bloquearAplicativo = function() {

    requisicaoCartoesOnline++;
    consultaAlunosCartoesOnline++;

    avaliacoesCartoesOnline = [];
    alunosCartoesOnline = [];
    turmasCartoesOnline = [];

    $("telaCartoesOnline")?.remove();

    bloquearOriginalCartoesOnline();
};

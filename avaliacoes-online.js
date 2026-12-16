
/* CORRIGEEDU 2.0.7 */
/* AVALIACOES E GABARITOS ONLINE */

let avaliacoesOnlineProfessor = [];
let turmasAvaliacoesOnline = [];
let avaliacaoOnlineEditando = null;
let requisicaoAvaliacaoOnline = 0;
let operacaoAvaliacaoOnline = false;

function mensagemAvaliacaoOnline(texto, erro = false) {

    const status = $("statusAvaliacaoOnline");

    if (!status) return;

    status.textContent = texto;
    status.style.color = erro ? "#dc2626" : "#15803d";
}

function sessaoAvaliacaoValida(id, requisicao) {

    return professorConectado() === id &&
        requisicaoAvaliacaoOnline === requisicao &&
        $("telaAvaliacoesOnline")?.classList.contains("ativa");
}

async function abrirAvaliacoesOnline() {

    const professorId = professorConectado();
    const requisicao = ++requisicaoAvaliacaoOnline;

    if (!professorId) return;

    avaliacaoOnlineEditando = null;
    avaliacoesOnlineProfessor = [];
    turmasAvaliacoesOnline = [];
    operacaoAvaliacaoOnline = false;

    document.querySelectorAll(".pagina")
        .forEach(p => p.classList.remove("ativa"));

    let tela = $("telaAvaliacoesOnline");

    if (!tela) {

        tela = document.createElement("section");
        tela.id = "telaAvaliacoesOnline";
        tela.className = "pagina";

        document.querySelector("main").appendChild(tela);
    }

    tela.classList.add("ativa");

    tela.innerHTML = `

        <h2>📝 Avaliações e gabaritos</h2>

        <div class="aviso"
            style="background:#f0fdf4;color:#166534;
            margin-bottom:15px">

            ☁️ Cadastro conectado ao banco de dados online.

        </div>

        <div class="painel">

            <h3 id="tituloAvaliacaoOnline">
                Nova avaliação
            </h3>

            <form id="formAvaliacaoOnline">

                <label>Título da avaliação</label>

                <input id="nomeAvaliacaoOnline"
                    maxlength="150" required
                    placeholder="Ex.: Avaliação do 1º Bimestre">

                <label>Disciplina</label>

                <input id="disciplinaAvaliacaoOnline"
                    maxlength="100" required
                    placeholder="Ex.: Matemática">

                <label>Turma</label>

                <select id="turmaAvaliacaoOnline"
                    required disabled>

                    <option value="">
                        Carregando turmas...
                    </option>

                </select>

                <label>Data da avaliação</label>

                <input id="dataAvaliacaoOnline"
                    type="date" required>

                <label>Quantidade de questões</label>

                <input id="quantidadeAvaliacaoOnline"
                    type="number"
                    min="1" max="90" value="10"
                    required>

                <label>Quantidade de alternativas</label>

                <select id="alternativasAvaliacaoOnline">

                    <option value="3">3 alternativas</option>
                    <option value="4">4 alternativas</option>
                    <option value="5" selected>5 alternativas</option>

                </select>

                <label>Valor total da avaliação</label>

                <input id="valorAvaliacaoOnline"
                    type="number" min="0.01"
                    step="0.01" value="10" required>

                <button type="button"
                    class="btn largo"
                    onclick="gerarGabaritoOnline()">

                    Gerar gabarito

                </button>

                <h3>Gabarito oficial</h3>

                <div id="questoesAvaliacaoOnline"></div>

                <button type="submit"
                    id="botaoSalvarAvaliacaoOnline"
                    class="btn verde largo" disabled>

                    Salvar avaliação online

                </button>

                <button type="button"
                    class="btn largo"
                    onclick="limparAvaliacaoOnline()">

                    Limpar formulário

                </button>

            </form>

            <p id="statusAvaliacaoOnline"
                role="status">

                Carregando informações...

            </p>

        </div>

        <div class="painel">

            <h3>Avaliações cadastradas</h3>

            <div id="totalAvaliacoesOnline"></div>

            <div id="listaAvaliacoesOnline"></div>

        </div>

        <button class="btn largo"
            onclick="abrir('inicio')">

            ← Voltar ao início

        </button>
    `;

    $("formAvaliacaoOnline").onsubmit =
        salvarAvaliacaoOnline;

    $("quantidadeAvaliacaoOnline").onchange =
        () => gerarGabaritoOnline();

    $("alternativasAvaliacaoOnline").onchange =
        () => gerarGabaritoOnline();

    $("dataAvaliacaoOnline").value =
        dataAtualAvaliacaoOnline();

    gerarGabaritoOnline([]);

    try {

        const { data, error } = await bancoSupabase
            .from("turmas")
            .select("id,nome,ano,turno")
            .eq("professor_id", professorId)
            .order("nome");

        if (error) throw error;

        if (!sessaoAvaliacaoValida(
            professorId, requisicao
        )) return;

        turmasAvaliacoesOnline = data || [];

        const campo = $("turmaAvaliacaoOnline");

        campo.replaceChildren(
            new Option("Selecione uma turma", "")
        );

        turmasAvaliacoesOnline.forEach(turma => {

            campo.add(new Option(
                turma.nome + " - " + turma.ano,
                turma.id
            ));
        });

        campo.disabled = false;

        if (turmasAvaliacoesOnline.length === 1) {

            campo.value = turmasAvaliacoesOnline[0].id;
        }

        await carregarAvaliacoesOnline(
            professorId, requisicao
        );

        if (!sessaoAvaliacaoValida(
            professorId, requisicao
        )) return;

        $("botaoSalvarAvaliacaoOnline").disabled =
            !turmasAvaliacoesOnline.length;

        mensagemAvaliacaoOnline(
            turmasAvaliacoesOnline.length
            ? "Avaliações carregadas com sucesso."
            : "Cadastre uma turma online primeiro.",
            !turmasAvaliacoesOnline.length
        );

    } catch (erro) {

        if (sessaoAvaliacaoValida(
            professorId, requisicao
        )) {

            mensagemAvaliacaoOnline(
                "Erro ao carregar: " + erro.message,
                true
            );
        }
    }
}


function dataAtualAvaliacaoOnline() {

    const hoje = new Date();

    return hoje.getFullYear() + "-" +
        String(hoje.getMonth() + 1).padStart(2,"0") +
        "-" +
        String(hoje.getDate()).padStart(2,"0");
}


function obterGabaritoOnline() {

    const linhas = document.querySelectorAll(
        "#questoesAvaliacaoOnline .questao-online"
    );

    return Array.from(linhas).map(linha => ({

        numero: Number(linha.dataset.numero),

        resposta:
            linha.querySelector(
                "input[type=radio]:checked"
            )?.value || "",

        conteudo:
            linha.querySelector(
                ".conteudo-questao-online"
            ).value.trim()
    }));
}


function gerarGabaritoOnline(dados = null) {

    if (operacaoAvaliacaoOnline && !Array.isArray(dados)) {
        return;
    }

    const quantidade = Number(
        $("quantidadeAvaliacaoOnline").value
    );

    const alternativas = Number(
        $("alternativasAvaliacaoOnline").value
    );

    if (!Number.isInteger(quantidade) ||
        quantidade < 1 || quantidade > 90) {

        mensagemAvaliacaoOnline(
            "Informe de 1 a 90 questões.", true
        );

        return;
    }

    const anteriores = Array.isArray(dados)
        ? dados : obterGabaritoOnline();

    const area = $("questoesAvaliacaoOnline");

    area.replaceChildren();

    for (let i = 1; i <= quantidade; i++) {

        const anterior = anteriores.find(
            q => q.numero === i
        );

        const linha = document.createElement("div");

        linha.className = "registro questao-online";
        linha.dataset.numero = i;

        const titulo = document.createElement("strong");

        titulo.textContent = "Questão " + i;

        const opcoes = document.createElement("div");

        opcoes.className = "alternativas-online";

        for (let j = 0; j < alternativas; j++) {

            const letra = "ABCDE"[j];

            const rotulo = document.createElement("label");

            const radio = document.createElement("input");

            radio.type = "radio";
            radio.name = "gabaritoOnline_" + i;
            radio.value = letra;
            radio.required = true;

            radio.checked =
                anterior?.resposta === letra;

            rotulo.append(
                radio,
                document.createTextNode(letra)
            );

            opcoes.appendChild(rotulo);
        }

        const conteudo = document.createElement("input");

        conteudo.className = "conteudo-questao-online";

        conteudo.placeholder =
            "Conteúdo ou habilidade (opcional)";

        conteudo.maxLength = 250;

        conteudo.value = anterior?.conteudo || "";

        linha.append(titulo, opcoes, conteudo);

        area.appendChild(linha);
    }
}


async function salvarAvaliacaoOnline(evento) {

    evento.preventDefault();

    if (operacaoAvaliacaoOnline) return;

    const professorId = professorConectado();
    const requisicao = requisicaoAvaliacaoOnline;

    if (!sessaoAvaliacaoValida(
        professorId, requisicao
    ) || !professorId) return;

    const quantidade = Number(
        $("quantidadeAvaliacaoOnline").value
    );

    const alternativas = Number(
        $("alternativasAvaliacaoOnline").value
    );

    const questoes = obterGabaritoOnline();

    if (questoes.length !== quantidade ||
        questoes.some(q =>
            !q.resposta ||
            !"ABCDE".slice(0, alternativas)
                .includes(q.resposta)
        )) {

        mensagemAvaliacaoOnline(
            "Preencha todo o gabarito oficial.", true
        );

        return;
    }

    const dados = {

        p_id: avaliacaoOnlineEditando,

        p_turma_id:
            $("turmaAvaliacaoOnline").value,

        p_nome:
            $("nomeAvaliacaoOnline").value.trim(),

        p_disciplina:
            $("disciplinaAvaliacaoOnline").value.trim(),

        p_data:
            $("dataAvaliacaoOnline").value,

        p_quantidade: quantidade,

        p_alternativas: alternativas,

        p_valor: Number(
            $("valorAvaliacaoOnline").value
        ),

        p_questoes: questoes
    };

    operacaoAvaliacaoOnline = true;

    const botao = $("botaoSalvarAvaliacaoOnline");

    botao.disabled = true;

    mensagemAvaliacaoOnline(
        "Salvando avaliação e gabarito..."
    );

    let gravado = false;

    try {

        const { error } = await bancoSupabase.rpc(
            "salvar_avaliacao_online",
            dados
        );

        if (error) throw error;

        gravado = true;

        if (!sessaoAvaliacaoValida(
            professorId, requisicao
        )) return;

        operacaoAvaliacaoOnline = false;

        limparAvaliacaoOnline();

        operacaoAvaliacaoOnline = true;

        await carregarAvaliacoesOnline(
            professorId, requisicao
        );

        if (!sessaoAvaliacaoValida(
            professorId, requisicao
        )) return;

        mensagemAvaliacaoOnline(
            "Avaliação e gabarito salvos online!"
        );

    } catch (erro) {

        if (sessaoAvaliacaoValida(
            professorId, requisicao
        )) {

            mensagemAvaliacaoOnline(
                gravado
                ? "Avaliação salva. Atualize a página para conferir."
                : "Erro ao salvar: " + erro.message,
                true
            );
        }

    } finally {

        if (sessaoAvaliacaoValida(
            professorId, requisicao
        )) {

            operacaoAvaliacaoOnline = false;
            botao.disabled = false;
        }
    }
}


async function carregarAvaliacoesOnline(
    professorId, requisicao
) {

    const { data, error } = await bancoSupabase
        .from("avaliacoes")
        .select("*")
        .eq("professor_id", professorId)
        .order("data", { ascending: false });

    if (error) throw error;

    if (!sessaoAvaliacaoValida(
        professorId, requisicao
    )) return;

    avaliacoesOnlineProfessor = data || [];

    mostrarAvaliacoesOnline();
}


function mostrarAvaliacoesOnline() {

    const lista = $("listaAvaliacoesOnline");

    if (!lista) return;

    lista.replaceChildren();

    $("totalAvaliacoesOnline").textContent =
        "Total de avaliações: " +
        avaliacoesOnlineProfessor.length;

    if (!avaliacoesOnlineProfessor.length) {

        lista.textContent =
            "Nenhuma avaliação cadastrada.";

        return;
    }

    avaliacoesOnlineProfessor.forEach(avaliacao => {

        const turma = turmasAvaliacoesOnline.find(
            t => t.id === avaliacao.turma_id
        );

        const registro = document.createElement("div");

        registro.className = "registro";

        const titulo = document.createElement("strong");

        titulo.textContent = avaliacao.nome;

        const detalhes = document.createElement("p");

        detalhes.textContent =
            avaliacao.disciplina + " | " +
            (turma?.nome || "Turma não encontrada") +
            " | " + avaliacao.quantidade +
            " questões | Valor: " + avaliacao.valor;

        const acoes = document.createElement("div");

        acoes.className = "acoes";

        acoes.append(

            criarBotao("Gabarito", "",
                () => visualizarGabaritoOnline(avaliacao.id)),

            criarBotao("Editar", "",
                () => editarAvaliacaoOnline(avaliacao.id)),

            criarBotao("Excluir", "vermelho",
                () => excluirAvaliacaoOnline(avaliacao.id))
        );

        registro.append(titulo, detalhes, acoes);

        lista.appendChild(registro);
    });
}


async function consultarGabaritoOnline(id, professorId) {

    const { data, error } = await bancoSupabase
        .from("gabaritos")
        .select("numero,resposta,conteudo")
        .eq("avaliacao_id", id)
        .eq("professor_id", professorId)
        .order("numero");

    if (error) throw error;

    return data || [];
}


async function visualizarGabaritoOnline(id) {

    const professorId = professorConectado();
    const requisicao = requisicaoAvaliacaoOnline;

    if (!professorId) return;

    try {

        const questoes = await consultarGabaritoOnline(
            id, professorId
        );

        if (!sessaoAvaliacaoValida(
            professorId, requisicao
        )) return;

        alert(

            "GABARITO OFICIAL\n\n" +

            questoes.map(q =>
                q.numero + " - " + q.resposta +
                (q.conteudo ? " | " + q.conteudo : "")
            ).join("\n")
        );

    } catch (erro) {

        if (sessaoAvaliacaoValida(
            professorId, requisicao
        )) {

            mensagemAvaliacaoOnline(
                erro.message, true
            );
        }
    }
}


async function editarAvaliacaoOnline(id) {

    if (operacaoAvaliacaoOnline) return;

    const professorId = professorConectado();
    const requisicao = requisicaoAvaliacaoOnline;

    const avaliacao = avaliacoesOnlineProfessor.find(
        a => a.id === id
    );

    if (!professorId || !avaliacao) return;

    operacaoAvaliacaoOnline = true;

    try {

        const questoes = await consultarGabaritoOnline(
            id, professorId
        );

        if (!sessaoAvaliacaoValida(
            professorId, requisicao
        )) return;

        avaliacaoOnlineEditando = id;

        $("nomeAvaliacaoOnline").value =
            avaliacao.nome;

        $("disciplinaAvaliacaoOnline").value =
            avaliacao.disciplina;

        $("turmaAvaliacaoOnline").value =
            avaliacao.turma_id;

        $("dataAvaliacaoOnline").value =
            avaliacao.data;

        $("quantidadeAvaliacaoOnline").value =
            avaliacao.quantidade;

        $("alternativasAvaliacaoOnline").value =
            avaliacao.alternativas;

        $("valorAvaliacaoOnline").value =
            avaliacao.valor;

        gerarGabaritoOnline(questoes);

        $("tituloAvaliacaoOnline").textContent =
            "Editar avaliação";

        $("botaoSalvarAvaliacaoOnline").textContent =
            "Salvar alterações";

        $("formAvaliacaoOnline").scrollIntoView({
            behavior: "smooth"
        });

    } catch (erro) {

        if (sessaoAvaliacaoValida(
            professorId, requisicao
        )) {

            mensagemAvaliacaoOnline(
                erro.message, true
            );
        }

    } finally {

        if (sessaoAvaliacaoValida(
            professorId, requisicao
        )) operacaoAvaliacaoOnline = false;
    }
}


async function excluirAvaliacaoOnline(id) {

    if (operacaoAvaliacaoOnline) return;

    const professorId = professorConectado();
    const requisicao = requisicaoAvaliacaoOnline;

    const avaliacao = avaliacoesOnlineProfessor.find(
        a => a.id === id
    );

    if (!professorId || !avaliacao) return;

    if (!confirm(

        "Excluir a avaliação " + avaliacao.nome +
        "?\n\nO gabarito e os resultados vinculados " +
        "também serão excluídos."

    )) return;

    operacaoAvaliacaoOnline = true;

    try {

        const { error } = await bancoSupabase
            .from("avaliacoes")
            .delete()
            .eq("id", id)
            .eq("professor_id", professorId)
            .select("id")
            .single();

        if (error) throw error;

        if (!sessaoAvaliacaoValida(
            professorId, requisicao
        )) return;

        await carregarAvaliacoesOnline(
            professorId, requisicao
        );

        if (!sessaoAvaliacaoValida(
            professorId, requisicao
        )) return;

        operacaoAvaliacaoOnline = false;

        limparAvaliacaoOnline();

        mensagemAvaliacaoOnline(
            "Avaliação excluída com sucesso."
        );

    } catch (erro) {

        if (sessaoAvaliacaoValida(
            professorId, requisicao
        )) {

            mensagemAvaliacaoOnline(
                erro.message, true
            );
        }

    } finally {

        if (sessaoAvaliacaoValida(
            professorId, requisicao
        )) operacaoAvaliacaoOnline = false;
    }
}


function limparAvaliacaoOnline() {

    if (operacaoAvaliacaoOnline) return;

    avaliacaoOnlineEditando = null;

    $("formAvaliacaoOnline").reset();

    $("dataAvaliacaoOnline").value =
        dataAtualAvaliacaoOnline();

    if (turmasAvaliacoesOnline.length === 1) {

        $("turmaAvaliacaoOnline").value =
            turmasAvaliacoesOnline[0].id;
    }

    $("tituloAvaliacaoOnline").textContent =
        "Nova avaliação";

    $("botaoSalvarAvaliacaoOnline").textContent =
        "Salvar avaliação online";

    gerarGabaritoOnline([]);
}


/* ESTILO DO GABARITO */

const estiloAvaliacaoOnline =
    document.createElement("style");

estiloAvaliacaoOnline.textContent = `

    .alternativas-online {
        display:flex;
        gap:8px;
        flex-wrap:wrap;
        margin:12px 0;
    }

    .alternativas-online label {
        display:flex;
        align-items:center;
        gap:6px;
        padding:8px;
        border:1px solid #cbd5e1;
        border-radius:8px;
        margin:0;
        cursor:pointer;
    }

    .alternativas-online input {
        width:18px;
        height:18px;
        padding:0;
        accent-color:#15803d;
    }

    .questao-online {
        margin-bottom:10px;
    }
`;

document.head.appendChild(estiloAvaliacaoOnline);


/* LIMPEZA AO ENCERRAR A SESSAO */

const bloquearOriginalAvaliacoesOnline =
    bloquearAplicativo;

bloquearAplicativo = function() {

    requisicaoAvaliacaoOnline++;

    avaliacoesOnlineProfessor = [];
    turmasAvaliacoesOnline = [];
    avaliacaoOnlineEditando = null;
    operacaoAvaliacaoOnline = false;

    $("telaAvaliacoesOnline")?.remove();

    bloquearOriginalAvaliacoesOnline();
};


/* CORRIGEEDU 2.0.5 */
/* GERENCIAMENTO ONLINE DE TURMAS */

let turmasOnlineProfessor = [];
let turmaOnlineEditando = null;
let requisicaoTurmasOnline = 0;

async function carregarTurmasOnline() {

    const professorId = professorConectado();

    if (!professorId) {
        throw new Error("Professor não autenticado.");
    }

    const { data, error } = await bancoSupabase
        .from("turmas")
        .select("*")
        .eq("professor_id", professorId)
        .order("ano", { ascending: false })
        .order("nome");

    if (error) throw error;

    if (professorConectado() !== professorId) {
        throw new Error("A conta foi alterada.");
    }

    turmasOnlineProfessor = data || [];

    return turmasOnlineProfessor;
}


async function abrirTurmasOnline() {

    const requisicao = ++requisicaoTurmasOnline;
    const professorId = professorConectado();

    if (!professorId) return;

    turmaOnlineEditando = null;
    turmasOnlineProfessor = [];

    document.querySelectorAll(".pagina")
        .forEach(p => p.classList.remove("ativa"));

    let tela = $("telaTurmasOnline");

    if (!tela) {

        tela = document.createElement("section");
        tela.id = "telaTurmasOnline";
        tela.className = "pagina";

        document.querySelector("main")
            .appendChild(tela);
    }

    tela.classList.add("ativa");

    tela.innerHTML = `
        <h2>👥 Turmas</h2>

        <div class="aviso"
            style="
                background:#f0fdf4;
                color:#166534;
                padding:12px;
                border-radius:10px;
                margin-bottom:15px;
            ">

            ☁️ Cadastro conectado ao banco de dados online.

        </div>

        <div class="painel">

            <h3 id="tituloTurmaOnline">
                Cadastrar turma
            </h3>

            <form id="formTurmaOnline">

                <label>Nome da turma</label>

                <input
                    id="nomeTurmaOnline"
                    placeholder="Ex.: 1º Administração"
                    maxlength="100"
                    required>

                <label>Turno</label>

                <select id="turnoTurmaOnline">

                    <option value="Integral">Integral</option>
                    <option value="Manhã">Manhã</option>
                    <option value="Tarde">Tarde</option>
                    <option value="Noite">Noite</option>

                </select>

                <label>Ano letivo</label>

                <input
                    id="anoTurmaOnline"
                    type="number"
                    min="2000"
                    max="2100"
                    value="2027"
                    required>

                <button
                    id="botaoSalvarTurmaOnline"
                    class="btn verde largo"
                    type="submit"
                    disabled>

                    Salvar turma

                </button>

                <button
                    class="btn largo"
                    type="button"
                    onclick="limparTurmaOnline()">

                    Limpar campos

                </button>

            </form>

            <div
                id="statusTurmaOnline"
                role="status"
                style="margin-top:12px">

                Carregando turmas...

            </div>

        </div>

        <div class="painel">

            <h3>Turmas cadastradas</h3>

            <div id="totalTurmasOnline"></div>

            <div id="listaTurmasOnline"></div>

        </div>

        <button
            class="btn largo"
            onclick="abrir('inicio')">

            Voltar

        </button>
    `;

    $("formTurmaOnline").onsubmit =
        salvarTurmaOnline;

    try {

        await carregarTurmasOnline();

        if (
            requisicao !== requisicaoTurmasOnline ||
            professorConectado() !== professorId ||
            !tela.classList.contains("ativa")
        ) return;

        mostrarTurmasOnline();

        $("botaoSalvarTurmaOnline").disabled = false;

        mensagemTurmaOnline(
            "Turmas carregadas com sucesso."
        );

    } catch (erro) {

        if (
            requisicao !== requisicaoTurmasOnline ||
            professorConectado() !== professorId
        ) return;

        mensagemTurmaOnline(
            "Erro ao carregar: " + erro.message,
            true
        );
    }
}


function mensagemTurmaOnline(texto, erro = false) {

    const status = $("statusTurmaOnline");

    if (!status) return;

    status.textContent = texto;

    status.style.color =
        erro ? "#dc2626" : "#15803d";
}


async function salvarTurmaOnline(evento) {

    evento.preventDefault();

    const professorId = professorConectado();
    const requisicao = requisicaoTurmasOnline;

    if (!professorId) return;

    const nome = $("nomeTurmaOnline").value.trim();

    const turno = $("turnoTurmaOnline").value;

    const ano = Number($("anoTurmaOnline").value);

    const idEditando = turmaOnlineEditando;

    if (!nome || !Number.isInteger(ano) ||
        ano < 2000 || ano > 2100) {

        mensagemTurmaOnline(
            "Preencha os campos corretamente.",
            true
        );

        return;
    }

    const duplicada = turmasOnlineProfessor.some(t =>

        t.id !== idEditando &&
        t.nome.trim().toLowerCase() === nome.toLowerCase() &&
        t.turno === turno &&
        Number(t.ano) === ano

    );

    if (duplicada) {

        mensagemTurmaOnline(
            "Esta turma já está cadastrada.",
            true
        );

        return;
    }

    const botao = $("botaoSalvarTurmaOnline");

    botao.disabled = true;

    mensagemTurmaOnline("Salvando turma online...");

    try {

        let resposta;

        const dados = {
            nome,
            turno,
            ano
        };

        if (idEditando) {

            resposta = await bancoSupabase
                .from("turmas")
                .update(dados)
                .eq("id", idEditando)
                .eq("professor_id", professorId)
                .select()
                .single();

        } else {

            resposta = await bancoSupabase
                .from("turmas")
                .insert({
                    ...dados,
                    professor_id: professorId
                })
                .select()
                .single();
        }

        if (resposta.error) throw resposta.error;

        if (
            professorConectado() !== professorId ||
            requisicao !== requisicaoTurmasOnline
        ) return;

        await carregarTurmasOnline();

        if (
            professorConectado() !== professorId ||
            requisicao !== requisicaoTurmasOnline
        ) return;

        limparTurmaOnline();

        mostrarTurmasOnline();

        mensagemTurmaOnline(
            "Turma salva online com sucesso!"
        );

    } catch (erro) {

        if (
            professorConectado() === professorId &&
            requisicao === requisicaoTurmasOnline
        ) {

            mensagemTurmaOnline(
                "Erro ao salvar: " + erro.message,
                true
            );
        }

    } finally {

        botao.disabled = false;
    }
}


function mostrarTurmasOnline() {

    const lista = $("listaTurmasOnline");

    if (!lista) return;

    lista.replaceChildren();

    $("totalTurmasOnline").textContent =
        "Total de turmas: " +
        turmasOnlineProfessor.length;

    if (!turmasOnlineProfessor.length) {

        lista.textContent = "Nenhuma turma cadastrada.";

        return;
    }

    turmasOnlineProfessor.forEach(turma => {

        const registro = document.createElement("div");

        registro.className = "registro";

        const titulo = document.createElement("strong");

        titulo.textContent = turma.nome;

        const detalhes = document.createElement("p");

        detalhes.textContent =
            "Turno: " + (turma.turno || "Não informado") +
            " | Ano: " + turma.ano;

        const acoes = document.createElement("div");

        acoes.className = "acoes";

        const editar = document.createElement("button");

        editar.className = "btn";

        editar.textContent = "Editar";

        editar.onclick = () =>
            editarTurmaOnline(turma.id);

        const excluir = document.createElement("button");

        excluir.className = "btn vermelha";

        excluir.textContent = "Excluir";

        excluir.onclick = () =>
            excluirTurmaOnline(turma.id);

        acoes.append(editar, excluir);

        registro.append(titulo, detalhes, acoes);

        lista.appendChild(registro);
    });
}


function editarTurmaOnline(id) {

    const turma = turmasOnlineProfessor.find(
        t => t.id === id
    );

    if (!turma) return;

    turmaOnlineEditando = id;

    $("nomeTurmaOnline").value = turma.nome;

    $("turnoTurmaOnline").value = turma.turno;

    $("anoTurmaOnline").value = turma.ano;

    $("tituloTurmaOnline").textContent =
        "Editar turma";

    $("botaoSalvarTurmaOnline").textContent =
        "Salvar alterações";

    $("formTurmaOnline").scrollIntoView({
        behavior: "smooth"
    });
}


function limparTurmaOnline() {

    turmaOnlineEditando = null;

    $("formTurmaOnline").reset();

    $("tituloTurmaOnline").textContent =
        "Cadastrar turma";

    $("botaoSalvarTurmaOnline").textContent =
        "Salvar turma";
}


async function excluirTurmaOnline(id) {

    const professorId = professorConectado();
    const requisicao = requisicaoTurmasOnline;

    if (!professorId) return;

    const turma = turmasOnlineProfessor.find(
        t => t.id === id
    );

    if (!turma) return;

    if (!confirm(
        "Excluir a turma " + turma.nome + "?\n\n" +
        "Os alunos, avaliações e resultados online " +
        "vinculados também poderão ser excluídos."
    )) return;

    try {

        const { error } = await bancoSupabase
            .from("turmas")
            .delete()
            .eq("id", id)
            .eq("professor_id", professorId)
            .select("id")
            .single();

        if (error) throw error;

        if (
            professorConectado() !== professorId ||
            requisicao !== requisicaoTurmasOnline
        ) return;

        await carregarTurmasOnline();

        if (
            professorConectado() !== professorId ||
            requisicao !== requisicaoTurmasOnline
        ) return;

        limparTurmaOnline();

        mostrarTurmasOnline();

        mensagemTurmaOnline(
            "Turma excluída com sucesso."
        );

    } catch (erro) {

        if (
            professorConectado() === professorId &&
            requisicao === requisicaoTurmasOnline
        ) {

            mensagemTurmaOnline(
                "Erro ao excluir: " + erro.message,
                true
            );
        }
    }
}


/* LIMPEZA AO ENCERRAR A SESSAO */

const bloquearOriginalTurmasOnline =
    bloquearAplicativo;

bloquearAplicativo = function() {

    requisicaoTurmasOnline++;

    turmasOnlineProfessor = [];

    turmaOnlineEditando = null;

    $("telaTurmasOnline")?.remove();

    bloquearOriginalTurmasOnline();
};

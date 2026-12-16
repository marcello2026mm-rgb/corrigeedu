
/* CORRIGEEDU 2.0.6 */
/* CADASTRO ONLINE DE ALUNOS */

let alunosOnlineProfessor = [];
let turmasParaAlunosOnline = [];
let requisicaoAlunosOnline = 0;

function mensagemAlunoOnline(texto, erro = false) {

    const status = $("statusAlunoOnline");

    if (!status) return;

    status.textContent = texto;

    status.style.color =
        erro ? "#dc2626" : "#15803d";
}

function sessaoAlunoValida(professorId, requisicao) {

    return professorConectado() === professorId &&
        requisicaoAlunosOnline === requisicao &&
        $("telaAlunosOnline")?.classList.contains("ativa");
}

async function abrirAlunosOnline() {

    const professorId = professorConectado();
    const requisicao = ++requisicaoAlunosOnline;

    if (!professorId) return;

    alunosOnlineProfessor = [];
    turmasParaAlunosOnline = [];

    document.querySelectorAll(".pagina")
        .forEach(p => p.classList.remove("ativa"));

    let tela = $("telaAlunosOnline");

    if (!tela) {

        tela = document.createElement("section");

        tela.id = "telaAlunosOnline";
        tela.className = "pagina";

        document.querySelector("main")
            .appendChild(tela);
    }

    tela.classList.add("ativa");

    tela.innerHTML = `

        <h2>🎓 Cadastro de alunos</h2>

        <div class="aviso"
            style="
                background:#f0fdf4;
                color:#166534;
                margin-bottom:15px;
            ">

            ☁️ Cadastro conectado ao banco de dados online.

        </div>

        <div class="painel">

            <label>Selecione a turma</label>

            <select id="turmaAlunoOnline" disabled>

                <option value="">
                    Carregando turmas...
                </option>

            </select>

            <label>Nomes dos alunos</label>

            <textarea
                id="nomesAlunosOnline"
                placeholder="Digite ou cole um nome por linha">
            </textarea>

            <p class="aviso">

                Você pode cadastrar vários alunos
                de uma só vez, colocando um nome
                em cada linha.

            </p>

            <button
                id="botaoCadastrarAlunosOnline"
                class="btn verde largo"
                onclick="salvarAlunosOnline()"
                disabled>

                Cadastrar alunos

            </button>

            <div
                id="statusAlunoOnline"
                role="status"
                style="margin-top:12px">

                Carregando informações...

            </div>

        </div>

        <div class="painel">

            <h3>Alunos cadastrados</h3>

            <div id="totalAlunosOnline"></div>

            <div id="listaAlunosOnline"></div>

        </div>

        <button
            class="btn largo"
            onclick="abrir('inicio')">

            ← Voltar ao início

        </button>
    `;

    $("nomesAlunosOnline").value = "";

    try {

        const { data, error } = await bancoSupabase
            .from("turmas")
            .select("id,nome,turno,ano")
            .eq("professor_id", professorId)
            .order("nome");

        if (error) throw error;

        if (!sessaoAlunoValida(
            professorId, requisicao
        )) return;

        turmasParaAlunosOnline = data || [];

        const campo = $("turmaAlunoOnline");

        campo.replaceChildren(
            new Option("Selecione uma turma", "")
        );

        turmasParaAlunosOnline.forEach(turma => {

            campo.add(new Option(

                turma.nome + " - " +
                turma.ano + " (" +
                turma.turno + ")",

                turma.id
            ));
        });

        campo.disabled = false;

        campo.onchange = carregarAlunosOnline;

        if (!turmasParaAlunosOnline.length) {

            mensagemAlunoOnline(
                "Cadastre uma turma online primeiro.",
                true
            );

            return;
        }

        if (turmasParaAlunosOnline.length === 1) {

            campo.value = turmasParaAlunosOnline[0].id;

            await carregarAlunosOnline();

        } else {

            mensagemAlunoOnline("Selecione uma turma.");
        }

    } catch (erro) {

        if (sessaoAlunoValida(
            professorId, requisicao
        )) {

            mensagemAlunoOnline(
                "Erro ao carregar: " + erro.message,
                true
            );
        }
    }
}


async function carregarAlunosOnline() {

    const professorId = professorConectado();

    const requisicao = ++requisicaoAlunosOnline;

    const turmaId = $("turmaAlunoOnline")?.value;

    alunosOnlineProfessor = [];

    mostrarAlunosOnline();

    const botao = $("botaoCadastrarAlunosOnline");

    if (!botao) return;

    botao.disabled = true;

    if (!professorId || !turmaId) {

        mensagemAlunoOnline("Selecione uma turma.");

        return;
    }

    mensagemAlunoOnline("Carregando alunos...");

    try {

        const { data, error } = await bancoSupabase
            .from("alunos")
            .select("id,nome,turma_id")
            .eq("professor_id", professorId)
            .eq("turma_id", turmaId)
            .order("nome");

        if (error) throw error;

        if (!sessaoAlunoValida(
            professorId, requisicao
        )) return;

        alunosOnlineProfessor = data || [];

        mostrarAlunosOnline();

        botao.disabled = false;

        mensagemAlunoOnline(
            "Alunos carregados com sucesso."
        );

    } catch (erro) {

        if (sessaoAlunoValida(
            professorId, requisicao
        )) {

            mensagemAlunoOnline(
                "Erro ao carregar: " + erro.message,
                true
            );
        }
    }
}


async function salvarAlunosOnline() {

    const professorId = professorConectado();

    const requisicao = requisicaoAlunosOnline;

    const turmaId = $("turmaAlunoOnline")?.value;

    if (!professorId || !turmaId) {

        mensagemAlunoOnline(
            "Selecione uma turma.",
            true
        );

        return;
    }

    const nomes = $("nomesAlunosOnline").value
        .split(/\r?\n/)
        .map(nome => nome.trim())
        .filter(Boolean);

    if (!nomes.length) {

        mensagemAlunoOnline(
            "Informe pelo menos um nome.",
            true
        );

        return;
    }

    if (nomes.length > 200 ||
        nomes.some(nome => nome.length > 150)) {

        mensagemAlunoOnline(
            "Limite de 200 alunos por cadastro e " +
            "150 caracteres por nome.",
            true
        );

        return;
    }

    const registros = nomes.map(nome => ({

        professor_id: professorId,

        turma_id: turmaId,

        nome: nome

    }));

    const botao = $("botaoCadastrarAlunosOnline");
    const campo = $("turmaAlunoOnline");
    const texto = $("nomesAlunosOnline");

    botao.disabled = true;
    campo.disabled = true;
    texto.disabled = true;

    mensagemAlunoOnline("Salvando alunos online...");

    try {

        const { error } = await bancoSupabase
            .from("alunos")
            .insert(registros);

        if (error) throw error;

        if (!sessaoAlunoValida(
            professorId, requisicao
        )) return;

        texto.value = "";

        await carregarAlunosOnline();

        if (
            professorConectado() === professorId &&
            $("turmaAlunoOnline") === campo &&
            campo.value === turmaId &&
            !botao.disabled
        ) {

            mensagemAlunoOnline(
                nomes.length +
                " aluno(s) cadastrado(s) com sucesso!"
            );
        }

    } catch (erro) {

        if (sessaoAlunoValida(
            professorId, requisicao
        )) {

            mensagemAlunoOnline(
                "Erro ao salvar: " + erro.message,
                true
            );

            botao.disabled = false;
        }

    } finally {

        campo.disabled = false;
        texto.disabled = false;
    }
}


function mostrarAlunosOnline() {

    const lista = $("listaAlunosOnline");

    if (!lista) return;

    lista.replaceChildren();

    const ordenados = [...alunosOnlineProfessor]
        .sort((a,b) =>
            a.nome.localeCompare(b.nome, "pt-BR")
        );

    $("totalAlunosOnline").textContent =
        "Total de alunos: " + ordenados.length;

    if (!ordenados.length) {

        lista.textContent = "Nenhum aluno cadastrado.";

        return;
    }

    ordenados.forEach((aluno, indice) => {

        const registro = document.createElement("div");

        registro.className = "registro";

        const nome = document.createElement("strong");

        nome.textContent =
            (indice + 1) + ". " + aluno.nome;

        const acoes = document.createElement("div");

        acoes.className = "acoes";

        const editar = document.createElement("button");

        editar.className = "btn";

        editar.textContent = "Editar";

        editar.onclick = () =>
            editarAlunoOnline(aluno.id);

        const excluir = document.createElement("button");

        excluir.className = "btn vermelho";

        excluir.textContent = "Excluir";

        excluir.onclick = () =>
            excluirAlunoOnline(aluno.id);

        acoes.append(editar, excluir);

        registro.append(nome, acoes);

        lista.appendChild(registro);
    });
}


async function editarAlunoOnline(id) {

    const professorId = professorConectado();

    const requisicao = requisicaoAlunosOnline;

    const aluno = alunosOnlineProfessor.find(
        a => a.id === id
    );

    if (!professorId || !aluno) return;

    const nome = prompt(
        "Editar nome do aluno:",
        aluno.nome
    );

    if (nome === null || !nome.trim()) return;

    if (nome.trim().length > 150) {

        mensagemAlunoOnline("Nome muito longo.", true);

        return;
    }

    try {

        const { error } = await bancoSupabase
            .from("alunos")
            .update({ nome: nome.trim() })
            .eq("id", id)
            .eq("professor_id", professorId)
            .select("id")
            .single();

        if (error) throw error;

        if (!sessaoAlunoValida(
            professorId, requisicao
        )) return;

        await carregarAlunosOnline();

    } catch (erro) {

        if (sessaoAlunoValida(
            professorId, requisicao
        )) {

            mensagemAlunoOnline(
                "Erro ao editar: " + erro.message,
                true
            );
        }
    }
}


async function excluirAlunoOnline(id) {

    const professorId = professorConectado();

    const requisicao = requisicaoAlunosOnline;

    const aluno = alunosOnlineProfessor.find(
        a => a.id === id
    );

    if (!professorId || !aluno) return;

    if (!confirm(

        "Excluir " + aluno.nome + "?\n\n" +
        "Os resultados online vinculados ao aluno " +
        "também serão excluídos."

    )) return;

    try {

        const { error } = await bancoSupabase
            .from("alunos")
            .delete()
            .eq("id", id)
            .eq("professor_id", professorId)
            .select("id")
            .single();

        if (error) throw error;

        if (!sessaoAlunoValida(
            professorId, requisicao
        )) return;

        await carregarAlunosOnline();

    } catch (erro) {

        if (sessaoAlunoValida(
            professorId, requisicao
        )) {

            mensagemAlunoOnline(
                "Erro ao excluir: " + erro.message,
                true
            );
        }
    }
}


/* LIMPEZA AO ENCERRAR A SESSAO */

const bloquearOriginalAlunosOnline =
    bloquearAplicativo;

bloquearAplicativo = function() {

    requisicaoAlunosOnline++;

    alunosOnlineProfessor = [];

    turmasParaAlunosOnline = [];

    $("telaAlunosOnline")?.remove();

    bloquearOriginalAlunosOnline();
};


/* CORRIGEEDU 2.0.10 */
/* CORRECAO DE PROVAS ONLINE */

let sessaoCorrecaoOnline = 0;
let identidadeCorrecaoOnline = null;
let salvandoCorrecaoOnline = false;

const abrirCorrecaoOriginalOnline = abrirCorrecao;

abrirCorrecao = function() {

    sessaoCorrecaoOnline++;
    identidadeCorrecaoOnline = null;

    abrirCorrecaoOriginalOnline();

    const aviso = document.createElement("div");

    aviso.className = "aviso";
    aviso.style.background = "#f0fdf4";
    aviso.style.color = "#166534";
    aviso.textContent =
        "☁️ Corretor conectado ao Supabase.";

    $("telaCorrecao").prepend(aviso);
};


/* IDENTIFICAR CARTAO PELO QR CODE */

identificarCartao = async function(texto) {

    pararCamera();

    const professorId = professorConectado();
    const sessao = ++sessaoCorrecaoOnline;

    identidadeCorrecaoOnline = null;
    cartaoIdentificado = null;

    $("dadosCorrecao").replaceChildren();

    if (!professorId) return;

    try {

        const codigo = JSON.parse(texto);

        if (codigo.sistema !== "CorrigeEdu" ||
            codigo.modelo !== 1 ||
            !codigo.avaliacao ||
            !codigo.aluno ||
            !codigo.turma) {

            throw new Error("QR Code inválido.");
        }

        $("statusCorrecao").textContent =
            "Consultando cartão no banco online...";

        const consultas = await Promise.all([

            bancoSupabase
                .from("avaliacoes")
                .select("*")
                .eq("id", codigo.avaliacao)
                .eq("professor_id", professorId)
                .limit(2),

            bancoSupabase
                .from("alunos")
                .select("*")
                .eq("id", codigo.aluno)
                .eq("professor_id", professorId)
                .limit(2),

            bancoSupabase
                .from("turmas")
                .select("*")
                .eq("id", codigo.turma)
                .eq("professor_id", professorId)
                .limit(2),

            bancoSupabase
                .from("gabaritos")
                .select("numero,resposta,conteudo")
                .eq("avaliacao_id", codigo.avaliacao)
                .eq("professor_id", professorId)
                .order("numero"),

            bancoSupabase
                .from("resultados")
                .select("*")
                .eq("avaliacao_id", codigo.avaliacao)
                .eq("aluno_id", codigo.aluno)
                .eq("professor_id", professorId)
                .limit(2)
        ]);

        const nomes = ["Avaliação", "Aluno", "Turma", "Gabarito", "Resultado"];
        for (let i = 0; i < consultas.length; i++) {
            if (consultas[i].error) {
                throw new Error(nomes[i] + ": falha na consulta (" +
                    consultas[i].error.message + ").");
            }
        }

        for (const i of [0, 1, 2, 4]) {
            const registros = consultas[i].data || [];
            if (registros.length > 1) {
                throw new Error(nomes[i] + ": registros duplicados no banco.");
            }
            if (i !== 4 && registros.length === 0) {
                throw new Error(nomes[i] + ": registro não encontrado ou sem acesso nesta conta. Confira se o cartão foi gerado online.");
            }
        }

        if (sessao !== sessaoCorrecaoOnline ||
            professorConectado() !== professorId ||
            !$("telaCorrecao")?.classList.contains("ativa")) {
            return;
        }

        const avaliacao = consultas[0].data[0];
        const aluno = consultas[1].data[0];
        const turma = consultas[2].data[0];
        const questoes = consultas[3].data;
        const anterior = consultas[4].data[0] || null;

        if (avaliacao.turma_id !== turma.id ||
            aluno.turma_id !== turma.id) {

            throw new Error(
                "Cartão incompatível com a turma."
            );
        }

        if (questoes.length !== avaliacao.quantidade ||
            questoes.some((q,i) =>
                q.numero !== i + 1 ||
                !("ABCDE".slice(0, avaliacao.alternativas))
                    .includes(q.resposta))) {

            throw new Error("Gabarito incompleto ou inválido.");
        }

        cartaoIdentificado = {

            avaliacao: {

                ...avaliacao,

                turmaId: avaliacao.turma_id,

                quantidade: Number(avaliacao.quantidade),

                alternativas: Number(avaliacao.alternativas),

                valor: Number(avaliacao.valor),

                questoes
            },

            aluno: {

                ...aluno,

                turmaId: aluno.turma_id
            },

            turma
        };

        identidadeCorrecaoOnline = {

            professorId,

            sessao,

            avaliacaoId: avaliacao.id,

            alunoId: aluno.id,

            turmaId: turma.id,

            resultadoAnterior: anterior
        };

        $("statusCorrecao").textContent =
            "Cartão identificado online com sucesso!";

        const resultadosLocais = resultados;

        try {

            resultados = [];

            if (anterior) {

                resultados = [{

                    ...anterior,

                    avaliacaoId: anterior.avaliacao_id,

                    alunoId: anterior.aluno_id,

                    turmaId: anterior.turma_id,

                    valorTotal: anterior.valor_total
                }];
            }

            mostrarConferencia();

        } finally {

            resultados = resultadosLocais;
        }

    } catch (erro) {

        if (sessao === sessaoCorrecaoOnline &&
            professorConectado() === professorId &&
            $("telaCorrecao")?.classList.contains("ativa")) {

            identidadeCorrecaoOnline = null;
            cartaoIdentificado = null;

            $("dadosCorrecao").replaceChildren();

            $("statusCorrecao").textContent =
                "Erro ao identificar: " + erro.message;
        }
    }
};


/* SALVAR RESULTADO ONLINE */

salvarCorrecao = async function() {

    if (salvandoCorrecaoOnline) return;

    const identidade = identidadeCorrecaoOnline;

    if (!identidade ||
        identidade.professorId !== professorConectado() ||
        identidade.sessao !== sessaoCorrecaoOnline ||
        !$("telaCorrecao")?.classList.contains("ativa")) {

        alert("Identifique um cartão online primeiro.");

        return;
    }

    const resultado = obterCorrecao();

    if (!resultado) return;

    if (resultado.avaliacaoId !== identidade.avaliacaoId ||
        resultado.alunoId !== identidade.alunoId ||
        resultado.turmaId !== identidade.turmaId) {

        alert("Identificação do cartão incompatível.");

        return;
    }

    if (identidade.resultadoAnterior) {

        if (!confirm(
            "Já existe uma correção para este aluno. " +
            "Deseja substituir?"
        )) return;
    }

    salvandoCorrecaoOnline = true;

    try {

        const dados = {

            professor_id: identidade.professorId,

            avaliacao_id: identidade.avaliacaoId,

            aluno_id: identidade.alunoId,

            turma_id: identidade.turmaId,

            respostas: resultado.respostas,

            acertos: resultado.acertos,

            erros: resultado.erros,

            brancos: resultado.brancos,

            duplas: resultado.duplas,

            nota: resultado.nota,

            valor_total: resultado.valorTotal,

            data: new Date().toISOString()
        };

        const { error } = await bancoSupabase
            .from("resultados")
            .upsert(dados, {

                onConflict: "avaliacao_id,aluno_id"
            });

        if (error) throw error;

        if (identidade === identidadeCorrecaoOnline &&
            professorConectado() === identidade.professorId &&
            $("telaCorrecao")?.classList.contains("ativa")) {

            alert(
                "Resultado salvo online com sucesso!\n" +
                "Nota: " + resultado.nota
            );

            abrirCorrecao();
        }

    } catch (erro) {

        if (identidade === identidadeCorrecaoOnline &&
            professorConectado() === identidade.professorId) {

            alert("Erro ao salvar: " + erro.message);
        }

    } finally {

        salvandoCorrecaoOnline = false;
    }
};


/* CONSULTAR RESULTADOS ONLINE */

let requisicaoResultadosOnline = 0;

async function abrirResultadosOnline() {

    const professorId = professorConectado();
    const requisicao = ++requisicaoResultadosOnline;

    if (!professorId) return;

    document.querySelectorAll(".pagina")
        .forEach(p => p.classList.remove("ativa"));

    let tela = $("telaResultadosOnline");

    if (!tela) {

        tela = document.createElement("section");

        tela.id = "telaResultadosOnline";

        tela.className = "pagina";

        document.querySelector("main").appendChild(tela);
    }

    tela.classList.add("ativa");

    tela.innerHTML = `

        <h2>📊 Resultados online</h2>

        <div class="aviso"
            style="background:#f0fdf4;color:#166534">

            ☁️ Notas armazenadas no Supabase.

        </div>

        <div class="painel">

            <label>Selecione a avaliação</label>

            <select id="filtroResultadoOnline" disabled>

                <option value="">
                    Carregando avaliações...
                </option>

            </select>

        </div>

        <div id="listaResultadosOnline"
            class="painel">

            Carregando resultados...

        </div>

        <button class="btn largo"
            onclick="abrir('inicio')">

            ← Voltar ao início

        </button>
    `;

    function sessaoValida() {

        return professorConectado() === professorId &&
            requisicao === requisicaoResultadosOnline &&
            tela.classList.contains("ativa");
    }

    try {

        const consultas = await Promise.all([

            bancoSupabase
                .from("avaliacoes")
                .select("id,nome,disciplina,turma_id")
                .eq("professor_id", professorId)
                .order("nome"),

            bancoSupabase
                .from("alunos")
                .select("id,nome,turma_id")
                .eq("professor_id", professorId)
                .order("nome"),

            bancoSupabase
                .from("turmas")
                .select("id,nome")
                .eq("professor_id", professorId),

            bancoSupabase
                .from("resultados")
                .select("*")
                .eq("professor_id", professorId)
                .order("nota", { ascending: false })
        ]);

        for (const consulta of consultas) {

            if (consulta.error) throw consulta.error;
        }

        if (!sessaoValida()) return;

        const avaliacoesOnline = consultas[0].data || [];
        const alunosOnline = consultas[1].data || [];
        const turmasOnline = consultas[2].data || [];
        const notasOnline = consultas[3].data || [];

        const filtro = $("filtroResultadoOnline");

        filtro.replaceChildren(
            new Option("Todas as avaliações", "todos")
        );

        avaliacoesOnline.forEach(avaliacao => {

            const turma = turmasOnline.find(
                t => t.id === avaliacao.turma_id
            );

            filtro.add(new Option(

                avaliacao.nome + " - " +
                (turma?.nome || ""),

                avaliacao.id
            ));
        });

        filtro.disabled = false;

        function mostrarNotas() {

            if (!sessaoValida()) return;

            const lista = $("listaResultadosOnline");

            lista.replaceChildren();

            const filtrados = notasOnline.filter(

                r => filtro.value === "todos" ||
                    r.avaliacao_id === filtro.value
            );

            const total = document.createElement("p");

            total.textContent =
                "Total de correções: " + filtrados.length;

            lista.appendChild(total);

            if (!filtrados.length) {

                lista.append(
                    "Nenhuma correção online registrada."
                );

                return;
            }

            filtrados.forEach(resultado => {

                const aluno = alunosOnline.find(
                    a => a.id === resultado.aluno_id
                );

                const avaliacao = avaliacoesOnline.find(
                    a => a.id === resultado.avaliacao_id
                );

                const turma = turmasOnline.find(
                    t => t.id === resultado.turma_id
                );

                const registro = document.createElement("div");

                registro.className = "registro";

                const nome = document.createElement("strong");

                nome.textContent =
                    aluno?.nome || "Aluno não encontrado";

                const detalhes = document.createElement("p");

                detalhes.textContent =
                    (turma?.nome || "") + " | " +
                    (avaliacao?.nome || "");

                const nota = document.createElement("h3");

                nota.style.color = "#15803d";

                nota.textContent =
                    "Nota: " + resultado.nota +
                    " / " + resultado.valor_total;

                const resumo = document.createElement("p");

                resumo.textContent =
                    "Acertos: " + resultado.acertos +
                    " | Erros: " + resultado.erros +
                    " | Brancos: " + resultado.brancos +
                    " | Duplas: " + resultado.duplas;

                registro.append(
                    nome, detalhes, nota, resumo
                );

                lista.appendChild(registro);
            });
        }

        filtro.onchange = mostrarNotas;

        mostrarNotas();

    } catch (erro) {

        if (sessaoValida()) {

            $("listaResultadosOnline").textContent =
                "Erro ao carregar: " + erro.message;
        }
    }
}


/* LIMPEZA AO ENCERRAR SESSAO */

const bloquearOriginalCorrecaoOnline =
    bloquearAplicativo;

bloquearAplicativo = function() {

    sessaoCorrecaoOnline++;
    requisicaoResultadosOnline++;

    identidadeCorrecaoOnline = null;
    cartaoIdentificado = null;

    omrImagem = null;
    omrIdentidade = null;
    omrPontos = [];

    $("telaCorrecao")?.remove();
    $("telaResultadosOnline")?.remove();

    bloquearOriginalCorrecaoOnline();
};

/* CORRIGEEDU - CORRECAO MANUAL ONLINE */

const abrirAntesManualCE = abrirCorrecao;
const identificarManualCE = identificarCartao;

abrirCorrecao = function() {

    const retorno = abrirAntesManualCE();

    instalarCorrecaoManualCE();

    return retorno;
};

function instalarCorrecaoManualCE() {

    const tela = $("telaCorrecao");

    if (!tela) return;

    $("painelCorrecaoManualCE")?.remove();

    const painel = document.createElement("section");

    painel.id = "painelCorrecaoManualCE";
    painel.className = "painel";

    painel.innerHTML = `

        <button type="button"
            class="btn verde largo"
            id="botaoManualCE">

            ✍️ Corrigir manualmente

        </button>

        <div id="camposManualCE" hidden>

            <h3>Correção manual</h3>

            <label for="avaliacaoManualCE">
                Avaliação
            </label>

            <select id="avaliacaoManualCE" disabled>
            </select>

            <label for="alunoManualCE">
                Aluno
            </label>

            <select id="alunoManualCE" disabled>
            </select>

            <button type="button"
                class="btn largo"
                id="confirmarManualCE"
                style="margin-top:12px"
                disabled>

                Preencher respostas

            </button>

            <p id="statusManualCE"
                role="status"
                aria-live="polite">
            </p>

        </div>
    `;

    tela.prepend(painel);

    const abrirManual =
        painel.querySelector("#botaoManualCE");

    const campos =
        painel.querySelector("#camposManualCE");

    const aval =
        painel.querySelector("#avaliacaoManualCE");

    const aluno =
        painel.querySelector("#alunoManualCE");

    const confirmar =
        painel.querySelector("#confirmarManualCE");

    const status =
        painel.querySelector("#statusManualCE");

    abrirManual.onclick = async function() {

        if (salvandoCorrecaoOnline) return;

        const professorId = professorConectado();

        if (!professorId) return;

        pararCamera();

        const sessao = ++sessaoCorrecaoOnline;

        identidadeCorrecaoOnline = null;
        cartaoIdentificado = null;

        $("dadosCorrecao")?.replaceChildren();

        if (typeof omrImagem !== "undefined") {
            omrImagem = null;
        }

        if (typeof omrIdentidade !== "undefined") {
            omrIdentidade = null;
        }

        if (typeof omrPontos !== "undefined") {
            omrPontos = [];
        }

        campos.hidden = false;

        abrirManual.disabled = true;
        aval.disabled = true;
        aluno.disabled = true;
        confirmar.disabled = true;

        aval.replaceChildren(
            new Option("Carregando avaliações...", "")
        );

        aluno.replaceChildren(
            new Option("Selecione uma avaliação", "")
        );

        status.textContent =
            "Consultando o Supabase...";

        const valido = () =>
            painel.isConnected &&
            tela.classList.contains("ativa") &&
            professorConectado() === professorId &&
            sessaoCorrecaoOnline === sessao;

        try {

            const consultas = await Promise.all([

                bancoSupabase
                    .from("avaliacoes")
                    .select("id,nome,disciplina,turma_id")
                    .eq("professor_id", professorId)
                    .order("nome"),

                bancoSupabase
                    .from("alunos")
                    .select("id,nome,turma_id")
                    .eq("professor_id", professorId)
                    .order("nome"),

                bancoSupabase
                    .from("turmas")
                    .select("id,nome")
                    .eq("professor_id", professorId)

            ]);

            for (const consulta of consultas) {

                if (consulta.error) {
                    throw consulta.error;
                }

            }

            if (!valido()) return;

            const avaliacoes = consultas[0].data || [];
            const alunos = consultas[1].data || [];
            const turmas = consultas[2].data || [];

            aval.replaceChildren(
                new Option("Selecione a avaliação", "")
            );

            for (const a of avaliacoes) {

                const nomeTurma =
                    turmas.find(
                        t => t.id === a.turma_id
                    )?.nome || "";

                aval.add(
                    new Option(
                        a.nome + " - " + nomeTurma,
                        a.id
                    )
                );

            }

            aval.disabled = !avaliacoes.length;

            status.textContent = avaliacoes.length
                ? "Selecione a avaliação."
                : "Nenhuma avaliação disponível.";

            aval.onchange = function() {

                if (!valido()) return;

                const a = avaliacoes.find(
                    item => item.id === aval.value
                );

                aluno.replaceChildren(
                    new Option("Selecione o aluno", "")
                );

                confirmar.disabled = true;

                const disponiveis = a
                    ? alunos.filter(
                        item => item.turma_id === a.turma_id
                    )
                    : [];

                for (const item of disponiveis) {

                    aluno.add(
                        new Option(item.nome, item.id)
                    );

                }

                aluno.disabled = !disponiveis.length;

                status.textContent = !a
                    ? "Selecione a avaliação."
                    : disponiveis.length
                        ? "Selecione o aluno."
                        : "Nenhum aluno cadastrado nesta turma.";

            };

            aluno.onchange = function() {

                confirmar.disabled =
                    !valido() ||
                    !aval.value ||
                    !aluno.value;

            };

            confirmar.onclick = async function() {

                if (!valido() ||
                    salvandoCorrecaoOnline) return;

                const a = avaliacoes.find(
                    item => item.id === aval.value
                );

                const estudante = alunos.find(
                    item => item.id === aluno.value
                );

                if (!a ||
                    !estudante ||
                    estudante.turma_id !== a.turma_id) {

                    status.textContent =
                        "Selecione uma avaliação e um aluno da mesma turma.";

                    return;

                }

                confirmar.disabled = true;

                campos.hidden = true;

                await identificarManualCE(
                    JSON.stringify({

                        sistema: "CorrigeEdu",
                        modelo: 1,
                        layout: 2,
                        avaliacao: a.id,
                        aluno: estudante.id,
                        turma: a.turma_id

                    })
                );

            };

        } catch (erro) {

            if (valido()) {

                status.textContent =
                    "Erro ao carregar: " + erro.message;

            }

        } finally {

            if (painel.isConnected) {

                abrirManual.disabled = false;

            }

        }

    };

}

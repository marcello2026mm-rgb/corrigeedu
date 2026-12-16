
/* CorrigeEdu - Versão 2.1.2
   Desempenho e relatórios online */

let sessaoDesempenhoOnline = 0;

async function consultarDesempenhoOnline(
    tabela, campo, professorId
) {

    let registros = [];
    let inicio = 0;
    const limite = 500;

    while (true) {

        const {data, error} = await bancoSupabase
            .from(tabela)
            .select("*")
            .eq(campo, professorId)
            .order("id")
            .range(inicio, inicio + limite - 1);

        if (error) throw error;

        registros.push(...data);

        if (data.length < limite) break;

        inicio += limite;
    }

    return registros;
}

async function abrirDesempenhoOnline() {

    const professorId = professorConectado();

    if (!professorId) return;

    const sessao = ++sessaoDesempenhoOnline;

    pararCamera();

    document.querySelectorAll(".pagina")
        .forEach(p => p.classList.remove("ativa"));

    let tela = $("telaDesempenhoOnline");

    if (!tela) {

        tela = document.createElement("section");
        tela.id = "telaDesempenhoOnline";
        tela.className = "pagina";

        document.querySelector("main").append(tela);
    }

    tela.classList.add("ativa");

    tela.innerHTML = `
        <h2>📊 Desempenho online</h2>

        <p class="aviso">
            ☁️ Estatísticas integradas ao Supabase.
        </p>

        <div class="painel" id="statusDesempenhoOnline">
            Carregando dados...
        </div>

        <button class="btn" onclick="abrir('inicio')">
            ← Voltar ao início
        </button>
    `;

    try {

        const consultas = await Promise.all([

            consultarDesempenhoOnline(
                "professores", "id", professorId
            ),

            consultarDesempenhoOnline(
                "turmas", "professor_id", professorId
            ),

            consultarDesempenhoOnline(
                "alunos", "professor_id", professorId
            ),

            consultarDesempenhoOnline(
                "avaliacoes", "professor_id", professorId
            ),

            consultarDesempenhoOnline(
                "gabaritos", "professor_id", professorId
            ),

            consultarDesempenhoOnline(
                "resultados", "professor_id", professorId
            )

        ]);

        if (sessao !== sessaoDesempenhoOnline ||
            professorConectado() !== professorId ||
            !tela.classList.contains("ativa")) {
            return;
        }

        const perfil = consultas[0][0] || {};

        const dados = {

            professorId: professorId,

            perfil: perfil,

            turmas: consultas[1],

            alunos: consultas[2],

            avaliacoes: consultas[3],

            gabaritos: consultas[4],

            resultados: consultas[5]
        };

        mostrarPainelDesempenhoOnline(dados);

    } catch (erro) {

        if (sessao === sessaoDesempenhoOnline &&
            professorConectado() === professorId &&
            $("statusDesempenhoOnline")) {

            $("statusDesempenhoOnline").textContent =
                "Erro ao carregar dados: " + erro.message;
        }
    }
}

let dadosPainelOnline = null;
let relatorioAtualOnline = null;

function mostrarPainelDesempenhoOnline(dados) {

    dadosPainelOnline = dados;
    relatorioAtualOnline = null;

    $("telaDesempenhoOnline").innerHTML = `
        <h2>📊 Desempenho online</h2>

        <p class="aviso">
            ☁️ Dados consultados diretamente no Supabase.
        </p>

        <div class="painel">

            <label>Turma</label>

            <select id="turmaPainelOnline"
                onchange="filtrarPainelOnline()">
            </select>

            <label>Avaliação</label>

            <select id="avaliacaoPainelOnline"
                onchange="gerarPainelOnline()">
            </select>

        </div>

        <div id="conteudoPainelOnline"></div>

        <button class="btn"
            onclick="abrirDesempenhoOnline()">
            Atualizar dados
        </button>

        <button class="btn"
            onclick="abrir('inicio')">
            ← Voltar
        </button>
    `;

    const seletor = $("turmaPainelOnline");

    seletor.add(new Option("Selecione a turma", ""));

    dados.turmas.forEach(turma => {

        seletor.add(new Option(
            turma.nome + " - " + turma.ano,
            turma.id
        ));
    });

    if (dados.turmas.length === 1) {

        seletor.value = dados.turmas[0].id;
    }

    filtrarPainelOnline();
}

function filtrarPainelOnline() {

    const turmaId = $("turmaPainelOnline").value;
    const seletor = $("avaliacaoPainelOnline");

    seletor.replaceChildren();

    seletor.add(new Option(
        "Selecione a avaliação", ""
    ));

    const avaliacoesFiltradas =
        dadosPainelOnline.avaliacoes.filter(
            a => a.turma_id === turmaId
        );

    avaliacoesFiltradas.forEach(avaliacao => {

        seletor.add(new Option(
            avaliacao.nome,
            avaliacao.id
        ));
    });

    if (avaliacoesFiltradas.length === 1) {

        seletor.value = avaliacoesFiltradas[0].id;
    }

    gerarPainelOnline();
}

function escaparPainelOnline(valor) {

    const elemento = document.createElement("div");

    elemento.textContent = String(valor ?? "");

    return elemento.innerHTML;
}

function numeroPainelOnline(valor) {

    return Number(valor).toLocaleString("pt-BR", {
        minimumFractionDigits: 1,
        maximumFractionDigits: 2
    });
}

function indicadorPainelOnline(titulo, valor) {

    return `
        <div class="indicador-online">
            <small>${escaparPainelOnline(titulo)}</small>
            <strong>${escaparPainelOnline(valor)}</strong>
        </div>
    `;
}

function gerarPainelOnline() {

    const dados = dadosPainelOnline;

    const painel = $("conteudoPainelOnline");

    relatorioAtualOnline = null;

    if (!dados ||
        dados.professorId !== professorConectado()) {

        painel.textContent = "Sessão inválida.";
        return;
    }

    const turmaId = $("turmaPainelOnline").value;
    const avaliacaoId = $("avaliacaoPainelOnline").value;

    const turma = dados.turmas.find(
        t => t.id === turmaId
    );

    const avaliacao = dados.avaliacoes.find(
        a => a.id === avaliacaoId &&
             a.turma_id === turmaId
    );

    if (!turma || !avaliacao) {

        painel.textContent =
            "Selecione uma turma e uma avaliação.";

        return;
    }

    const alunosTurma = dados.alunos.filter(
        a => a.turma_id === turmaId
    );

    const idsAlunos = new Set(
        alunosTurma.map(a => a.id)
    );

    const gabarito = dados.gabaritos
        .filter(g => g.avaliacao_id === avaliacaoId)
        .sort((a,b) => a.numero - b.numero);

    const letras = "ABCDE".slice(
        0, Number(avaliacao.alternativas)
    );

    const quantidade = Number(avaliacao.quantidade);
    const valorTotal = Number(avaliacao.valor);

    if (gabarito.length !== quantidade ||
        gabarito.some((g,i) =>
            g.numero !== i + 1 ||
            !letras.includes(g.resposta)
        )) {

        painel.textContent =
            "Gabarito incompleto ou inválido.";

        return;
    }

    const respostasValidas = [
        ...letras, "BRANCO", "DUPLA"
    ];

    const resultadosAvaliacao = dados.resultados.filter(
        r => r.avaliacao_id === avaliacaoId &&
             r.turma_id === turmaId &&
             idsAlunos.has(r.aluno_id)
    );

    const corrigidos = [];
    let invalidos = 0;

    resultadosAvaliacao.forEach(r => {

        if (!Array.isArray(r.respostas) ||
            r.respostas.length !== quantidade ||
            r.respostas.some(
                resposta => !respostasValidas.includes(resposta)
            )) {

            invalidos++;
            return;
        }

        const acertos = r.respostas.filter(
            (resposta,i) =>
                resposta === gabarito[i].resposta
        ).length;

        const nota = Number(
            (acertos / quantidade * valorTotal).toFixed(2)
        );

        corrigidos.push({
            ...r,
            nota: nota,
            acertos: acertos
        });
    });

    const total = corrigidos.length;

    const notas = corrigidos.map(r => r.nota);

    const media = total
        ? notas.reduce((a,b) => a+b, 0) / total
        : 0;

    const mediaMinima = Number(
        dados.perfil.media_minima ?? 6
    );

    const limiteNota =
        mediaMinima / 10 * valorTotal;

    const acimaMedia = corrigidos.filter(
        r => r.nota >= limiteNota
    ).length;

    const abaixoMedia = total - acimaMedia;

    const percentual = total
        ? acimaMedia / total * 100
        : 0;

    const idsCorrigidos = new Set(
        corrigidos.map(r => r.aluno_id)
    );

    const pendentes = alunosTurma.filter(
        a => !idsCorrigidos.has(a.id)
    );

    const satisfatorio = Number(
        dados.perfil.percentual_satisfatorio ?? 70
    );

    const critico = Number(
        dados.perfil.percentual_critico ?? 50
    );

    const questoes = gabarito.map((g,i) => {

        const distribuicao = {};

        respostasValidas.forEach(letra => {
            distribuicao[letra] = 0;
        });

        corrigidos.forEach(r => {

            const resposta = r.respostas[i];

            distribuicao[resposta]++;
        });

        const acertos = distribuicao[g.resposta];

        const percentualQuestao = total
            ? acertos / total * 100
            : 0;

        return {
            numero: g.numero,
            correta: g.resposta,
            conteudo: g.conteudo || "",
            acertos: acertos,
            percentual: percentualQuestao,
            distribuicao: distribuicao
        };
    });

    const ranking = corrigidos
        .map(r => ({

            nome: alunosTurma.find(
                a => a.id === r.aluno_id
            )?.nome || "Aluno",

            nota: r.nota,
            acertos: r.acertos,

            situacao: r.nota >= limiteNota
                ? "Na média ou acima"
                : "Abaixo da média"

        }))
        .sort((a,b) =>
            b.nota - a.nota ||
            a.nome.localeCompare(b.nome, "pt-BR")
        );

    relatorioAtualOnline = {
        professorId: dados.professorId,
        perfil: dados.perfil,
        turma,
        avaliacao,
        questoes,
        ranking,
        pendentes,
        total,
        media,
        percentual,
        acimaMedia,
        abaixoMedia,
        limiteNota,
        invalidos,
        totalAlunos: alunosTurma.length
    };

    painel.innerHTML = `

        <div class="painel">

            <h3>${escaparPainelOnline(avaliacao.nome)}</h3>

            <p>${escaparPainelOnline(turma.nome)} —
            ${escaparPainelOnline(avaliacao.disciplina)}</p>

            <div class="grid">

                ${indicadorPainelOnline(
                    "Alunos", alunosTurma.length
                )}

                ${indicadorPainelOnline(
                    "Corrigidos", total
                )}

                ${indicadorPainelOnline(
                    "Média", total
                        ? numeroPainelOnline(media)
                        : "—"
                )}

                ${indicadorPainelOnline(
                    "Na média ou acima", acimaMedia
                )}

                ${indicadorPainelOnline(
                    "Abaixo da média", abaixoMedia
                )}

                ${indicadorPainelOnline(
                    "Pendentes", pendentes.length
                )}

                ${indicadorPainelOnline(
                    "Maior nota", total
                        ? numeroPainelOnline(Math.max(...notas))
                        : "—"
                )}

                ${indicadorPainelOnline(
                    "Menor nota", total
                        ? numeroPainelOnline(Math.min(...notas))
                        : "—"
                )}

            </div>

            <p>Média mínima nesta avaliação:
                ${numeroPainelOnline(limiteNota)}
            </p>

            <p>Percentual na média ou acima:
                ${total
                    ? numeroPainelOnline(percentual) + "%"
                    : "Sem resultados"}
            </p>

            ${invalidos
                ? `<p class="aviso">${invalidos}
                    resultado(s) inválido(s), não contabilizado(s).
                    </p>`
                : ""}

        </div>

        <div class="painel">

            <h3>📈 Análise por questão</h3>

            <div id="questoesPainelOnline"></div>

        </div>

        <div class="painel">

            <h3>🏆 Desempenho dos alunos</h3>

            <div id="rankingPainelOnline"></div>

        </div>

        <div class="painel">

            <h3>⏳ Correções pendentes</h3>

            <div id="pendentesPainelOnline"></div>

        </div>

        <div class="painel">

            <h3>📑 Exportar relatórios</h3>

            <button class="btn verde largo"
                onclick="exportarPainelOnlinePDF()">
                Baixar relatório PDF
            </button>

            <button class="btn largo"
                onclick="exportarPainelOnlineExcel()">
                Baixar planilha Excel
            </button>

        </div>
    `;

    $("questoesPainelOnline").innerHTML =
        questoes.map(q => {

            const cor = !total ? "#94a3b8" :
                q.percentual >= satisfatorio ? "#15803d" :
                q.percentual >= critico ? "#d97706" :
                "#dc2626";

            const distribuicao = Object.entries(
                q.distribuicao
            ).map(([letra,n]) =>
                letra + ": " + n
            ).join(" | ");

            return `
                <div class="registro">

                    <strong>Questão ${q.numero}</strong>

                    <small>
                        Gabarito: ${q.correta}
                        ${q.conteudo
                            ? " | " + escaparPainelOnline(q.conteudo)
                            : ""}
                    </small>

                    <div class="barra-painel-online">
                        <div style="
                            width:${q.percentual}%;
                            background:${cor}">
                        </div>
                    </div>

                    <strong>
                        ${total
                            ? numeroPainelOnline(q.percentual) + "%"
                            : "Sem resultados"}
                    </strong>

                    <small>${distribuicao}</small>

                </div>
            `;

        }).join("");

    $("rankingPainelOnline").innerHTML =
        ranking.length
            ? ranking.map((r,i) => `
                <div class="registro">
                    <strong>${i+1}. 
                        ${escaparPainelOnline(r.nome)}
                    </strong>

                    <p>Nota: ${numeroPainelOnline(r.nota)}</p>

                    <small>${r.situacao}</small>
                </div>
            `).join("")
            : "Nenhuma prova corrigida.";

    $("pendentesPainelOnline").innerHTML =
        pendentes.length
            ? pendentes.map(a => `
                <div class="registro">
                    ${escaparPainelOnline(a.nome)}
                </div>
            `).join("")
            : "Nenhuma correção pendente.";
}

function obterRelatorioPainelOnline() {

    if (!relatorioAtualOnline ||
        relatorioAtualOnline.professorId !==
            professorConectado()) {

        alert("Selecione uma avaliação.");
        return null;
    }

    return relatorioAtualOnline;
}

function exportarPainelOnlinePDF() {

    const r = obterRelatorioPainelOnline();

    if (!r) return;

    if (!window.jspdf?.jsPDF) {

        alert("Biblioteca de PDF indisponível.");
        return;
    }

    const {jsPDF} = window.jspdf;
    const doc = new jsPDF();

    if (typeof doc.autoTable !== "function") {

        alert("Biblioteca de tabelas indisponível.");
        return;
    }

    doc.setFontSize(17);
    doc.text("CorrigeEdu - Relatório de desempenho", 14, 18);

    doc.setFontSize(10);

    const cabecalho = [
        "Instituição: " + (r.perfil.instituicao || ""),
        "Professor: " + (r.perfil.nome || ""),
        "Turma: " + r.turma.nome,
        "Avaliação: " + r.avaliacao.nome,
        "Disciplina: " + r.avaliacao.disciplina
    ];

    const linhas = doc.splitTextToSize(
        cabecalho.join("\n"), 180
    );

    doc.text(linhas, 14, 28);

    doc.autoTable({

        startY: 32 + linhas.length * 5,

        head: [["Indicador", "Resultado"]],

        body: [
            ["Alunos", r.totalAlunos],
            ["Corrigidos", r.total],
            ["Média", r.total
                ? numeroPainelOnline(r.media)
                : "Sem resultados"],
            ["Na média ou acima", r.acimaMedia],
            ["Abaixo da média", r.abaixoMedia],
            ["Pendentes", r.pendentes.length],
            ["Resultados inválidos", r.invalidos]
        ],

        headStyles: {fillColor: [22,78,99]}
    });

    doc.autoTable({

        startY: doc.lastAutoTable.finalY + 10,

        head: [["Aluno", "Nota", "Situação"]],

        body: r.ranking.map(a => [
            a.nome,
            numeroPainelOnline(a.nota),
            a.situacao
        ]),

        headStyles: {fillColor: [22,78,99]}
    });

    doc.autoTable({

        startY: doc.lastAutoTable.finalY + 10,

        head: [[
            "Questão", "Gabarito", "Conteúdo", "Acertos"
        ]],

        body: r.questoes.map(q => [
            q.numero,
            q.correta,
            q.conteudo,
            r.total
                ? numeroPainelOnline(q.percentual) + "%"
                : "Sem resultados"
        ]),

        headStyles: {fillColor: [22,78,99]}
    });

    doc.autoTable({

        startY: doc.lastAutoTable.finalY + 10,

        head: [["Alunos com correção pendente"]],

        body: r.pendentes.map(a => [a.nome]),

        headStyles: {fillColor: [22,78,99]}
    });

    doc.save("CorrigeEdu-Desempenho.pdf");
}

function exportarPainelOnlineExcel() {

    const r = obterRelatorioPainelOnline();

    if (!r) return;

    if (!window.XLSX) {

        alert("Biblioteca Excel indisponível.");
        return;
    }

    const livro = XLSX.utils.book_new();

    function adicionarAba(nome, linhas) {

        XLSX.utils.book_append_sheet(
            livro,
            XLSX.utils.aoa_to_sheet(linhas),
            nome
        );
    }

    adicionarAba("Resumo", [

        ["Instituição", r.perfil.instituicao || ""],
        ["Professor", r.perfil.nome || ""],
        ["Turma", r.turma.nome],
        ["Avaliação", r.avaliacao.nome],
        ["Alunos", r.totalAlunos],
        ["Corrigidos", r.total],
        ["Média", r.total ? r.media : ""],
        ["Na média ou acima", r.acimaMedia],
        ["Abaixo da média", r.abaixoMedia],
        ["Pendentes", r.pendentes.length],
        ["Resultados inválidos", r.invalidos]
    ]);

    adicionarAba("Notas individuais", [

        ["Aluno", "Nota", "Acertos", "Situação"],

        ...r.ranking.map(a => [
            a.nome, a.nota, a.acertos, a.situacao
        ])
    ]);

    adicionarAba("Análise por questão", [

        ["Questão", "Gabarito", "Conteúdo",
         "Acertos", "Percentual"],

        ...r.questoes.map(q => [
            q.numero,
            q.correta,
            q.conteudo,
            q.acertos,
            r.total ? q.percentual : ""
        ])
    ]);

    adicionarAba("Distribuição", [

        ["Questão", "A", "B", "C", "D", "E",
         "Em branco", "Dupla"],

        ...r.questoes.map(q => [
            q.numero,
            q.distribuicao.A || 0,
            q.distribuicao.B || 0,
            q.distribuicao.C || 0,
            q.distribuicao.D || 0,
            q.distribuicao.E || 0,
            q.distribuicao.BRANCO || 0,
            q.distribuicao.DUPLA || 0
        ])
    ]);

    adicionarAba("Pendentes", [

        ["Aluno"],

        ...r.pendentes.map(a => [a.nome])
    ]);

    XLSX.writeFile(
        livro,
        "CorrigeEdu-Desempenho.xlsx"
    );
}

const estiloPainelOnline = document.createElement("style");

estiloPainelOnline.textContent = `
    .indicador-online {
        background: #f0f9ff;
        border: 1px solid #bae6fd;
        padding: 16px;
        border-radius: 12px;
    }

    .indicador-online small {
        display: block;
        color: #475569;
        margin-bottom: 8px;
    }

    .indicador-online strong {
        display: block;
        font-size: 25px;
        color: #164e63;
    }

    .barra-painel-online {
        background: #e2e8f0;
        height: 16px;
        border-radius: 8px;
        overflow: hidden;
        margin: 12px 0;
    }

    .barra-painel-online div {
        height: 100%;
        border-radius: 8px;
    }
`;

document.head.append(estiloPainelOnline);

const bloquearAntesDesempenhoOnline =
    bloquearAplicativo;

bloquearAplicativo = function () {

    sessaoDesempenhoOnline++;

    dadosPainelOnline = null;
    relatorioAtualOnline = null;

    $("telaDesempenhoOnline")?.remove();

    bloquearAntesDesempenhoOnline();
};

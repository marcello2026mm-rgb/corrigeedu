
const gerarDesempenhoOriginal = gerarDesempenho;

gerarDesempenho = function() {

    gerarDesempenhoOriginal();

    const painel = $("painelDesempenho");

    if (!painel || !$("rankingDesempenho")) return;

    const ferramentas = document.createElement("div");

    ferramentas.className = "painel ferramentas-relatorio";

    ferramentas.innerHTML = `

        <h3>📥 Exportar relatório</h3>

        <label>Nome da instituição</label>

        <input type="text" id="instituicaoRelatorio"
        placeholder="Nome da escola">

        <label>Professor(a)</label>

        <input type="text" id="professorRelatorio"
        placeholder="Nome do professor">

        <button class="btn verde largo"
        onclick="exportarRelatorioPDF()">

            📄 Gerar relatório PDF

        </button>

        <button class="btn verde largo"
        onclick="exportarRelatorioExcel()">

            📊 Exportar para Excel

        </button>

        <button class="btn largo"
        onclick="imprimirRelatorio()">

            🖨️ Imprimir relatório

        </button>

    `;

    painel.prepend(ferramentas);

    $("instituicaoRelatorio").value =
        localStorage.getItem("corrigeedu_instituicao") || "";

    $("professorRelatorio").value =
        localStorage.getItem("corrigeedu_professor") || "";

};

function obterDadosRelatorio() {

    const avaliacao = avaliacoes.find(

        a => a.id === $("avaliacaoDesempenho").value

    );

    if (!avaliacao) {

        alert("Selecione uma avaliação.");

        return null;

    }

    const turma = turmas.find(

        t => t.id === avaliacao.turmaId

    );

    const listaAlunos = alunos.filter(

        a => a.turmaId === avaliacao.turmaId

    );

    const ids = new Set(listaAlunos.map(a => a.id));

    const mapa = new Map();

    resultados.filter(

        r => r.avaliacaoId === avaliacao.id &&
        ids.has(r.alunoId)

    ).forEach(r => {

        const anterior = mapa.get(r.alunoId);

        if (!anterior ||
            String(r.data) >= String(anterior.data)) {

            mapa.set(r.alunoId, r);

        }

    });

    const corrigidos = [...mapa.values()];

    if (!corrigidos.length) {

        alert("Não existem resultados salvos.");

        return null;

    }

    const pendentes = listaAlunos.filter(

        a => !mapa.has(a.id)

    );

    const instituicao =
        $("instituicaoRelatorio").value.trim();

    const professor =
        $("professorRelatorio").value.trim();

    localStorage.setItem(
        "corrigeedu_instituicao", instituicao
    );

    localStorage.setItem(
        "corrigeedu_professor", professor
    );

    const notas = corrigidos.map(r => Number(r.nota));

    const media = notas.reduce(

        (soma, nota) => soma + nota, 0

    ) / notas.length;

    const questoes =
        window.dadosQuestoesDesempenho || [];

    return {

        avaliacao,
        turma,
        listaAlunos,
        corrigidos,
        pendentes,
        instituicao,
        professor,
        questoes,
        media,
        maior: Math.max(...notas),
        menor: Math.min(...notas),
        data: new Date().toLocaleDateString("pt-BR")

    };

}

function nomeAlunoRelatorio(id) {

    return alunos.find(a => a.id === id)?.nome ||
        "Aluno não encontrado";

}

function nomeArquivoRelatorio(dados) {

    return (

        "CorrigeEdu_" +
        (dados.turma?.nome || "Turma") +
        "_" +
        dados.avaliacao.nome

    ).replace(/[^\p{L}\p{N}_-]+/gu, "_");

}

function exportarRelatorioPDF() {

    const d = obterDadosRelatorio();

    if (!d) return;

    if (!window.jspdf) {

        alert("A biblioteca PDF não foi carregada.");

        return;

    }

    const { jsPDF } = window.jspdf;

    const pdf = new jsPDF("p", "mm", "a4");

    if (typeof pdf.autoTable !== "function") {

        alert("A biblioteca de tabelas não foi carregada.");

        return;

    }

    pdf.setFillColor(22, 78, 99);

    pdf.rect(0, 0, 210, 32, "F");

    pdf.setTextColor(255, 255, 255);

    pdf.setFontSize(22);

    pdf.text("CorrigeEdu", 15, 13);

    pdf.setFontSize(12);

    pdf.text("Relatório de desempenho pedagógico", 15, 23);

    pdf.setTextColor(30, 41, 59);

    pdf.setFontSize(10);

    let y = 41;

    const identificacao = [

        "Instituição: " + (d.instituicao || "Não informada"),

        "Professor(a): " + (d.professor || "Não informado"),

        "Turma: " + (d.turma?.nome || ""),

        "Disciplina: " + d.avaliacao.disciplina,

        "Avaliação: " + d.avaliacao.nome,

        "Data de emissão: " + d.data

    ];

    identificacao.forEach(linha => {

        const linhas = pdf.splitTextToSize(linha, 180);

        pdf.text(linhas, 15, y);

        y += linhas.length * 5 + 2;

    });

    pdf.autoTable({

        startY: y + 3,

        head: [["Indicador", "Resultado"]],

        body: [

            ["Alunos cadastrados", d.listaAlunos.length],

            ["Avaliações corrigidas", d.corrigidos.length],

            ["Avaliações pendentes", d.pendentes.length],

            ["Média dos corrigidos", d.media.toFixed(2)],

            ["Maior nota", d.maior.toFixed(2)],

            ["Menor nota", d.menor.toFixed(2)],

            ["Valor da avaliação", d.avaliacao.valor]

        ],

        theme: "striped",

        headStyles: {

            fillColor: [22, 78, 99]

        }

    });

    function tituloSecao(titulo) {

        let posicao = pdf.lastAutoTable.finalY + 12;

        if (posicao > 255) {

            pdf.addPage();

            posicao = 20;

        }

        pdf.setFontSize(13);

        pdf.setTextColor(22, 78, 99);

        pdf.text(titulo, 14, posicao);

        return posicao + 5;

    }

    const ranking = [...d.corrigidos].sort(

        (a,b) => Number(b.nota) - Number(a.nota)

    );

    pdf.autoTable({

        startY: tituloSecao("Notas individuais"),

        head: [[

            "Aluno", "Acertos", "Erros",
            "Branco", "Dupla", "Nota"

        ]],

        body: ranking.map(r => [

            nomeAlunoRelatorio(r.alunoId),

            r.acertos,

            r.erros,

            r.brancos,

            r.duplas,

            Number(r.nota).toFixed(2)

        ]),

        styles: {fontSize: 9},

        headStyles: {fillColor: [22, 78, 99]}

    });

    pdf.autoTable({

        startY: tituloSecao("Desempenho por questão"),

        head: [[

            "Questão",
            "Gabarito",
            "Acertos",
            "Percentual",
            "Conteúdo / habilidade"

        ]],

        body: d.questoes.map(q => [

            q.numero,

            q.correta,

            q.acertos,

            q.percentual + "%",

            q.conteudo || "Não informado"

        ]),

        styles: {fontSize: 9},

        headStyles: {fillColor: [22, 78, 99]},

        didParseCell: function(info) {

            if (info.section === "body" &&
                info.column.index === 3) {

                const percentual = parseFloat(
                    info.cell.raw
                );

                if (percentual < 50) {

                    info.cell.styles.textColor =
                        [185, 28, 28];

                } else if (percentual >= 70) {

                    info.cell.styles.textColor =
                        [21, 128, 61];

                }

            }

        }

    });

    pdf.autoTable({

        startY: tituloSecao("Questões que precisam de atenção"),

        head: [["Questão", "Acertos", "Conteúdo"]],

        body: d.questoes.filter(

            q => q.percentual < 50

        ).map(q => [

            q.numero,

            q.percentual + "%",

            q.conteudo || "Não informado"

        ]).concat(

            d.questoes.some(q => q.percentual < 50)

                ? []

                : [["-", "-", "Nenhuma abaixo de 50%"]]

        ),

        headStyles: {fillColor: [180, 83, 9]}

    });

    pdf.autoTable({

        startY: tituloSecao("Avaliações pendentes"),

        head: [["Aluno", "Situação"]],

        body: d.pendentes.length

            ? d.pendentes.map(a => [

                a.nome, "Pendente"

            ])

            : [["Todos os alunos", "Corrigidos"]],

        headStyles: {fillColor: [22, 78, 99]}

    });

    const paginas = pdf.getNumberOfPages();

    for (let i = 1; i <= paginas; i++) {

        pdf.setPage(i);

        pdf.setFontSize(8);

        pdf.setTextColor(100, 116, 139);

        pdf.text(

            "CorrigeEdu - Relatório de uso pedagógico",

            14, 290

        );

        pdf.text(

            i + " / " + paginas,

            196, 290,

            {align: "right"}

        );

    }

    pdf.save(nomeArquivoRelatorio(d) + ".pdf");

}

function exportarRelatorioExcel() {

    const d = obterDadosRelatorio();

    if (!d) return;

    if (!window.XLSX) {

        alert("A biblioteca Excel não foi carregada.");

        return;

    }

    const arquivo = XLSX.utils.book_new();

    function adicionarAba(nome, linhas, larguras) {

        const aba = XLSX.utils.aoa_to_sheet(linhas);

        aba["!cols"] = larguras.map(

            largura => ({wch: largura})

        );

        XLSX.utils.book_append_sheet(

            arquivo, aba, nome

        );

    }

    adicionarAba("Resumo", [

        ["CORRIGEEDU - RELATÓRIO PEDAGÓGICO"],

        ["Instituição", d.instituicao],

        ["Professor", d.professor],

        ["Turma", d.turma?.nome || ""],

        ["Disciplina", d.avaliacao.disciplina],

        ["Avaliação", d.avaliacao.nome],

        ["Data de emissão", d.data],

        [],

        ["Indicador", "Resultado"],

        ["Alunos cadastrados", d.listaAlunos.length],

        ["Corrigidos", d.corrigidos.length],

        ["Pendentes", d.pendentes.length],

        ["Média", Number(d.media.toFixed(2))],

        ["Maior nota", d.maior],

        ["Menor nota", d.menor],

        ["Valor da avaliação", d.avaliacao.valor]

    ], [45, 35]);

    adicionarAba("Notas individuais", [

        [

            "Aluno", "Acertos", "Erros",

            "Em branco", "Duplas", "Nota"

        ],

        ...[...d.corrigidos].sort(

            (a,b) => Number(b.nota) - Number(a.nota)

        ).map(r => [

            nomeAlunoRelatorio(r.alunoId),

            r.acertos,

            r.erros,

            r.brancos,

            r.duplas,

            Number(r.nota)

        ])

    ], [40, 12, 12, 14, 12, 12]);

    adicionarAba("Análise por questão", [

        [

            "Questão", "Gabarito", "Acertos",

            "Total", "% de acertos",

            "Conteúdo ou habilidade"

        ],

        ...d.questoes.map(q => [

            q.numero,

            q.correta,

            q.acertos,

            q.total,

            q.percentual / 100,

            q.conteudo

        ])

    ], [12, 12, 12, 12, 18, 50]);

    const abaQuestoes = arquivo.Sheets["Análise por questão"];

    for (let i = 2; i <= d.questoes.length + 1; i++) {

        if (abaQuestoes["E" + i]) {

            abaQuestoes["E" + i].z = "0.0%";

        }

    }

    const letras = "ABCDE".slice(

        0, d.avaliacao.alternativas

    ).split("");

    adicionarAba("Distribuição de respostas", [

        ["Questão", ...letras, "Branco", "Dupla"],

        ...d.questoes.map(q => [

            q.numero,

            ...letras.map(

                letra => q.distribuicao[letra] || 0

            ),

            q.distribuicao.BRANCO || 0,

            q.distribuicao.DUPLA || 0

        ])

    ], [14, ...letras.map(() => 10), 12, 12]);

    const numeros = Array.from(

        {length: d.avaliacao.quantidade},

        (_,i) => "Q" + (i + 1)

    );

    adicionarAba("Respostas individuais", [

        ["Aluno", ...numeros],

        ...d.corrigidos.map(r => [

            nomeAlunoRelatorio(r.alunoId),

            ...r.respostas

        ])

    ], [40, ...numeros.map(() => 10)]);

    adicionarAba("Questões críticas", [

        ["Questão", "% de acertos", "Conteúdo"],

        ...d.questoes.filter(

            q => q.percentual < 50

        ).map(q => [

            q.numero,

            q.percentual / 100,

            q.conteudo

        ])

    ], [14, 20, 55]);

    const abaCriticas = arquivo.Sheets["Questões críticas"];

    const totalCriticas = d.questoes.filter(

        q => q.percentual < 50

    ).length;

    for (let i = 2; i <= totalCriticas + 1; i++) {

        if (abaCriticas["B" + i]) {

            abaCriticas["B" + i].z = "0.0%";

        }

    }

    adicionarAba("Pendentes", [

        ["Aluno", "Situação"],

        ...d.pendentes.map(a => [

            a.nome, "Pendente"

        ])

    ], [40, 20]);

    XLSX.writeFile(

        arquivo,

        nomeArquivoRelatorio(d) + ".xlsx"

    );

}

function imprimirRelatorio() {

    const d = obterDadosRelatorio();

    if (!d) return;

    const painel = $("painelDesempenho");

    const cabecalho = document.createElement("div");

    cabecalho.className = "cabecalho-relatorio-impressao";

    cabecalho.innerHTML = `

        <h1>CorrigeEdu</h1>

        <h2>Relatório de desempenho pedagógico</h2>

        <p>Instituição: ${textoSeguro(d.instituicao)}</p>

        <p>Professor(a): ${textoSeguro(d.professor)}</p>

        <p>Turma: ${textoSeguro(d.turma?.nome || "")}</p>

        <p>Data de emissão: ${d.data}</p>

    `;

    painel.prepend(cabecalho);

    document.body.classList.add("imprimindo-relatorio");

    try {

        window.print();

    } finally {

        document.body.classList.remove(
            "imprimindo-relatorio"
        );

        cabecalho.remove();

    }

}

const estiloRelatorios = document.createElement("style");

estiloRelatorios.textContent = `

.ferramentas-relatorio input {

    width: 100%;
    box-sizing: border-box;
    margin: 8px 0 14px;
    padding: 12px;
    border: 1px solid #cbd5e1;
    border-radius: 8px;

}

.ferramentas-relatorio button {

    margin-top: 8px;

}

.cabecalho-relatorio-impressao {

    display: none;

}

@media print {

    body.imprimindo-relatorio {

        background: white !important;
        color: black !important;

        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;

    }

    body.imprimindo-relatorio header,
    body.imprimindo-relatorio nav,
    body.imprimindo-relatorio footer,
    body.imprimindo-relatorio button,
    body.imprimindo-relatorio .ferramentas-relatorio {

        display: none !important;

    }

    body.imprimindo-relatorio .pagina {

        display: none !important;

    }

    body.imprimindo-relatorio #telaDesempenho {

        display: block !important;

    }

    body.imprimindo-relatorio
    #telaDesempenho > .painel {

        display: none !important;

    }

    body.imprimindo-relatorio
    .cabecalho-relatorio-impressao {

        display: block !important;

        border-bottom: 2px solid #164e63;

        margin-bottom: 20px;

    }

    body.imprimindo-relatorio main {

        width: 100% !important;
        max-width: none !important;
        margin: 0 !important;
        padding: 0 !important;

    }

    body.imprimindo-relatorio .painel {

        box-shadow: none !important;

    }

    body.imprimindo-relatorio .indicador-desempenho,
    body.imprimindo-relatorio .linha-desempenho,
    body.imprimindo-relatorio .questao-dificil,
    body.imprimindo-relatorio tr {

        break-inside: avoid;

    }

}

`;

document.head.appendChild(estiloRelatorios);

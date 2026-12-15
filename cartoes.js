
function abrirCartoes() {

    document.querySelectorAll(".pagina").forEach(
        p => p.classList.remove("ativa")
    );

    let tela = $("telaCartoes");

    if (!tela) {
        tela = document.createElement("section");
        tela.id = "telaCartoes";
        tela.className = "pagina";
        document.querySelector("main").appendChild(tela);
    }

    tela.classList.add("ativa");

    tela.innerHTML = `
        <h2>📄 Cartões-resposta</h2>

        <div class="painel">

            <label>Selecione a avaliação</label>
            <select id="avaliacaoCartao"
            onchange="atualizarAlunosCartao()">
            </select>

            <label>Selecione os alunos</label>
            <select id="alunoCartao"></select>

            <p class="aviso" id="infoCartao">
                Selecione uma avaliação.
            </p>

            <button class="btn verde largo"
            onclick="gerarCartoes()">
                Gerar cartões-resposta
            </button>

            <button class="btn largo"
            onclick="imprimirCartoes()">
                Imprimir / Salvar PDF
            </button>

        </div>

        <div id="areaCartoes"></div>

        <button class="btn"
        onclick="abrir('inicio')">
            ← Voltar ao início
        </button>
    `;

    const seletor = $("avaliacaoCartao");

    seletor.add(
        new Option("Selecione uma avaliação", "")
    );

    avaliacoes.forEach(a => {

        const turma = turmas.find(
            t => t.id === a.turmaId
        );

        if (!turma) return;

        seletor.add(new Option(
            a.nome + " - " +
            a.disciplina + " - " +
            turma.nome,
            a.id
        ));
    });

    atualizarAlunosCartao();

    window.scrollTo(0, 0);
}

function atualizarAlunosCartao() {

    const id = $("avaliacaoCartao").value;

    const avaliacao = avaliacoes.find(
        a => a.id === id
    );

    const campo = $("alunoCartao");

    campo.replaceChildren();

    $("areaCartoes").replaceChildren();

    if (!avaliacao) {

        campo.add(new Option(
            "Selecione uma avaliação", ""
        ));

        $("infoCartao").textContent =
            "Selecione uma avaliação.";

        return;
    }

    const lista = alunos.filter(
        a => a.turmaId === avaliacao.turmaId
    ).sort((a,b) =>
        a.nome.localeCompare(b.nome,"pt-BR")
    );

    campo.add(new Option(
        "Todos os alunos da turma", "todos"
    ));

    lista.forEach(a => {

        campo.add(new Option(a.nome, a.id));

    });

    $("infoCartao").textContent =
        lista.length + " aluno(s) | " +
        avaliacao.quantidade + " questões | " +
        avaliacao.alternativas + " alternativas";
}

function textoSeguro(valor) {

    const div = document.createElement("div");

    div.textContent = String(valor ?? "");

    return div.innerHTML;
}

function gerarCartoes() {

    const avaliacao = avaliacoes.find(
        a => a.id === $("avaliacaoCartao").value
    );

    if (!avaliacao) {

        alert("Selecione uma avaliação.");
        return;
    }

    if (typeof QRCode === "undefined") {

        alert("Biblioteca de QR Code não carregada.");
        return;
    }

    const turma = turmas.find(
        t => t.id === avaliacao.turmaId
    );

    if (!turma) {

        alert("Turma não encontrada.");
        return;
    }

    const alunoId = $("alunoCartao").value;

    const selecionados = alunos.filter(a =>
        a.turmaId === turma.id &&
        (alunoId === "todos" || a.id === alunoId)
    ).sort((a,b) =>
        a.nome.localeCompare(b.nome,"pt-BR")
    );

    if (!selecionados.length) {

        alert("Nenhum aluno encontrado.");
        return;
    }

    const area = $("areaCartoes");

    area.replaceChildren();

    selecionados.forEach(aluno => {

        const cartao = criarCartaoResposta(
            avaliacao, turma, aluno
        );

        area.appendChild(cartao);

    });

    alert(
        selecionados.length +
        " cartão(ões) gerado(s)!"
    );
}

function criarCartaoResposta(avaliacao, turma, aluno) {

    const cartao = document.createElement("article");

    cartao.className = "cartao-resposta";

    const letras = ["A","B","C","D","E"]
        .slice(0, avaliacao.alternativas);

    let questoes = "";

    const colunas = Math.ceil(
        avaliacao.quantidade / 30
    );

    for (let coluna = 0; coluna < colunas; coluna++) {

        questoes += `
            <div class="coluna-respostas">
                <div class="linha-resposta">
                    <span class="numero-questao"></span>
                    ${letras.map(l =>
                        `<span class="letra">${l}</span>`
                    ).join("")}
                </div>
        `;

        const inicio = coluna * 30 + 1;

        const fim = Math.min(
            inicio + 29,
            avaliacao.quantidade
        );

        for (let i = inicio; i <= fim; i++) {

            questoes += `
                <div class="linha-resposta">

                    <span class="numero-questao">
                        ${String(i).padStart(2,"0")}
                    </span>

                    ${letras.map(l => `
                        <span class="bolha"
                        data-questao="${i}"
                        data-alternativa="${l}">
                        </span>
                    `).join("")}

                </div>
            `;
        }

        questoes += "</div>";
    }

    cartao.innerHTML = `

        <div class="marcas">
            <span class="marca"></span>
            <strong>CorrigeEdu</strong>
            <span class="marca"></span>
        </div>

        <h2 class="titulo-cartao">
            CARTÃO-RESPOSTA
        </h2>

        <div class="identificacao-cartao">

            <div class="dados-cartao">

                <p><b>Aluno:</b>
                    ${textoSeguro(aluno.nome)}
                </p>

                <p><b>Turma:</b>
                    ${textoSeguro(turma.nome)}
                </p>

                <p><b>Disciplina:</b>
                    ${textoSeguro(avaliacao.disciplina)}
                </p>

                <p><b>Avaliação:</b>
                    ${textoSeguro(avaliacao.nome)}
                </p>

                <p><b>Data:</b>
                    ${textoSeguro(
                        avaliacao.data
                        .split("-").reverse().join("/")
                    )}
                </p>

            </div>

            <div class="qr-cartao"></div>

        </div>

        <div class="instrucoes-cartao">

            Preencha completamente apenas uma
            alternativa por questão, utilizando
            caneta azul ou preta.

            Não dobre, rasgue ou rasure o cartão.

        </div>

        <div class="grade-respostas"
        style="grid-template-columns:
        repeat(${colunas},minmax(0,1fr))">

            ${questoes}

        </div>

        <p class="assinatura-cartao">
            Assinatura: ___________________________
        </p>

        <div class="marcas">
            <span class="marca"></span>
            <small>CorrigeEdu • Modelo 01</small>
            <span class="marca"></span>
        </div>
    `;

    const dadosQR = JSON.stringify({
        sistema: "CorrigeEdu",
        modelo: 1,
        avaliacao: avaliacao.id,
        aluno: aluno.id,
        turma: turma.id
    });

    new QRCode(
        cartao.querySelector(".qr-cartao"),
        {
            text: dadosQR,
            width: 128,
            height: 128,
            colorDark: "#000000",
            colorLight: "#ffffff",
            correctLevel: QRCode.CorrectLevel.M
        }
    );

    return cartao;
}

function imprimirCartoes() {

    if (!$("areaCartoes").children.length) {

        alert("Gere os cartões primeiro.");
        return;
    }

    document.body.classList.add("imprimindo-cartoes");

    try {

        window.print();

    } finally {

        document.body.classList.remove(
            "imprimindo-cartoes"
        );

    }
}

const estiloCartoes = document.createElement("style");

estiloCartoes.textContent = `

.cartao-resposta {
    background: white;
    color: black;
    padding: 15px;
    margin: 20px 0;
    border: 1px solid #cbd5e1;
    border-radius: 8px;
}

.marcas {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
}

.marca {
    width: 5mm;
    height: 5mm;
    background: black;
    display: inline-block;
    flex-shrink: 0;
}

.titulo-cartao {
    text-align: center;
    font-size: 19px;
}

.identificacao-cartao {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    border-bottom: 1px solid black;
    padding-bottom: 10px;
}

.dados-cartao {
    flex: 1;
    min-width: 0;
    overflow-wrap: anywhere;
}

.dados-cartao p {
    font-size: 12px;
    margin: 6px 0;
}

.qr-cartao {
    padding: 10px;
    background: white;
    flex-shrink: 0;
}

.qr-cartao img,
.qr-cartao canvas {
    width: 105px;
    height: 105px;
}

.instrucoes-cartao {
    font-size: 11px;
    text-align: center;
    margin: 12px 0;
    line-height: 1.5;
}

.grade-respostas {
    display: grid;
    gap: 8px;
    overflow-x: auto;
}

.coluna-respostas {
    min-width: 150px;
}

.linha-resposta {
    display: flex;
    align-items: center;
    justify-content: space-evenly;
    gap: 3px;
    height: 6mm;
}

.numero-questao {
    width: 22px;
    font-size: 11px;
    font-weight: bold;
    flex-shrink: 0;
}

.letra {
    width: 4mm;
    text-align: center;
    font-size: 11px;
    font-weight: bold;
}

.bolha {
    width: 4mm;
    height: 4mm;
    border: 1px solid black;
    border-radius: 50%;
    display: inline-block;
    flex-shrink: 0;
}

.assinatura-cartao {
    font-size: 12px;
    margin-top: 18px;
}

@page {
    size: A4 portrait;
    margin: 10mm;
}

@media print {

    body.imprimindo-cartoes {
        background: white;
        margin: 0;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
    }

    body.imprimindo-cartoes header,
    body.imprimindo-cartoes nav,
    body.imprimindo-cartoes main > :not(#telaCartoes),
    body.imprimindo-cartoes #telaCartoes > :not(#areaCartoes) {
        display: none !important;
    }

    body.imprimindo-cartoes main {
        max-width: none;
        width: 100%;
        margin: 0;
        padding: 0;
    }

    body.imprimindo-cartoes #telaCartoes,
    body.imprimindo-cartoes #areaCartoes {
        display: block !important;
    }

    .cartao-resposta {
        border: none;
        border-radius: 0;
        padding: 0;
        margin: 0;
        width: 100%;
        break-inside: avoid;
        break-after: page;
    }

    .cartao-resposta:last-child {
        break-after: auto;
    }

    .grade-respostas {
        overflow: visible;
        gap: 5mm;
    }

    .coluna-respostas {
        min-width: 0;
    }

    .qr-cartao img,
    .qr-cartao canvas {
        width: 30mm;
        height: 30mm;
    }

    .linha-resposta {
        height: 5.5mm;
    }

}

`;

document.head.appendChild(estiloCartoes);

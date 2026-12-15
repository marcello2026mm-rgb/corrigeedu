
function abrirDesempenho() {

    document.querySelectorAll(".pagina")
        .forEach(p => p.classList.remove("ativa"));

    let tela = $("telaDesempenho");

    if (!tela) {

        tela = document.createElement("section");
        tela.id = "telaDesempenho";
        tela.className = "pagina";

        document.querySelector("main").appendChild(tela);

    }

    tela.classList.add("ativa");

    tela.innerHTML = `

        <h2>📊 Desempenho pedagógico</h2>

        <div class="painel">

            <label>Selecione a turma</label>

            <select id="turmaDesempenho"
            onchange="filtrarAvaliacoesDesempenho()">
            </select>

            <label>Selecione a avaliação</label>

            <select id="avaliacaoDesempenho"
            onchange="gerarDesempenho()">
            </select>

        </div>

        <div id="painelDesempenho"></div>

        <button class="btn largo"
        onclick="abrir('inicio')">
            Voltar ao início
        </button>

    `;

    const seletor = $("turmaDesempenho");

    seletor.add(new Option(
        "Selecione uma turma", ""
    ));

    turmas.forEach(turma => {

        seletor.add(new Option(
            turma.nome + " - " + turma.ano,
            turma.id
        ));

    });

    if (turmas.length === 1) {

        seletor.value = turmas[0].id;

    }

    filtrarAvaliacoesDesempenho();

}

function filtrarAvaliacoesDesempenho() {

    const turmaId = $("turmaDesempenho").value;

    const seletor = $("avaliacaoDesempenho");

    seletor.replaceChildren();

    seletor.add(new Option(
        "Selecione uma avaliação", ""
    ));

    const lista = avaliacoes.filter(
        a => a.turmaId === turmaId
    );

    lista.forEach(a => {

        seletor.add(new Option(
            a.disciplina + " - " + a.nome,
            a.id
        ));

    });

    if (lista.length === 1) {

        seletor.value = lista[0].id;

    }

    gerarDesempenho();

}

function percentualDesempenho(valor, total) {

    return total > 0
        ? Math.round(valor / total * 1000) / 10
        : 0;

}

function formatarDesempenho(valor) {

    return Number(valor).toLocaleString("pt-BR", {

        minimumFractionDigits: 1,
        maximumFractionDigits: 2

    });

}

function indicadorDesempenho(titulo, valor) {

    return `

        <div class="indicador-desempenho">

            <span>${textoSeguro(titulo)}</span>

            <strong>${textoSeguro(String(valor))}</strong>

        </div>

    `;

}

function gerarDesempenho() {

    const painel = $("painelDesempenho");

    const avaliacao = avaliacoes.find(

        a => a.id === $("avaliacaoDesempenho").value

    );

    if (!avaliacao) {

        painel.innerHTML = `

            <div class="aviso">
                Selecione uma turma e uma avaliação.
            </div>

        `;

        return;

    }

    const turmaAlunos = alunos.filter(

        a => a.turmaId === avaliacao.turmaId

    );

    const idsAlunos = new Set(
        turmaAlunos.map(a => a.id)
    );

    const registros = resultados.filter(

        r => r.avaliacaoId === avaliacao.id &&
        idsAlunos.has(r.alunoId)

    );

    const registrosUnicos = new Map();

    registros.forEach(r => {

        const anterior = registrosUnicos.get(r.alunoId);

        if (!anterior ||
            String(r.data) >= String(anterior.data)) {

            registrosUnicos.set(r.alunoId, r);

        }

    });

    const corrigidos = [...registrosUnicos.values()];

    const validos = corrigidos.filter(r =>

        Array.isArray(r.respostas) &&
        r.respostas.length === avaliacao.quantidade &&
        r.respostas.every(resposta =>
            "ABCDE".slice(0, avaliacao.alternativas)
                .split("").includes(resposta) ||
            resposta === "BRANCO" ||
            resposta === "DUPLA"
        )

    );

    if (validos.length !== corrigidos.length) {

        painel.innerHTML = `

            <div class="aviso">
                Existem resultados incompatíveis com
                o modelo atual da avaliação.
                Confira as correções antes de gerar
                as estatísticas.
            </div>

        `;

        return;

    }

    const quantidade = validos.length;

    const pendentes = turmaAlunos.filter(

        a => !registrosUnicos.has(a.id)

    );

    if (!quantidade) {

        painel.innerHTML = `

            <div class="indicadores-desempenho">

                ${indicadorDesempenho(
                    "Alunos cadastrados",
                    turmaAlunos.length
                )}

                ${indicadorDesempenho(
                    "Avaliações corrigidas", 0
                )}

                ${indicadorDesempenho(
                    "Pendentes", pendentes.length
                )}

            </div>

            <div class="aviso">
                Ainda não existem resultados salvos
                para esta avaliação.
            </div>

        `;

        return;

    }

    const notas = validos.map(r => Number(r.nota));

    const media = notas.reduce(
        (soma, nota) => soma + nota, 0
    ) / quantidade;

    const maior = Math.max(...notas);
    const menor = Math.min(...notas);

    const totalQuestoes =
        quantidade * avaliacao.quantidade;

    const totalAcertos = validos.reduce(

        (soma, r) => soma + Number(r.acertos || 0), 0

    );

    const totalBrancos = validos.reduce(

        (soma, r) => soma + Number(r.brancos || 0), 0

    );

    const totalDuplas = validos.reduce(

        (soma, r) => soma + Number(r.duplas || 0), 0

    );

    const totalErros =
        totalQuestoes -
        totalAcertos -
        totalBrancos -
        totalDuplas;

    const pAcertos = percentualDesempenho(
        totalAcertos, totalQuestoes
    );

    const pErros = percentualDesempenho(
        totalErros, totalQuestoes
    );

    const pBrancos = percentualDesempenho(
        totalBrancos, totalQuestoes
    );

    const pDuplas = percentualDesempenho(
        totalDuplas, totalQuestoes
    );

    painel.innerHTML = `

        <div class="painel">

            <h3>${textoSeguro(avaliacao.nome)}</h3>

            <p>
                ${textoSeguro(avaliacao.disciplina)}
            </p>

        </div>

        <div class="indicadores-desempenho">

            ${indicadorDesempenho(
                "Alunos cadastrados",
                turmaAlunos.length
            )}

            ${indicadorDesempenho(
                "Avaliações corrigidas", quantidade
            )}

            ${indicadorDesempenho(
                "Pendentes", pendentes.length
            )}

            ${indicadorDesempenho(
                "Média da turma",
                formatarDesempenho(media)
            )}

            ${indicadorDesempenho(
                "Maior nota",
                formatarDesempenho(maior)
            )}

            ${indicadorDesempenho(
                "Menor nota",
                formatarDesempenho(menor)
            )}

        </div>

        <div class="painel">

            <h3>Desempenho geral</h3>

            <div class="grafico-desempenho"
            style="background:conic-gradient(

                #16a34a 0% ${pAcertos}%,

                #dc2626 ${pAcertos}%
                ${pAcertos + pErros}%,

                #94a3b8 ${pAcertos + pErros}%
                ${pAcertos + pErros + pBrancos}%,

                #f59e0b
                ${pAcertos + pErros + pBrancos}%
                100%

            )">

                <div class="centro-grafico">

                    <strong>
                        ${formatarDesempenho(pAcertos)}%
                    </strong>

                    <small>Acertos</small>

                </div>

            </div>

            <p>🟢 Acertos:
                ${totalAcertos} (${pAcertos}%)
            </p>

            <p>🔴 Erros:
                ${totalErros} (${pErros}%)
            </p>

            <p>⚪ Em branco:
                ${totalBrancos} (${pBrancos}%)
            </p>

            <p>🟠 Marcações duplas:
                ${totalDuplas} (${pDuplas}%)
            </p>

        </div>

        <div class="painel">

            <h3>Acertos por questão</h3>

            <div id="graficoQuestoes"></div>

        </div>

        <div class="painel">

            <h3>🔎 Análise individual das questões</h3>

            <select id="questaoDesempenho"
            onchange="detalharQuestaoDesempenho()">
            </select>

            <div id="detalhesQuestao"></div>

        </div>

        <div class="painel">

            <h3>⚠️ Questões que precisam de atenção</h3>

            <div id="questoesDificeis"></div>

        </div>

        <div class="painel">

            <h3>Notas individuais</h3>

            <div id="rankingDesempenho"></div>

        </div>

        <div class="painel">

            <h3>Avaliações pendentes</h3>

            <div id="pendentesDesempenho"></div>

        </div>

    `;

    const estatisticas = [];

    avaliacao.questoes.forEach((q, i) => {

        const distribuicao = {};

        "ABCDE".slice(0, avaliacao.alternativas)
            .split("").forEach(letra => {

                distribuicao[letra] = 0;

            });

        distribuicao.BRANCO = 0;
        distribuicao.DUPLA = 0;

        validos.forEach(r => {

            const resposta = r.respostas[i];

            if (Object.hasOwn(
                distribuicao, resposta
            )) {

                distribuicao[resposta]++;

            }

        });

        const acertos = distribuicao[q.resposta] || 0;

        estatisticas.push({

            numero: i + 1,
            correta: q.resposta,
            conteudo: q.conteudo || "",
            distribuicao,
            acertos,
            total: quantidade,
            percentual: percentualDesempenho(
                acertos, quantidade
            )

        });

    });

    window.dadosQuestoesDesempenho = estatisticas;

    const grafico = $("graficoQuestoes");

    estatisticas.forEach(q => {

        const cor = q.percentual >= 70
            ? "#16a34a"
            : q.percentual >= 50
                ? "#f59e0b"
                : "#dc2626";

        grafico.innerHTML += `

            <div class="linha-desempenho">

                <span>Q${String(q.numero)
                    .padStart(2,"0")}</span>

                <div class="barra-desempenho">

                    <div style="
                        width:${q.percentual}%;
                        background:${cor};
                    "></div>

                </div>

                <strong>${q.percentual}%</strong>

            </div>

        `;

    });

    const seletor = $("questaoDesempenho");

    estatisticas.forEach(q => {

        seletor.add(new Option(

            "Questão " + q.numero,
            q.numero

        ));

    });

    detalharQuestaoDesempenho();

    const dificeis = estatisticas

        .filter(q => q.percentual < 50)

        .sort((a,b) => a.percentual - b.percentual);

    $("questoesDificeis").innerHTML =

        dificeis.length

        ? dificeis.map(q => `

            <div class="questao-dificil">

                <strong>Questão ${q.numero}</strong>

                <p>${q.percentual}% de acertos</p>

                <small>

                    ${textoSeguro(
                        q.conteudo ||
                        "Conteúdo não informado"
                    )}

                </small>

            </div>

        `).join("")

        : `<p>Nenhuma questão apresentou
           menos de 50% de acertos.</p>`;

    const ranking = [...validos].sort(

        (a,b) => Number(b.nota) - Number(a.nota)

    );

    $("rankingDesempenho").innerHTML = `

        <div class="tabela-desempenho">

            <table>

                <thead>

                    <tr>

                        <th>Aluno</th>
                        <th>Acertos</th>
                        <th>Nota</th>

                    </tr>

                </thead>

                <tbody>

                    ${ranking.map(r => {

                        const aluno = alunos.find(

                            a => a.id === r.alunoId

                        );

                        return `

                            <tr>

                                <td>${textoSeguro(
                                    aluno?.nome ||
                                    "Aluno não encontrado"
                                )}</td>

                                <td>${Number(r.acertos)}</td>

                                <td><strong>
                                    ${formatarDesempenho(r.nota)}
                                </strong></td>

                            </tr>

                        `;

                    }).join("")}

                </tbody>

            </table>

        </div>

    `;

    $("pendentesDesempenho").innerHTML =

        pendentes.length

        ? pendentes.map(a => `

            <div class="registro">

                ${textoSeguro(a.nome)}

            </div>

        `).join("")

        : "<p>Todos os alunos foram avaliados.</p>";

}

function detalharQuestaoDesempenho() {

    const numero = Number(
        $("questaoDesempenho").value
    );

    const questao =
        window.dadosQuestoesDesempenho?.find(

            q => q.numero === numero

        );

    if (!questao) return;

    let html = `

        <p>

            <strong>Gabarito:</strong>
            alternativa ${textoSeguro(questao.correta)}

        </p>

        <p>

            <strong>Conteúdo / habilidade:</strong>

            ${textoSeguro(
                questao.conteudo || "Não informado"
            )}

        </p>

    `;

    Object.entries(questao.distribuicao)

        .forEach(([letra, quantidade]) => {

            const percentual =
                percentualDesempenho(

                    quantidade,
                    questao.total

                );

            const correta = letra === questao.correta;

            const cor = correta
                ? "#16a34a"
                : letra === "BRANCO"
                    ? "#94a3b8"
                    : letra === "DUPLA"
                        ? "#f59e0b"
                        : "#dc2626";

            html += `

                <div class="linha-alternativa">

                    <span>

                        ${letra === "BRANCO"
                            ? "Em branco"
                            : letra === "DUPLA"
                                ? "Dupla"
                                : letra}

                        ${correta ? " ✓" : ""}

                    </span>

                    <div class="barra-desempenho">

                        <div style="
                            width:${percentual}%;
                            background:${cor};
                        "></div>

                    </div>

                    <strong>

                        ${percentual}%
                        (${quantidade})

                    </strong>

                </div>

            `;

        });

    const orientacao = questao.percentual >= 70

        ? "Bom desempenho nesta questão. " +
          "Verifique as dificuldades individuais."

        : questao.percentual >= 50

            ? "Reforce o conteúdo e investigue " +
              "os erros mais frequentes."

            : "Priorize a revisão do conteúdo " +
              "e avalie possíveis dificuldades " +
              "na compreensão da questão.";

    html += `

        <div class="orientacao-desempenho">

            <strong>Orientação pedagógica</strong>

            <p>${orientacao}</p>

        </div>

    `;

    $("detalhesQuestao").innerHTML = html;

}

const estiloDesempenho =
    document.createElement("style");

estiloDesempenho.textContent = `

.indicadores-desempenho {

    display: grid;
    grid-template-columns: repeat(2, minmax(0,1fr));
    gap: 10px;
    margin: 15px 0;

}

.indicador-desempenho {

    background: #ffffff;
    border: 1px solid #dbeafe;
    border-radius: 12px;
    padding: 15px;
    text-align: center;

}

.indicador-desempenho span {

    display: block;
    font-size: 13px;
    color: #475569;

}

.indicador-desempenho strong {

    display: block;
    font-size: 28px;
    color: #15803d;
    margin-top: 8px;

}

.grafico-desempenho {

    width: 180px;
    height: 180px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    margin: 20px auto;

}

.centro-grafico {

    width: 130px;
    height: 130px;
    border-radius: 50%;
    background: white;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;

}

.centro-grafico strong {

    color: #15803d;
    font-size: 30px;

}

.linha-desempenho,
.linha-alternativa {

    display: flex;
    align-items: center;
    gap: 8px;
    margin: 12px 0;
    font-size: 13px;

}

.linha-desempenho span {

    width: 35px;

}

.linha-alternativa span {

    width: 75px;

}

.linha-desempenho strong,
.linha-alternativa strong {

    min-width: 50px;
    text-align: right;

}

.barra-desempenho {

    flex: 1;
    height: 18px;
    background: #e2e8f0;
    border-radius: 5px;
    overflow: hidden;

}

.barra-desempenho div {

    height: 100%;
    border-radius: 5px;

}

.questao-dificil {

    padding: 12px;
    background: #fff7ed;
    border-left: 4px solid #f59e0b;
    margin: 10px 0;
    border-radius: 5px;

}

.orientacao-desempenho {

    padding: 12px;
    background: #eff6ff;
    border-radius: 8px;
    margin-top: 20px;

}

.tabela-desempenho {

    overflow-x: auto;

}

.tabela-desempenho table {

    width: 100%;
    border-collapse: collapse;
    font-size: 13px;

}

.tabela-desempenho th {

    background: #164e63;
    color: white;
    padding: 12px 8px;

}

.tabela-desempenho td {

    padding: 12px 8px;
    border-bottom: 1px solid #e2e8f0;

}

.tabela-desempenho tr:nth-child(even) {

    background: #f8fafc;

}

`;

document.head.appendChild(estiloDesempenho);

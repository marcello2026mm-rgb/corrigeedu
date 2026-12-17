
/* CorrigeEdu - Painel 2.3.1 Beta
   Desempenho e relatórios online */

let sessaoDesempenhoOnline = 0;

async function consultarDesempenhoOnline(
    tabela, campo, professorId
) {

    const registros = [];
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
    const anterior = dadosPainelOnline?.professorId === professorId
        ? {turma: $("turmaPainelOnline")?.value, prova: $("avaliacaoPainelOnline")?.value}
        : {};
    relatorioAtualOnline = null;
    dadosPainelOnline = null;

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

        mostrarPainelDesempenhoOnline(dados, anterior);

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

function mostrarPainelDesempenhoOnline(dados, anterior = {}) {

    dadosPainelOnline = dados;
    relatorioAtualOnline = null;

    $("telaDesempenhoOnline").innerHTML = `
        <h2>📊 Desempenho online</h2>

        <p class="aviso">
            ☁️ Dados consultados diretamente no Supabase.
        </p>

        <div class="painel">

            <label for="turmaPainelOnline">Turma</label>

            <select id="turmaPainelOnline"
                onchange="filtrarPainelOnline()">
            </select>

            <label for="avaliacaoPainelOnline">Avaliação</label>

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

    if (dados.turmas.some(t => t.id === anterior.turma)) seletor.value = anterior.turma;
    filtrarPainelOnline();
    if (anterior.prova && [...$("avaliacaoPainelOnline").options].some(o => o.value === anterior.prova)) {
        $("avaliacaoPainelOnline").value = anterior.prova;
        gerarPainelOnline();
    }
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

// Todos os indicadores usam apenas as correções válidas da seleção atual.
function analisarPainelCE(r, critico, satisfatorio) {
    const total = r.total;
    const porTema = new Map();
    const faixas = ["0% a menos de 20%", "20% a menos de 40%", "40% a menos de 60%", "60% a menos de 80%", "80% a 100%"]
        .map(nome => ({nome, n: 0}));
    const max = Number(r.avaliacao.valor);
    for (const a of r.ranking) {
        const faixa = Math.min(4, Math.floor(5 * a.nota / max + 1e-10));
        faixas[faixa].n++;
    }
    for (const q of r.questoes) {
        q.brancos = q.distribuicao.BRANCO;
        q.duplas = q.distribuicao.DUPLA;
        q.erros = total - q.acertos - q.brancos - q.duplas;
        const nome = q.conteudo.trim().replace(/\s+/g, " ");
        if (!nome) continue;
        const chave = nome.toLocaleLowerCase("pt-BR");
        if (!porTema.has(chave)) porTema.set(chave, {nome, numeros: [], acertos: 0});
        const tema = porTema.get(chave);
        tema.numeros.push(q.numero);
        tema.acertos += q.acertos;
    }
    const temas = [...porTema.values()].map(t => ({
        ...t, percentual: total ? 100 * t.acertos / (total * t.numeros.length) : null
    })).sort((a,b) => a.percentual - b.percentual || a.nome.localeCompare(b.nome, "pt-BR"));
    function destaque(campo) {
        if (!total) return "Sem correções";
        const n = Math.max(...r.questoes.map(q => q[campo]));
        if (n === 0) return campo === "acertos" ? "Nenhum acerto" : "Nenhum erro de alternativa";
        const itens = r.questoes.filter(q => q[campo] === n);
        const texto = itens.length === r.questoes.length && itens.length > 1
            ? "Todas as questões" : itens.map(q => "Q" + q.numero).join(", ");
        return texto + " (" + n + "/" + total + " por questão)";
    }
    const soma = campo => r.questoes.reduce((s,q) => s + q[campo], 0);
    const acertos = soma("acertos");
    return {
        critico, satisfatorio, max, faixas, temas,
        maisAcertos: destaque("acertos"), maisErros: destaque("erros"),
        acertos, erros: soma("erros"), brancos: soma("brancos"), duplas: soma("duplas"),
        aproveitamento: total ? 100 * acertos / (total * r.questoes.length) : null
    };
}

function nivelPainelCE(p, a) {
    if (p === null) return "Sem correções";
    if (p >= a.satisfatorio) return "Satisfatório";
    return p < a.critico ? "Priorizar revisão" : "Acompanhar";
}

function resumoPedagogicoCE(r) {
    const a = r.analise;
    const pct = v => v === null ? "Sem correções" : numeroPainelOnline(v) + "%";
    return [
        ["Valor da prova", a.max],
        ["Nota mínima de referência", numeroPainelOnline(r.limiteNota)],
        ["Maior nota", r.total ? r.ranking[0].nota : "Sem correções"],
        ["Menor nota", r.total ? r.ranking[r.total - 1].nota : "Sem correções"],
        ["Acertos gerais", pct(a.aproveitamento)],
        ["Questões com mais acertos", a.maisAcertos],
        ["Questões com mais erros de alternativa", a.maisErros],
        ["Alternativas incorretas", a.erros], ["Em branco", a.brancos],
        ["Marcações duplas", a.duplas],
        ["Diferenças entre nota salva e recalculada", r.divergencias],
        ["Regra de cálculo", "Pesos iguais. Brancos e duplas não pontuam."],
        ["Notas utilizadas", "Recalculadas com o gabarito atual."],
        ["Faixas por conteúdo", "Revisão abaixo de " + a.critico +
            "%. Satisfatório a partir de " + a.satisfatorio + "%."]
    ];
}

function barraPedagogicaCE(nome, percent, texto, cor) {
    return `<div class="ce-linha-ped">
        <span>${escaparPainelOnline(nome)}</span><b>${escaparPainelOnline(texto)}</b>
        <div class="ce-trilha-ped" aria-hidden="true">
            <div style="width:${percent}%;background:${cor}"></div>
        </div></div>`;
}

function mostrarAnaliseCE(r) {
    const a = r.analise;
    const n = numeroPainelOnline;
    const esc = escaparPainelOnline;
    if (!r.total) return `<section class="painel">
        <h3>Sem correções válidas</h3>
        <p>Salve uma correção desta avaliação para ver os destaques da turma.</p>
    </section>`;
    const temas = a.temas.map(t => {
        const pct = t.percentual;
        const cor = pct >= a.satisfatorio ? "#15803d" :
            pct >= a.critico ? "#b45309" : "#b91c1c";
        return barraPedagogicaCE(t.nome, pct, n(pct) + "%", cor) +
            `<small>${nivelPainelCE(pct,a)} · Questões ${t.numeros.join(", ")}</small>`;
    }).join("");
    const semTema = r.questoes.filter(q => !q.conteudo.trim()).length;
    return `<section class="painel ce-analise-ped">
        <h3>Onde a turma acertou e errou</h3>
        <p class="ce-dado-ped">${n(a.aproveitamento)}% de acertos</p>
        <p>${a.acertos} acertos · ${a.erros} erros de alternativa ·
        ${a.brancos} em branco · ${a.duplas} duplas</p>
        <p><b>Mais acertos</b><br>${esc(a.maisAcertos)}</p>
        <p><b>Mais erros de alternativa</b><br>${esc(a.maisErros)}</p>
        <small>Base de cálculo: ${r.total} de ${r.totalAlunos} alunos.
        Brancos e duplas não pontuam e ficam separados dos erros.</small>
        ${r.total === 1 ? "<p>Há apenas uma correção. Os destaques refletem essa prova.</p>" : ""}
    </section>
    <section class="painel ce-analise-ped">
        <h3>Conteúdos para revisão</h3>
        ${temas ? `<p>Acertos por conteúdo, do menor para o maior percentual.
        Priorize os que ficaram abaixo de ${a.critico}%. A partir de ${a.satisfatorio}%, o desempenho é satisfatório.</p>`
        : "<p>Preencha o conteúdo das questões ao criar uma avaliação para ver esta análise.</p>"}
        ${temas}
        ${semTema && temas ? "<p>Questões sem conteúdo informado, fora deste agrupamento: " + semTema + ".</p>" : ""}
    </section>
    <section class="painel ce-analise-ped">
        <h3>Distribuição de notas</h3>
        <p>Faixas em percentual do valor da prova (${n(a.max)} pontos). Cada barra mostra a parcela de alunos corrigidos.</p>
        ${a.faixas.map(f => barraPedagogicaCE(f.nome, 100 * f.n/r.total,
            f.n + " de " + r.total, "#0e7490")).join("")}
    </section>`;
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

    if (!Number.isInteger(quantidade) || quantidade < 1 || quantidade > 90 ||
        ![3, 4, 5].includes(Number(avaliacao.alternativas)) ||
        !Number.isFinite(valorTotal) || valorTotal <= 0 ||
        gabarito.length !== quantidade ||
        gabarito.some((g,i) =>
            Number(g.numero) !== i + 1 ||
            typeof g.resposta !== "string" || g.resposta.length !== 1 ||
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
    let divergencias = 0;
    const frequencias = new Map();
    for (const r of resultadosAvaliacao) {
        frequencias.set(r.aluno_id, (frequencias.get(r.aluno_id) || 0) + 1);
    }

    resultadosAvaliacao.forEach(r => {

        if (frequencias.get(r.aluno_id) !== 1 || !Array.isArray(r.respostas) ||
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

        if (r.nota == null || !Number.isFinite(Number(r.nota)) ||
            Math.abs(Number(r.nota) - nota) >= 0.005) divergencias++;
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

    const satisfatorio = Number(dados.perfil.percentual_satisfatorio ?? 70);
    const critico = Number(dados.perfil.percentual_critico ?? 50);
    if (!(mediaMinima >= 0 && mediaMinima <= 10 && critico >= 0 && critico <= satisfatorio && satisfatorio <= 100)) {
        painel.textContent = "Confira a média mínima (0 a 10) e os limites percentuais do perfil.";
        return;
    }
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
            numero: Number(g.numero),
            correta: g.resposta,
            conteudo: String(g.conteudo || ""),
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
        divergencias,
        totalAlunos: alunosTurma.length
    };
    relatorioAtualOnline.analise = analisarPainelCE(relatorioAtualOnline, critico, satisfatorio);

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

            <p>Notas recalculadas pelo gabarito atual, com pesos iguais.</p>
            ${divergencias ? `<p class="aviso" role="status">${divergencias} nota(s) salva(s) diferem do cálculo ou estão ausentes. Confira antes de usar o relatório. Os registros não foram alterados.</p>` : ""}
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
                    registro(s) inválido(s) ou duplicado(s) excluído(s) da análise. Confira os pendentes.
                    </p>`
                : ""}

        </div>

        ${mostrarAnaliseCE(relatorioAtualOnline)}
        <div class="painel">
            <h3>Análise por questão</h3>
            <label for="ordemQuestoesCE">Ordenar por</label>
            <select id="ordemQuestoesCE">
                <option value="numero">Número da questão</option>
                <option value="erros">Mais erros de alternativa</option>
                <option value="acertos">Mais acertos</option>
                <option value="revisar">Menos acertos</option>
                <option value="brancos">Mais respostas em branco</option>
            </select>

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

    const ordem = $("ordemQuestoesCE");
    ordem.disabled = !total;
    ordem.onchange = () => {
        const criterio = ordem.value;
        const lista = [...questoes].sort((a,b) => {
            if (criterio === "numero") return a.numero - b.numero;
            if (criterio === "revisar") return a.acertos - b.acertos || a.numero - b.numero;
            return b[criterio] - a[criterio] || a.numero - b.numero;
        });
        $("questoesPainelOnline").innerHTML =
        lista.map(q => {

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

                    <p>${q.acertos} acertos · ${q.erros} erros de alternativa · ${q.brancos} em branco · ${q.duplas} duplas</p>
                    <small>${distribuicao}</small>

                </div>
            `;

        }).join("");

    };
    ordem.onchange();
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
            ["Registros inválidos ou duplicados", r.invalidos],
            ...resumoPedagogicoCE(r)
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
            "Item", "Gab.", "Conteúdo", "Acertos", "% acertos", "Erros", "Brancos", "Duplas"
        ]],

        body: r.questoes.map(q => [
            q.numero,
            q.correta,
            q.conteudo, q.acertos, r.total ? numeroPainelOnline(q.percentual) + "%" : "-",
            q.erros, q.brancos, q.duplas
        ]),
        styles: {fontSize: 8},
        headStyles: {fillColor: [22,78,99]}
    });

    doc.autoTable({
        startY: doc.lastAutoTable.finalY + 10,
        head: [["Conteúdo", "Questões", "Acertos", "Orientação"]],
        body: r.analise.temas.map(q => [
            q.nome, q.numeros.join(", "),
            r.total
                ? numeroPainelOnline(q.percentual) + "%"
                : "Sem resultados", nivelPainelCE(q.percentual, r.analise)
        ]),

        headStyles: {fillColor: [22,78,99]}
    });

    doc.autoTable({

        startY: doc.lastAutoTable.finalY + 10,

        head: [["Alunos com correção pendente"]],

        body: r.pendentes.map(a => [a.nome]),

        headStyles: {fillColor: [22,78,99]}
    });

    doc.autoTable({
        startY: doc.lastAutoTable.finalY + 10,
        head: [["Faixa (% da prova)", "Alunos"]],
        body: r.analise.faixas.map(f => [f.nome, f.n]),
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
        ["Registros inválidos ou duplicados", r.invalidos],
        ...resumoPedagogicoCE(r)
    ]);

    adicionarAba("Notas individuais", [

        ["Aluno", "Nota", "Acertos", "Situação"],

        ...r.ranking.map(a => [
            a.nome, a.nota, a.acertos, a.situacao
        ])
    ]);

    adicionarAba("Análise por questão", [

        ["Questão", "Gabarito", "Conteúdo",
         "Acertos", "Acertos (%)", "Erros", "Brancos", "Duplas"],

        ...r.questoes.map(q => [
            q.numero,
            q.correta,
            q.conteudo,
            q.acertos,
            r.total ? q.percentual : "", q.erros, q.brancos, q.duplas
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

    adicionarAba("Conteúdos", [
        ["Conteúdo", "Questões", "Acertos (%)", "Orientação"],
        ...r.analise.temas.map(t => [t.nome, t.numeros.join(", "),
            t.percentual ?? "", nivelPainelCE(t.percentual, r.analise)])
    ]);
    adicionarAba("Faixas de notas", [
        ["Faixa (% da prova)", "Alunos"],
        ...r.analise.faixas.map(f => [f.nome, f.n])
    ]);
    XLSX.writeFile(
        livro,
        "CorrigeEdu-Desempenho.xlsx"
    );
}

const estiloPainelOnline = document.createElement("style");

estiloPainelOnline.textContent = `
    #telaDesempenhoOnline {overflow-wrap:anywhere}
    #telaDesempenhoOnline .grid {grid-template-columns:repeat(auto-fit,minmax(min(125px,100%),1fr))}
    #telaDesempenhoOnline .registro small {display:block;margin-top:6px}
    #telaDesempenhoOnline select {max-width:100%;margin:6px 0 15px}
    #telaDesempenhoOnline .btn {margin-bottom:10px}
    #telaDesempenhoOnline .painel, #telaDesempenhoOnline .registro {min-width:0}
    #telaDesempenhoOnline h3 {color:#164e63;margin-top:0}
    #telaDesempenhoOnline .ce-dado-ped {font-weight:bold;color:#164e63;font-size:1.25rem}
    .ce-linha-ped {display:grid;grid-template-columns:minmax(0,1fr) auto;
        align-items:baseline;gap:6px 12px;margin:16px 0 4px}
    .ce-trilha-ped {grid-column:1/-1;background:#e2e8f0;border-radius:8px;overflow:hidden}
    .ce-trilha-ped div {height:10px}
    @media(max-width:400px) {
        #telaDesempenhoOnline .indicador-online {padding:10px}
        #telaDesempenhoOnline .indicador-online strong {font-size:20px}
    }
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

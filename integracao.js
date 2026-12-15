
/* CORRIGEEDU - VERSÃO 1.9.1 */
/* Integração institucional e pedagógica */


/* PERSONALIZAÇÃO DOS CARTÕES-RESPOSTA */

const criarCartaoIntegracaoOriginal =
    criarCartaoResposta;

criarCartaoResposta = function(avaliacao, turma, aluno) {

    const cartao = criarCartaoIntegracaoOriginal(
        avaliacao, turma, aluno
    );

    const svg = cartao.querySelector("svg");

    if (!svg) return cartao;

    const ns = "http://www.w3.org/2000/svg";

    function adicionarTexto(texto, x, y, tamanho) {

        if (!texto) return;

        const elemento =
            document.createElementNS(ns, "text");

        elemento.setAttribute("x", x);
        elemento.setAttribute("y", y);
        elemento.setAttribute("font-size", tamanho);
        elemento.setAttribute("font-family", "Arial");
        elemento.setAttribute("fill", "#000000");

        elemento.textContent = texto;

        svg.appendChild(elemento);

    }

    adicionarTexto(
        perfilProfessor.instituicao || "",
        60, 205, 11
    );

    adicionarTexto(
        perfilProfessor.nome
            ? "Professor(a): " + perfilProfessor.nome
            : "",
        60, 219, 10
    );

    if (perfilProfessor.logo) {

        const logo =
            document.createElementNS(ns, "image");

        logo.setAttribute("x", 660);
        logo.setAttribute("y", 190);
        logo.setAttribute("width", 45);
        logo.setAttribute("height", 30);

        logo.setAttribute(
            "preserveAspectRatio",
            "xMidYMid meet"
        );

        logo.setAttribute(
            "href",
            perfilProfessor.logo
        );

        svg.appendChild(logo);

    }

    return cartao;

};


/* ANO LETIVO PADRÃO */

function aplicarAnoLetivoPerfil() {

    const campo = $("ano");

    if (campo && !$("turmaId")?.value) {

        campo.value =
            perfilProfessor.ano || 2027;

    }

}

const limparTurmaIntegracaoOriginal = limparTurma;

limparTurma = function() {

    limparTurmaIntegracaoOriginal();

    aplicarAnoLetivoPerfil();

};


/* DISCIPLINAS DO PROFESSOR */

function aplicarDisciplinasPerfil() {

    const tela = $("telaAvaliacoes");

    if (!tela) return;

    const campo = tela.querySelector(
        'input[id*="disciplina" i]'
    );

    if (!campo) return;

    let lista = $("disciplinasPerfilLista");

    if (!lista) {

        lista = document.createElement("datalist");

        lista.id = "disciplinasPerfilLista";

        tela.appendChild(lista);

    }

    lista.replaceChildren();

    const disciplinas = [

        ...new Set(

            (perfilProfessor.disciplinas || "")
                .split(/[,;\n]+/)
                .map(d => d.trim())
                .filter(Boolean)

        )

    ];

    disciplinas.forEach(disciplina => {

        const opcao =
            document.createElement("option");

        opcao.value = disciplina;

        lista.appendChild(opcao);

    });

    campo.setAttribute(
        "list", "disciplinasPerfilLista"
    );

}


/* INDICADORES PEDAGÓGICOS PERSONALIZADOS */

const gerarDesempenhoIntegracaoOriginal =
    gerarDesempenho;

gerarDesempenho = function() {

    gerarDesempenhoIntegracaoOriginal();

    const painel = $("painelDesempenho");

    if (!painel || !$("rankingDesempenho")) return;

    const avaliacao = avaliacoes.find(

        a => a.id === $("avaliacaoDesempenho").value

    );

    if (!avaliacao) return;

    const idsAlunos = new Set(

        alunos.filter(
            a => a.turmaId === avaliacao.turmaId
        ).map(a => a.id)

    );

    const mapa = new Map();

    resultados.filter(

        r => r.avaliacaoId === avaliacao.id &&
        idsAlunos.has(r.alunoId)

    ).forEach(r => {

        const anterior = mapa.get(r.alunoId);

        if (!anterior ||
            String(r.data) >= String(anterior.data)) {

            mapa.set(r.alunoId, r);

        }

    });

    const corrigidos = [...mapa.values()];

    const mediaMinima =
        Number(perfilProfessor.media ?? 6);

    const limite =

        mediaMinima / 10 *
        Number(avaliacao.valor);

    const naMedia = corrigidos.filter(

        r => Number(r.nota) + 0.000001 >= limite

    ).length;

    const abaixoMedia =
        corrigidos.length - naMedia;

    const percentual = percentualDesempenho(

        naMedia, corrigidos.length

    );

    const bloco = document.createElement("div");

    bloco.className = "painel";

    bloco.innerHTML = `

        <h3>📈 Indicadores de aprendizagem</h3>

        <p>

            Média de referência:
            ${formatarDesempenho(mediaMinima)}
            em uma escala de 0 a 10.

        </p>

        <p>

            Nota de referência nesta avaliação:
            ${formatarDesempenho(limite)}
            de ${formatarDesempenho(avaliacao.valor)}.

        </p>

        <div class="indicadores-desempenho">

            ${indicadorDesempenho(
                "Na média ou acima", naMedia
            )}

            ${indicadorDesempenho(
                "Abaixo da média", abaixoMedia
            )}

            ${indicadorDesempenho(
                "Percentual na média",
                percentual + "%"
            )}

            ${indicadorDesempenho(
                "Pendentes",
                idsAlunos.size - corrigidos.length
            )}

        </div>

        <div class="aviso">

            Indicadores referentes a esta avaliação.
            Não representam aprovação ou reprovação
            definitiva no ano letivo.

        </div>

    `;

    const indicadores = painel.querySelector(
        ".indicadores-desempenho"
    );

    if (indicadores) {

        indicadores.after(bloco);

    } else {

        painel.appendChild(bloco);

    }

    aplicarCriteriosPedagogicos();

};


function aplicarCriteriosPedagogicos() {

    const questoes =
        window.dadosQuestoesDesempenho || [];

    const critico =
        Number(perfilProfessor.critico ?? 50);

    const satisfatorio =
        Number(perfilProfessor.satisfatorio ?? 70);

    const linhas = document.querySelectorAll(
        "#graficoQuestoes .linha-desempenho"
    );

    linhas.forEach((linha, i) => {

        const questao = questoes[i];

        if (!questao) return;

        const barra = linha.querySelector(
            ".barra-desempenho > div"
        );

        const classificacao =
            classificarDesempenhoPerfil(
                questao.percentual
            );

        if (barra) {

            barra.style.background =
                classificacao.cor;

        }

        linha.title = classificacao.texto;

    });

    const grafico = $("graficoQuestoes");

    if (grafico) {

        const legenda = document.createElement("p");

        legenda.style.fontSize = "12px";

        legenda.textContent =

            "🟢 Satisfatório: a partir de " +
            satisfatorio + "% | " +

            "🟠 Intermediário: de " +
            critico + "% até menos de " +
            satisfatorio + "% | " +

            "🔴 Atenção: abaixo de " +
            critico + "%";

        grafico.appendChild(legenda);

    }

    const area = $("questoesDificeis");

    if (!area) return;

    const dificeis = questoes.filter(

        q => q.percentual < critico

    ).sort(

        (a,b) => a.percentual - b.percentual

    );

    area.innerHTML = dificeis.length

        ? dificeis.map(q => `

            <div class="questao-dificil">

                <strong>
                    Questão ${q.numero}
                </strong>

                <p>${q.percentual}% de acertos</p>

                <small>

                    ${textoSeguro(
                        q.conteudo ||
                        "Conteúdo não informado"
                    )}

                </small>

            </div>

        `).join("")

        : `<p>Nenhuma questão abaixo de
           ${critico}% de acertos.</p>`;

    atualizarOrientacaoPerfil();

}


/* ORIENTAÇÃO PEDAGÓGICA PERSONALIZADA */

const detalharQuestaoIntegracaoOriginal =
    detalharQuestaoDesempenho;

detalharQuestaoDesempenho = function() {

    detalharQuestaoIntegracaoOriginal();

    atualizarOrientacaoPerfil();

};

function atualizarOrientacaoPerfil() {

    const seletor = $("questaoDesempenho");

    if (!seletor) return;

    const questao =
        window.dadosQuestoesDesempenho?.find(

            q => q.numero === Number(seletor.value)

        );

    if (!questao) return;

    const area = document.querySelector(
        "#detalhesQuestao .orientacao-desempenho"
    );

    if (!area) return;

    const classificacao =
        classificarDesempenhoPerfil(
            questao.percentual
        );

    let mensagem = "";

    if (classificacao.texto === "Satisfatório") {

        mensagem =

            "Bom desempenho nesta questão. " +
            "Acompanhe as dificuldades individuais.";

    } else if (
        classificacao.texto === "Intermediário"
    ) {

        mensagem =

            "Reforce o conteúdo e investigue " +
            "as alternativas incorretas mais escolhidas.";

    } else {

        mensagem =

            "Priorize a revisão do conteúdo e " +
            "planeje atividades de recuperação " +
            "da aprendizagem.";

    }

    area.innerHTML = `

        <strong style="color:${classificacao.cor}">

            ${classificacao.texto}

        </strong>

        <p>${mensagem}</p>

    `;

}


/* LOGOMARCA NA IMPRESSÃO DOS RELATÓRIOS */

const estiloIntegracao =
    document.createElement("style");

estiloIntegracao.textContent = `

.logo-relatorio-institucional {

    display: block;

    max-width: 85px;

    max-height: 65px;

    object-fit: contain;

    margin-bottom: 10px;

}

`;

document.head.appendChild(estiloIntegracao);

window.addEventListener("beforeprint", function() {

    const cabecalho = document.querySelector(
        ".cabecalho-relatorio-impressao"
    );

    if (!cabecalho || !perfilProfessor.logo) return;

    if (cabecalho.querySelector(
        ".logo-relatorio-institucional"
    )) return;

    const imagem = document.createElement("img");

    imagem.src = perfilProfessor.logo;

    imagem.alt = "Logomarca institucional";

    imagem.className =
        "logo-relatorio-institucional";

    cabecalho.prepend(imagem);

});


/* INTEGRAÇÃO COM A NAVEGAÇÃO */

function aplicarIntegracaoPagina(pagina) {

    if (pagina === "turmas") {

        aplicarAnoLetivoPerfil();

    }

    if (pagina === "avaliacoes" ||
        pagina === "gabaritos") {

        aplicarDisciplinasPerfil();

    }

}


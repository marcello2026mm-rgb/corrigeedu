
/* CorrigeEdu - Versão 2.1.1
   Correção em lote - identificação de cartões */

let documentoLote = null;
let registrosLote = [];
let sessaoLote = 0;
let processandoLote = false;
mostrarRegistrosLote();

const abrirCorrecaoAntesLote = abrirCorrecao;

abrirCorrecao = function () {

    abrirCorrecaoAntesLote();

    const painel = document.createElement("div");

    painel.className = "painel";

    painel.innerHTML = `
        <h3>📚 Correção em lote</h3>

        <p>Importe um PDF contendo os cartões
        de vários alunos.</p>

        <button class="btn verde largo"
            onclick="abrirCorrecaoLote()">
            Iniciar correção em lote
        </button>
    `;

    $("telaCorrecao").append(painel);
};

function abrirCorrecaoLote() {

    pararCamera();

    document.querySelectorAll(".pagina")
        .forEach(p => p.classList.remove("ativa"));

    let tela = $("telaCorrecaoLote");

    if (!tela) {

        tela = document.createElement("section");
        tela.id = "telaCorrecaoLote";
        tela.className = "pagina";

        document.querySelector("main").append(tela);

        tela.innerHTML = `
            <h2>📚 Correção em lote</h2>

            <div class="painel">

                <p class="aviso">
                    Importe um PDF com um cartão
                    por página.
                </p>

                <input type="file"
                    id="arquivoLote"
                    accept=".pdf,application/pdf"
                    onchange="carregarPDFLote(this)">

                <button class="btn verde largo"
                    id="botaoProcessarLote"
                    onclick="processarLote()">
                    Identificar todos os cartões
                </button>

                <p id="statusLote">
                    Aguardando arquivo.
                </p>

                <progress id="progressoLote"
                    value="0" max="100"
                    style="width:100%">
                </progress>

            </div>

            <div class="painel">
                <h3>Cartões identificados</h3>
                <div id="resumoLote"></div>
                <div id="listaLote"></div>
            </div>

            <button class="btn"
                onclick="abrir('corrigir')">
                ← Voltar ao corretor
            </button>
        `;
    }

    tela.classList.add("ativa");

    mostrarRegistrosLote();

    window.scrollTo(0, 0);
}

async function carregarPDFLote(campo) {

    const arquivo = campo.files[0];

    if (!arquivo) return;

    const sessao = ++sessaoLote;
    const professorId = professorConectado();

    registrosLote = [];

    mostrarRegistrosLote();

    try {

        if (!professorId) {
            throw new Error("Entre na sua conta.");
        }

        if (!window.pdfjsLib) {
            throw new Error("PDF.js não carregado.");
        }

        if (arquivo.size > 30 * 1024 * 1024) {
            throw new Error("Limite de 30 MB por arquivo.");
        }

        if (documentoLote) {
            await documentoLote.destroy();
            documentoLote = null;
        }

        $("statusLote").textContent =
            "Carregando documento...";

        const dados = await arquivo.arrayBuffer();

        const pdf = await pdfjsLib.getDocument({
            data: dados,
            isEvalSupported: false
        }).promise;

        if (sessao !== sessaoLote ||
            professorConectado() !== professorId) {

            await pdf.destroy();
            return;
        }

        if (pdf.numPages > 100) {

            await pdf.destroy();

            throw new Error(
                "Limite de 100 páginas por lote."
            );
        }

        documentoLote = pdf;

        $("progressoLote").value = 0;

        $("statusLote").textContent =
            "PDF carregado: " +
            pdf.numPages + " página(s).";

    } catch (erro) {

        if (sessao === sessaoLote && $("statusLote")) {

            $("statusLote").textContent =
                "Erro: " + erro.message;
        }
    }
}

async function renderizarPaginaLote(pdf, numero) {

    const pagina = await pdf.getPage(numero);

    const base = pagina.getViewport({scale: 1});

    const escala = 2400 / Math.max(
        base.width,
        base.height
    );

    const viewport = pagina.getViewport({
        scale: escala
    });

    const canvas = document.createElement("canvas");

    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);

    const contexto = canvas.getContext("2d", {
        willReadFrequently: true
    });

    await pagina.render({
        canvasContext: contexto,
        viewport: viewport
    }).promise;

    pagina.cleanup();

    return canvas;
}

async function processarLote() {

    if (processandoLote) return;

    if (!documentoLote) {
        alert("Selecione um PDF primeiro.");
        return;
    }

    const professorId = professorConectado();

    if (!professorId) return;

    const sessao = ++sessaoLote;
    const pdf = documentoLote;

    processandoLote = true;
    registrosLote = [];

    $("arquivoLote").disabled = true;
    $("botaoProcessarLote").disabled = true;

    mostrarRegistrosLote();

    const identificados = new Set();

    try {

        for (let numero = 1;
            numero <= pdf.numPages;
            numero++) {

            if (sessao !== sessaoLote ||
                professorConectado() !== professorId) {
                return;
            }

            $("statusLote").textContent =
                "Processando página " + numero +
                " de " + pdf.numPages;

            let registro = {
                pagina: numero,
                situacao: "Revisar"
            };

            try {

                const canvas =
                    await renderizarPaginaLote(pdf, numero);

                const pixels = canvas
                    .getContext("2d")
                    .getImageData(
                        0, 0,
                        canvas.width,
                        canvas.height
                    );

                const codigo = jsQR(
                    pixels.data,
                    pixels.width,
                    pixels.height
                );

                if (!codigo) {
                    throw new Error("QR Code não encontrado.");
                }

                const dados = JSON.parse(codigo.data);

                if (dados.sistema !== "CorrigeEdu" ||
                    dados.modelo !== 1 ||
                    dados.layout !== 2) {

                    throw new Error("Modelo de cartão inválido.");
                }

                const consultas = await Promise.all([

                    bancoSupabase.from("alunos")
                        .select("id,nome,turma_id")
                        .eq("id", dados.aluno)
                        .eq("professor_id", professorId)
                        .single(),

                    bancoSupabase.from("avaliacoes")
                        .select("id,nome,turma_id")
                        .eq("id", dados.avaliacao)
                        .eq("professor_id", professorId)
                        .single(),

                    bancoSupabase.from("turmas")
                        .select("id,nome")
                        .eq("id", dados.turma)
                        .eq("professor_id", professorId)
                        .single()

                ]);

                for (const consulta of consultas) {
                    if (consulta.error) throw consulta.error;
                }

                const aluno = consultas[0].data;
                const avaliacao = consultas[1].data;
                const turma = consultas[2].data;

                if (aluno.turma_id !== turma.id ||
                    avaliacao.turma_id !== turma.id) {

                    throw new Error("Turma incompatível.");
                }

                const chave = avaliacao.id + ":" + aluno.id;

                if (identificados.has(chave)) {
                    throw new Error("Cartão duplicado no PDF.");
                }

                identificados.add(chave);

                registro = {
                    pagina: numero,
                    aluno: aluno.nome,
                    avaliacao: avaliacao.nome,
                    turma: turma.nome,
                    codigo: codigo.data,
                    situacao: "Identificado"
                };

            } catch (erro) {

                registro.erro = erro.message;
            }

            if (sessao !== sessaoLote ||
                professorConectado() !== professorId) {
                return;
            }

            registrosLote.push(registro);

            $("progressoLote").value =
                numero / pdf.numPages * 100;

            mostrarRegistrosLote();
        }

        $("statusLote").textContent =
            "Identificação concluída.";

    } finally {

        processandoLote = false;

        if ($("arquivoLote")) {
            $("arquivoLote").disabled = false;
        }

        if ($("botaoProcessarLote")) {
            $("botaoProcessarLote").disabled = false;
        }
    }
}

function mostrarRegistrosLote() {

    const lista = $("listaLote");

    if (!lista) return;

    lista.replaceChildren();

    const total = registrosLote.length;

    const identificados = registrosLote.filter(
        r => r.situacao === "Identificado"
    ).length;

    $("resumoLote").textContent =
        "Processados: " + total +
        " | Identificados: " + identificados +
        " | Revisar: " + (total - identificados);

    registrosLote.forEach(registro => {

        const item = document.createElement("div");
        item.className = "registro";

        const titulo = document.createElement("strong");

        titulo.textContent =
            "Página " + registro.pagina +
            " — " + (registro.aluno || "Não identificado");

        item.append(titulo);

        const detalhes = document.createElement("small");

        detalhes.textContent = registro.erro ||
            registro.turma + " | " + registro.avaliacao;

        item.append(detalhes);

        const situacao = document.createElement("p");

        situacao.textContent =
            registro.situacao === "Identificado"
                ? "✅ Identificado"
                : "⚠️ Revisar";

        item.append(situacao);

        if (registro.situacao === "Identificado") {

            const botao = document.createElement("button");

            botao.className = "btn verde";

            botao.textContent = "Corrigir cartão";

            botao.onclick = () =>
                corrigirCartaoLote(registro);

            botao.disabled = processandoLote;

            item.append(botao);
        }

        lista.append(item);
    });
}

async function corrigirCartaoLote(registro) {

    const professorId = professorConectado();
    const sessao = sessaoLote;

    if (!documentoLote ||
        !professorId ||
        processandoLote) return;

    try {

        const canvas = await renderizarPaginaLote(
            documentoLote,
            registro.pagina
        );

        if (sessao !== sessaoLote ||
            professorConectado() !== professorId) return;

        abrir("corrigir");

        await identificarCartao(registro.codigo);

        if (sessao !== sessaoLote ||
            professorConectado() !== professorId ||
            !cartaoIdentificado ||
            !identidadeCorrecaoOnline) return;

        const blob = await new Promise(resolve =>
            canvas.toBlob(resolve, "image/png")
        );

        if (!blob) {
            throw new Error("Falha ao converter página.");
        }

        if (sessao !== sessaoLote ||
            professorConectado() !== professorId ||
            !$("telaCorrecao")?.classList.contains("ativa")) {
            return;
        }

        const imagem = new File(
            [blob],
            "pagina-" + registro.pagina + ".png",
            {type: "image/png"}
        );

        omrCarregarFoto({files: [imagem]});

    } catch (erro) {

        if (sessao === sessaoLote &&
            professorConectado() === professorId) {

            alert("Erro: " + erro.message);
        }
    }
}

const bloquearAntesLote = bloquearAplicativo;

bloquearAplicativo = function () {

    sessaoLote++;

    registrosLote = [];

    if (documentoLote) {

        documentoLote.destroy().catch(() => {});
        documentoLote = null;
    }

    $("telaCorrecaoLote")?.remove();

    bloquearAntesLote();
};

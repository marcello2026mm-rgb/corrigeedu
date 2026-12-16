
/* CorrigeEdu - Versão 2.1.0
   Importação de cartões-resposta em PDF */

let documentoPDF = null;
let sessaoPDF = 0;

const abrirCorrecaoAntesPDF = abrirCorrecao;

abrirCorrecao = function () {

    sessaoPDF++;

    if (documentoPDF) {
        documentoPDF.destroy().catch(() => {});
        documentoPDF = null;
    }

    abrirCorrecaoAntesPDF();

    const painel = document.createElement("div");
    painel.className = "painel";

    painel.innerHTML = `
        <h3>📄 Importar cartão em PDF</h3>

        <p>Selecione um PDF com cartões-resposta.</p>

        <input type="file"
            id="arquivoPDF"
            accept=".pdf,application/pdf"
            onchange="carregarPDF(this)">

        <div id="controlePDF" hidden>

            <label>Selecione a página</label>

            <select id="paginaPDF"></select>

            <button class="btn verde largo"
                onclick="processarPaginaPDF()">
                Identificar cartão da página
            </button>

        </div>

        <p id="statusPDF" class="aviso">
            Aguardando arquivo PDF.
        </p>

        <canvas id="canvasPDF"
            style="width:100%;height:auto;display:none">
        </canvas>
    `;

    const tela = $("telaCorrecao");
    tela.insertBefore(painel, $("dadosCorrecao").parentNode === tela
        ? $("dadosCorrecao") : null);
};

async function carregarPDF(campo) {

    const arquivo = campo.files[0];

    if (!arquivo) return;

    const sessao = ++sessaoPDF;
    const professorId = professorConectado();

    $("controlePDF").hidden = true;
    $("canvasPDF").style.display = "none";

    try {

        if (!professorId) {
            throw new Error("Entre na sua conta.");
        }

        if (!window.pdfjsLib) {
            throw new Error("Biblioteca PDF.js não carregada.");
        }

        if (arquivo.size > 30 * 1024 * 1024) {
            throw new Error("O arquivo deve ter até 30 MB.");
        }

        pararCamera();

        if (documentoPDF) {
            await documentoPDF.destroy();
            documentoPDF = null;
        }

        $("statusPDF").textContent = "Carregando PDF...";

        const dados = await arquivo.arrayBuffer();

        const pdf = await pdfjsLib.getDocument({
            data: dados,
            isEvalSupported: false
        }).promise;

        if (sessao !== sessaoPDF ||
            professorConectado() !== professorId) {
            await pdf.destroy();
            return;
        }

        documentoPDF = pdf;

        const seletor = $("paginaPDF");
        seletor.replaceChildren();

        for (let i = 1; i <= pdf.numPages; i++) {
            seletor.add(new Option("Página " + i, i));
        }

        $("controlePDF").hidden = false;

        $("statusPDF").textContent =
            "PDF carregado: " + pdf.numPages + " página(s).";

    } catch (erro) {

        if (sessao === sessaoPDF && $("statusPDF")) {
            $("statusPDF").textContent =
                "Erro: " + erro.message;
        }
    }
}

async function processarPaginaPDF() {

    if (!documentoPDF) return;

    const sessao = ++sessaoPDF;
    const professorId = professorConectado();

    try {

        pararCamera();

        identidadeCorrecaoOnline = null;
        cartaoIdentificado = null;

        $("dadosCorrecao").replaceChildren();

        $("statusPDF").textContent =
            "Processando página...";

        const numero = Number($("paginaPDF").value);

        const pagina = await documentoPDF.getPage(numero);

        const base = pagina.getViewport({scale: 1});

        const escala = 2400 / Math.max(
            base.width, base.height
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

        if (sessao !== sessaoPDF ||
            professorConectado() !== professorId ||
            !$("telaCorrecao")?.classList.contains("ativa")) {
            return;
        }

        const previa = $("canvasPDF");

        previa.width = canvas.width;
        previa.height = canvas.height;

        previa.getContext("2d").drawImage(canvas, 0, 0);

        previa.style.display = "block";

        const pixels = contexto.getImageData(
            0, 0, canvas.width, canvas.height
        );

        const codigo = jsQR(
            pixels.data,
            pixels.width,
            pixels.height
        );

        if (!codigo) {
            throw new Error(
                "QR Code não encontrado nesta página."
            );
        }

        const identidade = JSON.parse(codigo.data);

        await identificarCartao(codigo.data);

        if (sessao !== sessaoPDF ||
            professorConectado() !== professorId ||
            !$("telaCorrecao")?.classList.contains("ativa")) {
            return;
        }

        if (!cartaoIdentificado ||
            !identidadeCorrecaoOnline) {
            throw new Error(
                "Não foi possível identificar o cartão online."
            );
        }

        if (identidade.layout !== 2) {
            $("statusPDF").textContent =
                "Cartão identificado. Confira as respostas manualmente.";
            return;
        }

        const blob = await new Promise(resolve =>
            canvas.toBlob(resolve, "image/png")
        );

        if (!blob) {
            throw new Error("Falha ao converter a página.");
        }

        if (sessao !== sessaoPDF ||
            professorConectado() !== professorId) return;

        const imagem = new File(
            [blob],
            "cartao-pagina-" + numero + ".png",
            {type: "image/png"}
        );

        omrCarregarFoto({files: [imagem]});

        $("statusPDF").textContent =
            "Cartão identificado! Marque os quatro pontos no painel OMR.";

    } catch (erro) {

        if (sessao === sessaoPDF && $("statusPDF")) {
            $("statusPDF").textContent =
                "Erro: " + erro.message;
        }
    }
}

const bloquearAntesPDF = bloquearAplicativo;

bloquearAplicativo = function () {

    sessaoPDF++;

    if (documentoPDF) {
        documentoPDF.destroy().catch(() => {});
        documentoPDF = null;
    }

    bloquearAntesPDF();
};

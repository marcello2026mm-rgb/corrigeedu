
const OMR_LARGURA = 760;
const OMR_ALTURA = 1000;

let omrPontos = [];
let omrImagem = null;
let omrIdentidade = null;

function omrBolhas(avaliacao) {

    const bolhas = [];

    for (let i = 0; i < avaliacao.quantidade; i++) {

        const coluna = Math.floor(i / 30);
        const linha = i % 30;

        for (let j = 0; j < avaliacao.alternativas; j++) {

            bolhas.push({

                questao: i + 1,
                letra: "ABCDE"[j],
                x: 76 + coluna * 240 + j * 32,
                y: 240 + linha * 23

            });
        }
    }

    return bolhas;
}

function omrCriarCartao(avaliacao, turma, aluno) {

    const cartao = document.createElement("article");

    cartao.className = "cartao-resposta cartao-omr";

    const ns = "http://www.w3.org/2000/svg";

    const svg = document.createElementNS(ns, "svg");

    svg.setAttribute("viewBox", "0 0 760 1000");
    svg.setAttribute("width", "100%");
    svg.setAttribute("xmlns", ns);

    function elemento(tipo, atributos, texto) {

        const el = document.createElementNS(ns, tipo);

        Object.entries(atributos).forEach(([k,v]) =>
            el.setAttribute(k, v)
        );

        if (texto !== undefined) {
            el.textContent = texto;
        }

        svg.appendChild(el);

        return el;
    }

    function escrever(x, y, texto, tamanho = 16) {

        elemento("text", {
            x, y,
            fill: "#000",
            "font-size": tamanho,
            "font-family": "Arial"
        }, texto);
    }

    elemento("rect", {
        x: 0, y: 0,
        width: 760, height: 1000,
        fill: "#fff"
    });

    [[25,25],[715,25],[25,955],[715,955]]
    .forEach(([x,y]) => {

        elemento("rect", {
            x, y,
            width: 20,
            height: 20,
            fill: "#000"
        });

    });

    escrever(65, 45, "CorrigeEdu - Cartão-resposta", 25);

    escrever(45, 90, "Aluno: " + aluno.nome);
    escrever(45, 115, "Turma: " + turma.nome);
    escrever(45, 140, "Disciplina: " + avaliacao.disciplina);
    escrever(45, 165, "Avaliação: " + avaliacao.nome);

    escrever(45, 195,
        "Preencha completamente uma alternativa por questão.",
        13
    );

    const colunas = Math.ceil(
        avaliacao.quantidade / 30
    );

    for (let c = 0; c < colunas; c++) {

        for (let j = 0; j < avaliacao.alternativas; j++) {

            elemento("text", {
                x: 76 + c * 240 + j * 32,
                y: 220,
                "font-size": 15,
                "text-anchor": "middle",
                fill: "#000"
            }, "ABCDE"[j]);

        }
    }

    for (let i = 0; i < avaliacao.quantidade; i++) {

        escrever(
            35 + Math.floor(i / 30) * 240,
            245 + (i % 30) * 23,
            String(i + 1).padStart(2,"0"),
            14
        );
    }

    omrBolhas(avaliacao).forEach(b => {

        elemento("circle", {
            cx: b.x,
            cy: b.y,
            r: 8,
            stroke: "#000",
            "stroke-width": 1.5,
            fill: "none"
        });

    });

    escrever(65, 960, "CorrigeEdu - Modelo OMR 02", 13);

    const qrTemporario = document.createElement("div");

    new QRCode(qrTemporario, {

        text: JSON.stringify({

            sistema: "CorrigeEdu",
            modelo: 1,
            layout: 2,
            avaliacao: avaliacao.id,
            aluno: aluno.id,
            turma: turma.id

        }),

        width: 200,
        height: 200,
        correctLevel: QRCode.CorrectLevel.M

    });

    const qrCanvas = qrTemporario.querySelector("canvas");

    if (!qrCanvas) {
        throw new Error("QR Code não gerado.");
    }

    elemento("rect", {
        x: 560, y: 55,
        width: 150, height: 140,
        fill: "#fff"
    });

    elemento("image", {
        x: 575, y: 65,
        width: 120,
        height: 120,
        href: qrCanvas.toDataURL("image/png")
    });

    cartao.appendChild(svg);

    return cartao;
}

criarCartaoResposta = omrCriarCartao;

const estiloOMR = document.createElement("style");

estiloOMR.textContent = `

.cartao-omr svg {
    display: block;
    width: 100%;
    height: auto;
}

@media print {

    .cartao-omr {
        width: 190mm !important;
        max-width: 190mm !important;
        margin: 0 auto !important;
        padding: 0 !important;
    }

}

`;

document.head.appendChild(estiloOMR);

const conferenciaOriginalOMR = mostrarConferencia;

mostrarConferencia = function() {

    conferenciaOriginalOMR();

    const painel = document.createElement("div");

    painel.className = "painel";

    painel.innerHTML = `

        <h3>🔍 Leitura automática OMR</h3>

        <p>Fotografe o cartão completo, incluindo
        os quatro quadrados pretos.</p>

        <input type="file"
        accept="image/*"
        capture="environment"
        onchange="omrCarregarFoto(this)">

        <p id="omrStatus" class="aviso">
            Selecione uma foto do cartão.
        </p>

        <canvas id="omrCanvas"
        style="display:none;width:100%;
        height:auto;touch-action:manipulation;
        border:1px solid #ccc;">
        </canvas>

        <button class="btn largo"
        onclick="omrReiniciarPontos()">
            Reiniciar alinhamento
        </button>

        <button class="btn verde largo"
        onclick="omrReconhecer()">
            Reconhecer respostas
        </button>

    `;

    $("dadosCorrecao").prepend(painel);
};

function omrCarregarFoto(campo) {

    const arquivo = campo.files[0];

    if (!arquivo || !cartaoIdentificado) return;

    const identidade = cartaoIdentificado;

    const url = URL.createObjectURL(arquivo);

    const img = new Image();

    img.onload = function() {

        try {

            if (cartaoIdentificado !== identidade) return;

            const canvas = $("omrCanvas");

            if (!canvas) return;

            const escala = Math.min(
                1,
                2400 / Math.max(img.width, img.height)
            );

            canvas.width = Math.round(img.width * escala);
            canvas.height = Math.round(img.height * escala);

            const ctx = canvas.getContext("2d", {
                willReadFrequently: true
            });

            ctx.drawImage(
                img, 0, 0,
                canvas.width, canvas.height
            );

            const pixels = ctx.getImageData(
                0, 0, canvas.width, canvas.height
            );

            const codigo = jsQR(
                pixels.data,
                pixels.width,
                pixels.height
            );

            let dados = null;

            try {
                dados = JSON.parse(codigo?.data || "");
            } catch {}

            omrImagem = null;
            omrIdentidade = null;
            omrPontos = [];

            if (!dados ||
                dados.sistema !== "CorrigeEdu" ||
                dados.layout !== 2 ||
                dados.aluno !== identidade.aluno.id ||
                dados.avaliacao !== identidade.avaliacao.id ||
                dados.turma !== identidade.turma.id) {

                canvas.style.display = "none";

                $("omrStatus").textContent =
                    "QR incompatível. Use o novo cartão " +
                    "OMR do aluno identificado.";

                return;
            }

            omrImagem = pixels;
            omrIdentidade = identidade;

            canvas.style.display = "block";

            canvas.onclick = omrMarcarPonto;

            omrDesenharPontos();

        } finally {

            URL.revokeObjectURL(url);
            campo.value = "";

        }
    };

    img.onerror = function() {

        URL.revokeObjectURL(url);
        campo.value = "";

        alert("Não foi possível abrir a foto.");

    };

    img.src = url;
}

function omrMarcarPonto(evento) {

    if (!omrImagem || omrPontos.length >= 4) return;

    const canvas = $("omrCanvas");

    const rect = canvas.getBoundingClientRect();

    omrPontos.push({

        x: (evento.clientX - rect.left) *
            canvas.width / rect.width,

        y: (evento.clientY - rect.top) *
            canvas.height / rect.height

    });

    omrDesenharPontos();
}

function omrDesenharPontos() {

    if (!omrImagem) return;

    const canvas = $("omrCanvas");
    const ctx = canvas.getContext("2d");

    ctx.putImageData(omrImagem, 0, 0);

    omrPontos.forEach((p,i) => {

        ctx.beginPath();
        ctx.arc(p.x, p.y, 12, 0, Math.PI * 2);

        ctx.strokeStyle = "#22c55e";
        ctx.lineWidth = 5;
        ctx.stroke();

        ctx.fillStyle = "#22c55e";
        ctx.font = "bold 30px Arial";

        ctx.fillText(i + 1, p.x + 15, p.y);

    });

    const orientacoes = [

        "Toque no centro do quadrado superior esquerdo.",
        "Toque no centro do quadrado superior direito.",
        "Toque no centro do quadrado inferior direito.",
        "Toque no centro do quadrado inferior esquerdo.",
        "Alinhamento concluído. Reconheça as respostas."

    ];

    $("omrStatus").textContent =
        orientacoes[omrPontos.length];
}

function omrReiniciarPontos() {

    omrPontos = [];

    omrDesenharPontos();
}

function omrTransformacao() {

    const origem = [

        [35,35],
        [725,35],
        [725,965],
        [35,965]

    ];

    const matriz = [];

    origem.forEach(([x,y],i) => {

        const u = omrPontos[i].x;
        const v = omrPontos[i].y;

        matriz.push([
            x,y,1,0,0,0,-u*x,-u*y,u
        ]);

        matriz.push([
            0,0,0,x,y,1,-v*x,-v*y,v
        ]);

    });

    for (let i = 0; i < 8; i++) {

        let maior = i;

        for (let j = i + 1; j < 8; j++) {

            if (Math.abs(matriz[j][i]) >
                Math.abs(matriz[maior][i])) {

                maior = j;
            }
        }

        [matriz[i], matriz[maior]] =
            [matriz[maior], matriz[i]];

        const divisor = matriz[i][i];

        if (Math.abs(divisor) < 0.000001) {

            throw new Error("Alinhamento inválido.");

        }

        for (let k = i; k < 9; k++) {
            matriz[i][k] /= divisor;
        }

        for (let j = 0; j < 8; j++) {

            if (j === i) continue;

            const fator = matriz[j][i];

            for (let k = i; k < 9; k++) {

                matriz[j][k] -= fator * matriz[i][k];

            }
        }
    }

    const h = matriz.map(l => l[8]);

    return function(x,y) {

        const d = h[6]*x + h[7]*y + 1;

        return {

            x: (h[0]*x + h[1]*y + h[2]) / d,
            y: (h[3]*x + h[4]*y + h[5]) / d

        };
    };
}

function omrIntensidade(bolha, transformar) {

    let escuros = 0;
    let total = 0;

    for (let dy = -5; dy <= 5; dy++) {

        for (let dx = -5; dx <= 5; dx++) {

            if (dx*dx + dy*dy > 25) continue;

            const p = transformar(
                bolha.x + dx,
                bolha.y + dy
            );

            const x = Math.round(p.x);
            const y = Math.round(p.y);

            if (!Number.isFinite(x) ||
                !Number.isFinite(y) ||
                x < 0 || y < 0 ||
                x >= omrImagem.width ||
                y >= omrImagem.height) continue;

            const pos =
                (y * omrImagem.width + x) * 4;

            const r = omrImagem.data[pos];
            const g = omrImagem.data[pos + 1];
            const b = omrImagem.data[pos + 2];

            const cinza =
                0.299*r + 0.587*g + 0.114*b;

            if (cinza < 150) escuros++;

            total++;
        }
    }

    return total > 0 ? escuros / total : NaN;
}

function omrReconhecer() {

    if (!omrImagem ||
        omrPontos.length !== 4 ||
        !cartaoIdentificado ||
        omrIdentidade !== cartaoIdentificado) {

        alert("Carregue a foto e marque os quatro pontos.");

        return;
    }

    try {

        const transformar = omrTransformacao();

        const avaliacao =
            cartaoIdentificado.avaliacao;

        const bolhas = omrBolhas(avaliacao);

        let reconhecidas = 0;
        let duvidosas = 0;
        let brancos = 0;
        let duplas = 0;

        for (let i = 1; i <= avaliacao.quantidade; i++) {

            const alternativas = bolhas
                .filter(b => b.questao === i)
                .map(b => ({

                    letra: b.letra,
                    intensidade:
                        omrIntensidade(b, transformar)

                }));

            const marcadas = alternativas.filter(
                a => a.intensidade >= 0.60
            );

            const incertas = alternativas.filter(
                a => !Number.isFinite(a.intensidade) ||
                (a.intensidade >= 0.20 &&
                 a.intensidade < 0.60)
            );

            const campo = $(
                "respostaCorrecao_" + i
            );

            campo.style.border = "";

            if (incertas.length) {

                campo.value = "";
                campo.style.border = "2px solid #d97706";
                duvidosas++;

            } else if (marcadas.length === 1) {

                campo.value = marcadas[0].letra;
                reconhecidas++;

            } else if (marcadas.length > 1) {

                campo.value = "DUPLA";
                duplas++;

            } else {

                campo.value = "BRANCO";
                brancos++;

            }
        }

        $("resumoNota").replaceChildren();

        $("omrStatus").textContent =

            "Leitura concluída! " +
            reconhecidas + " identificadas | " +
            brancos + " em branco | " +
            duplas + " duplas | " +
            duvidosas + " para conferência.";

        alert(
            "Reconhecimento concluído. " +
            "Confira todas as respostas antes de salvar."
        );

        $("respostasCorrecao").scrollIntoView({
            behavior: "smooth"
        });

    } catch (erro) {

        alert(
            "Não foi possível reconhecer o cartão. " +
            "Confira os quatro pontos de referência."
        );

    }
}

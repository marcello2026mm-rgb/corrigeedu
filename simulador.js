
const criarCartaoOriginalSimulador = criarCartaoResposta;

criarCartaoResposta = function(avaliacao, turma, aluno) {

    const cartao = criarCartaoOriginalSimulador(
        avaliacao, turma, aluno
    );

    const svg = cartao.querySelector("svg");

    if (!svg) return cartao;

    const bolhas = svg.querySelectorAll("circle");

    bolhas.forEach(bolha => {

        bolha.style.cursor = "pointer";

        bolha.setAttribute("fill", "#ffffff");

        bolha.addEventListener("click", function() {

            const preenchida =
                bolha.getAttribute("fill") === "#000000";

            bolha.setAttribute(
                "fill",
                preenchida ? "#ffffff" : "#000000"
            );

            atualizarContadorSimulador(
                cartao, avaliacao
            );

        });

    });

    const painel = document.createElement("div");

    painel.className = "painel simulador-controles";

    painel.innerHTML = `

        <h3>✏️ Simular preenchimento</h3>

        <p>Clique nas bolhas do cartão para marcar
        ou desmarcar as alternativas.</p>

        <p>Você pode deixar questões em branco
        ou marcar duas alternativas para testar
        o reconhecimento.</p>

        <p class="contador-simulador aviso"></p>

    `;

    const limpar = document.createElement("button");

    limpar.className = "btn largo";
    limpar.textContent = "Limpar marcações";

    limpar.onclick = function() {

        bolhas.forEach(b => {

            b.setAttribute("fill", "#ffffff");

        });

        atualizarContadorSimulador(
            cartao, avaliacao
        );

    };

    const aleatorio = document.createElement("button");

    aleatorio.className = "btn largo";

    aleatorio.textContent =
        "Preencher respostas aleatórias";

    aleatorio.onclick = function() {

        bolhas.forEach(b => {

            b.setAttribute("fill", "#ffffff");

        });

        for (let i = 0;
             i < avaliacao.quantidade;
             i++) {

            const alternativa = Math.floor(
                Math.random() *
                avaliacao.alternativas
            );

            const posicao =
                i * avaliacao.alternativas +
                alternativa;

            bolhas[posicao].setAttribute(
                "fill", "#000000"
            );

        }

        atualizarContadorSimulador(
            cartao, avaliacao
        );

    };

    const salvar = document.createElement("button");

    salvar.className = "btn verde largo";

    salvar.textContent =
        "📥 Salvar cartão preenchido (PNG)";

    salvar.onclick = async function() {

        try {

            const imagem = await omrExportarPNG(svg);

            const link = document.createElement("a");

            link.href = imagem;

            link.download =
                "CorrigeEdu_" +
                aluno.nome.replace(
                    /[^a-zA-Z0-9À-ÿ_-]/g, "_"
                ) +
                ".png";

            document.body.appendChild(link);

            link.click();

            link.remove();

        } catch (erro) {

            alert(
                "Não foi possível salvar a imagem."
            );

        }

    };

    const testar = document.createElement("button");

    testar.className = "btn verde largo";

    testar.textContent =
        "🔍 Testar correção deste cartão";

    testar.onclick = async function() {

        try {

            const imagem = await omrExportarPNG(svg);

            await testarCartaoDigital(
                imagem, avaliacao, turma, aluno
            );

        } catch (erro) {

            alert(
                "Não foi possível testar o cartão: " +
                erro.message
            );

        }

    };

    painel.append(
        limpar,
        aleatorio,
        salvar,
        testar
    );

    cartao.appendChild(painel);

    atualizarContadorSimulador(
        cartao, avaliacao
    );

    return cartao;
};

function atualizarContadorSimulador(
    cartao, avaliacao
) {

    const bolhas =
        cartao.querySelectorAll("svg circle");

    let respondidas = 0;
    let brancos = 0;
    let duplas = 0;

    for (let i = 0;
         i < avaliacao.quantidade;
         i++) {

        let marcadas = 0;

        for (let j = 0;
             j < avaliacao.alternativas;
             j++) {

            const posicao =
                i * avaliacao.alternativas + j;

            if (
                bolhas[posicao].getAttribute("fill")
                === "#000000"
            ) {

                marcadas++;

            }

        }

        if (marcadas === 0) {

            brancos++;

        } else if (marcadas === 1) {

            respondidas++;

        } else {

            duplas++;

        }

    }

    const contador = cartao.querySelector(
        ".contador-simulador"
    );

    if (contador) {

        contador.textContent =

            "Respondidas: " + respondidas +
            " | Em branco: " + brancos +
            " | Duplas: " + duplas;

    }
}

function omrExportarPNG(svg) {

    return new Promise((resolve, reject) => {

        const copia = svg.cloneNode(true);

        copia.setAttribute(
            "xmlns",
            "http://www.w3.org/2000/svg"
        );

        copia.setAttribute("width", "1520");
        copia.setAttribute("height", "2000");

        const codigo =
            new XMLSerializer()
                .serializeToString(copia);

        const arquivo = new Blob(

            [codigo],

            {
                type: "image/svg+xml;charset=utf-8"
            }

        );

        const url = URL.createObjectURL(arquivo);

        const img = new Image();

        img.onload = function() {

            try {

                const canvas =
                    document.createElement("canvas");

                canvas.width = 1520;
                canvas.height = 2000;

                const ctx = canvas.getContext("2d");

                ctx.fillStyle = "#ffffff";

                ctx.fillRect(
                    0, 0,
                    canvas.width, canvas.height
                );

                ctx.drawImage(
                    img, 0, 0,
                    canvas.width, canvas.height
                );

                resolve(
                    canvas.toDataURL("image/png")
                );

            } catch (erro) {

                reject(erro);

            } finally {

                URL.revokeObjectURL(url);

            }

        };

        img.onerror = function() {

            URL.revokeObjectURL(url);

            reject(
                new Error("Falha ao gerar imagem.")
            );

        };

        img.src = url;

    });
}

async function testarCartaoDigital(
    imagem, avaliacao, turma, aluno
) {

    if (typeof jsQR !== "function") {

        throw new Error(
            "Biblioteca QR Code indisponível."
        );

    }

    const img = new Image();

    await new Promise((resolve, reject) => {

        img.onload = resolve;
        img.onerror = reject;
        img.src = imagem;

    });

    const canvas = document.createElement("canvas");

    canvas.width = img.width;
    canvas.height = img.height;

    const ctx = canvas.getContext("2d");

    ctx.drawImage(img, 0, 0);

    const pixels = ctx.getImageData(
        0, 0, canvas.width, canvas.height
    );

    const codigo = jsQR(
        pixels.data,
        pixels.width,
        pixels.height
    );

    if (!codigo) {

        throw new Error(
            "QR Code não identificado na imagem."
        );

    }

    let dados;

    try {

        dados = JSON.parse(codigo.data);

    } catch {

        throw new Error("QR Code inválido.");

    }

    if (
        dados.sistema !== "CorrigeEdu" ||
        dados.layout !== 2 ||
        dados.avaliacao !== avaliacao.id ||
        dados.aluno !== aluno.id ||
        dados.turma !== turma.id
    ) {

        throw new Error("Cartão incompatível.");

    }

    abrir("corrigir");

    identificarCartao(codigo.data);

    if (!cartaoIdentificado) {

        throw new Error(
            "Não foi possível identificar o aluno."
        );

    }

    omrImagem = pixels;

    omrIdentidade = cartaoIdentificado;

    const escalaX = canvas.width / 760;
    const escalaY = canvas.height / 1000;

    omrPontos = [

        {
            x: 35 * escalaX,
            y: 35 * escalaY
        },

        {
            x: 725 * escalaX,
            y: 35 * escalaY
        },

        {
            x: 725 * escalaX,
            y: 965 * escalaY
        },

        {
            x: 35 * escalaX,
            y: 965 * escalaY
        }

    ];

    const tela = $("omrCanvas");

    tela.width = canvas.width;
    tela.height = canvas.height;

    tela.style.display = "block";

    tela.onclick = omrMarcarPonto;

    omrDesenharPontos();

    omrReconhecer();

}

const estiloSimulador =
    document.createElement("style");

estiloSimulador.textContent = `

.simulador-controles {

    margin-top: 15px;
    padding: 15px;
    background: #f0fdf4;
    color: #164e63;
    border: 1px solid #bbf7d0;
    border-radius: 10px;

}

.simulador-controles button {

    margin-top: 8px;

}

.cartao-omr svg circle:hover {

    stroke: #15803d;
    stroke-width: 3;

}

@media print {

    .simulador-controles {

        display: none !important;

    }

    .cartao-omr svg circle {

        stroke: #000000;
        stroke-width: 1.5;

    }

}

`;

document.head.appendChild(estiloSimulador);

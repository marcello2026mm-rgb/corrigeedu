
/* CorrigeEdu - Versão 2.1.3
   Reconhecimento automático dos marcadores OMR */

function omrLocalizarMarcadores() {

    if (!omrImagem || !omrImagem.data) {
        throw new Error("Carregue a imagem do cartão.");
    }

    const imagem = omrImagem;

    const largura = imagem.width;
    const altura = imagem.height;

    const escala = Math.min(
        1, 1200 / Math.max(largura, altura)
    );

    const original = document.createElement("canvas");

    original.width = largura;
    original.height = altura;

    original.getContext("2d").putImageData(
        imagem, 0, 0
    );

    const reduzido = document.createElement("canvas");

    reduzido.width = Math.round(largura * escala);
    reduzido.height = Math.round(altura * escala);

    const contexto = reduzido.getContext("2d", {
        willReadFrequently: true
    });

    contexto.drawImage(
        original,
        0, 0,
        reduzido.width,
        reduzido.height
    );

    const w = reduzido.width;
    const h = reduzido.height;

    const pixels = contexto.getImageData(
        0, 0, w, h
    ).data;

    const mascara = new Uint8Array(w * h);

    for (let i = 0; i < w * h; i++) {

        const p = i * 4;

        const cinza =
            pixels[p] * 0.299 +
            pixels[p + 1] * 0.587 +
            pixels[p + 2] * 0.114;

        mascara[i] = cinza < 100 ? 1 : 0;
    }

    const visitados = new Uint8Array(w * h);
    const fila = new Int32Array(w * h);

    const candidatos = [];

    const ladoMinimo = Math.max(
        5, Math.min(w,h) * 0.006
    );

    const ladoMaximo = Math.min(w,h) * 0.065;

    for (let inicio = 0; inicio < mascara.length; inicio++) {

        if (!mascara[inicio] || visitados[inicio]) {
            continue;
        }

        let primeiro = 0;
        let ultimo = 1;

        fila[0] = inicio;
        visitados[inicio] = 1;

        let minX = w;
        let maxX = 0;
        let minY = h;
        let maxY = 0;

        let area = 0;
        let somaX = 0;
        let somaY = 0;

        while (primeiro < ultimo) {

            const posicao = fila[primeiro++];

            const x = posicao % w;
            const y = Math.floor(posicao / w);

            area++;

            somaX += x;
            somaY += y;

            minX = Math.min(minX, x);
            maxX = Math.max(maxX, x);
            minY = Math.min(minY, y);
            maxY = Math.max(maxY, y);

            const vizinhos = [
                x > 0 ? posicao - 1 : -1,
                x < w - 1 ? posicao + 1 : -1,
                y > 0 ? posicao - w : -1,
                y < h - 1 ? posicao + w : -1
            ];

            for (const vizinho of vizinhos) {

                if (vizinho < 0 ||
                    visitados[vizinho] ||
                    !mascara[vizinho]) {
                    continue;
                }

                visitados[vizinho] = 1;

                fila[ultimo++] = vizinho;
            }
        }

        const larguraObjeto = maxX - minX + 1;
        const alturaObjeto = maxY - minY + 1;

        if (larguraObjeto < ladoMinimo ||
            alturaObjeto < ladoMinimo ||
            larguraObjeto > ladoMaximo ||
            alturaObjeto > ladoMaximo) {
            continue;
        }

        const proporcao =
            larguraObjeto / alturaObjeto;

        const preenchimento =
            area / (larguraObjeto * alturaObjeto);

        if (proporcao < 0.65 ||
            proporcao > 1.55 ||
            preenchimento < 0.70) {
            continue;
        }

        candidatos.push({

            x: somaX / area,
            y: somaY / area,

            lado: Math.sqrt(
                larguraObjeto * alturaObjeto
            ),

            preenchimento
        });
    }

    const cantos = [

        {x: 0, y: 0},

        {x: w, y: 0},

        {x: w, y: h},

        {x: 0, y: h}
    ];

    const grupos = cantos.map((canto, indice) => {

        return candidatos.filter(p => {

            const esquerda = p.x < w * 0.30;
            const direita = p.x > w * 0.70;

            const superior = p.y < h * 0.30;
            const inferior = p.y > h * 0.70;

            if (indice === 0) {
                return esquerda && superior;
            }

            if (indice === 1) {
                return direita && superior;
            }

            if (indice === 2) {
                return direita && inferior;
            }

            return esquerda && inferior;

        }).sort((a,b) => {

            const distanciaA = Math.hypot(
                a.x - canto.x,
                a.y - canto.y
            );

            const distanciaB = Math.hypot(
                b.x - canto.x,
                b.y - canto.y
            );

            return distanciaA - distanciaB;

        }).slice(0, 5);
    });

    if (grupos.some(g => g.length === 0)) {
        return null;
    }

    let melhor = null;
    let melhorPontuacao = Infinity;
    let segundaPontuacao = Infinity;

    for (const a of grupos[0]) {
        for (const b of grupos[1]) {
            for (const c of grupos[2]) {
                for (const d of grupos[3]) {

                    const pontos = [a,b,c,d];

                    const lados = pontos.map(
                        p => p.lado
                    );

                    const menor = Math.min(...lados);
                    const maior = Math.max(...lados);

                    if (maior / menor > 1.6) {
                        continue;
                    }

                    const topo = Math.hypot(
                        b.x-a.x, b.y-a.y
                    );

                    const base = Math.hypot(
                        c.x-d.x, c.y-d.y
                    );

                    const esquerda = Math.hypot(
                        d.x-a.x, d.y-a.y
                    );

                    const direita = Math.hypot(
                        c.x-b.x, c.y-b.y
                    );

                    const larguraMedia =
                        (topo + base) / 2;

                    const alturaMedia =
                        (esquerda + direita) / 2;

                    const proporcao =
                        larguraMedia / alturaMedia;

                    const proporcaoEsperada =
                        690 / 930;

                    if (larguraMedia < w * 0.45 ||
                        alturaMedia < h * 0.45) {
                        continue;
                    }

                    if (Math.abs(
                        proporcao / proporcaoEsperada - 1
                    ) > 0.25) {
                        continue;
                    }

                    if (Math.max(topo,base) /
                        Math.min(topo,base) > 1.35 ||
                        Math.max(esquerda,direita) /
                        Math.min(esquerda,direita) > 1.35) {
                        continue;
                    }

                    const ladoEsperado =
                        (larguraMedia / 690 +
                         alturaMedia / 930) / 2 * 20;

                    const erroTamanho =
                        lados.reduce((s,l) =>
                            s + Math.abs(
                                l / ladoEsperado - 1
                            ), 0
                        ) / 4;

                    if (erroTamanho > 0.35) {
                        continue;
                    }

                    const pontuacao =

                        Math.abs(
                            proporcao /
                            proporcaoEsperada - 1
                        ) +

                        erroTamanho +

                        (maior / menor - 1) * 0.3 +

                        Math.abs(topo-base) /
                            larguraMedia +

                        Math.abs(esquerda-direita) /
                            alturaMedia;

                    if (pontuacao < melhorPontuacao) {

                        segundaPontuacao =
                            melhorPontuacao;

                        melhorPontuacao = pontuacao;

                        melhor = pontos;

                    } else if (
                        pontuacao < segundaPontuacao
                    ) {

                        segundaPontuacao = pontuacao;
                    }
                }
            }
        }
    }

    if (!melhor ||
        melhorPontuacao > 0.65 ||
        segundaPontuacao - melhorPontuacao < 0.08) {
        return null;
    }

    return melhor.map(p => ({

        x: p.x * largura / w,

        y: p.y * altura / h
    }));
}

function omrDetectarAutomaticamente() {

    const status = $("omrStatus");

    if (!status) return;

    if (!omrImagem || !cartaoIdentificado) {

        status.textContent =
            "Carregue e identifique o cartão primeiro.";

        return;
    }

    try {

        const pontos = omrLocalizarMarcadores();

        if (!pontos) {

            status.textContent =
                "Detecção inconclusiva. " +
                "Marque os quatro pontos manualmente.";

            return;
        }

        omrPontos = pontos;

        omrDesenharPontos();

        status.textContent =
            "Quatro marcadores encontrados. " +
            "Confira a posição dos pontos antes " +
            "de reconhecer as respostas.";

    } catch (erro) {

        status.textContent =
            "Detecção automática indisponível: " +
            erro.message;
    }
}

function omrAdicionarBotaoAutomatico() {

    const canvas = $("omrCanvas");

    if (!canvas) return;

    if ($("botaoOMRAutomatico")) return;

    const painel = document.createElement("div");

    painel.style.margin = "12px 0";

    const botao = document.createElement("button");

    botao.id = "botaoOMRAutomatico";

    botao.type = "button";

    botao.className = "btn verde largo";

    botao.textContent =
        "🎯 Detectar marcadores automaticamente";

    botao.onclick = omrDetectarAutomaticamente;

    painel.append(botao);

    const aviso = document.createElement("small");

    aviso.textContent =
        "Confira os pontos encontrados antes " +
        "de reconhecer as respostas.";

    aviso.style.display = "block";
    aviso.style.marginTop = "8px";

    painel.append(aviso);

    canvas.before(painel);
}

const mostrarConferenciaAntesAutomatico =
    mostrarConferencia;

mostrarConferencia = function () {

    mostrarConferenciaAntesAutomatico();

    omrAdicionarBotaoAutomatico();
};

console.log(
    "CorrigeEdu: módulo OMR automático carregado."
);

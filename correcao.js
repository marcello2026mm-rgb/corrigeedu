
let resultados = carregar("corrigeedu_resultados");

let cameraCorrecao = null;
let quadroCorrecao = null;
let leituraAtiva = false;
let sessaoCamera = 0;
let cartaoIdentificado = null;

function abrirCorrecao() {

    pararCamera();

    cartaoIdentificado = null;

    document.querySelectorAll(".pagina").forEach(
        p => p.classList.remove("ativa")
    );

    let tela = $("telaCorrecao");

    if (!tela) {

        tela = document.createElement("section");
        tela.id = "telaCorrecao";
        tela.className = "pagina";

        document.querySelector("main").appendChild(tela);

    }

    tela.classList.add("ativa");

    tela.innerHTML = `

        <h2>📷 Corrigir avaliações</h2>

        <div class="painel">

            <p>Aponte a câmera para o QR Code
            do cartão-resposta.</p>

            <video id="videoCorrecao"
            autoplay muted playsinline
            style="width:100%;background:#111;
            border-radius:12px;">
            </video>

            <canvas id="canvasCorrecao"
            style="display:none"></canvas>

            <p class="aviso" id="statusCorrecao">
                Câmera desligada.
            </p>

            <button class="btn verde largo"
            onclick="iniciarCamera()">
                📷 Ativar câmera
            </button>

            <button class="btn largo"
            onclick="pararCamera()">
                Desligar câmera
            </button>

            <label>Ou selecione uma foto do cartão</label>

            <input type="file"
            accept="image/*"
            onchange="lerFotoCartao(this)">

        </div>

        <div id="dadosCorrecao"></div>

        <button class="btn"
        onclick="pararCamera();abrir('inicio')">
            ← Voltar ao início
        </button>

    `;

    window.scrollTo(0, 0);
}

async function iniciarCamera() {

    pararCamera();

    if (typeof jsQR !== "function") {

        $("statusCorrecao").textContent =
            "Biblioteca de leitura não carregada.";

        return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {

        $("statusCorrecao").textContent =
            "Câmera indisponível neste navegador.";

        return;
    }

    const sessao = sessaoCamera;

    try {

        const stream =
            await navigator.mediaDevices.getUserMedia({

                video: {
                    facingMode: {
                        ideal: "environment"
                    },
                    width: { ideal: 1280 },
                    height: { ideal: 720 }
                },

                audio: false

            });

        if (sessao !== sessaoCamera) {

            stream.getTracks().forEach(t => t.stop());
            return;

        }

        cameraCorrecao = stream;

        const video = $("videoCorrecao");

        video.srcObject = stream;

        await video.play();

        if (sessao !== sessaoCamera) return;

        leituraAtiva = true;

        $("statusCorrecao").textContent =
            "Procurando QR Code...";

        escanearCartao();

    } catch (erro) {

        if (sessao !== sessaoCamera) return;

        pararCamera();

        $("statusCorrecao").textContent =
            "Não foi possível acessar a câmera. " +
            "Verifique as permissões do navegador.";

    }
}

function pararCamera() {

    sessaoCamera++;

    leituraAtiva = false;

    if (quadroCorrecao !== null) {

        cancelAnimationFrame(quadroCorrecao);
        quadroCorrecao = null;

    }

    if (cameraCorrecao) {

        cameraCorrecao.getTracks().forEach(
            t => t.stop()
        );

        cameraCorrecao = null;

    }

    if ($("videoCorrecao")) {

        $("videoCorrecao").srcObject = null;

    }

    if ($("statusCorrecao")) {

        $("statusCorrecao").textContent =
            "Câmera desligada.";

    }
}

function escanearCartao() {

    if (!leituraAtiva) return;

    const video = $("videoCorrecao");
    const canvas = $("canvasCorrecao");

    if (video.readyState >= 2 &&
        video.videoWidth > 0) {

        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;

        const ctx = canvas.getContext(
            "2d",
            { willReadFrequently: true }
        );

        ctx.drawImage(
            video, 0, 0,
            canvas.width, canvas.height
        );

        const imagem = ctx.getImageData(
            0, 0, canvas.width, canvas.height
        );

        const codigo = jsQR(
            imagem.data,
            imagem.width,
            imagem.height
        );

        if (codigo) {

            identificarCartao(codigo.data);
            return;

        }
    }

    quadroCorrecao =
        requestAnimationFrame(escanearCartao);
}

function lerFotoCartao(campo) {

    const arquivo = campo.files[0];

    if (!arquivo) return;

    pararCamera();

    if (typeof jsQR !== "function") {

        $("statusCorrecao").textContent =
            "Biblioteca de leitura indisponível.";

        return;
    }

    const sessao = sessaoCamera;
    const imagem = new Image();

    const endereco = URL.createObjectURL(arquivo);

    imagem.onload = function() {

        try {

            if (sessao !== sessaoCamera) return;

            const canvas = $("canvasCorrecao");

            const escala = Math.min(
                1,
                2400 / Math.max(
                    imagem.width,
                    imagem.height
                )
            );

            canvas.width =
                Math.round(imagem.width * escala);

            canvas.height =
                Math.round(imagem.height * escala);

            const ctx = canvas.getContext("2d");

            ctx.drawImage(
                imagem, 0, 0,
                canvas.width, canvas.height
            );

            const dados = ctx.getImageData(
                0, 0, canvas.width, canvas.height
            );

            const codigo = jsQR(
                dados.data,
                dados.width,
                dados.height
            );

            if (codigo) {

                identificarCartao(codigo.data);

            } else {

                $("statusCorrecao").textContent =
                    "QR Code não encontrado na foto.";

            }

        } finally {

            URL.revokeObjectURL(endereco);
            campo.value = "";

        }
    };

    imagem.onerror = function() {

        URL.revokeObjectURL(endereco);

        if (sessao === sessaoCamera) {

            $("statusCorrecao").textContent =
                "Não foi possível abrir a imagem.";

        }

        campo.value = "";

    };

    imagem.src = endereco;
}

function identificarCartao(texto) {

    pararCamera();

    let dados;

    try {

        dados = JSON.parse(texto);

    } catch {

        $("statusCorrecao").textContent =
            "QR Code não pertence ao CorrigeEdu.";

        return;
    }

    if (!dados ||
        dados.sistema !== "CorrigeEdu" ||
        dados.modelo !== 1) {

        $("statusCorrecao").textContent =
            "Modelo de cartão incompatível.";

        return;
    }

    const avaliacao = avaliacoes.find(
        a => a.id === dados.avaliacao
    );

    const aluno = alunos.find(
        a => a.id === dados.aluno
    );

    const turma = turmas.find(
        t => t.id === dados.turma
    );

    if (!avaliacao || !aluno || !turma ||
        aluno.turmaId !== turma.id ||
        avaliacao.turmaId !== turma.id) {

        $("statusCorrecao").textContent =
            "Aluno, turma ou avaliação não encontrados.";

        return;
    }

    cartaoIdentificado = {

        avaliacao,
        aluno,
        turma

    };

    $("statusCorrecao").textContent =
        "✅ Cartão identificado com sucesso!";

    mostrarConferencia();
}

function mostrarConferencia() {

    const { avaliacao, aluno, turma } =
        cartaoIdentificado;

    const anterior = resultados.find(r =>
        r.avaliacaoId === avaliacao.id &&
        r.alunoId === aluno.id
    );

    const area = $("dadosCorrecao");

    area.innerHTML = `

        <div class="painel">

            <h3>✅ Cartão identificado</h3>

            <p><b>Aluno:</b>
                ${textoSeguro(aluno.nome)}
            </p>

            <p><b>Turma:</b>
                ${textoSeguro(turma.nome)}
            </p>

            <p><b>Avaliação:</b>
                ${textoSeguro(avaliacao.nome)}
            </p>

            <p><b>Disciplina:</b>
                ${textoSeguro(avaliacao.disciplina)}
            </p>

            <p class="aviso">
                Confira e informe as alternativas
                marcadas pelo aluno.
            </p>

            <div id="respostasCorrecao"></div>

            <button class="btn verde largo"
            onclick="calcularNota()">
                Calcular nota
            </button>

            <div id="resumoNota"></div>

        </div>

    `;

    const letras = ["A","B","C","D","E"]
        .slice(0, avaliacao.alternativas);

    for (let i = 1;
         i <= avaliacao.quantidade;
         i++) {

        const linha = document.createElement("div");

        linha.className = "registro";

        const rotulo = document.createElement("label");

        rotulo.textContent = "Questão " +
            String(i).padStart(2,"0");

        const seletor = document.createElement("select");

        seletor.id = "respostaCorrecao_" + i;

        seletor.add(new Option("Não conferida", ""));

        letras.forEach(l => {

            seletor.add(new Option(l, l));

        });

        seletor.add(new Option(
            "Em branco", "BRANCO"
        ));

        seletor.add(new Option(
            "Dupla marcação", "DUPLA"
        ));

        seletor.value =
            anterior?.respostas?.[i - 1] || "";

        seletor.onchange = () => {

            $("resumoNota").replaceChildren();

        };

        linha.append(rotulo, seletor);

        $("respostasCorrecao").appendChild(linha);

    }

    area.scrollIntoView({ behavior: "smooth" });
}

function obterCorrecao() {

    if (!cartaoIdentificado) return null;

    const { avaliacao, aluno, turma } =
        cartaoIdentificado;

    const respostas = [];

    let acertos = 0;
    let erros = 0;
    let brancos = 0;
    let duplas = 0;

    for (let i = 1;
         i <= avaliacao.quantidade;
         i++) {

        const resposta =
            $("respostaCorrecao_" + i).value;

        if (!resposta) {

            alert(
                "Confira a resposta da questão " + i
            );

            return null;
        }

        respostas.push(resposta);

        if (resposta === "BRANCO") {

            brancos++;

        } else if (resposta === "DUPLA") {

            duplas++;

        } else if (
            resposta ===
            avaliacao.questoes[i - 1].resposta
        ) {

            acertos++;

        } else {

            erros++;

        }
    }

    const nota = Number(
        (
            acertos / avaliacao.quantidade *
            avaliacao.valor
        ).toFixed(2)
    );

    return {

        avaliacaoId: avaliacao.id,
        alunoId: aluno.id,
        turmaId: turma.id,
        respostas,
        acertos,
        erros,
        brancos,
        duplas,
        nota,
        valorTotal: avaliacao.valor,
        data: new Date().toISOString()

    };
}

function calcularNota() {

    const resultado = obterCorrecao();

    if (!resultado) return;

    $("resumoNota").innerHTML = `

        <div style="padding:20px;
        background:#f0fdf4;
        border-radius:12px;
        color:#166534;
        margin-top:15px;
        text-align:center;">

            <h3>Resultado da avaliação</h3>

            <h1 style="font-size:42px;">
                ${resultado.nota.toLocaleString("pt-BR")}
            </h1>

            <p>Valor total: ${resultado.valorTotal}</p>

            <p>✅ Acertos: ${resultado.acertos}</p>

            <p>❌ Erros: ${resultado.erros}</p>

            <p>⚪ Em branco: ${resultado.brancos}</p>

            <p>⚠️ Dupla marcação: ${resultado.duplas}</p>

        </div>

        <button class="btn verde largo"
        onclick="salvarCorrecao()">
            Salvar e corrigir próxima prova
        </button>

    `;

    $("resumoNota").scrollIntoView({
        behavior: "smooth"
    });
}

function salvarCorrecao() {

    const resultado = obterCorrecao();

    if (!resultado) return;

    const existente = resultados.find(r =>
        r.avaliacaoId === resultado.avaliacaoId &&
        r.alunoId === resultado.alunoId
    );

    if (existente && !confirm(
        "Já existe uma nota para este aluno. " +
        "Deseja substituir?"
    )) return;

    const novosResultados = [

        ...resultados.filter(r =>
            !(r.avaliacaoId === resultado.avaliacaoId &&
              r.alunoId === resultado.alunoId)
        ),

        {
            ...resultado,
            id: existente?.id || novoId()
        }

    ];

    try {

        localStorage.setItem(
            "corrigeedu_resultados",
            JSON.stringify(novosResultados)
        );

        resultados = novosResultados;

        alert("Resultado salvo com sucesso!");

        abrirCorrecao();

    } catch {

        alert("Não foi possível salvar o resultado.");

    }
}

function abrirResultados() {

    pararCamera();

    document.querySelectorAll(".pagina").forEach(
        p => p.classList.remove("ativa")
    );

    let tela = $("telaResultados");

    if (!tela) {

        tela = document.createElement("section");
        tela.id = "telaResultados";
        tela.className = "pagina";

        document.querySelector("main").appendChild(tela);

    }

    tela.classList.add("ativa");

    tela.innerHTML = `

        <h2>📊 Resultados</h2>

        <div class="painel">

            <label>Selecione a avaliação</label>

            <select id="filtroResultado"
            onchange="listarResultados()">
            </select>

            <div id="listaResultados"></div>

        </div>

        <button class="btn"
        onclick="abrir('inicio')">
            ← Voltar ao início
        </button>

    `;

    $("filtroResultado").add(
        new Option("Todas as avaliações", "")
    );

    avaliacoes.forEach(a => {

        $("filtroResultado").add(
            new Option(
                a.nome + " - " + a.disciplina,
                a.id
            )
        );

    });

    listarResultados();

    window.scrollTo(0, 0);
}

function listarResultados() {

    const filtro = $("filtroResultado").value;

    const lista = $("listaResultados");

    lista.replaceChildren();

    const registros = resultados.filter(r =>
        !filtro || r.avaliacaoId === filtro
    );

    if (!registros.length) {

        lista.textContent =
            "Nenhum resultado registrado.";

        return;
    }

    registros.forEach(r => {

        const aluno = alunos.find(
            a => a.id === r.alunoId
        );

        const avaliacao = avaliacoes.find(
            a => a.id === r.avaliacaoId
        );

        const turma = turmas.find(
            t => t.id === r.turmaId
        );

        const item = document.createElement("div");

        item.className = "registro";

        item.innerHTML = `

            <strong>
                ${textoSeguro(
                    aluno?.nome || "Aluno removido"
                )}
            </strong>

            <p>
                ${textoSeguro(turma?.nome || "")}
            </p>

            <p>
                ${textoSeguro(
                    avaliacao?.nome ||
                    "Avaliação removida"
                )}
            </p>

            <h2 style="color:#15803d">
                Nota: ${Number(r.nota)
                    .toLocaleString("pt-BR")}
            </h2>

            <small>
                Acertos: ${r.acertos} |
                Erros: ${r.erros} |
                Brancos: ${r.brancos} |
                Duplas: ${r.duplas}
            </small>

        `;

        lista.appendChild(item);

    });
}

window.addEventListener("pagehide", pararCamera);

document.addEventListener("visibilitychange", () => {

    if (document.hidden) pararCamera();

});

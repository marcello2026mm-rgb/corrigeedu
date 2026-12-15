

let avaliacoes = carregar("corrigeedu_avaliacoes");
let avaliacaoEditando = null;

function salvarAvaliacoes(dados) {
    try {
        localStorage.setItem(
            "corrigeedu_avaliacoes",
            JSON.stringify(dados)
        );
        avaliacoes = dados;
        return true;
    } catch {
        alert("Não foi possível salvar a avaliação.");
        return false;
    }
}

function abrirAvaliacoes() {

    document.querySelectorAll(".pagina").forEach(
        p => p.classList.remove("ativa")
    );

    let tela = document.getElementById("telaAvaliacoes");

    if (!tela) {
        tela = document.createElement("section");
        tela.id = "telaAvaliacoes";
        tela.className = "pagina";
        document.querySelector("main").appendChild(tela);
    }

    tela.classList.add("ativa");

    tela.innerHTML = `
        <h2>📝 Minhas avaliações</h2>

        <div class="painel">

            <h3 id="tituloAvaliacao">Nova avaliação</h3>

            <form id="formAvaliacao">

                <label>Título da avaliação</label>
                <input id="nomeAvaliacao"
                placeholder="Ex.: Avaliação do 1º bimestre"
                required>

                <label>Disciplina</label>
                <input id="disciplinaAvaliacao"
                placeholder="Ex.: Matemática" required>

                <label>Turma</label>
                <select id="turmaAvaliacao" required>
                </select>

                <label>Data da avaliação</label>
                <input type="date" id="dataAvaliacao" required>

                <label>Quantidade de questões</label>
                <input type="number" id="quantidadeQuestoes"
                min="1" max="90" value="10" required>

                <label>Quantidade de alternativas</label>
                <select id="quantidadeAlternativas">
                    <option value="3">A até C</option>
                    <option value="4">A até D</option>
                    <option value="5" selected>A até E</option>
                </select>

                <label>Valor total da avaliação</label>
                <input type="number" id="valorAvaliacao"
                min="0.01" max="1000" step="0.01"
                value="10" required>

                <p class="aviso" id="valorQuestao"></p>

                <button type="button"
                class="btn largo"
                onclick="gerarGabarito()">
                    Gerar gabarito
                </button>

                <div id="areaGabarito"></div>

                <button type="submit"
                class="btn verde largo">
                    Salvar avaliação
                </button>

                <button type="button"
                class="btn largo"
                onclick="abrirAvaliacoes()">
                    Limpar formulário
                </button>

            </form>

        </div>

        <div class="painel">
            <h3>Avaliações cadastradas</h3>
            <div id="listaAvaliacoes"></div>
        </div>

        <button class="btn" onclick="abrir('inicio')">
            ← Voltar ao início
        </button>
    `;

    avaliacaoEditando = null;

    const campoTurma = $("turmaAvaliacao");

    campoTurma.add(new Option("Selecione uma turma", ""));

    turmas.forEach(t => {
        campoTurma.add(
            new Option(t.nome + " - " + t.ano, t.id)
        );
    });

    const hoje = new Date();

    $("dataAvaliacao").value =
        hoje.getFullYear() + "-" +
        String(hoje.getMonth() + 1).padStart(2, "0") + "-" +
        String(hoje.getDate()).padStart(2, "0");

    $("quantidadeQuestoes").onchange = () => gerarGabarito();
    $("quantidadeAlternativas").onchange = () => gerarGabarito();
    $("valorAvaliacao").oninput = atualizarValorQuestao;

    $("formAvaliacao").onsubmit = cadastrarAvaliacao;

    gerarGabarito();
    listarAvaliacoes();

    window.scrollTo(0, 0);
}

function atualizarValorQuestao() {

    const quantidade = Number($("quantidadeQuestoes").value);
    const valor = Number($("valorAvaliacao").value);

    $("valorQuestao").textContent =
        quantidade > 0 && valor > 0
        ? "Valor por questão: " +
          (valor / quantidade).toLocaleString("pt-BR", {
              maximumFractionDigits: 4
          }) + " ponto(s)"
        : "Informe valores válidos.";
}

function gerarGabarito(dados = null) {

    const quantidade = Number($("quantidadeQuestoes").value);
    const alternativas = Number($("quantidadeAlternativas").value);

    if (!Number.isInteger(quantidade) ||
        quantidade < 1 || quantidade > 90) {

        alert("Informe de 1 a 90 questões.");
        return;
    }

    const letras = ["A", "B", "C", "D", "E"]
        .slice(0, alternativas);

    const area = $("areaGabarito");

    const anteriores = dados || Array.from(
        area.querySelectorAll(".questao-gabarito")
    ).map((item, i) => ({
        resposta: item.querySelector("input:checked")?.value || "",
        conteudo: item.querySelector(".conteudo-questao").value
    }));

    area.replaceChildren();

    const titulo = document.createElement("h3");
    titulo.textContent = "Gabarito oficial";
    area.appendChild(titulo);

    for (let i = 1; i <= quantidade; i++) {

        const bloco = document.createElement("div");
        bloco.className = "registro questao-gabarito";

        const numero = document.createElement("strong");
        numero.textContent = "Questão " +
            String(i).padStart(2, "0");

        bloco.appendChild(numero);

        const linha = document.createElement("div");

        linha.style.display = "flex";
        linha.style.gap = "8px";
        linha.style.marginTop = "12px";

        letras.forEach(letra => {

            const rotulo = document.createElement("label");

            rotulo.style.flex = "1";
            rotulo.style.textAlign = "center";
            rotulo.style.padding = "8px 2px";
            rotulo.style.border = "1px solid #cbd5e1";
            rotulo.style.borderRadius = "10px";
            rotulo.style.cursor = "pointer";

            const radio = document.createElement("input");

            radio.type = "radio";
            radio.name = "questao_" + i;
            radio.value = letra;
            radio.required = true;
            radio.style.width = "auto";
            radio.style.accentColor = "#15803d";

            radio.checked =
                anteriores[i - 1]?.resposta === letra;

            rotulo.append(
                radio,
                document.createTextNode(" " + letra)
            );

            linha.appendChild(rotulo);

        });

        bloco.appendChild(linha);

        const conteudo = document.createElement("input");

        conteudo.className = "conteudo-questao";
        conteudo.placeholder = "Conteúdo ou habilidade (opcional)";
        conteudo.style.marginTop = "10px";

        conteudo.value =
            anteriores[i - 1]?.conteudo || "";

        bloco.appendChild(conteudo);
        area.appendChild(bloco);
    }

    atualizarValorQuestao();
}

function cadastrarAvaliacao(e) {

    e.preventDefault();

    const nome = $("nomeAvaliacao").value.trim();
    const disciplina = $("disciplinaAvaliacao").value.trim();
    const turmaId = $("turmaAvaliacao").value;
    const quantidade = Number($("quantidadeQuestoes").value);
    const alternativas = Number($("quantidadeAlternativas").value);
    const valor = Number($("valorAvaliacao").value);
    const data = $("dataAvaliacao").value;

    if (!nome || !disciplina || !data ||
        !turmas.some(t => t.id === turmaId) ||
        !Number.isInteger(quantidade) ||
        quantidade < 1 || quantidade > 90 ||
        ![3,4,5].includes(alternativas) ||
        !Number.isFinite(valor) || valor <= 0) {

        alert("Confira os dados da avaliação.");
        return;
    }

    const questoes = [];

    for (let i = 1; i <= quantidade; i++) {

        const marcada = document.querySelector(
            'input[name="questao_' + i + '"]:checked'
        );

        const campo = document.querySelectorAll(
            ".conteudo-questao"
        )[i - 1];

        if (!marcada || !campo ||
            !["A","B","C","D","E"]
                .slice(0, alternativas)
                .includes(marcada.value)) {

            alert("Confira o gabarito da questão " + i);
            return;
        }

        questoes.push({
            numero: i,
            resposta: marcada.value,
            conteudo: campo.value.trim()
        });
    }

    const registro = {

        id: avaliacaoEditando || novoId(),
        nome,
        disciplina,
        turmaId,
        data,
        quantidade,
        alternativas,
        valor,
        questoes

    };

    const novosDados = avaliacaoEditando
        ? avaliacoes.map(a =>
            a.id === avaliacaoEditando ? registro : a
          )
        : [...avaliacoes, registro];

    if (salvarAvaliacoes(novosDados)) {

        alert("Avaliação salva com sucesso!");
        abrirAvaliacoes();

    }
}

function listarAvaliacoes() {

    const lista = $("listaAvaliacoes");

    lista.replaceChildren();

    if (!avaliacoes.length) {
        lista.textContent = "Nenhuma avaliação cadastrada.";
        return;
    }

    avaliacoes.forEach(a => {

        const turma = turmas.find(t => t.id === a.turmaId);

        const item = document.createElement("div");
        item.className = "registro";

        const titulo = document.createElement("strong");
        titulo.textContent = a.nome;

        const info = document.createElement("small");

        info.textContent =
            a.disciplina + " | " +
            (turma?.nome || "Turma removida") +
            " | " + a.quantidade + " questões" +
            " | Valor: " + a.valor;

        const data = document.createElement("small");

        data.textContent = "Data: " +
            a.data.split("-").reverse().join("/");

        const acoes = document.createElement("div");
        acoes.className = "acoes";

        acoes.append(

            criarBotao(
                "Ver gabarito",
                "verde",
                () => visualizarGabarito(a.id)
            ),

            criarBotao(
                "Editar",
                "",
                () => editarAvaliacao(a.id)
            ),

            criarBotao(
                "Excluir",
                "vermelho",
                () => excluirAvaliacao(a.id)
            )
        );

        item.append(titulo, info, data, acoes);
        lista.appendChild(item);
    });
}

function editarAvaliacao(id) {

    const a = avaliacoes.find(item => item.id === id);

    if (!a) return;

    abrirAvaliacoes();

    avaliacaoEditando = id;

    $("tituloAvaliacao").textContent = "Editar avaliação";
    $("nomeAvaliacao").value = a.nome;
    $("disciplinaAvaliacao").value = a.disciplina;
    $("turmaAvaliacao").value = a.turmaId;
    $("dataAvaliacao").value = a.data;
    $("quantidadeQuestoes").value = a.quantidade;
    $("quantidadeAlternativas").value = a.alternativas;
    $("valorAvaliacao").value = a.valor;

    gerarGabarito(a.questoes);

    window.scrollTo(0, 0);
}

function visualizarGabarito(id) {

    const a = avaliacoes.find(item => item.id === id);

    if (!a) return;

    const respostas = a.questoes.map(q =>
        String(q.numero).padStart(2, "0") +
        " - " + q.resposta
    ).join("\n");

    alert(
        "GABARITO OFICIAL\n\n" +
        a.nome + "\n" +
        a.disciplina + "\n\n" +
        respostas
    );
}

function excluirAvaliacao(id) {

    if (!confirm("Deseja excluir esta avaliação?")) return;

    if (salvarAvaliacoes(
        avaliacoes.filter(a => a.id !== id)
    )) {

        abrirAvaliacoes();

    }
}

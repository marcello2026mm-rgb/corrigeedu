
function carregarPerfil() {

    try {

        return JSON.parse(
            localStorage.getItem("corrigeedu_perfil")
        ) || {};

    } catch {

        return {};

    }

}

let perfilProfessor = carregarPerfil();

let logoInstitucional =
    perfilProfessor.logo || "";

function abrirPerfil() {

    document.querySelectorAll(".pagina")
        .forEach(p => p.classList.remove("ativa"));

    let tela = $("telaPerfil");

    if (!tela) {

        tela = document.createElement("section");

        tela.id = "telaPerfil";
        tela.className = "pagina";

        document.querySelector("main")
            .appendChild(tela);

    }

    tela.classList.add("ativa");

    logoInstitucional = perfilProfessor.logo || "";

    tela.innerHTML = `

        <h2>👤 Perfil e configurações</h2>

        <div class="painel perfil-identificacao">

            <div class="perfil-avatar">👤</div>

            <h3 id="nomePerfilExibicao">
                Perfil do professor
            </h3>

            <p id="escolaPerfilExibicao">
                Personalize seu CorrigeEdu
            </p>

        </div>

        <form id="formPerfil">

            <div class="painel">

                <h3>Dados profissionais</h3>

                <label>Nome do professor(a)</label>

                <input type="text"
                    id="perfilNome"
                    placeholder="Nome completo">

                <label>Instituição de ensino</label>

                <input type="text"
                    id="perfilInstituicao"
                    placeholder="Nome da escola">

                <label>Disciplinas lecionadas</label>

                <textarea id="perfilDisciplinas"
                    placeholder="Ex.: Matemática, Física"
                    rows="3"></textarea>

                <label>Município</label>

                <input type="text"
                    id="perfilMunicipio"
                    placeholder="Município">

                <label>Estado</label>

                <input type="text"
                    id="perfilEstado"
                    maxlength="2"
                    placeholder="Ex.: CE">

            </div>

            <div class="painel">

                <h3>🏫 Identidade institucional</h3>

                <div class="area-logo-perfil">

                    <img id="previaLogoPerfil"
                    alt="Logomarca institucional">

                    <p id="avisoLogoPerfil">
                        Nenhuma logomarca cadastrada
                    </p>

                </div>

                <label>Selecionar logomarca</label>

                <input type="file"
                    id="arquivoLogoPerfil"
                    accept="image/png,image/jpeg,image/webp"
                    onchange="carregarLogoPerfil(this)">

                <button type="button"
                    class="btn largo"
                    onclick="removerLogoPerfil()">

                    Remover logomarca

                </button>

            </div>

            <div class="painel">

                <h3>📚 Configurações pedagógicas</h3>

                <label>Ano letivo padrão</label>

                <input type="number"
                    id="perfilAno"
                    min="2000"
                    max="2100"
                    required>

                <label>Média mínima para aprovação
                    (escala de 0 a 10)</label>

                <input type="number"
                    id="perfilMedia"
                    min="0"
                    max="10"
                    step="0.1"
                    required>

                <h4>Classificação do desempenho</h4>

                <label>🟢 Satisfatório a partir de (%)</label>

                <input type="number"
                    id="perfilSatisfatorio"
                    min="1"
                    max="100"
                    required>

                <label>🔴 Necessita de atenção abaixo de (%)</label>

                <input type="number"
                    id="perfilCritico"
                    min="0"
                    max="99"
                    required>

                <div class="aviso">

                    O desempenho intermediário ficará
                    entre os dois percentuais definidos.

                </div>

            </div>

            <button type="submit"
                class="btn verde largo">

                💾 Salvar configurações

            </button>

        </form>

        <div class="painel">

            <h3>Sobre o aplicativo</h3>

            <p><strong>CorrigeEdu</strong></p>

            <p>Versão 1.9</p>

            <p>
                Sistema de correção de avaliações
                e acompanhamento do desempenho
                pedagógico.
            </p>

            <p>
                Os dados desta versão são armazenados
                localmente neste navegador.
            </p>

        </div>

        <button class="btn largo"
            onclick="abrir('inicio')">

            Voltar ao início

        </button>

    `;

    $("perfilNome").value =
        perfilProfessor.nome ||
        localStorage.getItem("corrigeedu_professor") ||
        "";

    $("perfilInstituicao").value =
        perfilProfessor.instituicao ||
        localStorage.getItem("corrigeedu_instituicao") ||
        "";

    $("perfilDisciplinas").value =
        perfilProfessor.disciplinas || "";

    $("perfilMunicipio").value =
        perfilProfessor.municipio || "";

    $("perfilEstado").value =
        perfilProfessor.estado || "";

    $("perfilAno").value =
        perfilProfessor.ano || 2027;

    $("perfilMedia").value =
        perfilProfessor.media ?? 6;

    $("perfilSatisfatorio").value =
        perfilProfessor.satisfatorio ?? 70;

    $("perfilCritico").value =
        perfilProfessor.critico ?? 50;

    atualizarLogoPerfil();

    atualizarIdentificacaoPerfil();

    $("formPerfil").onsubmit = function(evento) {

        evento.preventDefault();

        salvarPerfil();

    };

}

function atualizarIdentificacaoPerfil() {

    $("nomePerfilExibicao").textContent =
        $("perfilNome").value ||
        "Perfil do professor";

    $("escolaPerfilExibicao").textContent =
        $("perfilInstituicao").value ||
        "Personalize seu CorrigeEdu";

}

function carregarLogoPerfil(campo) {

    const arquivo = campo.files[0];

    if (!arquivo) return;

    if (!["image/png", "image/jpeg", "image/webp"]
        .includes(arquivo.type)) {

        alert("Selecione uma imagem PNG, JPG ou WebP.");

        campo.value = "";

        return;

    }

    if (arquivo.size > 10 * 1024 * 1024) {

        alert("Selecione uma imagem de até 10 MB.");

        campo.value = "";

        return;

    }

    const leitor = new FileReader();

    leitor.onerror = function() {

        alert("Não foi possível carregar a imagem.");

    };

    leitor.onload = function(evento) {

        const imagem = new Image();

        imagem.onerror = function() {

            alert("Não foi possível abrir a imagem.");

        };

        imagem.onload = function() {

            const canvas =
                document.createElement("canvas");

            const escala = Math.min(

                1,

                400 / Math.max(
                    imagem.width,
                    imagem.height
                )

            );

            canvas.width = Math.max(
                1, Math.round(imagem.width * escala)
            );

            canvas.height = Math.max(
                1, Math.round(imagem.height * escala)
            );

            const contexto = canvas.getContext("2d");

            contexto.drawImage(

                imagem,

                0, 0,

                canvas.width,

                canvas.height

            );

            logoInstitucional =
                canvas.toDataURL("image/png");

            atualizarLogoPerfil();

        };

        imagem.src = evento.target.result;

    };

    leitor.readAsDataURL(arquivo);

}

function atualizarLogoPerfil() {

    const imagem = $("previaLogoPerfil");

    const aviso = $("avisoLogoPerfil");

    if (logoInstitucional) {

        imagem.src = logoInstitucional;

        imagem.style.display = "block";

        aviso.style.display = "none";

    } else {

        imagem.removeAttribute("src");

        imagem.style.display = "none";

        aviso.style.display = "block";

    }

}

function removerLogoPerfil() {

    logoInstitucional = "";

    $("arquivoLogoPerfil").value = "";

    atualizarLogoPerfil();

}

function salvarPerfil() {

    const satisfatorio =
        Number($("perfilSatisfatorio").value);

    const critico =
        Number($("perfilCritico").value);

    if (critico >= satisfatorio) {

        alert(

            "O percentual crítico deve ser menor " +
            "que o percentual satisfatório."

        );

        return;

    }

    const novoPerfil = {

        nome: $("perfilNome").value.trim(),

        instituicao:
            $("perfilInstituicao").value.trim(),

        disciplinas:
            $("perfilDisciplinas").value.trim(),

        municipio:
            $("perfilMunicipio").value.trim(),

        estado:
            $("perfilEstado").value.trim().toUpperCase(),

        ano: Number($("perfilAno").value),

        media: Number($("perfilMedia").value),

        satisfatorio,

        critico,

        logo: logoInstitucional

    };

    try {

        localStorage.setItem(

            "corrigeedu_perfil",

            JSON.stringify(novoPerfil)

        );

        localStorage.setItem(

            "corrigeedu_instituicao",

            novoPerfil.instituicao

        );

        localStorage.setItem(

            "corrigeedu_professor",

            novoPerfil.nome

        );

        perfilProfessor = novoPerfil;

        atualizarIdentificacaoPerfil();

        alert("Configurações salvas com sucesso!");

    } catch {

        alert(

            "Não foi possível salvar as configurações. " +
            "Verifique o armazenamento do navegador."

        );

    }

}

function classificarDesempenhoPerfil(percentual) {

    const satisfatorio =
        perfilProfessor.satisfatorio ?? 70;

    const critico =
        perfilProfessor.critico ?? 50;

    if (percentual >= satisfatorio) {

        return {

            texto: "Satisfatório",

            cor: "#16a34a"

        };

    }

    if (percentual >= critico) {

        return {

            texto: "Intermediário",

            cor: "#f59e0b"

        };

    }

    return {

        texto: "Necessita de atenção",

        cor: "#dc2626"

    };

}

const estiloPerfil = document.createElement("style");

estiloPerfil.textContent = `

.perfil-identificacao {

    text-align: center;

}

.perfil-avatar {

    width: 80px;

    height: 80px;

    background: #e0f2fe;

    border-radius: 50%;

    display: flex;

    align-items: center;

    justify-content: center;

    font-size: 40px;

    margin: 15px auto;

}

#telaPerfil input,
#telaPerfil textarea {

    width: 100%;

    box-sizing: border-box;

    padding: 12px;

    margin: 8px 0 15px;

    border: 1px solid #cbd5e1;

    border-radius: 8px;

    font-size: 15px;

}

#telaPerfil label {

    display: block;

    font-weight: 600;

    color: #334155;

}

.area-logo-perfil {

    min-height: 120px;

    border: 2px dashed #cbd5e1;

    border-radius: 12px;

    display: flex;

    align-items: center;

    justify-content: center;

    padding: 15px;

    margin: 15px 0;

    background: #f8fafc;

    text-align: center;

}

#previaLogoPerfil {

    max-width: 180px;

    max-height: 150px;

    object-fit: contain;

}

#telaPerfil h3 {

    color: #164e63;

}

#telaPerfil .painel {

    margin-bottom: 15px;

}

`;

document.head.appendChild(estiloPerfil);

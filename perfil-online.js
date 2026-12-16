
/* CORRIGEEDU 2.0.4 */
/* PERFIL ONLINE DO PROFESSOR */

let perfilOnlineCarregado = null;

function converterPerfilOnline(dados) {

    return {
        nome: dados.nome || "",
        instituicao: dados.instituicao || "",
        disciplinas: dados.disciplinas || "",
        municipio: dados.municipio || "",
        estado: dados.estado || "",
        ano: Number(dados.ano_letivo ?? 2027),
        media: Number(dados.media_minima ?? 6),
        satisfatorio: Number(
            dados.percentual_satisfatorio ?? 70
        ),
        critico: Number(
            dados.percentual_critico ?? 50
        ),
        logo: dados.logo || ""
    };
}

async function carregarPerfilOnline() {

    const professorId = professorConectado();

    if (!professorId) {
        throw new Error("Professor não autenticado.");
    }

    const { data, error } = await bancoSupabase
        .from("professores")
        .select("*")
        .eq("id", professorId)
        .single();

    if (error) throw error;

    if (professorConectado() !== professorId) {
        throw new Error("A conta foi alterada.");
    }

    perfilProfessor = converterPerfilOnline(data);

    logoInstitucional = perfilProfessor.logo;

    perfilOnlineCarregado = professorId;

    return perfilProfessor;
}

function mensagemPerfilOnline(texto, erro = false) {

    const area = $("statusPerfilOnline");

    if (!area) return;

    area.textContent = texto;

    area.style.color =
        erro ? "#dc2626" : "#15803d";
}

async function salvarPerfilOnline(evento) {

    evento?.preventDefault();

    const professorId = professorConectado();

    if (!professorId ||
        perfilOnlineCarregado !== professorId) {

        mensagemPerfilOnline(
            "Não foi possível validar a conta.", true
        );

        return;
    }

    const form = $("formPerfil");

    if (!form || !form.reportValidity()) return;

    const dados = {

        nome: $("perfilNome").value.trim(),

        instituicao:
            $("perfilInstituicao").value.trim(),

        disciplinas:
            $("perfilDisciplinas").value.trim(),

        municipio:
            $("perfilMunicipio").value.trim(),

        estado:
            $("perfilEstado").value.trim(),

        ano_letivo:
            Number($("perfilAno").value),

        media_minima:
            Number($("perfilMedia").value),

        percentual_satisfatorio:
            Number($("perfilSatisfatorio").value),

        percentual_critico:
            Number($("perfilCritico").value),

        logo: logoInstitucional || ""

    };

    if (
        dados.percentual_critico < 0 ||
        dados.percentual_satisfatorio > 100 ||
        dados.percentual_critico >=
        dados.percentual_satisfatorio
    ) {

        mensagemPerfilOnline(
            "Verifique os percentuais de desempenho.",
            true
        );

        return;
    }

    if (
        dados.media_minima < 0 ||
        dados.media_minima > 10
    ) {

        mensagemPerfilOnline(
            "A média deve estar entre 0 e 10.",
            true
        );

        return;
    }

    const botoes = form.querySelectorAll(
        'button[type="submit"]'
    );

    botoes.forEach(b => b.disabled = true);

    mensagemPerfilOnline("Salvando perfil online...");

    try {

        const { data, error } = await bancoSupabase
            .from("professores")
            .update(dados)
            .eq("id", professorId)
            .select()
            .single();

        if (error) throw error;

        if (professorConectado() !== professorId) {
            return;
        }

        perfilProfessor = converterPerfilOnline(data);

        logoInstitucional = perfilProfessor.logo;

        mensagemPerfilOnline(
            "Perfil salvo online com sucesso!"
        );

        if (typeof atualizarIdentificacaoPerfil
            === "function") {

            atualizarIdentificacaoPerfil();
        }

    } catch (erro) {

        mensagemPerfilOnline(
            "Erro ao salvar: " + erro.message,
            true
        );

    } finally {

        botoes.forEach(b => b.disabled = false);
    }
}


/* ABERTURA DO PERFIL */

const abrirPerfilOriginalOnline = abrirPerfil;

let requisicaoPerfilOnline = 0;

abrirPerfil = async function() {

    const requisicao = ++requisicaoPerfilOnline;

    const professorId = professorConectado();

    if (!professorId) return;

    perfilOnlineCarregado = null;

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

    tela.innerHTML = `
        <div class="painel">
            <h3>☁️ Perfil online</h3>
            <p>Carregando informações...</p>
        </div>
    `;

    try {

        await carregarPerfilOnline();

        if (
            requisicao !== requisicaoPerfilOnline ||
            professorConectado() !== professorId ||
            !tela.classList.contains("ativa")
        ) return;

        abrirPerfilOriginalOnline();

        const form = $("formPerfil");

        if (!form) {
            throw new Error("Formulário não encontrado.");
        }

        const campos = {

            perfilNome: perfilProfessor.nome,
            perfilInstituicao: perfilProfessor.instituicao,
            perfilDisciplinas: perfilProfessor.disciplinas,
            perfilMunicipio: perfilProfessor.municipio,
            perfilEstado: perfilProfessor.estado,
            perfilAno: perfilProfessor.ano,
            perfilMedia: perfilProfessor.media,
            perfilSatisfatorio: perfilProfessor.satisfatorio,
            perfilCritico: perfilProfessor.critico

        };

        Object.entries(campos).forEach(([id, valor]) => {

            if ($(id)) $(id).value = valor;
        });

        form.onsubmit = salvarPerfilOnline;

        const aviso = document.createElement("div");

        aviso.id = "statusPerfilOnline";

        aviso.setAttribute("role", "status");

        aviso.style.cssText = `
            background:#f0fdf4;
            border:1px solid #bbf7d0;
            border-radius:10px;
            padding:14px;
            margin:15px 0;
            color:#15803d;
            font-size:14px;
        `;

        aviso.textContent =
            "☁️ Perfil conectado ao banco de dados online.";

        form.prepend(aviso);

    } catch (erro) {

        if (
            requisicao !== requisicaoPerfilOnline ||
            professorConectado() !== professorId ||
            !tela.classList.contains("ativa")
        ) return;

        tela.replaceChildren();

        const aviso = document.createElement("p");

        aviso.textContent =
            "Não foi possível carregar o perfil: " +
            erro.message;

        const voltar = document.createElement("button");

        voltar.className = "btn";

        voltar.textContent = "Voltar";

        voltar.onclick = () => abrir("inicio");

        tela.append(aviso, voltar);
    }
};


/* LIMPEZA AO ENCERRAR A SESSAO */

const bloquearOriginalPerfilOnline =
    bloquearAplicativo;

bloquearAplicativo = function() {

    requisicaoPerfilOnline++;

    perfilOnlineCarregado = null;

    perfilProfessor = {};

    logoInstitucional = "";

    $("telaPerfil")?.remove();

    bloquearOriginalPerfilOnline();
};

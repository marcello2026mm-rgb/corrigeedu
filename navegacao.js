
/* ========================================
   CORRIGEEDU - VERSAO 2.1.6
   Navegacao e usabilidade
======================================== */

let paginaAtualCorrigeEdu = "inicio";

const titulosNavegacaoCE = {
    inicio: "Início",
    turmas: "Minhas turmas",
    alunos: "Meus alunos",
    avaliacoes: "Minhas avaliações",
    gabaritos: "Gabaritos",
    cartoes: "Cartões de respostas",
    corrigir: "Corrigir avaliação",
    resultados: "Notas e resultados",
    questoes: "Análise por questão",
    desempenho: "Desempenho escolar",
    relatorios: "Relatórios pedagógicos",
    perfil: "Meu perfil"
};

function instalarEstilosNavegacaoCE() {

    if (document.getElementById(
        "estilosNavegacaoCE"
    )) return;

    const estilo = document.createElement("style");

    estilo.id = "estilosNavegacaoCE";

    estilo.textContent = `

        .ce-nav-inferior {
            position: fixed;
            bottom: 0;
            left: 0;
            right: 0;
            z-index: 100;
            display: flex;
            justify-content: space-around;
            align-items: center;
            background: white;
            border-top: 1px solid #e2e8f0;
            padding: 8px 4px;
            padding-bottom: calc(
                8px + env(safe-area-inset-bottom, 0px)
            );
            box-shadow: 0 -4px 18px #0000000d;
        }

        .ce-nav-botao {
            flex: 1;
            min-width: 0;
            background: transparent;
            border: none;
            color: #64748b;
            padding: 6px 2px;
            cursor: pointer;
            text-align: center;
            font-size: 11px;
            min-height: 55px;
        }

        .ce-nav-icone {
            display: flex;
            align-items: center;
            justify-content: center;
            width: 38px;
            height: 38px;
            margin: auto;
            border-radius: 12px;
            font-size: 23px;
        }

        .ce-nav-texto {
            display: block;
            margin-top: 4px;
            font-weight: 600;
        }

        .ce-nav-botao.ativo {
            color: #15803d;
        }

        .ce-nav-botao.ativo .ce-nav-icone {
            background: #dcfce7;
        }

        .ce-nav-central .ce-nav-icone {
            background: #15803d;
            color: white;
            width: 46px;
            height: 46px;
            border-radius: 15px;
        }

        .ce-nav-central.ativo .ce-nav-icone {
            background: #166534;
            color: white;
        }

        .ce-barra-pagina {
            display: flex;
            align-items: center;
            gap: 12px;
            margin: 10px 0 18px;
            padding: 12px;
            background: white;
            border: 1px solid #e2e8f0;
            border-radius: 12px;
        }

        .ce-voltar {
            border: none;
            background: #e2e8f0;
            color: #164e63;
            width: 42px;
            height: 42px;
            border-radius: 10px;
            font-size: 23px;
            cursor: pointer;
        }

        .ce-titulo-pagina {
            font-size: 16px;
            color: #164e63;
            font-weight: 700;
        }

        .ce-conexao {
            font-size: 12px;
            text-align: center;
            padding: 8px;
            background: #dcfce7;
            color: #166534;
            border-radius: 8px;
            margin-bottom: 10px;
        }

        .ce-conexao.offline {
            background: #fff7ed;
            color: #9a3412;
        }

        body.autenticacao-bloqueada
        #ceNavegacaoInferior,
        body.autenticacao-bloqueada
        #ceBarraPagina,
        body.autenticacao-bloqueada
        #ceConexaoInternet {
            display: none !important;
        }

        @media print {

            #ceNavegacaoInferior,
            #ceBarraPagina,
            #ceConexaoInternet {
                display: none !important;
            }
        }
    `;

    document.head.appendChild(estilo);
}

function criarMenuInferiorCE() {

    const menuAntigo =
        document.querySelector("nav");

    if (menuAntigo &&
        menuAntigo.id !== "ceNavegacaoInferior") {

        menuAntigo.style.display = "none";
    }

    document.getElementById(
        "ceNavegacaoInferior"
    )?.remove();

    const menu = document.createElement("nav");

    menu.id = "ceNavegacaoInferior";
    menu.className = "ce-nav-inferior";

    menu.setAttribute(
        "aria-label",
        "Navegação principal"
    );

    const itens = [

        ["inicio", "⌂", "Início"],
        ["avaliacoes", "📝", "Provas"],
        ["corrigir", "📷", "Corrigir"],
        ["resultados", "📊", "Notas"],
        ["perfil", "👤", "Perfil"]

    ];

    itens.forEach(([pagina, icone, nome]) => {

        const botao =
            document.createElement("button");

        botao.type = "button";
        botao.className = "ce-nav-botao";
        botao.dataset.pagina = pagina;

        if (pagina === "corrigir") {

            botao.classList.add(
                "ce-nav-central"
            );
        }

        const simbolo =
            document.createElement("span");

        simbolo.className = "ce-nav-icone";
        simbolo.textContent = icone;
        simbolo.setAttribute("aria-hidden", "true");

        const texto =
            document.createElement("span");

        texto.className = "ce-nav-texto";
        texto.textContent = nome;

        botao.append(simbolo, texto);

        botao.onclick = () => {

            if (usuarioCorrigeEdu) {

                abrir(pagina);
            }
        };

        menu.appendChild(botao);
    });

    document.body.appendChild(menu);
}

function atualizarMenuAtivoCE(pagina) {

    let paginaMenu = pagina;

    if (pagina === "gabaritos" ||
        pagina === "cartoes") {

        paginaMenu = "avaliacoes";
    }

    if (pagina === "questoes" ||
        pagina === "desempenho" ||
        pagina === "relatorios") {

        paginaMenu = "resultados";
    }

    document.querySelectorAll(
        ".ce-nav-botao"
    ).forEach(botao => {

        const ativo =
            botao.dataset.pagina === paginaMenu;

        botao.classList.toggle(
            "ativo",
            ativo
        );

        if (ativo) {

            botao.setAttribute(
                "aria-current",
                "page"
            );

        } else {

            botao.removeAttribute(
                "aria-current"
            );
        }
    });
}

function atualizarBarraPaginaCE(pagina) {

    document.getElementById(
        "ceBarraPagina"
    )?.remove();

    if (pagina === "inicio" ||
        !usuarioCorrigeEdu) return;

    const principal =
        document.querySelector("main");

    if (!principal) return;

    const barra = document.createElement("div");

    barra.id = "ceBarraPagina";
    barra.className = "ce-barra-pagina";

    const voltar = document.createElement("button");

    voltar.type = "button";
    voltar.className = "ce-voltar";
    voltar.textContent = "←";

    voltar.setAttribute(
        "aria-label",
        "Voltar ao início"
    );

    voltar.onclick = () => abrir("inicio");

    const titulo = document.createElement("span");

    titulo.className = "ce-titulo-pagina";

    titulo.textContent =
        titulosNavegacaoCE[pagina] ||
        "CorrigeEdu";

    barra.append(voltar, titulo);

    principal.prepend(barra);
}

function atualizarConexaoCE() {

    const principal =
        document.querySelector("main");

    if (!principal || !usuarioCorrigeEdu) return;

    let aviso = document.getElementById(
        "ceConexaoInternet"
    );

    if (!aviso) {

        aviso = document.createElement("div");

        aviso.id = "ceConexaoInternet";
        aviso.className = "ce-conexao";

        aviso.setAttribute("role", "status");

        principal.prepend(aviso);
    }

    if (navigator.onLine) {

        aviso.classList.remove("offline");

        aviso.textContent =
            "● Rede disponível";

    } else {

        aviso.classList.add("offline");

        aviso.textContent =
            "⚠ Sem conexão com a internet. " +
            "Algumas funções estão indisponíveis.";
    }
}

function iniciarNavegacaoCorrigeEdu() {

    instalarEstilosNavegacaoCE();

    criarMenuInferiorCE();

    const abrirAntesNavegacao = abrir;

    abrir = function(pagina) {

        if (!usuarioCorrigeEdu) return;

        paginaAtualCorrigeEdu = pagina;

        const retorno =
            abrirAntesNavegacao(pagina);

        atualizarMenuAtivoCE(pagina);

        atualizarBarraPaginaCE(pagina);

        atualizarConexaoCE();

        window.scrollTo({
            top: 0,
            behavior: "auto"
        });

        return retorno;
    };

    window.addEventListener(
        "online",
        atualizarConexaoCE
    );

    window.addEventListener(
        "offline",
        atualizarConexaoCE
    );
}

const bloquearAntesNavegacaoCE =
    bloquearAplicativo;

bloquearAplicativo = function() {

    document.getElementById(
        "ceBarraPagina"
    )?.remove();

    document.getElementById(
        "ceConexaoInternet"
    )?.remove();

    paginaAtualCorrigeEdu = "inicio";

    bloquearAntesNavegacaoCE();
};

console.log(
    "CorrigeEdu: navegacao 2.1.6 carregada."
);

/* ========================================
   CORRIGEEDU - VERSAO 2.2.4
   Ajuste responsivo do menu inferior
======================================== */

function corrigirMenuResponsivoCE() {

    if (document.getElementById(
        "estilosResponsivosCE224"
    )) return;

    const estilo = document.createElement("style");

    estilo.id = "estilosResponsivosCE224";

    estilo.textContent = `

        #ceNavegacaoInferior {
            display: grid !important;
            grid-template-columns: repeat(5, minmax(0, 1fr));
            gap: 0 !important;
            width: 100% !important;
            box-sizing: border-box !important;
            padding: 5px 2px !important;
            padding-bottom: calc(
                5px + env(safe-area-inset-bottom, 0px)
            ) !important;
            align-items: center !important;
            background: #ffffff !important;
        }

        #ceNavegacaoInferior .ce-nav-botao {
            display: flex !important;
            flex-direction: column !important;
            align-items: center !important;
            justify-content: center !important;
            width: 100% !important;
            min-width: 0 !important;
            min-height: 58px !important;
            padding: 3px 0 !important;
            margin: 0 !important;
            gap: 3px !important;
            font-size: 11px !important;
            line-height: 1.2 !important;
            box-sizing: border-box !important;
            box-shadow: none !important;
            background: transparent !important;
        }

        #ceNavegacaoInferior .ce-nav-icone {
            display: flex !important;
            align-items: center !important;
            justify-content: center !important;
            width: 32px !important;
            height: 32px !important;
            font-size: 21px !important;
            line-height: 1 !important;
            margin: 0 !important;
            border-radius: 10px !important;
        }

        #ceNavegacaoInferior .ce-nav-texto {
            display: block !important;
            font-size: 10px !important;
            font-weight: 600 !important;
            line-height: 1.2 !important;
            letter-spacing: 0 !important;
            margin: 0 !important;
            padding: 0 !important;
            white-space: nowrap !important;
            max-width: 100% !important;
            text-align: center !important;
        }

        #ceNavegacaoInferior
        .ce-nav-central .ce-nav-icone {
            width: 38px !important;
            height: 38px !important;
            font-size: 23px !important;
            background: #15803d !important;
            color: white !important;
            border-radius: 12px !important;
        }

        #ceNavegacaoInferior
        .ce-nav-botao.ativo {
            color: #15803d !important;
        }

        @media screen and (max-width: 360px) {

            #ceNavegacaoInferior .ce-nav-texto {
                font-size: 9px !important;
            }
        }

        body:not(.autenticacao-bloqueada) main {
            padding-bottom: calc(
                85px + env(safe-area-inset-bottom, 0px)
            ) !important;
        }

        body.autenticacao-bloqueada
        #ceNavegacaoInferior {
            display: none !important;
        }

        @media print {

            #ceNavegacaoInferior {
                display: none !important;
            }

            body main {
                padding-bottom: 0 !important;
            }
        }
    `;

    document.head.appendChild(estilo);
}

corrigirMenuResponsivoCE();

console.log(
    "CorrigeEdu: ajuste responsivo 2.2.4 carregado."
);


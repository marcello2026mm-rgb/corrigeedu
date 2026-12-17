
/* ========================================
   CORRIGEEDU - VERSAO 2.2.0
   Instalacao PWA e atualizacoes
======================================== */

let eventoInstalacaoCE = null;
let registroServiceWorkerCE = null;
let atualizacaoSolicitadaCE = false;

/* VERIFICAR SE JA ESTA INSTALADO */

function aplicativoInstaladoCE() {

    return window.matchMedia(
        "(display-mode: standalone)"
    ).matches ||
    window.navigator.standalone === true;
}

/* ESTILOS */

function instalarEstilosPWACE() {

    if (document.getElementById(
        "estilosPWACE"
    )) return;

    const estilo = document.createElement("style");

    estilo.id = "estilosPWACE";

    estilo.textContent = `

        .ce-pwa-painel {
            background: white;
            border: 1px solid #e2e8f0;
            border-radius: 14px;
            padding: 16px;
            margin: 15px 0;
        }

        .ce-pwa-painel h3 {
            color: #164e63;
            margin: 0 0 8px;
            font-size: 17px;
        }

        .ce-pwa-painel p {
            color: #64748b;
            font-size: 13px;
            line-height: 1.5;
        }

        .ce-pwa-botao {
            width: 100%;
            background: #164e63;
            color: white;
            border: none;
            border-radius: 10px;
            padding: 13px;
            min-height: 44px;
            font-weight: bold;
            cursor: pointer;
        }

        .ce-pwa-atualizacao {
            background: #eff6ff;
            border: 1px solid #bfdbfe;
        }

        body.autenticacao-bloqueada
        #cePainelPWA {
            display: none !important;
        }

        @media print {

            #cePainelPWA {
                display: none !important;
            }
        }
    `;

    document.head.appendChild(estilo);
}

/* CAPTURAR EVENTO DE INSTALACAO */

window.addEventListener(
    "beforeinstallprompt",
    evento => {

        evento.preventDefault();

        eventoInstalacaoCE = evento;

        mostrarPainelPWACE();
    }
);

/* INSTALAR APLICATIVO */

async function instalarCorrigeEduPWA() {

    if (!eventoInstalacaoCE) return;

    const evento = eventoInstalacaoCE;

    eventoInstalacaoCE = null;

    try {

        await evento.prompt();

        await evento.userChoice;

    } catch (erro) {

        alert(
            "Não foi possível iniciar a instalação."
        );

    } finally {

        mostrarPainelPWACE();
    }
}

/* CONFIRMACAO DE INSTALACAO */

window.addEventListener(
    "appinstalled",
    () => {

        eventoInstalacaoCE = null;

        mostrarPainelPWACE();
    }
);

/* CRIAR PAINEL DE INSTALACAO */

function mostrarPainelPWACE() {

    document.getElementById(
        "cePainelPWA"
    )?.remove();

    if (!usuarioCorrigeEdu) return;

    const inicio =
        document.getElementById("inicio");

    if (!inicio) return;

    const painel =
        document.createElement("div");

    painel.id = "cePainelPWA";

    const instalado = aplicativoInstaladoCE();

    const dispositivoApple =
        /iPhone|iPad|iPod/i.test(
            navigator.userAgent
        ) ||
        (
            navigator.platform === "MacIntel" &&
            navigator.maxTouchPoints > 1
        );

    if (instalado) {

        painel.innerHTML = `

            <div class="ce-pwa-painel">

                <h3>✓ CorrigeEdu instalado</h3>

                <p>
                    Você está utilizando o aplicativo
                    em uma janela independente.
                </p>

            </div>
        `;

    } else if (eventoInstalacaoCE) {

        painel.innerHTML = `

            <div class="ce-pwa-painel">

                <h3>📲 Instale o CorrigeEdu</h3>

                <p>
                    Acesse suas avaliações diretamente
                    pela tela inicial do dispositivo.
                </p>

                <button
                    type="button"
                    class="ce-pwa-botao"
                    onclick="instalarCorrigeEduPWA()">

                    Instalar CorrigeEdu

                </button>

            </div>
        `;

    } else if (dispositivoApple) {

        painel.innerHTML = `

            <div class="ce-pwa-painel">

                <h3>📱 Instalação no iPhone ou iPad</h3>

                <p>
                    Abra o CorrigeEdu no Safari,
                    toque em Compartilhar e escolha
                    Adicionar à Tela de Início,
                    quando disponível.
                </p>

            </div>
        `;

    } else {

        painel.innerHTML = `

            <div class="ce-pwa-painel">

                <h3>📲 CorrigeEdu no seu dispositivo</h3>

                <p>
                    Verifique no menu do navegador
                    se a opção Instalar aplicativo
                    ou Adicionar à tela inicial
                    está disponível.
                </p>

            </div>
        `;
    }

    if (registroServiceWorkerCE?.waiting) {

        const atualizacao =
            document.createElement("div");

        atualizacao.className =
            "ce-pwa-painel ce-pwa-atualizacao";

        atualizacao.innerHTML = `

            <h3>🔄 Atualização disponível</h3>

            <p>
                Uma nova versão dos recursos
                do aplicativo está disponível.
            </p>

            <button
                type="button"
                class="ce-pwa-botao"
                onclick="atualizarCorrigeEduPWA()">

                Atualizar agora

            </button>
        `;

        painel.appendChild(atualizacao);
    }

    const rodape = inicio.querySelector(
        ".ce-rodape"
    );

    if (rodape) {

        inicio.insertBefore(painel, rodape);

    } else {

        inicio.appendChild(painel);
    }
}

/* ATUALIZAR APLICATIVO */

function atualizarCorrigeEduPWA() {

    if (!registroServiceWorkerCE?.waiting) return;

    const confirmar = window.confirm(
        "Salve todas as alterações antes de atualizar. " +
        "O aplicativo será recarregado. Continuar?"
    );

    if (!confirmar) return;

    atualizacaoSolicitadaCE = true;

    registroServiceWorkerCE.waiting.postMessage({

        tipo: "ATUALIZAR_APP"

    });
}

/* REGISTRAR SERVICE WORKER */

async function registrarServiceWorkerCE() {

    if (!("serviceWorker" in navigator)) {

        return;
    }

    try {

        registroServiceWorkerCE =
            await navigator.serviceWorker.register(
                "./sw.js",
                {
                    scope: "./",
                    updateViaCache: "none"
                }
            );

        registroServiceWorkerCE.addEventListener(
            "updatefound",
            () => {

                const worker =
                    registroServiceWorkerCE.installing;

                if (!worker) return;

                worker.addEventListener(
                    "statechange",
                    () => {

                        if (
                            worker.state === "installed"
                        ) {

                            mostrarPainelPWACE();
                        }
                    }
                );
            }
        );

        mostrarPainelPWACE();

        console.log(
            "CorrigeEdu: Service Worker registrado."
        );

    } catch (erro) {

        console.warn(
            "CorrigeEdu: falha no Service Worker.",
            erro
        );
    }
}

/* RECARREGAR APOS ATUALIZACAO SOLICITADA */

if ("serviceWorker" in navigator) {

    navigator.serviceWorker.addEventListener(
        "controllerchange",
        () => {

            if (!atualizacaoSolicitadaCE) return;

            atualizacaoSolicitadaCE = false;

            window.location.reload();
        }
    );
}

/* INICIALIZAR PWA */

function iniciarPWACorrigeEdu() {

    instalarEstilosPWACE();

    const abrirAntesPWA = abrir;

    abrir = function(pagina) {

        const retorno =
            abrirAntesPWA(pagina);

        if (
            pagina === "inicio" &&
            usuarioCorrigeEdu
        ) {

            mostrarPainelPWACE();
        }

        return retorno;
    };

    registrarServiceWorkerCE();
}

console.log(
    "CorrigeEdu: modulo PWA 2.2.0 carregado."
);


/* CorrigeEdu - Versão 2.1.4-B
   Segurança e controle de sessões */

const TEMPO_INATIVIDADE = 30 * 60 * 1000;

let ultimaAtividade = Date.now();
let temporizadorSeguranca = null;
let verificandoSessao = false;
let encerrandoSessao = false;
let geracaoSeguranca = 0;

function registrarAtividadeCorrigeEdu() {

    if (!usuarioCorrigeEdu || encerrandoSessao) {
        return;
    }

    if (Date.now() - ultimaAtividade >= TEMPO_INATIVIDADE) {

        encerrarSessaoSeguranca(
            "Sessão encerrada por inatividade."
        );

        return;
    }

    ultimaAtividade = Date.now();
}

function limparDadosTemporariosCorrigeEdu() {

    pararCamera();

    cartaoIdentificado = null;
    identidadeCorrecaoOnline = null;

    omrImagem = null;
    omrIdentidade = null;
    omrPontos = [];

    dadosOnlineCorrigeEdu = null;
    dadosPainelOnline = null;
    relatorioAtualOnline = null;

    [
        "telaCorrecao",
        "telaCorrecaoLote",
        "telaResultadosOnline",
        "telaDesempenhoOnline",
        "telaCartoesOnline",
        "telaAvaliacoesOnline",
        "telaAlunosOnline",
        "telaTurmasOnline",
        "telaPerfil"
    ].forEach(id => {

        document.getElementById(id)?.remove();

    });
}

async function encerrarSessaoSeguranca(mensagem) {

    if (encerrandoSessao) return;

    encerrandoSessao = true;

    try {

        bloquearAplicativo();

        limparDadosTemporariosCorrigeEdu();

        usuarioCorrigeEdu = null;

        document.getElementById(
            "contaConectada"
        )?.remove();

        const {error} = await bancoSupabase.auth.signOut({
            scope: "local"
        });

        mostrarLogin("login");

        const aviso = document.getElementById(
            "mensagemAutenticacao"
        );

        if (aviso) {

            aviso.textContent = error
                ? "Aplicativo bloqueado. Não foi possível confirmar o encerramento da sessão."
                : mensagem;
        }

    } catch (erro) {

        console.error(
            "Erro ao encerrar sessão:",
            erro
        );

        mostrarLogin("login");

    } finally {

        encerrandoSessao = false;
    }
}

async function verificarSessaoSegura() {

    if (!usuarioCorrigeEdu ||
        verificandoSessao ||
        encerrandoSessao) {
        return;
    }

    if (Date.now() - ultimaAtividade >= TEMPO_INATIVIDADE) {

        await encerrarSessaoSeguranca(
            "Sessão encerrada após 30 minutos de inatividade."
        );

        return;
    }

    verificandoSessao = true;

    const geracao = geracaoSeguranca;
    const professorId = usuarioCorrigeEdu.id;

    try {

        const {data, error} =
            await bancoSupabase.auth.getUser();

        if (geracao !== geracaoSeguranca ||
            usuarioCorrigeEdu?.id !== professorId) {
            return;
        }

        if (error ||
            !data.user ||
            data.user.id !== professorId) {

            await encerrarSessaoSeguranca(
                "Não foi possível validar sua sessão. Entre novamente."
            );
        }

    } catch (erro) {

        if (geracao === geracaoSeguranca &&
            usuarioCorrigeEdu?.id === professorId) {

            await encerrarSessaoSeguranca(
                "Não foi possível verificar sua sessão."
            );
        }

    } finally {

        verificandoSessao = false;
    }
}

function iniciarMonitoramentoSeguranca() {

    clearInterval(temporizadorSeguranca);

    ultimaAtividade = Date.now();

    temporizadorSeguranca = setInterval(() => {

        if (!usuarioCorrigeEdu) return;

        if (Date.now() - ultimaAtividade >= TEMPO_INATIVIDADE) {

            encerrarSessaoSeguranca(
                "Sessão encerrada por inatividade."
            );
        }

    }, 15000);
}

[
    "pointerdown",
    "keydown",
    "touchstart",
    "scroll"
].forEach(evento => {

    document.addEventListener(
        evento,
        registrarAtividadeCorrigeEdu,
        {passive: true}
    );
});

document.addEventListener(
    "visibilitychange",
    () => {

        if (document.visibilityState === "visible") {

            verificarSessaoSegura();
        }
    }
);

window.addEventListener(
    "online",
    verificarSessaoSegura
);

window.addEventListener(
    "pageshow",
    verificarSessaoSegura
);

const liberarAntesSeguranca =
    liberarAplicativo;

liberarAplicativo = function(usuario) {

    geracaoSeguranca++;

    ultimaAtividade = Date.now();

    liberarAntesSeguranca(usuario);

    iniciarMonitoramentoSeguranca();
};

const bloquearAntesSeguranca =
    bloquearAplicativo;

bloquearAplicativo = function() {

    geracaoSeguranca++;

    clearInterval(temporizadorSeguranca);

    temporizadorSeguranca = null;

    bloquearAntesSeguranca();
};

bancoSupabase.auth.onAuthStateChange(
    (evento, sessao) => {

        if (evento === "SIGNED_OUT") {

            setTimeout(() => {

                if (!usuarioCorrigeEdu) {

                    limparDadosTemporariosCorrigeEdu();
                }

            }, 0);
        }

        if (evento === "SIGNED_IN" &&
            usuarioCorrigeEdu &&
            sessao?.user?.id !== usuarioCorrigeEdu.id) {

            setTimeout(() => {

                verificarSessaoSegura();

            }, 0);
        }
    }
);

console.log(
    "CorrigeEdu: módulo de segurança carregado."
);

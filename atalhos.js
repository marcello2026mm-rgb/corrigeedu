
/* ========================================
   CORRIGEEDU - VERSAO 2.2.7
   Integracao dos atalhos PWA
======================================== */

const atalhosPermitidosCE = new Set([
    "corrigir",
    "avaliacoes",
    "resultados",
    "relatorios"
]);

function obterAtalhoCorrigeEdu() {

    const parametros = new URLSearchParams(
        window.location.search
    );

    const atalho = parametros.get("atalho");

    return atalhosPermitidosCE.has(atalho)
        ? atalho
        : null;
}

let atalhoPendenteCE = obterAtalhoCorrigeEdu();

function executarAtalhoCorrigeEdu() {

    if (!usuarioCorrigeEdu) return;

    if (!atalhoPendenteCE) return;

    const destino = atalhoPendenteCE;

    atalhoPendenteCE = null;

    abrir(destino);

    const endereco = new URL(
        window.location.href
    );

    endereco.searchParams.delete("atalho");

    window.history.replaceState(
        window.history.state,
        "",
        endereco.toString()
    );
}

function iniciarAtalhosCorrigeEdu() {

    const liberarAntesAtalhos =
        liberarAplicativo;

    liberarAplicativo = function(usuario) {

        const retorno =
            liberarAntesAtalhos(usuario);

        if (retorno &&
            typeof retorno.then === "function") {

            return retorno.then(resultado => {

                executarAtalhoCorrigeEdu();

                return resultado;
            });
        }

        executarAtalhoCorrigeEdu();

        return retorno;
    };

    console.log(
        "CorrigeEdu: atalhos 2.2.7 carregados."
    );
}

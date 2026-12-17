
/* ========================================
   CORRIGEEDU - VERSAO 2.2.0
   Service Worker
======================================== */

const CACHE_NAME = "corrigeedu-estatico-2.2.0";

const ARQUIVOS_ESTATICOS = [
    "./visual.css",
    "./manifest.json",
    "./icone-192.png",
    "./icone-512.png"
];

const URLS_PERMITIDAS = new Set(
    ARQUIVOS_ESTATICOS.map(
        arquivo => new URL(
            arquivo,
            self.registration.scope
        ).href
    )
);

/* INSTALACAO */

self.addEventListener("install", evento => {

    evento.waitUntil((async () => {

        const cache = await caches.open(CACHE_NAME);

        await Promise.allSettled(
            ARQUIVOS_ESTATICOS.map(
                arquivo => cache.add(arquivo)
            )
        );

    })());

});

/* ATIVACAO E LIMPEZA DE CACHE ANTIGO */

self.addEventListener("activate", evento => {

    evento.waitUntil((async () => {

        const nomes = await caches.keys();

        await Promise.all(
            nomes
                .filter(nome =>
                    nome.startsWith(
                        "corrigeedu-estatico-"
                    ) &&
                    nome !== CACHE_NAME
                )
                .map(nome => caches.delete(nome))
        );

        await self.clients.claim();

    })());

});

/* GERENCIAMENTO DOS RECURSOS ESTATICOS */

self.addEventListener("fetch", evento => {

    const requisicao = evento.request;

    if (requisicao.method !== "GET") return;

    if (!URLS_PERMITIDAS.has(requisicao.url)) {
        return;
    }

    if (requisicao.headers.has("Authorization")) {
        return;
    }

    evento.respondWith((async () => {

        const cache = await caches.open(CACHE_NAME);

        try {

            const resposta = await fetch(
                requisicao,
                { cache: "no-cache" }
            );

            if (
                resposta.ok &&
                resposta.type === "basic" &&
                !resposta.redirected
            ) {

                await cache.put(
                    requisicao,
                    resposta.clone()
                );
            }

            return resposta;

        } catch (erro) {

            const armazenado =
                await cache.match(requisicao);

            return armazenado || Response.error();

        }

    })());

});

/* ATUALIZACAO DO APLICATIVO */

self.addEventListener("message", evento => {

    if (
        evento.data?.tipo === "ATUALIZAR_APP"
    ) {

        self.skipWaiting();

    }

});

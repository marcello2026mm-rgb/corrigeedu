
/* ========================================
   CORRIGEEDU - VERSAO 2.2.8
   Service Worker e pagina offline
======================================== */

const CACHE_NAME = "corrigeedu-estatico-2.2.8";

const ARQUIVOS_ESTATICOS = [
    "./visual.css",
    "./manifest.json",
    "./icone-192.png",
    "./icone-512.png",
    "./icone-maskable.png",
    "./screenshot-mobile.png",
    "./screenshot-desktop.png",
    "./offline.html"
];

const URLS_PERMITIDAS = new Set(
    ARQUIVOS_ESTATICOS.map(
        arquivo => new URL(
            arquivo,
            self.registration.scope
        ).href
    )
);

const URL_OFFLINE = new URL(
    "./offline.html",
    self.registration.scope
).href;

/* INSTALACAO */

self.addEventListener("install", evento => {

    evento.waitUntil(

        caches.open(CACHE_NAME).then(async cache => {

            await cache.add(
                new Request(URL_OFFLINE, {
                    cache: "reload"
                })
            );

            await Promise.allSettled(

                ARQUIVOS_ESTATICOS
                    .filter(a => a !== "./offline.html")
                    .map(arquivo => cache.add(arquivo))

            );
        })
    );
});

/* ATIVACAO E LIMPEZA DO CACHE ANTIGO */

self.addEventListener("activate", evento => {

    evento.waitUntil(

        caches.keys().then(async nomes => {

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
        })
    );
});

/* REQUISICOES */

self.addEventListener("fetch", evento => {

    const requisicao = evento.request;

    if (requisicao.method !== "GET") return;

    if (requisicao.headers.has("Authorization")) return;

    const url = new URL(requisicao.url);

    if (url.origin !== self.location.origin) return;

    /* PAGINAS: REDE SEM ARMAZENAR DADOS */

    if (requisicao.mode === "navigate") {

        evento.respondWith(

            fetch(requisicao, {
                cache: "no-store"
            }).catch(async () => {

                const cache =
                    await caches.open(CACHE_NAME);

                return await cache.match(URL_OFFLINE)
                    || Response.error();
            })
        );

        return;
    }

    /* SOMENTE ARQUIVOS ESTATICOS AUTORIZADOS */

    if (!URLS_PERMITIDAS.has(url.href)) return;

    evento.respondWith(

        (async () => {

            const cache =
                await caches.open(CACHE_NAME);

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

            } catch {

                return await cache.match(requisicao)
                    || Response.error();
            }

        })()
    );
});

/* ATUALIZACAO SOLICITADA PELO USUARIO */

self.addEventListener("message", evento => {

    if (evento.data?.tipo === "ATUALIZAR_APP" ||
        evento.data === "ATUALIZAR_APP") {

        self.skipWaiting();
    }
});

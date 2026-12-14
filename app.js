
"use strict";

/* =========================================
   METEOBLOOM - JAVASCRIPT
   ========================================= */


// 1. Elementos e variáveis principais

const formulario = document.getElementById("pesquisa");
const campoCidade = document.getElementById("cidade");
const resultados = document.getElementById("resultados");
const botaoLocal = document.getElementById("local");
const botaoTema = document.getElementById("tema");

let grafico = null;
let dadosGrafico = null;
let pedidoAtual = 0;


// 2. Interpretar os códigos meteorológicos

function interpretarTempo(codigo, dia = true) {

    if (codigo === 0) {
        return {
            descricao: "Céu limpo",
            icone: dia ? "☀️" : "🌙"
        };
    }

    if (codigo === 1 || codigo === 2) {
        return {
            descricao: "Parcialmente nublado",
            icone: dia ? "🌤️" : "☁️"
        };
    }

    if (codigo === 3) {
        return {
            descricao: "Nublado",
            icone: "☁️"
        };
    }

    if (codigo === 45 || codigo === 48) {
        return {
            descricao: "Nevoeiro",
            icone: "🌫️"
        };
    }

    if (codigo >= 51 && codigo <= 57) {
        return {
            descricao: "Chuviscos",
            icone: "🌦️"
        };
    }

    if (codigo >= 61 && codigo <= 67) {
        return {
            descricao: "Chuva",
            icone: "🌧️"
        };
    }

    if (codigo >= 71 && codigo <= 77) {
        return {
            descricao: "Neve",
            icone: "❄️"
        };
    }

    if (codigo >= 80 && codigo <= 82) {
        return {
            descricao: "Aguaceiros",
            icone: "🌦️"
        };
    }

    if (codigo === 85 || codigo === 86) {
        return {
            descricao: "Aguaceiros de neve",
            icone: "🌨️"
        };
    }

    if (codigo >= 95 && codigo <= 99) {
        return {
            descricao: "Trovoada",
            icone: "⛈️"
        };
    }

    return {
        descricao: "Estado do tempo indisponível",
        icone: "🌡️"
    };
}


// 3. Obter dados de uma API

async function obterJSON(url) {

    const resposta = await fetch(url);

    if (!resposta.ok) {
        throw new Error("Não foi possível obter os dados.");
    }

    return await resposta.json();
}


// 4. Apresentar mensagens

function mostrarEstado(mensagem, erro = false) {

    const estado = document.getElementById("estado");

    estado.textContent = mensagem;

    estado.className = erro
        ? "alert alert-danger"
        : "alert alert-info";

    estado.hidden = false;
}


function esconderEstado() {

    document.getElementById("estado").hidden = true;
}


// 5. Carregar a meteorologia

async function carregarMeteorologia(latitude, longitude, nome) {

    const numeroPedido = ++pedidoAtual;

    mostrarEstado("A carregar a meteorologia...");

    resultados.replaceChildren();

    try {

        const parametros = new URLSearchParams({

            latitude: latitude,

            longitude: longitude,

            current: [
                "temperature_2m",
                "relative_humidity_2m",
                "apparent_temperature",
                "weather_code",
                "wind_speed_10m",
                "is_day"
            ].join(","),

            hourly: [
                "temperature_2m",
                "precipitation_probability"
            ].join(","),

            daily: [
                "weather_code",
                "temperature_2m_max",
                "temperature_2m_min"
            ].join(","),

            timezone: "auto",

            forecast_days: "7"

        });

        const url =
            "https://api.open-meteo.com/v1/forecast?" +
            parametros.toString();

        const dados = await obterJSON(url);

        // Ignorar pedidos antigos

        if (numeroPedido !== pedidoAtual) {
            return;
        }

        document.getElementById("nome").textContent = nome;

        atualizarMeteorologia(dados);
        apresentarPrevisao(dados.daily);
        criarGrafico(dados.hourly);

        esconderEstado();

        carregarGaleria(
            latitude,
            longitude,
            numeroPedido
        );

    } catch (erro) {

        if (numeroPedido !== pedidoAtual) {
            return;
        }

        mostrarEstado(
            "Não foi possível carregar a meteorologia. Tenta novamente.",
            true
        );

        console.error(erro);
    }
}


// 6. Atualizar a meteorologia atual

function atualizarMeteorologia(dados) {

    const atual = dados.current;

    const tempo = interpretarTempo(
        atual.weather_code,
        atual.is_day === 1
    );

    document.getElementById("temperatura").textContent =
        Math.round(atual.temperature_2m) + "°C";

    document.getElementById("descricao").textContent =
        tempo.descricao;

    document.getElementById("icone").textContent =
        tempo.icone;

    document.getElementById("sensacao").textContent =
        Math.round(atual.apparent_temperature) + "°C";

    document.getElementById("humidade").textContent =
        atual.relative_humidity_2m + "%";

    document.getElementById("vento").textContent =
        Math.round(atual.wind_speed_10m) + " km/h";

    // Encontrar a probabilidade de chuva da hora atual

    const horaAtual = atual.time.slice(0, 13);

    const indiceHora = dados.hourly.time.findIndex(
        hora => hora.startsWith(horaAtual)
    );

    const chuva =
        dados.hourly.precipitation_probability[indiceHora];

    document.getElementById("chuva").textContent =
        chuva != null ? chuva + "%" : "--";
}


// 7. Apresentar a previsão semanal

function apresentarPrevisao(dados) {

    const contentor = document.getElementById("dias");

    contentor.replaceChildren();

    dados.time.forEach(function (data, indice) {

        const dia = new Date(data + "T12:00:00");

        const nomeDia = dia.toLocaleDateString("pt-PT", {
            weekday: "short"
        });

        const tempo = interpretarTempo(
            dados.weather_code[indice]
        );

        const maxima = Math.round(
            dados.temperature_2m_max[indice]
        );

        const minima = Math.round(
            dados.temperature_2m_min[indice]
        );

        const coluna = document.createElement("div");

        coluna.className =
            "col-6 col-sm-4 col-md-3 col-lg";

        coluna.innerHTML = `
            <article class="card dia-previsao">

                <h3>${nomeDia}</h3>

                <div class="emoji">
                    ${tempo.icone}
                </div>

                <p class="small mb-2">
                    ${tempo.descricao}
                </p>

                <span class="temp-maxima">
                    ${maxima}°C
                </span>

                <span class="temp-minima">
                    ${minima}°C
                </span>

            </article>
        `;

        contentor.appendChild(coluna);

    });
}


// 8. Criar o gráfico de temperaturas

function criarGrafico(dados) {

    dadosGrafico = dados;

    if (typeof Chart === "undefined") {

        console.error("A biblioteca Chart.js não carregou.");

        return;
    }

    const canvas =
        document.getElementById("graficoTemperatura");

    // Apresentar as temperaturas do dia em intervalos de 3 horas

    const horas = [];
    const temperaturas = [];

    for (let i = 0; i < 24; i += 3) {

        horas.push(
            dados.time[i].split("T")[1]
        );

        temperaturas.push(
            dados.temperature_2m[i]
        );
    }

    if (grafico !== null) {
        grafico.destroy();
    }

    const escuro =
        document.documentElement.dataset.bsTheme === "dark";

    const corTexto = escuro
        ? "#f5e1ef"
        : "#76546f";

    grafico = new Chart(canvas, {

        type: "line",

        data: {

            labels: horas,

            datasets: [{

                label: "Temperatura (°C)",

                data: temperaturas,

                borderColor: "#c28db4",

                backgroundColor: "rgba(218, 166, 199, 0.25)",

                pointBackgroundColor: "#c28db4",

                pointRadius: 5,

                pointHoverRadius: 8,

                borderWidth: 3,

                tension: 0.4,

                fill: true

            }]
        },

        options: {

            responsive: true,

            maintainAspectRatio: false,

            plugins: {

                legend: {

                    labels: {
                        color: corTexto
                    }
                }
            },

            scales: {

                x: {

                    ticks: {
                        color: corTexto
                    },

                    grid: {
                        display: false
                    }
                },

                y: {

                    ticks: {

                        color: corTexto,

                        callback: function (valor) {
                            return valor + "°C";
                        }
                    },

                    grid: {
                        color: "rgba(167, 123, 153, 0.15)"
                    }
                }
            }
        }
    });
}


// 9. Pesquisar cidades

formulario.addEventListener("submit", async function (evento) {

    evento.preventDefault();

    const cidade = campoCidade.value.trim();

    if (cidade.length < 2) {

        mostrarEstado(
            "Escreve pelo menos duas letras.",
            true
        );

        return;
    }

    const numeroPedido = ++pedidoAtual;

    resultados.replaceChildren();

    mostrarEstado("A pesquisar cidades...");

    try {

        const parametros = new URLSearchParams({

            name: cidade,

            count: "5",

            language: "pt",

            format: "json"

        });

        const url =
            "https://geocoding-api.open-meteo.com/v1/search?" +
            parametros.toString();

        const dados = await obterJSON(url);

        if (numeroPedido !== pedidoAtual) {
            return;
        }

        if (!dados.results || dados.results.length === 0) {

            mostrarEstado(
                "Não foram encontradas cidades com esse nome.",
                true
            );

            return;
        }

        esconderEstado();

        dados.results.forEach(function (local) {

            const botao = document.createElement("button");

            botao.type = "button";

            botao.className =
                "list-group-item list-group-item-action";

            const nome = [
                local.name,
                local.admin1,
                local.country
            ].filter(Boolean).join(", ");

            botao.textContent = "📍 " + nome;

            botao.addEventListener("click", function () {

                campoCidade.value = local.name;

                carregarMeteorologia(
                    local.latitude,
                    local.longitude,
                    nome
                );

            });

            resultados.appendChild(botao);

        });

    } catch (erro) {

        if (numeroPedido !== pedidoAtual) {
            return;
        }

        mostrarEstado(
            "Ocorreu um erro na pesquisa.",
            true
        );

        console.error(erro);
    }
});


// 10. Localização automática

botaoLocal.addEventListener("click", function () {

    if (!navigator.geolocation) {

        mostrarEstado(
            "O teu navegador não suporta geolocalização.",
            true
        );

        return;
    }

    const numeroPedido = ++pedidoAtual;

    resultados.replaceChildren();

    mostrarEstado("A obter a tua localização...");

    navigator.geolocation.getCurrentPosition(

        function (posicao) {

            if (numeroPedido !== pedidoAtual) {
                return;
            }

            const latitude = posicao.coords.latitude;
            const longitude = posicao.coords.longitude;

            carregarMeteorologia(
                latitude,
                longitude,
                "A minha localização"
            );
        },

        function () {

            if (numeroPedido !== pedidoAtual) {
                return;
            }

            mostrarEstado(
                "Não foi possível obter a localização. Pesquisa uma cidade.",
                true
            );
        },

        {
            enableHighAccuracy: false,
            timeout: 10000
        }

    );
});


// 11. Galeria de fotografias

async function carregarGaleria(latitude, longitude, numeroPedido) {

    const galeria =
        document.getElementById("fotografias");

    galeria.replaceChildren();

    galeria.textContent = "A procurar fotografias...";

    try {

        const parametros = new URLSearchParams({

            action: "query",

            generator: "geosearch",

            ggsnamespace: "6",

            ggsprimary: "all",

            ggscoord: latitude + "|" + longitude,

            ggsradius: "10000",

            ggslimit: "20",

            prop: "imageinfo",

            iiprop: "url|mime",

            iiurlwidth: "600",

            format: "json",

            origin: "*"

        });

        const url =
            "https://commons.wikimedia.org/w/api.php?" +
            parametros.toString();

        const dados = await obterJSON(url);

        if (numeroPedido !== pedidoAtual) {
            return;
        }

        galeria.replaceChildren();

        const paginas = Object.values(
            dados.query?.pages || {}
        );

        const fotografias = paginas.filter(function (pagina) {

            const info = pagina.imageinfo?.[0];

            return info &&
                info.thumburl &&
                ["image/jpeg", "image/png", "image/webp"]
                    .includes(info.mime);

        }).slice(0, 6);

        if (fotografias.length === 0) {

            galeria.textContent =
                "Não foram encontradas fotografias nesta zona.";

            return;
        }

        fotografias.forEach(function (foto) {

            const info = foto.imageinfo[0];

            const coluna = document.createElement("div");

            coluna.className =
                "col-12 col-sm-6 col-lg-4";

            const cartao = document.createElement("article");

            cartao.className = "card foto-cartao";

            const imagem = document.createElement("img");

            imagem.src = info.thumburl;

            imagem.alt = foto.title.replace("File:", "");

            imagem.loading = "lazy";

            imagem.className = "card-img-top";

            const corpo = document.createElement("div");

            corpo.className = "card-body";

            const titulo = document.createElement("p");

            titulo.textContent = imagem.alt;

            const link = document.createElement("a");

            link.href =
                "https://commons.wikimedia.org/wiki/" +
                encodeURIComponent(foto.title);

            link.target = "_blank";

            link.rel = "noopener noreferrer";

            link.textContent =
                "Wikimedia Commons — autor e licença";

            corpo.append(titulo, link);

            cartao.append(imagem, corpo);

            coluna.appendChild(cartao);

            galeria.appendChild(coluna);

        });

    } catch (erro) {

        if (numeroPedido !== pedidoAtual) {
            return;
        }

        galeria.textContent =
            "Não foi possível carregar as fotografias.";

        console.error(erro);
    }
}


// 12. Alternar entre modo claro e escuro

botaoTema.addEventListener("click", function () {

    const html = document.documentElement;

    const modoEscuro =
        html.dataset.bsTheme === "dark";

    if (modoEscuro) {

        html.dataset.bsTheme = "light";

        botaoTema.innerHTML =
            '<i class="bi bi-moon-stars"></i>';

    } else {

        html.dataset.bsTheme = "dark";

        botaoTema.innerHTML =
            '<i class="bi bi-sun"></i>';
    }

    // Atualizar as cores do gráfico

    if (dadosGrafico !== null) {
        criarGrafico(dadosGrafico);
    }
});


// 13. Iniciar a aplicação

// Guimarães é a cidade apresentada por defeito.

carregarMeteorologia(
    41.4444,
    -8.2962,
    "Guimarães, Portugal"
);


// 1. API ve temel değişkenler
const API = "https://countries.dev/countries";

const $ = id => document.getElementById(id);

let countries = [];
let limit = 24;

// Bölge isimleri
const regions = {
    Africa: "Afrika",
    Americas: "Amerika",
    Asia: "Asya",
    Europe: "Avrupa",
    Oceania: "Okyanusya",
    Antarctic: "Antarktika",
    Antarctica: "Antarktika",
    Polar: "Kutup bölgeleri",
    "Antarctic Ocean": "Antarktika Okyanusu"
};

// Ülke kodlarından Türkçe isim üretme
const namesTR = new Intl.DisplayNames(["tr"], {
    type: "region"
});

function countryName(c) {
    return /^[A-Z]{2}$/.test(c.alpha2Code || "")
        ? namesTR.of(c.alpha2Code) || c.name
        : c.name;
}

// Türkçe karakter uyumlu arama
function searchText(text) {
    return text.toLocaleLowerCase("tr")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/ı/g, "i");
}

// Bölge gruplandırma
function regionGroup(region) {
    return ["Polar", "Antarctic", "Antarctica", "Antarctic Ocean"].includes(region)
        ? "Polar"
        : region;
}

// Güvenli HTML elemanı oluşturma
function element(tag, className, text) {
    const el = document.createElement(tag);
    el.className = className;

    if (text !== undefined) {
        el.textContent = text;
    }

    return el;
}

// 2. API'den ülke verilerini çekme
async function loadCountries() {
    $("refresh").disabled = true;
    $("status").textContent = "Ülkeler yükleniyor…";

    try {
        const response = await fetch(API);

        if (!response.ok) {
            throw new Error("HTTP " + response.status);
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
            throw new Error("Beklenmeyen veri");
        }

        countries = data
            .filter(c => typeof c.name === "string")
            .sort((a, b) =>
                countryName(a).localeCompare(countryName(b), "tr")
            );

        limit = 24;
        render();

    } catch (error) {
        $("status").textContent =
            "Veri alınamadı. İnterneti kontrol edip Yenile'ye bas.";

        console.error(error);

    } finally {
        $("refresh").disabled = false;
    }
}

// 3. Ülke kartlarını oluşturma
function createCard(c) {
    const col = element("div", "col");

    const card = element("article", "card h-100");

    const img = element("img", "flag");

    img.alt = countryName(c) + " bayrağı";
    img.loading = "lazy";

    img.onerror = () => {
        img.onerror = null;
        img.src = "icons/icon-256.png";
    };

    const code = c.alpha2Code?.toLowerCase();

    img.src = /^[a-z]{2}$/.test(code || "")
        ? "https://flagcdn.com/w320/" + code + ".png"
        : "icons/icon-256.png";

    const body = element("div", "card-body");

    const title = element(
        "h2",
        "h5 card-title",
        countryName(c)
    );

    const capital = element(
        "p",
        "mb-1",
        "Başkent: " + (c.capital || "Belirtilmemiş")
    );

    const region = element(
        "p",
        "mb-1",
        "Bölge: " + (regions[c.region] || c.region || "Belirtilmemiş")
    );

    const population = element(
        "p",
        "mb-0 text-secondary",
        "Nüfus: " +
        (
            typeof c.population === "number"
                ? c.population.toLocaleString("tr-TR")
                : "Bilinmiyor"
        )
    );

    body.append(title, capital, region, population);

    card.append(img, body);
    col.append(card);

    return col;
}

// 4. Arama ve filtreleme
function render() {
    const query = searchText($("search").value.trim());
    const region = $("region").value;

    const list = countries.filter(c => {
        const matchName = searchText(
            c.name + " " + countryName(c)
        ).includes(query);

        return matchName &&
            (!region || regionGroup(c.region) === region);
    });

    $("cards").replaceChildren(
        ...list.slice(0, limit).map(createCard)
    );

    $("status").textContent = list.length
        ? list.length + " kayıt bulundu."
        : "Sonuç bulunamadı.";

    $("more").hidden = list.length <= limit;
}

// Filtreleri sıfırlama
function resetFilter() {
    limit = 24;
    render();
}

// 5. Buton ve arama olayları
$("search").addEventListener("input", resetFilter);

$("region").addEventListener("change", resetFilter);

$("more").addEventListener("click", () => {
    limit += 24;
    render();
});

$("refresh").addEventListener("click", loadCountries);

// 6. Uygulamayı başlat
loadCountries();

// Service Worker kaydı
if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
        navigator.serviceWorker.register("./sw.js")
            .then((registration) => {
                console.log("Service Worker başarıyla kaydedildi:", registration.scope);
            })
            .catch((error) => {
                console.error("Service Worker kayıt hatası:", error);
            });
    });
}
const SintegraMGScraper = require('../states/mg-scraper');
const SintegraGOScraper = require('../states/go-scraper');

const scrapers = {
    'MG': SintegraMGScraper,
    'GO': SintegraGOScraper,
};

function getScraperInfo(uf) {
    const ScraperClass = scrapers[uf.toUpperCase()];
    if (!ScraperClass) {
        throw new Error(`Nenhum scraper foi implementado para o estado: ${uf}`);
    }
    return {
        instance: new ScraperClass(),
        type: ScraperClass.type
    };
}

module.exports = { getScraperInfo };
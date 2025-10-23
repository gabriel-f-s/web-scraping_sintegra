const formData = require('form-data');

require('dotenv').config();
const puppeteer = require('puppeteer');
const fs = require('fs');

const { getDocumentInfo } = require('./utils/document-helper');
const { PUPPETEER_LAUNCH_OPTIONS } = require('./scrapers/options/puppeteer-launch-options');
const SintegraPortalScraper = require('./scrapers/sintegra-scraper');
const { getScraperInfo } = require('./scrapers/factory/scraper-factory');


async function main() {
    const DOCUMENT_FOR_CONSULTATION = '15861804877';
    const UF_FOR_CONSULTATION = 'MG';

    const GOV_USERNAME = process.env.GOV_USERNAME;
    const GOV_PASSWORD = process.env.GOV_PASSWORD;

    let browser = null;
    let results = null;

    try {
        const documentInfo = getDocumentInfo(DOCUMENT_FOR_CONSULTATION);
        const { instance: scraper, type: scraperType } = getScraperInfo(UF_FOR_CONSULTATION);

        const outputDir = 'output';
        if (!fs.existsSync(outputDir)){
            fs.mkdirSync(outputDir);
            console.log(`Diretório '${outputDir}' criado com sucesso.`);
        }

        console.log('[INDEX] Iniciando navegador para descobrir a URL do estado...');
        browser = await puppeteer.launch(PUPPETEER_LAUNCH_OPTIONS);
        const page = await browser.newPage();

        const portalScraper = new SintegraPortalScraper();
        const targetUrl = await portalScraper.findStateUrl(page, UF_FOR_CONSULTATION);

        console.log(`[INDEX] URL para ${UF_FOR_CONSULTATION} descoberta: ${targetUrl}`);
        console.log(`\n--- Iniciando scraper do tipo '${scraperType}' para ${UF_FOR_CONSULTATION} ---`);

        if (scraperType === 'puppeteer') {
            results = await scraper.run(page, targetUrl, {
                documentType: documentInfo.type,
                documentValue: documentInfo.value,
                username: GOV_USERNAME,
                password: GOV_PASSWORD
            });
        } else if (scraperType === 'axios') {
            console.log('[INDEX] Fechando o navegador.');
            await browser.close();
            browser = null;

            results = await scraper.run(targetUrl, {
                documentType: documentInfo.type,
                documentValue: documentInfo.value,
            });
        }

        const fileName = `output/resultado_${UF_FOR_CONSULTATION}.json`;
        fs.writeFileSync(fileName, JSON.stringify(results, null, 2));
        console.log(`\nProcesso finalizado com sucesso! Resultados salvos em: ${fileName}`);

    } catch (error) {
        console.error(`\nOcorreu um erro fatal no processo: ${error.message}`);
        process.exit(1);
    } finally {
        if (browser) {
            console.log('Fechando o navegador...');
            await browser.close();
        }
    }
}

main();
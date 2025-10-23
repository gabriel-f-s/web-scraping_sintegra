class SintegraPortalScraper {
    /**
     * Usa uma página Puppeteer existente para encontrar a URL de autenticação de um estado.
     * @param {import('puppeteer').Page} page A instância da página do Puppeteer.
     * @param {string} uf A sigla do estado (ex: 'MG').
     * @returns {Promise<string>} A URL de autenticação dinâmica.
     */
    async findStateUrl(page, uf) {
        const CONTENT_PAGE_URL = 'http://www.sintegra.gov.br/new_bv.html';

        const stateNameMap = {
            'AC': 'Acre', 'AL': 'Alagoas', 'AP': 'Amapá', 'AM': 'Amazonas', 'BA': 'Bahia',
            'CE': 'Ceará', 'DF': 'Distrito Federal', 'ES': 'Espírito Santo', 'GO': 'Goiás',
            'MA': 'Maranhão', 'MT': 'Mato Grosso', 'MS': 'Mato Grosso do Sul', 'MG': 'Minas Gerais',
            'PA': 'Pará', 'PB': 'Paraíba', 'PR': 'Paraná', 'PE': 'Pernambuco', 'PI': 'Piauí',
            'RJ': 'Rio de Janeiro', 'RN': 'Rio Grande do Norte', 'RS': 'Rio Grande do Sul',
            'RO': 'Rondônia', 'RR': 'Roraima', 'SC': 'Santa Catarina', 'SP': 'São Paulo',
            'SE': 'Sergipe', 'TO': 'Tocantins'
        };

        const targetStateName = stateNameMap[uf.toUpperCase()];
        if (!targetStateName) {
            throw new Error(`Sigla de estado inválida: ${uf}`);
        }

        console.log(`[SINTEGRA-SCRAPER] Navegando para ${CONTENT_PAGE_URL} para encontrar o link de '${targetStateName}'...`);
        await page.goto(CONTENT_PAGE_URL, { waitUntil: 'domcontentloaded' });

        const linkListSelector = 'font[face="Verdana"] a';
        await page.waitForSelector(linkListSelector);

        const links = await page.$$(linkListSelector);

        console.log(`[SINTEGRA-SCRAPER] ${links.length} links de estados encontrados. Procurando por '${targetStateName}'...`);

        for (const link of links) {
            const linkText = await link.evaluate(el => el.textContent.trim());

            if (linkText.toLowerCase() === targetStateName.toLowerCase()) {
                console.log(`[SINTEGRA-SCRAPER] Link para '${targetStateName}' encontrado.`);

                const dynamicAuthUrl = await link.evaluate(el => el.href);
                console.log(`[SINTEGRA-SCRAPER] URL de autenticação encontrada: ${dynamicAuthUrl}`);
                return dynamicAuthUrl;
            }
        }

        throw new Error(`Não foi possível encontrar o link para o estado '${targetStateName}' na página.`);
    }
}

module.exports = SintegraPortalScraper;
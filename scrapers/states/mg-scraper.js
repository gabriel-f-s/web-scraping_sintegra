const GovBrLoginService = require("../../services/gov-br-login-service");

class SintegraMGScraper {

    static type = 'puppeteer';

    /**
     * Recebe uma página Puppeteer e uma URL de autenticação para realizar o login e a consulta.
     * @param {import('puppeteer').Page} page A instância da página do Puppeteer.
     * @param {string} authUrl A URL de autenticação dinâmica.
     * @param {object} credentials Contém username e password.
     */
    async run(page, authUrl, credentials) {
        const { username, password, documentType, documentValue } = credentials;

        try {
            console.log(`[MG-SCRAPER] Navegando para a URL de autenticação...`);
            await page.goto(authUrl, { waitUntil: 'domcontentloaded' });

            const loginSelector = '#accountId';
            const consultationSelector = '#CodUf';

            const finalPage = await Promise.race([
                page.waitForSelector(loginSelector).then(() => 'login'),
                page.waitForSelector(consultationSelector).then(() => 'consultation')
            ]);

            if (finalPage === 'login') {
                console.log('[MG-SCRAPER] Sessão inválida ou expirada. Iniciando o processo de login...');
                const loginService = new GovBrLoginService(page);
                await loginService.login(username, password);

                await page.waitForSelector(consultationSelector);
                console.log('[MG-SCRAPER] Login realizado com sucesso.');

            } else if (finalPage === 'consultation') {
                console.log('[MG-SCRAPER] Sessão persistente válida detectada! Pulando o login.');
            } else {
                throw new Error('Página inesperada encontrada após a navegação inicial.');
            }

            // Preenchimento do formulário:

            await page.waitForSelector(consultationSelector);
            await page.select(consultationSelector, '31');

            const documentSelector = '#TipoInscrMf';
            const documentInput = '#CodInscrMf';
            const searchButton = '#BtnPesquisarCodInscrMf';

            if (documentType === 'CNPJ') {
                await page.select(documentSelector, '1');
                console.log(`[MG-SCRAPER] Tipo de documento selecionado: CNPJ`);
            } else {
                await page.select(documentSelector, '2');
                console.log(`[MG-SCRAPER] Tipo de documento selecionado: CPF`);
            }

            console.log(`[MG-SCRAPER] Preenchendo o formulário com o documento: ${documentValue}`);
            await page.type(documentInput, documentValue);
            await page.click(searchButton);

            // Extração dos dados

            console.log('[MG-SCRAPER] Consulta enviada. Aguardando a tabela de resultados...');
            await page.waitForSelector('#ListaContribuintes');
            console.log('[MG-SCRAPER] Tabela de resultados carregada. Iniciando extração de dados...');

            const registrations = await this._extractData(page);

            return {
                cpf: documentValue,
                sucesso: true,
                inscricoes: registrations
            };
        }
        catch (error) {
            console.error(`[MG-SCRAPER] Erro na execução do scraper de MG: ${error.message}`);
            if (page && !page.isClosed()) {
                const screenshotPath = `output/error_mg_scraper.png`;
                await page.screenshot({ path: screenshotPath, fullPage: true });
                console.log(`[MG-SCRAPER] Screenshot do erro salvo em: ${screenshotPath}`);
            }
            return {
                cpf: documentValue,
                sucesso: false,
                erro: error.message,
                inscricoes: []
            };
        }
    }

    /**
     * Orquestra a extração de dados da página de resultados, lidando com a paginação.
     * @private
     * @param {import('puppeteer').Page} page A instância da página do Puppeteer.
     * @returns {Promise<Array<object>>} Um array com os dados de todas as inscrições.
     */
    async _extractData(page) {
        let allInscricoes = [];
        let hasNextPage = true;
        let currentPage = 1;

        while (hasNextPage) {
            console.log(`[EXTRACTOR] Extraindo dados da página ${currentPage}...`);

            const inscricoesOnPage = await this._scrapeCurrentPage(page);
            allInscricoes.push(...inscricoesOnPage);

            const nextPageButton = await page.$(`input[type="button"][value="${currentPage + 1}"]`);
            if (nextPageButton) {
                console.log(`[PAGINATION] Navegando para a página ${currentPage + 1}...`);
                await nextPageButton.click();
                await page.waitForSelector('#ListaContribuintes');
                currentPage++;
            } else {
                hasNextPage = false;
                console.log('[PAGINATION] Fim da paginação.');
            }
        }
        return allInscricoes;
    }

    /**
     * Extrai todas as inscrições e seus detalhes da página atualmente visível.
     * @private
     * @param {import('puppeteer').Page} page A instância da página do Puppeteer.
     * @returns {Promise<Array<object>>} Um array com os dados das inscrições da página atual.
     */
    async _scrapeCurrentPage(page) {
        const summaryRows = await page.$$('#ListaContribuintes > tbody > tr[id^="Linha"]');
        const inscricoes = [];

        for (const row of summaryRows) {
            const link = await row.$('a[onclick*="carregaContribuinte"]');
            if (!link) continue;

            const ie = await row.evaluate(el => el.cells[2].textContent.trim());
            console.log(`  -> Processando IE: ${ie}...`);

            await link.click();

            const rowId = await row.evaluate(el => el.id);
            const detailSelector = `#${rowId} + tr.ContribuinteView`;
            await page.waitForSelector(detailSelector, { visible: true });

            const details = await page.evaluate((selector) => {
                const detailRow = document.querySelector(selector);
                if (!detailRow) return null;

                const getTextByLabel = (labelText) => {
                    const labels = detailRow.querySelectorAll('label');
                    for (const label of labels) {
                        if (label.textContent.trim().includes(labelText)) {
                            let valueEl = label.parentElement.nextElementSibling;
                            if (valueEl) return valueEl.textContent.trim();
                        }
                    }
                    return null;
                };

                const addressData = {
                    logradouro: getTextByLabel('Logradouro:'),
                    numero: getTextByLabel('Nro:'),
                    complemento: getTextByLabel('Complemento:'),
                    bairro: getTextByLabel('Bairro:'),
                    cep: getTextByLabel('CEP:'),
                    municipio: getTextByLabel('Município IBGE:'),
                    uf: getTextByLabel('UF de Localização:'),
                    telefone: null,
                    email: null,
                };
                for(const key in addressData) {
                    if (addressData[key] === "NAO INFORMADO") addressData[key] = null;
                }

                return {
                    cpf: getTextByLabel('CPF:'),
                    cnpj: getTextByLabel('CNPJ:'),
                    inscricaoEstual: getTextByLabel('Inscrição Estadual (IE):'),
                    razaoSocial: getTextByLabel('Nome da Empresa:'),
                    nomeFantasia: getTextByLabel('Nome Fantasia:'),
                    endereco: addressData,
                    dataInclusao: getTextByLabel('Data Início Atividade:'),
                    atividadeEconomicaPrincipal: getTextByLabel('CNAE Principal'),
                    situacao: getTextByLabel('Situação IE:'),
                    regime: getTextByLabel('Regime de Tributação:'),
                    unidadeAtendimento: null,
                    unidadeFiscalizacao: null,
                    atividadeSecundaria: null,
                    observacoes: null
                };
            }, detailSelector);

            inscricoes.push({
                ie: ie,
                dados: details
            });

            // Clica novamente para fechar a aba de detalhes e limpar a página para o próximo
            await link.click();
            await page.waitForSelector(detailSelector, { hidden: true });
        }
        return inscricoes;
    }
}

module.exports = SintegraMGScraper;
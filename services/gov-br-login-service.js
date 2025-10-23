class GovBrLoginService {
    /**
     * @param {import('puppeteer').Page} page A instância da página do Puppeteer a ser controlada.
     */
    constructor(page) {
        this.page = page;
    }

    /**
     * Executa o processo de login em duas etapas na página sso.acesso.gov.br.
     * @param {string} username O CPF para o login.
     * @param {string} password A senha para o login.
     */
    async login(username, password) {
        console.log('[LOGIN] Iniciando processo de login no Gov.br...');

        const userFieldSelector = '#accountId';
        await this.page.waitForSelector(userFieldSelector);
        await this.page.type(userFieldSelector, username);
        await this.page.click('button[type="submit"]');
        console.log('[LOGIN] CPF inserido.');

        const passFieldSelector = '#password';
        await this.page.waitForSelector(passFieldSelector);
        await this.page.type(passFieldSelector, password);

        await Promise.all([
            this.page.waitForNavigation({ waitUntil: 'domcontentloaded' }),
            this.page.click('#submit-button')
        ]);

        console.log('[LOGIN] Senha inserida. Login concluído com sucesso!');
    }
}

module.exports = GovBrLoginService;
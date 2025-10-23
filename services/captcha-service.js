const Captcha = require("2captcha");

class CaptchaService {
    /**
     * @param {import('puppeteer').Page} page A instância da página do Puppeteer a ser controlada.
     */
    constructor(page) {
        this.page = page;
        this.solver = new Captcha.Solver(process.env.TWOCAPTCHA_API_KEY);
    }

    /**
     * Encontra e resolve um hCaptcha na página atual.
     * @returns {Promise<string>} O token de solução do CAPTCHA.
     */
    async solveHCaptcha() {
        console.log('[CAPTCHA] Procurando pelo hCaptcha na página...');
        const sitekey = await this.page.evaluate(() => {
            const element = document.querySelector('[data-sitekey]');
            return element ? element.getAttribute('data-sitekey') : null;
        });

        if (!sitekey) {
            throw new Error("Não foi possível encontrar a sitekey do hCaptcha na página.");
        }
        console.log(`[CAPTCHA] Sitekey encontrada: ${sitekey}`);

        console.log('[CAPTCHA] Enviando desafio para o serviço de resolução. Aguardando...');
        const result = await this.solver.hcaptcha(sitekey, this.page.url());

        const captchaToken = result.data;
        console.log('[CAPTCHA] Token de solução recebido!');

        return captchaToken;
    }
}

module.exports = CaptchaService;